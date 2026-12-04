#!/usr/bin/env bash
# Genera y ajusta el proyecto Android de Capacitor (lo usa el workflow de GitHub Actions).
set -euo pipefail
VERSION_CODE="${1:-1}"
VERSION_NAME="${2:-1.0.0}"
[ -d android ] || npx cap add android
npx cap sync android
M=android/app/src/main/AndroidManifest.xml
# solo horizontal, pantalla completa y vibración
sed -i 's|<activity|<activity android:screenOrientation="sensorLandscape" android:resizeableActivity="false"|' "$M"
grep -q 'android.permission.VIBRATE' "$M" || sed -i 's|</manifest>|    <uses-permission android:name="android.permission.VIBRATE" />\n</manifest>|' "$M"
cp android-extra/MainActivity.java android/app/src/main/java/uy/rick/labandaprisma/MainActivity.java
# íconos pixel art
for d in mdpi hdpi xhdpi xxhdpi xxxhdpi; do
  cp android-extra/icons/$d.png android/app/src/main/res/mipmap-$d/ic_launcher.png
  cp android-extra/icons/$d.png android/app/src/main/res/mipmap-$d/ic_launcher_round.png
  cp android-extra/icons/$d.png android/app/src/main/res/mipmap-$d/ic_launcher_foreground.png
done
rm -rf android/app/src/main/res/mipmap-anydpi-v26
# versión
sed -i "s/versionCode [0-9]*/versionCode ${VERSION_CODE}/; s/versionName \"[^\"]*\"/versionName \"${VERSION_NAME}\"/" android/app/build.gradle
# misma firma en todas las compilaciones para poder actualizar encima
mkdir -p "$HOME/.android" && cp keystore/debug.keystore "$HOME/.android/debug.keystore"
grep -n "screenOrientation" "$M" >/dev/null && echo "Android listo: versionCode ${VERSION_CODE}, versionName ${VERSION_NAME}"
