"""Exercise the installed release APK on one booted emulator. Requires adb on PATH."""

import os
from pathlib import Path
import re
import subprocess
import sys
import time
import xml.etree.ElementTree as ET


PACKAGE = "io.github.impulseeee.yuzu"
OUT = Path("android-results")
ADB = ["adb"]
ERRORS = (OSError, subprocess.SubprocessError, RuntimeError, ET.ParseError)


def adb(*args, timeout=12):
    result = subprocess.run([*ADB, *map(str, args)], capture_output=True, timeout=timeout)
    if result.returncode:
        reason = (result.stderr or result.stdout).decode("utf-8", "replace").strip()
        raise RuntimeError(f"adb {args}: {reason or result.returncode}")
    return result.stdout


def report(message):
    print(message, flush=True)
    with (OUT / "steps.txt").open("a", encoding="utf-8") as output:
        print(message, file=output)


def capture(name):
    data = adb("exec-out", "screencap", "-p")
    (OUT / f"{name}.png").write_bytes(data)
    if not data.startswith(b"\x89PNG\r\n\x1a\n"):
        raise RuntimeError("Invalid screencap output")


def tree(name):
    # Avoid /dev/tty assumptions on CI. Never reuse a previous dump on failure.
    path = f"/data/local/tmp/yuzu-{os.getpid()}-{name}.xml"
    data = adb("shell", f"uiautomator dump {path} && cat {path}; rm -f {path}", timeout=16)
    start, end = data.find(b"<hierarchy"), data.rfind(b"</hierarchy>")
    if start < 0 or end <= start:
        (OUT / f"{name}-dump.txt").write_bytes(data)
        raise RuntimeError(f"No UI hierarchy: {data[:180]!r}")
    xml = data[start:end + len(b"</hierarchy>")]
    (OUT / f"{name}.xml").write_bytes(xml)
    return ET.fromstring(xml)


def inspect(root, target):
    labels, hits, scroll = [], [], []
    for node in root.iter("node"):
        if node.get("package") not in (PACKAGE, None, ""):
            continue
        bounds = tuple(map(int, re.findall(r"-?\d+", node.get("bounds", ""))))
        if len(bounds) != 4:
            continue
        x, y, right, bottom = bounds
        if x < 0 or y < 0 or right <= x or bottom <= y:
            continue
        role = node.get("class", "")
        if node.get("scrollable") == "true" or role.endswith("WebView"):
            scroll.append(((right - x) * (bottom - y), bounds))
        for field in ("text", "content-desc"):
            label = re.sub(r"[\s\u200b-\u200f\ufeff]+", "", node.get(field, ""))
            if not label:
                continue
            labels.append(label)
            if node.get("enabled") != "false":
                for priority, prefix in enumerate(target or ()):
                    if label.startswith(prefix):
                        button = node.get("clickable") == "true" or role.endswith("Button")
                        hits.append((-priority, button, -len(label), label, bounds))
                        break
    return "".join(labels), max(hits)[-2:] if hits else None, max(scroll)[1] if scroll else None


