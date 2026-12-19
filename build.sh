#!/usr/bin/env bash
# Bina APK terus dengan alat SDK (tanpa Gradle)
set -euo pipefail
BT=$(ls -d "$ANDROID_HOME"/build-tools/* | grep -E '/[0-9.]+$' | sort -V | tail -1)
PF=$(ls -d "$ANDROID_HOME"/platforms/android-* | grep -E 'android-[0-9]+$' | sort -V | tail -1)
echo "$BT $PF"; rm -rf out; mkdir -p out/gen out/cls
"$BT/aapt2" compile --dir res -o out/res.zip
"$BT/aapt2" link out/res.zip -I "$PF/android.jar" --manifest AndroidManifest.xml --java out/gen --min-sdk-version 26 --target-sdk-version 34 --version-code "${VC:-1}" --version-name "0.${VC:-1}" -o out/u.apk
javac --release 11 -Xlint:-options -classpath "$PF/android.jar" -d out/cls $(find src out/gen -name '*.java')
"$BT/d8" --release --min-api 26 --lib "$PF/android.jar" --output out $(find out/cls -name '*.class')
(cd out && zip -q u.apk classes.dex)
"$BT/zipalign" -f -p 4 out/u.apk out/a.apk
# Kunci tetap dari GitHub Secrets supaya APK baru boleh dipasang di atas yang lama. Disimpan di luar out/ (tidak dimuat naik).
if [ -n "${KS_B64:-}" ]; then
  KS=$(mktemp); trap 'rm -f "$KS"' EXIT; printf %s "$KS_B64" | base64 -d > "$KS"
  "$BT/apksigner" sign --ks "$KS" --ks-type PKCS12 --ks-key-alias widget --ks-pass env:KS_PASS --out out/widget-treadmill.apk out/a.apk
elif [ -n "${CI:-}" ]; then echo "Rahsia WIDGET_KS_B64 tiada"; exit 1
else
  keytool -genkeypair -keystore out/debug.ks -storepass android -keypass android -alias d -keyalg RSA -validity 10000 -dname "CN=Treadmill Widget Ujian"
  "$BT/apksigner" sign --ks out/debug.ks --ks-pass pass:android --out out/widget-treadmill.apk out/a.apk
fi
"$BT/apksigner" verify --print-certs out/widget-treadmill.apk
"$BT/aapt2" dump badging out/widget-treadmill.apk | head -8
