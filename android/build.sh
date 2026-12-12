#!/usr/bin/env bash
# Run after the web production build and dictionary generation.
set -euo pipefail
cd "$(dirname "$0")/.."
SDK="${ANDROID_SDK_ROOT:-${ANDROID_HOME:-}}"
TOOLS="${BUILD_TOOLS:-$SDK/build-tools/35.0.1}"
JAR="${ANDROID_JAR:-$SDK/platforms/android-35/android.jar}"
test -f "$JAR" && test -x "$TOOLS/d8" || { echo "Android platform 35 and build tools required" >&2; exit 1; }
test -s dist/lexicon-v1/index.json && test -s dist/index.html || { echo "Missing web build or dictionary" >&2; exit 1; }
work="$(mktemp -d "${TMPDIR:-/tmp}/yuzu-build.XXXXXX")"
mkdir -p "$work/classes" "$work/dex" "$work/assets/www" "$work/res/drawable-nodpi" android/out
cp -R android/res/. "$work/res/"
cp public/icon-512.png "$work/res/drawable-nodpi/yuzu.png"
cp -R dist/{index.html,assets,art,lexicon-v1,manifest.webmanifest,icon-192.png,icon-512.png,ECDICT-LICENSE.txt,Nunito-LICENSE.txt} "$work/assets/www/"
"$TOOLS/aapt2" compile --dir "$work/res" -o "$work/res.zip"
"$TOOLS/aapt2" link --manifest android/AndroidManifest.xml -I "$JAR" \
    -A "$work/assets" -o "$work/resources.apk" "$work/res.zip"
javac -encoding UTF-8 --release 8 -classpath "$JAR" \
    -d "$work/classes" android/src/io/github/impulseeee/yuzu/MainActivity.java
jar cf "$work/code.jar" -C "$work/classes" .
"$TOOLS/d8" --release --min-api 26 --lib "$JAR" --output "$work/dex" "$work/code.jar"
(cd "$work/dex" && zip -q -X "$work/resources.apk" classes.dex)
"$TOOLS/zipalign" -f 4 "$work/resources.apk" android/out/yuzu-unsigned.apk
python3 - <<'PY'
from zipfile import ZipFile
from pathlib import Path
import json
with ZipFile("android/out/yuzu-unsigned.apk") as apk:
    assert "classes.dex" in apk.namelist()
    for f in Path("dist").rglob("*"):
        if f.is_file() and f.name != "sw.js":
            assert apk.read("assets/www/" + str(f.relative_to("dist"))) == f.read_bytes(), str(f)
    data = json.loads(apk.read("assets/www/lexicon-v1/index.json"))
    print("Bundled offline entries:", data["total"])
PY
printf 'Unsigned APK built in android/out/\n'
