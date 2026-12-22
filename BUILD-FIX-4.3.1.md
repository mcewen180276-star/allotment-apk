# V4.3.1 build fix

GitHub Actions run 51067264514 failed compiling the existing WeatherWorker.java because
V4.3 replaced V4.2.2's Gradle file and omitted androidx.work:work-runtime:2.10.0.
This build includes that exact prior dependency and WeatherWorker.java, restores
the notification permission and native weather/voice bridges, and preserves the
V4.2.2 Gemini assistant alongside the weekly Smart Garden dashboard and V4.3 searchable
menus and optional Met Office daily forecast.

Dashboard weather: Met Office when the personal key is entered, or Open-Meteo.
Background notifications: preserved Open-Meteo worker, explicitly labelled.
AI: prior Gemini assistant, using its separately provided key and user review.

Package ID, storage origin/key, existing backup bridge and signing configuration are unchanged.
Version code 10 (version name 4.3.1). Upload full extracted ZIP contents to existing repository.
Back up current data first. Do not uninstall. Signing certificates must match to upgrade in place.

Validation: retrieved actual GitHub log and matched the missing dependency to the prior
repository configuration; JavaScript syntax, script ordering, Android manifest and ZIP
integrity checked. No Android SDK/Gradle compiler in this environment, so GitHub build
and on-device behavior remain to be verified.
