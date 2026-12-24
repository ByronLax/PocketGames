/**
 * Centralized Ad Configuration for PocketGames (Web AdSense + Native AdMob).
 *
 * When you are ready to go live:
 * 1. For Website (AdSense / H5 Games Ads):
 *    - Uncomment the <script> tag in index.html and paste your ca-pub-... ID.
 *    - Replace pub-XXXXXXXXXXXXXXXX in public/ads.txt.
 *
 * 2. For Google Play / App Store (Capacitor + @capacitor-community/admob):
 *    - Replace the Google official Test Ad Unit IDs below with your real AdMob IDs.
 *    - Set `testMode: false` before building your release .aab / .ipa.
 *    - Replace pub-XXXXXXXXXXXXXXXX in public/app-ads.txt.
 */
export const AD_CONFIG = {
  /** Keep true during development & testing so Google serves safe test ads. */
  testMode: true,

  /** Set to true if your Play Console target audience includes children under 13. */
  tagForChildDirectedTreatment: false,

  /** Minimum time between full-screen interstitial ads across all games. */
  interstitialCooldownMs: 60_000,

  /** Web AdSense / H5 Games Ads publisher ID (also paste into index.html & public/ads.txt). */
  web: {
    publisherId: 'ca-pub-XXXXXXXXXXXXXXXX',
  },

  /**
   * Native AdMob Ad Unit IDs (pre-filled with Google's official Test IDs).
   * Replace with your real AdMob Unit IDs before Play Store / App Store release.
   */
  admob: {
    android: {
      banner: 'ca-app-pub-3940256099942544/6300978111',
      interstitial: 'ca-app-pub-3940256099942544/1033173712',
      rewarded: 'ca-app-pub-3940256099942544/5224354917',
    },
    ios: {
      banner: 'ca-app-pub-3940256099942544/2934735716',
      interstitial: 'ca-app-pub-3940256099942544/4411468910',
      rewarded: 'ca-app-pub-3940256099942544/1712485313',
    },
  },
} as const;
