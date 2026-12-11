# World Weather

Live weather for **16 countries and 143 cities**, in **six languages** — as a single-file
web app, and as a 49 KB Android APK built without Gradle or the Android SDK.

![World Weather](icon-512.png)

## Flow

1. **Language** — English, اردو, हिन्दी, 中文, Русский, العربية. The choice re-renders the
   whole interface, switches layout direction for Urdu and Arabic, and remembers itself.
2. **Country** — 16 countries with hand-drawn SVG flags, searchable by local or English name.
3. **City** — the country's city list, each with its *live* temperature, loaded in one
   batched request before you tap anything.
4. **Profile** — the full weather profile for that city.

Every step is revisitable from the progress rail, and the language button in the top bar
jumps straight back to step 1.

| Language | Countries |
|---|---|
| English · Urdu · Hindi · Chinese · Russian · Arabic | Pakistan, India, Bangladesh, China, Russia, Saudi Arabia, UAE, Egypt, Türkiye, Indonesia, USA, UK, Germany, France, Japan, Brazil |

## What the profile shows

- **Current** — temperature, feels-like, condition, local time, sunrise/sunset
- **Conditions** — humidity, wind with direction, gusts, rain chance, cloud, pressure, UV, dew point
- **Air quality** — US AQI with PM2.5 / PM10 on a colour scale
- **Next 24 hours** — hourly temperature, sky and rain probability
- **7-day outlook** — min/max range bars with daily rain chance
- **All cities** — every city in the selected country in one grid, from a single batched request

°C / °F and km/h / mph toggles, auto-refresh every 10 minutes with a live countdown, and a
local clock that keeps ticking from the API stamp instead of the device timezone.

## Data

[Open-Meteo](https://open-meteo.com/) — free, no API key, CORS-enabled. Requests use
`timezone=auto`, so every city reports its own local time. The country comparison grid is a
single request with all of that country's coordinates batched together.

## Web app

Open `index.html` in any browser. No build step, no dependencies.

## Android app

**[Download the APK](https://github.com/itsnomy/punjab-weather/releases/latest)** — install
it, allow "unknown apps" for your file manager if prompted. Android 7.0+ (API 24).

It is a thin WebView shell: `MainActivity` answers `https://appassets.androidplatform.net/*`
from `assets/` via `shouldInterceptRequest`, so the page runs on a real HTTPS origin.
That's what keeps `localStorage` persistent and lets the Open-Meteo `fetch` pass CORS —
`file://` origins break both. The launcher label is localised for all six languages.

### Building it

Requires Termux (or any Linux with Java) and these packages — no SDK, no Gradle:

```sh
pkg install openjdk-17 aapt2 dx apksigner
curl -sSL -o apk/android.jar \
  https://raw.githubusercontent.com/Sable/android-platforms/master/android-30/android.jar
cd apk && ./build.sh
```

`aapt2 compile` → `aapt2 link` → `javac -source 8` → `dx` → `tools/repack.py`
(4-byte alignment, `resources.arsc` stored) → `apksigner` (v2 + v3) → verify.

`android.jar`, `keystore.jks` and the generated `assets/` copy are **not** in the repo — the
build regenerates them, and the signing key is yours to keep private. Updates must be signed
with the same key or Android refuses to replace an installed app.

## Layout

```
index.html                          the whole web app (UI, i18n, data, flags, icons)
icon-512.png                        app icon
apk/AndroidManifest.xml             com.vanta.punjabweather · minSdk 24 · targetSdk 34
apk/src/com/vanta/punjabweather/    MainActivity — WebView shell
apk/res/values*/                    dark theme + localised launcher labels
apk/tools/icon.js                   launcher icon generator, no dependencies
apk/tools/repack.py                 zipalign replacement
apk/build.sh                        one-command build
```

## Versioning note

The Android package is still `com.vanta.punjabweather` from v1, so v2 installs *over* the
old app when signed with the same key. Renaming the package would have left two icons on
the home screen instead of upgrading.

## Licence

No licence file — all rights reserved by the author. Open-Meteo data is CC-BY 4.0.
