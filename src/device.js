// Only the installed app has this bridge. Ordinary web and PWA sessions
// continue to use the browser's voice and file APIs.
export const android =
  location.origin === "https://appassets.androidplatform.net"
    ? window.YuzuAndroid
    : undefined;
export function stopSpeech() {
  if (android) android.stop();
  else window.speechSynthesis?.cancel();
}
