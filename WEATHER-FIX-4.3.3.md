# Allotment Planner Android V4.3.3
Fix for "Paste a valid API key without spaces" shown before making a network request.
The new weather setup accepts raw keys, labelled keys, JSON apiKey values, wrapped quotes,
and accidental spaces, newlines or zero-width characters. The key is masked by default and
stored in the same Android private no-backup file. Long keys up to 2048 characters are supported.
Save key & test Met Office makes a real Global Daily Spot request to the fixed Met Office
Weather DataHub host. On success the dashboard switches to Met Office. On failure it shows
the actual HTTP status when available (401 rejected key, 403 insufficient subscription access,
429 request limit, etc.). Open-Meteo remains if it was selected previously. No credentials are
printed to logs or included in garden backups. Test saved key & use Met Office retries without
requiring another paste. 
All V4.3.2 AI and automatic backup features are retained. Package identity and signing are
unchanged, versionCode 12. Existing background notifications still use Open-Meteo.
Validation: credential normalisation and mocked connection results tested, existing JS syntax,
manifest and archive validated. Live Met Office request requires user's key. No Android SDK
available here, so APK build and device tests still required.
