#!/data/data/ai.antigem/files/usr/bin/bash
# Build Punjab Weather into a signed APK with Termux packages only:
#   openjdk-17  aapt2  dx  apksigner
# No Android SDK, no Gradle.
set -euo pipefail
cd "$(dirname "$0")"

APP_ID="com.vanta.punjabweather"
NAME="PunjabWeather-1.0"
OUT="$(cd .. && pwd)/$NAME.apk"
KS="keystore.jks"
KS_PASS="vanta2026"
ALIAS="vanta"

echo "[1/7] assets"
mkdir -p assets
cp ../index.html assets/index.html
[ -d res/mipmap-xxxhdpi ] || node tools/icon.js

echo "[2/7] resources"
rm -rf build && mkdir -p build/gen build/classes build/dex
aapt2 compile --dir res -o build/res.zip
aapt2 link \
  -o build/base.apk \
  -I android.jar \
  --manifest AndroidManifest.xml \
  -A assets \
  --java build/gen \
  --min-sdk-version 24 \
  --target-sdk-version 34 \
  --version-code 1 --version-name 1.0 \
  build/res.zip

echo "[3/7] java"
javac -source 8 -target 8 -bootclasspath android.jar -encoding UTF-8 \
  -d build/classes \
  build/gen/"${APP_ID//.//}"/R.java \
  src/"${APP_ID//.//}"/MainActivity.java 2>&1 | grep -v "bootstrap class path" || true

echo "[4/7] dex"
dx --dex --min-sdk-version=24 --output=build/classes.dex build/classes
ls -lh build/classes.dex | awk '{print "      "$5" classes.dex"}'

echo "[5/7] package + align"
python3 tools/repack.py build/base.apk "build/classes.dex:classes.dex" build/unaligned.apk

echo "[6/7] sign"
if [ ! -f "$KS" ]; then
  keytool -genkeypair -keystore "$KS" -alias "$ALIAS" \
    -storepass "$KS_PASS" -keypass "$KS_PASS" \
    -keyalg RSA -keysize 2048 -validity 10950 \
    -dname "CN=VANTA, OU=Bench, O=Punjab Weather, L=Lahore, C=PK" >/dev/null 2>&1
fi
apksigner sign --ks "$KS" --ks-pass "pass:$KS_PASS" --key-pass "pass:$KS_PASS" \
  --v1-signing-enabled false --v2-signing-enabled true --v3-signing-enabled true \
  --out "$OUT" build/unaligned.apk

echo "[7/7] verify"
apksigner verify --verbose --print-certs "$OUT" | head -12
echo
ls -lh "$OUT" | awk '{print "APK: "$9"  "$5}'
