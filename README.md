# Punjab Weather

Live weather for 37 cities across Punjab, Pakistan — as a single-file web app, and as a
37 KB Android APK built without Gradle or the Android SDK.

![Punjab Weather](icon-512.png)

## What it does

- **Current conditions** — temperature, feels-like, condition, humidity, wind + gusts, pressure, cloud, UV, dew point
- **Next 24 hours** — hourly temperature, sky and rain probability
- **7-day outlook** — min/max range bars with rain chance per day
- **Air quality** — US AQI with PM2.5 / PM10 on a colour-coded scale
- **All Punjab** — every city's current temperature in one grid, from a single batched request
- **°C / °F**, **km/h / mph**, auto-refresh every 10 minutes with a live countdown
- Remembers the selected city and units between sessions
- Punjab-local clock that stays correct even if the device is on another timezone

Data comes from [Open-Meteo](https://open-meteo.com/) — free, no API key, CORS-enabled.
Forecast and air-quality requests run in `Asia/Karachi`.

## Web app

Open `index.html` in any browser. No build step, no dependencies.

## Android app

**[Download the APK](https://github.com/itsnomy/punjab-weather/releases/latest)** — install
it, allow "unknown apps" for your file manager if prompted. Min Android 7.0 (API 24).

It is a thin WebView shell: `MainActivity` answers `https://appassets.androidplatform.net/*`
from `assets/` via `shouldInterceptRequest`, so the page runs on a real HTTPS origin.
That's what keeps `localStorage` persistent and lets the Open-Meteo `fetch` pass CORS —
`file://` origins break both.

### Building it

Requires Termux (or any Linux with Java) and the following packages — no SDK, no Gradle:

```sh
pkg install openjdk-17 aapt2 dx apksigner
curl -sSL -o apk/android.jar \
  https://raw.githubusercontent.com/Sable/android-platforms/master/android-30/android.jar
cd apk && ./build.sh
```

The script runs `aapt2 compile` → `aapt2 link` → `javac -source 8` → `dx` →
`tools/repack.py` (4-byte alignment, `resources.arsc` stored) → `apksigner` (v2 + v3) → verify.

`android.jar`, `keystore.jks` and the generated `assets/` copy are **not** in the repo — the
build regenerates them, and the signing key is yours to keep private. Updates must be signed
with the same key or Android refuses to replace an installed app.

## Layout

```
index.html                          the whole web app
icon-512.png                        app icon
apk/AndroidManifest.xml             com.vanta.punjabweather · minSdk 24 · targetSdk 34
apk/src/com/vanta/punjabweather/    MainActivity — WebView shell
apk/res/values/                     dark theme, app label
apk/tools/icon.js                   launcher icon generator, no dependencies
apk/tools/repack.py                 zipalign replacement
apk/build.sh                        one-command build
```

## Licence

No licence file — all rights reserved by the author. Open-Meteo data is CC-BY 4.0.
