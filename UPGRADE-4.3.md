# Allotment Planner 4.3.1

Base: Allotment-Smart-Garden-4.2.1-fixed. Application ID com.myallotment.planner,
versionCode 10, versionName 4.3.1. Signing configuration and GitHub workflow are unchanged.
Keep the existing APK installed; an update requires the original signing certificate.
Export a separate backup before updating. Existing app storage origin and key, database,
plot designs, diary, seeds and Android automatic-backup bridge are unchanged.

## Searchable selection
Open a long dropdown (including plant, variety, seed, growing, and bed selectors).
Type a name or part of a variety. Search supports multiple words, case-insensitivity,
and accent normalization. Matching results are sorted alphabetically, with recent choices
from this app session shown first. Selecting a match updates the original form value and
runs its existing change handler. Short unrelated dropdowns stay as native controls.
The search uses the bundled data and works offline.

## Met Office
1. Register at https://datahub.metoffice.gov.uk/ and subscribe to Global Daily Spot data
   on the free plan (up to 360 calls/day at time of development).
2. Copy the API key from DataHub.
3. In the Android app, tap Weather settings (or Settings), paste the key, tap
   Save & use Met Office. The key stays in the app's private no-backup storage;
   it is not included in the source, GitHub, or garden backup. Re-enter it on another device.
4. Choose a forecast location in the header. The header shows provider and update time.
   It refreshes every 30 minutes while open, plus manual refresh. Open-Meteo remains
   available until a key is configured or if selected manually.
5. Met Office Global Daily Spot returns precipitation probabilities (not daily rainfall totals).
   The display uses available rain/precipitation likelihood, temperatures, and forecast gusts
   or wind, with frost/wind/wet-weather guidance. The official UK warning page is linked;
   the app does not fetch official warning feeds. The restored prior background weather notifications still use Open-Meteo and are labelled separately.
   Network errors show a source-labelled cache when available, not silently relabelled forecasts.

Met Office endpoint: https://data.hub.api.metoffice.gov.uk/sitespecific/v0/point/daily
with apikey header. No live key or paid subscription used during development.
Official docs: https://datahub.metoffice.gov.uk/docs/getting-started
Pricing: https://datahub.metoffice.gov.uk/pricing/site-specific

## Validation
Inline and external JavaScript syntax checked; HTML script structure and manifest checked;
forecast mapping and missing values exercised using synthetic fixtures. The Android
APK and live Met Office API were not tested here (no Android toolchain or API key).
A browser UI test was attempted but the local Chromium executable was unavailable.
After installing, test Add Seeds > variety search, save/reopen seed, change bed and
confirm your existing records are present, then connect the Met Office and refresh.
