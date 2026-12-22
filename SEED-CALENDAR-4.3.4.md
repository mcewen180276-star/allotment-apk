# Allotment Planner Android V4.3.4 — Automatic seed calendar

This update derives the growing calendar, weekly assistant and monthly plant jobs from the current seed inventory, My Growing list and newly added custom plants. Existing and new records work automatically: no migration, duplicate calendar records, additional service or AI key is required.

- Explicit database links and dates entered by the user take priority. Exact name/variety matches use the existing database guidance. Unlinked or placeholder seed entries use a representative crop schedule if the crop can be identified, including common aliases and plurals.
- Crop estimates are labelled; unknown or ambiguous plants and plants without a source schedule appear under "Needs dates / no dates selected." The app does not invent growing dates or silently link the packet to a different variety.
- Review the packet's growing dates in Seed inventory, or tap Dates in the calendar. Use Edit growing dates to enter specific months and Use automatic dates to reset. Custom plant dates come from their own checked months or, if blank, from an identified crop type.
- The month/day/year calendar supports seed inventory, growing list, added plants and action filters. Monthly windows are not precise day-level appointments; harvest/flowering is a potential window, not a claim that a crop has been planted.
- Preferences, inventory, manual dates, existing task checkmarks, AI and weather settings, and the native backup pipeline are retained. Existing seed and plant records are not rewritten by automatic matching.
- App identity `com.myallotment.planner` and signing settings are unchanged; Android versionCode 13, versionName 4.3.4. Upload the source ZIP contents to the existing repository and build with the existing workflow.

## Verification

The JavaScript source was syntax checked. Node fixture tests loaded every app script in order with stubbed browser/native APIs and the bundled 1,492-entry plant database. They exercised existing quick-added seed matching, exact variety matching, crop ambiguity, missing schedules, deduplication, manual override/reset, automatic backup snapshot payload, new quick entries, new custom plants, calendar rendering/filtering, weekly assistant and monthly tasks. The Android SDK/Gradle and a functional Chromium binary were unavailable in the execution environment, so a native APK build and live device UI test remain to be done.
