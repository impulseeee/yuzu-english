package io.github.impulseeee.yuzu;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ContentResolver;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.speech.tts.Voice;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;
import android.window.OnBackInvokedDispatcher;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.io.OutputStreamWriter;
import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

public final class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private static final String START = "https://" + HOST + "/index.html";
    private static final String BRIDGE = "YuzuAndroid";
    private static final int IMPORT = 10, EXPORT = 11, MIC = 12;
    private static final String VOICE_HELP =
            "请在系统的文字转语音设置中安装英文离线语音包，再试一次。";
    // addJavascriptInterface is exposed to every frame. Serve just one trusted
    // document, refuse child frames and workers, and keep user files as data.
    private static final String CSP = "default-src 'none'; script-src 'self'; "
            + "style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data:; "
            + "media-src 'self' blob:; connect-src 'self'; manifest-src 'self'; "
            + "frame-src 'none'; frame-ancestors 'none'; worker-src 'none'; "
            + "object-src 'none'; base-uri 'none'; form-action 'none'";

    private WebView web;
    private boolean foreground, trusted, handlingBack;
    private PermissionRequest microphone;
    private ValueCallback<Uri[]> fileCallback;
    private String pendingCsv;
    private TextToSpeech speech;
    private boolean voiceReady;
    private String pendingText;
    private float pendingRate;
    private long utterance;

    @SuppressLint("SetJavaScriptEnabled")
    @Override public void onCreate(Bundle savedState) {
        super.onCreate(savedState);
        requestWindowFeature(Window.FEATURE_NO_TITLE);
        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.WHITE);
        web = new WebView(this);
        root.addView(web, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        configureInsets(root);
        setContentView(root);

        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setBlockNetworkLoads(true);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        settings.setSupportMultipleWindows(false);
        settings.setSupportZoom(true);
        settings.setBuiltInZoomControls(true);
        settings.setDisplayZoomControls(false);
        web.setWebViewClient(new LocalClient());
        web.setWebChromeClient(new Chrome());
        web.addJavascriptInterface(new Bridge(), BRIDGE);
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                    OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::navigateBack);
        }
        web.loadUrl(START);
    }

    @SuppressWarnings("deprecation")
    private void configureInsets(FrameLayout root) {
        Window window = getWindow();
        window.setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE);
        window.setStatusBarColor(Color.WHITE);
        window.setNavigationBarColor(Color.WHITE);
        if (Build.VERSION.SDK_INT < 30) {
            window.getDecorView().setSystemUiVisibility(
                    View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
            return;
        }
        window.setDecorFitsSystemWindows(false);
        window.setNavigationBarContrastEnforced(false);
        window.setStatusBarContrastEnforced(false);
        WindowInsetsController controls = window.getInsetsController();
        int light = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
                | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
        if (controls != null) controls.setSystemBarsAppearance(light, light);
        root.setOnApplyWindowInsetsListener((view, applied) -> {
            Insets safe = applied.getInsets(WindowInsets.Type.systemBars()
                    | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
            view.setPadding(safe.left, safe.top, safe.right, safe.bottom);
            return WindowInsets.CONSUMED;
        });
    }

    private static boolean local(Uri uri) {
        return uri != null && "https".equals(uri.getScheme())
                && HOST.equals(uri.getEncodedAuthority());
    }

    private static boolean document(Uri uri) {
        return local(uri) && "/index.html".equals(uri.getEncodedPath());
    }

    // Called on the UI thread only, including for calls posted from the bridge.
    private boolean active() {
        if (!trusted || !foreground || web == null || isFinishing()) return false;
        String url = web.getUrl();
        return url != null && document(Uri.parse(url));
    }

    private static String mime(String path) {
        String ext = path.substring(path.lastIndexOf('.') + 1).toLowerCase(Locale.ROOT);
        switch (ext) {
            case "html": return "text/html";
            case "js":
            case "mjs": return "text/javascript";
            case "css": return "text/css";
            case "webmanifest": return "application/manifest+json";
            case "json": return "application/json";
            case "txt": return "text/plain";
            case "webp": return "image/webp";
            case "png": return "image/png";
            case "jpg":
            case "jpeg": return "image/jpeg";
            case "svg": return "image/svg+xml";
            case "ico": return "image/x-icon";
            case "woff": return "font/woff";
            case "woff2": return "font/woff2";
            case "ttf": return "font/ttf";
            case "mp3": return "audio/mpeg";
            case "ogg": return "audio/ogg";
            case "wav": return "audio/wav";
            default: return null;
        }
    }

    private static WebResourceResponse blocked() {
        return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found",
                Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
    }

    private final class LocalClient extends WebViewClient {
        @Override public WebResourceResponse shouldInterceptRequest(
                WebView view, WebResourceRequest request) {
            Uri uri = request.getUrl();
            if (!local(uri) || !"GET".equals(request.getMethod())
                    || (request.isForMainFrame() && !document(uri))) return blocked();
            String path = uri.getEncodedPath();
            if (path == null || !path.matches("/[a-zA-Z0-9_./-]+") || path.contains("..")
                    || path.contains("//") || path.equals("/sw.js")) return blocked();
            String type = mime(path);
            if (type == null || ("text/html".equals(type) && !request.isForMainFrame())) {
                return blocked();
            }
            Map<String, String> headers = new HashMap<>();
            headers.put("X-Content-Type-Options", "nosniff");
            headers.put("Cache-Control", "no-store");
            headers.put("Content-Security-Policy", CSP);
            String encoding = type.startsWith("text/") || type.endsWith("json") ? "UTF-8" : null;
            try {
                InputStream stream = getAssets().open("www" + path);
                return new WebResourceResponse(type, encoding, 200, "OK", headers, stream);
            } catch (IOException ignored) {
                return blocked();
            }
        }

        @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            Uri uri = request.getUrl();
            if (!request.isForMainFrame()) return true;
            if (document(uri)) return false;
            if (active() && request.hasGesture() && "https".equals(uri.getScheme())
                    && uri.getHost() != null && uri.getUserInfo() == null
                    && !HOST.equalsIgnoreCase(uri.getHost())) {
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, uri)
                            .addCategory(Intent.CATEGORY_BROWSABLE));
                } catch (ActivityNotFoundException | SecurityException e) {
                    toast("请安装可打开网页的浏览器。");
                }
            }
            return true;
        }

        @Override public void onPageStarted(WebView view, String url, Bitmap icon) {
            trusted = false;
            if (!document(Uri.parse(url))) {
                view.removeJavascriptInterface(BRIDGE);
                view.stopLoading();
                finish();
            }
        }

        @Override public void onPageFinished(WebView view, String url) {
            trusted = document(Uri.parse(url));
        }
    }

    private final class Bridge {
        @JavascriptInterface public void speak(String text, double rate) {
            if (text == null || text.trim().isEmpty()) return;
            float speed = Double.isFinite(rate) ? (float) Math.max(0.4, Math.min(2, rate)) : 1;
            runOnUiThread(() -> {
                if (active()) requestSpeech(text, speed);
            });
        }

        @JavascriptInterface public void stop() {
            runOnUiThread(() -> {
                if (active()) stopSpeech();
            });
        }

        @JavascriptInterface public void exportCsv(String csv) {
            if (csv == null || csv.isEmpty()) return;
            runOnUiThread(() -> {
                if (!active() || pendingCsv != null) return;
                pendingCsv = csv;
                Intent create = new Intent(Intent.ACTION_CREATE_DOCUMENT)
                        .addCategory(Intent.CATEGORY_OPENABLE)
                        .setType("text/csv")
                        .putExtra(Intent.EXTRA_TITLE, "柚子英语词库.csv");
                try {
                    startActivityForResult(create, EXPORT);
                } catch (ActivityNotFoundException | SecurityException e) {
                    pendingCsv = null;
                    toast("无法打开系统文件保存窗口。");
                }
            });
        }
    }

    private void toast(String text) {
        Toast.makeText(getApplicationContext(), text, Toast.LENGTH_LONG).show();
    }

    private void requestSpeech(String text, float rate) {
        pendingText = text;
        pendingRate = rate;
        if (speech == null) {
            // Post the callback so even a synchronous initialization failure is
            // processed after the constructor has assigned the engine.
            speech = new TextToSpeech(getApplicationContext(), status ->
                    runOnUiThread(() -> {
                        if (web != null) web.post(() -> configureSpeech(status));
                    }));
        } else if (voiceReady) {
            speakPending();
        }
    }

    private void configureSpeech(int status) {
        if (speech == null) return;
        Voice english = null;
        if (status == TextToSpeech.SUCCESS) {
            Set<Voice> voices = speech.getVoices();
            if (voices != null) {
                for (Voice voice : voices) {
                    if (!"en".equals(voice.getLocale().getLanguage())
                            || voice.isNetworkConnectionRequired()
                            || (voice.getFeatures() != null && voice.getFeatures().contains(
                                TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED))) continue;
                    if (english == null || Locale.US.equals(voice.getLocale())) english = voice;
                    if (Locale.US.equals(voice.getLocale())) break;
                }
            }
        }
        if (english == null || speech.setVoice(english) != TextToSpeech.SUCCESS) {
            speech.shutdown();
            speech = null;
            pendingText = null;
            if (active()) toast(VOICE_HELP);
            return;
        }
        voiceReady = true;
        speech.setOnUtteranceProgressListener(new UtteranceProgressListener() {
            @Override public void onStart(String id) {}
            @Override public void onDone(String id) {}
            @Override public void onError(String id) {
                runOnUiThread(() -> {
                    if (active() && String.valueOf(utterance).equals(id)) toast(VOICE_HELP);
                });
            }
        });
        speakPending();
    }

    private void speakPending() {
        String text = pendingText;
        pendingText = null;
        if (!active() || text == null || speech == null) return;
        speech.setSpeechRate(pendingRate);
        String id = String.valueOf(++utterance);
        int max = TextToSpeech.getMaxSpeechInputLength();
        for (int start = 0; start < text.length();) {
            int end = Math.min(text.length(), start + max);
            if (end < text.length()) {
                int space = text.lastIndexOf(' ', end - 1);
                if (space > start) end = space + 1;
                else if (Character.isHighSurrogate(text.charAt(end - 1))) end--;
            }
            int mode = start == 0 ? TextToSpeech.QUEUE_FLUSH : TextToSpeech.QUEUE_ADD;
            if (speech.speak(text.substring(start, end), mode, null, id) != TextToSpeech.SUCCESS) {
                toast(VOICE_HELP);
                break;
            }
            start = end;
        }
    }

    private void stopSpeech() {
        pendingText = null;
        utterance++;
        if (speech != null) speech.stop();
    }

    private final class Chrome extends WebChromeClient {
        @Override public void onPermissionRequest(PermissionRequest request) {
            String[] resources = request.getResources();
            if (!active() || !local(request.getOrigin()) || microphone != null
                    || resources.length != 1
                    || !PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(resources[0])) {
                request.deny();
                return;
            }
            if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) {
                request.grant(new String[]{ PermissionRequest.RESOURCE_AUDIO_CAPTURE });
                return;
            }
            microphone = request;
            requestPermissions(new String[]{ Manifest.permission.RECORD_AUDIO }, MIC);
        }

        @Override public void onPermissionRequestCanceled(PermissionRequest request) {
            if (request == microphone) microphone = null;
        }

        @Override public boolean onShowFileChooser(WebView view,
                ValueCallback<Uri[]> callback, FileChooserParams params) {
            if (!active() || fileCallback != null || params.getMode() != FileChooserParams.MODE_OPEN) {
                callback.onReceiveValue(null);
                return true;
            }
            fileCallback = callback;
            Intent open = new Intent(Intent.ACTION_OPEN_DOCUMENT)
                    .addCategory(Intent.CATEGORY_OPENABLE)
                    .setType("*/*")
                    .putExtra(Intent.EXTRA_MIME_TYPES, new String[]{
                            "text/plain", "text/csv", "text/comma-separated-values",
                            "application/csv", "application/vnd.ms-excel", "text/tab-separated-values"
                    });
            try {
                startActivityForResult(open, IMPORT);
            } catch (ActivityNotFoundException | SecurityException e) {
                fileCallback = null;
                callback.onReceiveValue(null);
                toast("无法打开系统文件选择窗口。");
            }
            return true;
        }
    }

    @Override public void onRequestPermissionsResult(int code, String[] names, int[] grants) {
        super.onRequestPermissionsResult(code, names, grants);
        if (code != MIC || microphone == null) return;
        PermissionRequest request = microphone;
        microphone = null;
        // Android delivers this callback before onResume on some devices.
        if (trusted && !isFinishing() && local(request.getOrigin()) && grants.length == 1
                && grants[0] == PackageManager.PERMISSION_GRANTED
                && checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) {
            request.grant(new String[]{ PermissionRequest.RESOURCE_AUDIO_CAPTURE });
        } else {
            request.deny();
            toast("录音需要麦克风权限。你仍然可以听发音并跟读。");
        }
    }

    @Override protected void onActivityResult(int code, int result, Intent data) {
        super.onActivityResult(code, result, data);
        Uri uri = result == RESULT_OK && data != null ? data.getData() : null;
        boolean valid = uri != null && ContentResolver.SCHEME_CONTENT.equals(uri.getScheme())
                && uri.getAuthority() != null;
        if (code == IMPORT && fileCallback != null) {
            ValueCallback<Uri[]> receiver = fileCallback;
            fileCallback = null;
            receiver.onReceiveValue(valid && trusted ? new Uri[]{ uri } : null);
        } else if (code == EXPORT) {
            String csv = pendingCsv;
            pendingCsv = null;
            if (valid && csv != null) {
                new Thread(() -> writeCsv(uri, csv), "yuzu-export").start();
            } else if (result == RESULT_OK) {
                toast("保存未完成，请重新导出。");
            }
        }
    }

    private void writeCsv(Uri uri, String csv) {
        try {
            OutputStream out = getContentResolver().openOutputStream(uri, "wt");
            if (out == null) throw new IOException("No document stream");
            try (OutputStreamWriter writer = new OutputStreamWriter(out, StandardCharsets.UTF_8)) {
                if (!csv.startsWith("\uFEFF")) writer.write('\uFEFF');
                writer.write(csv);
            }
            runOnUiThread(() -> toast("词库已保存为 CSV 文件。"));
        } catch (IOException | SecurityException | IllegalArgumentException e) {
            runOnUiThread(() -> toast("保存失败，请检查文件位置和可用空间。"));
        }
    }

    @SuppressWarnings("deprecation")
    @Override public void onBackPressed() {
        navigateBack();
    }

    private void navigateBack() {
        if (handlingBack || isFinishing()) return;
        if (!active()) {
            finish();
            return;
        }
        handlingBack = true;
        stopSpeech();
        web.evaluateJavascript(
                "(function(){"
                + "var ds=document.querySelectorAll('dialog[open]'),d=ds[ds.length-1];"
                + "if(d){if(d.dispatchEvent(new Event('cancel',{cancelable:true}))&&d.open)d.close();"
                + "return true;}"
                + "var home=document.querySelector('header nav button:first-child');"
                + "if(!home||home.getAttribute('aria-current')==='page')return false;"
                + "if(history.state&&history.state.learning)history.back();else home.click();"
                + "return true;})()", handled -> {
                    handlingBack = false;
                    if (active() && !"true".equals(handled)) finish();
                });
    }

    @Override protected void onResume() {
        super.onResume();
        foreground = true;
        if (web != null) web.onResume();
    }

    @Override protected void onPause() {
        foreground = false;
        stopSpeech();
        if (web != null) {
            if (trusted) {
                web.evaluateJavascript(
                        "window.dispatchEvent(new Event('yuzu:pause'));"
                        + "document.querySelectorAll('audio,video').forEach(function(m){m.pause();});"
                        + "if(window.speechSynthesis)window.speechSynthesis.cancel();", null);
            }
            web.onPause();
        }
        super.onPause();
    }

    @Override protected void onDestroy() {
        trusted = false;
        if (microphone != null) microphone.deny();
        microphone = null;
        if (fileCallback != null) fileCallback.onReceiveValue(null);
        fileCallback = null;
        pendingCsv = null;
        stopSpeech();
        if (speech != null) speech.shutdown();
        speech = null;
        if (web != null) {
            web.removeJavascriptInterface(BRIDGE);
            web.stopLoading();
            ViewGroup parent = (ViewGroup) web.getParent();
            if (parent != null) parent.removeView(web);
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }
}
