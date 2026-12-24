# PocketGames Ads Activation Guide (Website & Play Store)

All in-game ad hooks (`sdk.requestRewarded`, `sdk.showInterstitial`, `sdk.setBanner`, and `sdk.onAdLifecycle`) are already wired in both **Water Sort** and **Block Blast**, with automatic audio/loop pause & resume and a 60-second interstitial cooldown.

---

## Option 1: Activate Ads on Your Website (Google AdSense / H5 Games Ads)

1. Connect your custom domain to Cloudflare Workers.
2. Get approved for **Google AdSense** (and **H5 Games Ads** for `adBreak()`).
3. Update these 3 places with your real Publisher ID (`ca-pub-XXXXXXXXXXXXXXXX`):
   - `index.html`: Uncomment the AdSense `<script>` block and paste your `ca-pub-...` ID.
   - `public/ads.txt`: Uncomment and paste your `pub-...` ID.
   - `src/sdk/adConfig.ts`: Update `web.publisherId` and set `testMode: false`.
4. Commit and push to `main` so Cloudflare deploys the updated build.

---

## Option 2: Activate Ads on Google Play / App Store (Capacitor + AdMob)

1. Create a free account at https://admob.google.com and add your app.
2. Create 3 Ad Units in AdMob (**Banner**, **Interstitial**, **Rewarded**).
3. When wrapping `dist/` with Capacitor, install `@capacitor-community/admob` and add your AdMob **App ID** to `android/app/src/main/AndroidManifest.xml`.
4. Update these 2 files:
   - `src/sdk/adConfig.ts`: Replace the Google Test Ad Unit IDs under `admob.android` / `admob.ios` with your real Ad Unit IDs, and set `testMode: false` before your production release. *(If targeting kids under 13, set `tagForChildDirectedTreatment: true`.)*
   - `public/app-ads.txt`: Uncomment and paste your `pub-...` ID.
5. Use `https://<your-domain>/privacy.html` (or `https://pocketgames.byronchakma2016.workers.dev/privacy.html`) as your Privacy Policy URL in Google Play Console / App Store Connect.
