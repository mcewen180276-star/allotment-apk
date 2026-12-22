# Allotment Planner Android V4.3.2 – AI setup

## ChatGPT (no API key)
1. Open AI assistant, or AI scan / add seed packet in Seeds.
2. Choose ChatGPT; select seed packet, plant doctor or growing advice.
3. Enter details or use Android voice input. Optionally include garden context (seed list, growing list, beds, plot dimensions).
4. Tap Create & copy prompt, then Open ChatGPT. Paste into ChatGPT and attach any photos there manually.
5. Copy the full JSON reply back to the app, paste and tap Review pasted reply.
6. Seed packet results open the existing seed editor for checking and saving. Advice is shown as plain text.
No background AI calls or automatic record changes. ChatGPT uses your own ChatGPT account.

## Direct Gemini
1. Go to Settings > AI assistant > Gemini setup.
2. Open Get Gemini API key. Create or copy the key from Google AI Studio.
3. Paste it in the app and select Save key & find models.
4. Select an available model, then Test AI connection. A test makes a small generation request.
5. Choose an assistant action and provide notes and/or up to four photos. Press Analyse using Gemini and review the result.
Your Google project determines available models, quota and possible charges. The app does not subscribe to paid services.
The new Android bridge uses Google's official Gemini REST host and stores the key in Android app-private no-backup storage; an older locally saved Gemini key is migrated on opening the assistant when possible. The key is not included in the project or gardening JSON backup.
Direct requests send only the action, entered details, explicitly selected photos and optionally selected garden context to Gemini. ChatGPT mode requires manually copying/pasting and attaching photos in ChatGPT.

## Existing automatic backup
Settings > Automatic backup > Choose automatic backup file (Drive or device). Pick an actual backup file in the Android system file picker and grant access. After saved changes, the app queues a write after 30 seconds, also attempts a write on pause, and maintains local recovery history. Google Drive upload is managed by the selected Android file provider and can be delayed by connection or provider restrictions. Check the status and Back up now. Local backup alone does not protect against loss of the entire device.
This upgrade does not change the existing storage key, backup schema, backup bridge, recovery logic or package identity. Backup and verify before installation. The installed APK must have the matching signing certificate.

## Validation
Source versionCode 11, versionName 4.3.2. WorkManager dependency retained from V4.3.1.
Checked all JavaScript syntax, HTML script ordering, XML manifest and ZIP integrity. Node fixtures tested seed JSON import, invalid dates and records, advice import, optional context and model filtering. No Android SDK/compiler or live Gemini key available here; GitHub build, device UI and live AI connection must be tested. Background alerts still use Open-Meteo; foreground weather retains selected Met Office/Open-Meteo provider.
