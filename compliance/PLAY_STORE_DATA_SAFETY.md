# Google Play Console Data Safety Template — Velta Tower

> **Platform Status:** This repository is currently **Web Only** (`isAndroidOrPlayStore: false`). No `android/` folder, `AndroidManifest.xml`, Capacitor, React Native, or Flutter project is present. Use the answers below as a **ready web-to-app template** if you later wrap this app via Capacitor/TWA for Google Play.

## App Content & Policy Declarations
- **App Name:** Velta Tower
- **Privacy Policy URL:** `<PUBLIC_BASE_URL>/privacy-policy`
- **Account Creation / Account Deletion URL:** Not applicable while `hasUserAccounts: false`. If user accounts are added later, you MUST add both in-app deletion and a public `<PUBLIC_BASE_URL>/delete-account` route before submitting.
- **Ads:** No (`hasAnalyticsOrAds: false`)
- **In-App Purchases:** No (`hasPaymentsOrSubscriptions: false`)
- **Target Audience:** General audience (3D architectural viewer; collects zero personal data).

## Data Safety Form (Current Static Client-Only State)
- **Does your app collect or share any of the required user data types?**
  - **No** (assuming the `/grievance` form remains client-only or uses an external `mailto:` link).
  - *If you connect `/grievance` to a backend API later:* declare **Personal Info → Name & Email address** (collected solely for App functionality / Customer support, optional, encrypted in transit, not shared for advertising, deletable upon request).
- **Is data encrypted in transit?** Yes (HTTPS required on production hosting).
- **Can users request data deletion?** Yes via `<PUBLIC_BASE_URL>/grievance` (local browser data can also be cleared anytime by the user).

## Android Manifest Permissions (When Wrapped)
- Required: `android.permission.INTERNET` *(only if loading remote updates or web content; optional for fully bundled offline assets)*.
- **Do NOT request:** Camera, Microphone, Location, Contacts, Storage/Photos, or Advertising ID.
