# World Weather — APK build

Native Android shell around `../index.html` (World Weather). No Gradle, no Android SDK — built entirely
with Termux packages.

## Toolchain

```
pkg install openjdk-17 aapt2 dx apksigner
```

`android.jar` (API 30 stubs, compile-time only) sits next to this file:

```
curl -sSL -o android.jar \
  https://raw.githubusercontent.com/Sable/android-platforms/master/android-30/android.jar
```

## Build

```
cd apk && ./build.sh          # -> ../PunjabWeather-1.0.apk
node tools/icon.js            # regenerate launcher icons
```

Pipeline: `aapt2 compile` → `aapt2 link` → `javac -source 8` → `dx` → `tools/repack.py`
(4-byte alignment, resources.arsc stored) → `apksigner` (v2 + v3) → verify.

## Layout

```
AndroidManifest.xml              package com.vanta.punjabweather, minSdk 24, targetSdk 34
src/com.vanta.punjabweather/     MainActivity — WebView shell
res/values/                      theme (dark status/nav bar), app label
res/mipmap-*/ic_launcher.png     generated 48 → 192 px
assets/index.html                the forecast UI (copied on every build)
tools/icon.js                    PNG icon generator, no deps
tools/repack.py                  zipalign replacement
keystore.jks                     self-signed debug key (pass: vanta2026, alias: vanta)
```

## Why the asset interception

`file://` origins break `localStorage` and cross-origin `fetch` in WebView. `MainActivity`
answers `https://appassets.androidplatform.net/*` from `assets/` via
`shouldInterceptRequest`, so the page runs on a real https origin — storage persists and
the Open-Meteo calls pass CORS exactly as they would in a browser.

## Signing note

The certificate is self-signed. Play Protect may ask for confirmation on install; updates
must be signed with the same `keystore.jks` or Android will refuse to replace the app.