def wait_for_launcher(root):
    # The Pixel 6 image can show this OS dialog while finishing first boot.
    # Never acknowledge errors from the app under test.
    title = root.find(".//node[@resource-id='android:id/alertTitle']")
    button = root.find(".//node[@resource-id='android:id/aerr_wait']")
    if (title is None or title.get('package') != 'android'
            or title.get('text') != "Pixel Launcher isn't responding"
            or button is None or button.get('package') != 'android'
            or button.get('text') != 'Wait' or button.get('enabled') != 'true'):
        return False
    left, top, right, bottom = map(int, re.findall(r"-?\d+", button.get("bounds")))
    if left < 0 or top < 0 or right <= left or bottom <= top:
        return False
    report("Waiting for the emulator's Pixel Launcher to finish booting")
    adb("shell", "input", "tap", (left + right) // 2, (top + bottom) // 2)
    time.sleep(2)
    return True


def screen(name, markers, target=None):
    deadline = time.monotonic() + 45
    seen = [False] * len(markers)
    swipes = 0
    for attempt in range(1, 10):
        if time.monotonic() > deadline:
            break
        time.sleep(0.7)
        prefix = f"{name}-{attempt}"
        try:
            root = tree(prefix)
        except ERRORS as exc:
            report(f"{prefix}: {exc}")
            continue
        if wait_for_launcher(root):
            continue
        text, hit, area = inspect(root, target)
        report(f"{prefix}: {text[:180] or 'No visible WebView labels'}")
        for i, pattern in enumerate(markers):
            seen[i] |= bool(re.search(pattern, text))
        if all(seen) and (not target or hit):
            capture(name)
            (OUT / f"{name}.xml").write_bytes((OUT / f"{prefix}.xml").read_bytes())
            if hit:
                label, (x, y, right, bottom) = hit
                point = (x + right) // 2, (y + bottom) // 2
                report(f"{name}: tap {label} at {point}")
                adb("shell", "input", "tap", *point)
            return
        if attempt == 1:
            capture(prefix)
        elif area and swipes < 4 and (any(seen) or attempt >= 3):
            left, top, right, bottom = area
            x, h = (left + right) // 2, bottom - top
            adb("shell", "input", "swipe", x, top + h * 3 // 4, x, top + h // 3, 450)
            swipes += 1
    raise RuntimeError(f"{name}: missing UI, markers={markers}, seen={seen}, target={target}")


def run():
    OUT.mkdir(exist_ok=True)
    devices = adb("devices", "-l")
    (OUT / "devices.txt").write_bytes(devices)
    serial = os.getenv("ANDROID_SERIAL")
    available = re.findall(r"^(\S+)\s+device\b", devices.decode(), re.M)
    if not serial and len(available) == 1:
        serial = available[0]
    if serial not in available:
        raise RuntimeError(f"Expected one online emulator. Found {available}")
    ADB.extend(["-s", serial])
    report(f"Testing {PACKAGE} on {serial}")
    # Use the device's clock to scope crash evidence without clearing its logs.
    since = adb("shell", "date", "+%s").decode().strip() + ".000"
    try:
        startup = adb("shell", "am", "start", "-S", "-W", "-n",
                      f"{PACKAGE}/.MainActivity", timeout=35)
        (OUT / "launch.txt").write_bytes(startup)
        report(startup.decode("utf-8", "replace").strip())
        pid = adb("shell", "pidof", "-s", PACKAGE).strip()
        if not pid:
            raise RuntimeError("App process missing after launch")
        screen("01-home", [r"Hello[,，]你好|开始学习|继续学习|再学一遍|专项练习|今日目标"],
               ("趣味乐园", "趣味游戏", "闯关摘星星"))
        screen("02-map", [r"闯关地图|晨光草地|当前关卡"],
               ("第1关单词碰碰乐", "单词配对", "开始闯关"))
        screen("03-stage1", [r"第1关|单词碰碰乐", r"找出意思相同的卡片|左右各点一张|给我提示"])
        screen("04-library-link", [r"我的词库"], ("我的词库",))
        screen("05-library", [r"学习词库|添加单词|导入与导出"], ("英汉词典",))
        screen("06-dictionary", [r"769,032|试试这些词"], ("butterfly",))
        screen("07-lookup", [r"蝴蝶",r"加入词库"])
        time.sleep(1)
        if adb("shell", "pidof", "-s", PACKAGE).strip() != pid:
            raise RuntimeError("App process restarted during smoke test")
    except ERRORS:
        for save in (capture, tree):
            try:
                save("failure")
            except ERRORS as exc:
                report(f"Failure capture: {exc}")
        raise
    finally:
        for name, args in {
            "logcat": ["logcat", "-d", "-b", "all", "-T", since],
            "crash": ["logcat", "-d", "-b", "crash", "-T", since],
            "webview": ["shell", "dumpsys", "webviewupdate"],
            "window": ["shell", "dumpsys", "window", "windows"],
        }.items():
            try:
                (OUT / f"{name}.txt").write_bytes(adb(*args))
            except ERRORS as exc:
                report(f"Unable to collect {name}: {exc}")
    logs = (OUT / "logcat.txt").read_text(encoding="utf-8", errors="replace")
    for line in logs.splitlines():
        if PACKAGE in line and re.search(r"am_crash:|am_anr:|ANR in |AndroidRuntime: Process:|>>> ", line):
            raise RuntimeError(f"Crash or ANR: {line}")
    report("PASS: home, game map, first matching stage, offline lookup and stable process")


if __name__ == "__main__":
    try:
        run()
    except ERRORS as exc:
        print(f"FAIL: {exc}", file=sys.stderr, flush=True)
        sys.exit(1)
