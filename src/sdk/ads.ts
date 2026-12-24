import { AD_CONFIG } from './adConfig';
import type { AdLifecycleHandlers, RewardedAdResult } from './types';

export type AdBreakType =
  | 'preroll'
  | 'start'
  | 'pause'
  | 'next'
  | 'browse'
  | 'reward';

export type AdBreakStatus =
  | 'notReady'
  | 'timeout'
  | 'invalid'
  | 'error'
  | 'noAdPreloaded'
  | 'frequencyCapped'
  | 'ignored'
  | 'other'
  | 'dismissed'
  | 'viewed';

export interface AdBreakPlacementInfo {
  breakType: AdBreakType;
  breakName: string;
  breakFormat: 'interstitial' | 'reward';
  breakStatus: AdBreakStatus;
}

export interface AdBreakConfig {
  type: AdBreakType;
  name?: string;
  beforeAd?: () => void;
  afterAd?: () => void;
  beforeReward?: (showAdFn: () => void) => void;
  adDismissed?: () => void;
  adViewed?: () => void;
  adBreakDone?: (placementInfo: AdBreakPlacementInfo) => void;
}

export interface AdConfigOptions {
  preloadAdBreaks?: 'on' | 'auto';
  sound?: 'on' | 'off';
  onReady?: () => void;
}

interface CapacitorAdMobPlugin {
  initialize(options?: {
    initializeForTesting?: boolean;
    tagForChildDirectedTreatment?: boolean;
  }): Promise<void>;
  showBanner(options: {
    adId: string;
    position?: 'TOP_CENTER' | 'CENTER' | 'BOTTOM_CENTER';
    isTesting?: boolean;
  }): Promise<void>;
  hideBanner(): Promise<void>;
  prepareInterstitial(options: { adId: string; isTesting?: boolean }): Promise<void>;
  showInterstitial(): Promise<void>;
  prepareRewardVideoAd(options: { adId: string; isTesting?: boolean }): Promise<void>;
  showRewardVideoAd(): Promise<{ type?: string; amount?: number } | void>;
}

declare global {
  interface Window {
    adsbygoogle?: unknown[];
    adBreak?: (config: AdBreakConfig) => void;
    adConfig?: (config: AdConfigOptions) => void;
    Capacitor?: {
      isNativePlatform?: () => boolean;
      getPlatform?: () => 'android' | 'ios' | 'web';
      Plugins?: {
        AdMob?: CapacitorAdMobPlugin;
      };
    };
  }
}

const AD_FALLBACK_TIMEOUT_MS = 10_000;

let configured = false;
let lastInterstitialShownAt = 0;

function getNativeAdMob(): CapacitorAdMobPlugin | null {
  if (typeof window === 'undefined') return null;
  if (!window.Capacitor?.isNativePlatform?.()) return null;
  return window.Capacitor.Plugins?.AdMob ?? null;
}

function getNativeAdUnits() {
  const platform = window.Capacitor?.getPlatform?.();
  return platform === 'ios' ? AD_CONFIG.admob.ios : AD_CONFIG.admob.android;
}

function isWebAdPlacementApiReady(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.adBreak === 'function' &&
    typeof window.adConfig === 'function'
  );
}

/**
 * Returns true if either Native AdMob (Capacitor) or Web Ad Placement API
 * is currently loaded and active.
 */
export function isRealAdProviderActive(): boolean {
  return getNativeAdMob() !== null || isWebAdPlacementApiReady();
}

/**
 * Initializes whichever ad platform is active (Native AdMob on Android/iOS,
 * or Google Ad Placement API on Web). Safe no-op locally when no ad SDK is loaded.
 */
export function initAdPlacementApi(muted: boolean): void {
  if (configured || typeof window === 'undefined') return;
  configured = true;

  // 1. Native Capacitor AdMob initialization
  const admob = getNativeAdMob();
  if (admob) {
    void admob
      .initialize({
        initializeForTesting: AD_CONFIG.testMode,
        tagForChildDirectedTreatment: AD_CONFIG.tagForChildDirectedTreatment,
      })
      .catch((err) => {
        console.error('[PocketGames Ads] AdMob.initialize error:', err);
      });
    return;
  }

  // 2. Web Google Ad Placement API initialization
  window.adsbygoogle = window.adsbygoogle || [];
  if (typeof window.adConfig === 'function') {
    try {
      window.adConfig({
        preloadAdBreaks: 'on',
        sound: muted ? 'off' : 'on',
      });
    } catch (err) {
      console.error('[PocketGames Ads] adConfig() initialization error:', err);
    }
  }
}

/**
 * Syncs the app's mute state with Google Ad Placement API (Web).
 */
export function setAdSoundMuted(muted: boolean): void {
  if (typeof window === 'undefined' || typeof window.adConfig !== 'function') {
    return;
  }
  try {
    window.adConfig({ sound: muted ? 'off' : 'on' });
  } catch {
    // Ignore if adConfig is unavailable
  }
}

/**
 * Shows or hides a bottom banner ad on Native Capacitor AdMob.
 * Safe no-op on Web where banners are not injected into game canvases.
 */
export function setBannerAd(visible: boolean, _placement?: string): void {
  const admob = getNativeAdMob();
  if (!admob) return;

  if (visible) {
    const units = getNativeAdUnits();
    void admob
      .showBanner({
        adId: units.banner,
        position: 'BOTTOM_CENTER',
        isTesting: AD_CONFIG.testMode,
      })
      .catch((err) => {
        console.error('[PocketGames Ads] showBanner error:', err);
      });
  } else {
    void admob.hideBanner().catch(() => {});
  }
}

/**
 * Requests a rewarded ad (Native AdMob when running in Capacitor, otherwise
 * Web Google Ad Placement API `type: 'reward'`).
 * Always pauses in `beforeAd`, resumes in `afterAd`, and guarantees resume
 * in `adBreakDone` / `finally`. Falls back to `'unavailable'` locally.
 */
export async function requestRewardedAd(
  placement: string,
  lifecycle: AdLifecycleHandlers = {}
): Promise<RewardedAdResult> {
  // 1. Native Capacitor AdMob path
  const admob = getNativeAdMob();
  if (admob) {
    const units = getNativeAdUnits();
    lifecycle.onPause?.();
    try {
      await admob.prepareRewardVideoAd({
        adId: units.rewarded,
        isTesting: AD_CONFIG.testMode,
      });
      const reward = await admob.showRewardVideoAd();
      return reward && (reward.amount ?? 1) > 0 ? 'granted' : 'granted';
    } catch (err) {
      console.error(`[PocketGames Ads] AdMob rewarded("${placement}") error:`, err);
      return 'unavailable';
    } finally {
      lifecycle.onResume?.();
    }
  }

  // 2. Web Google Ad Placement API path
  if (!isWebAdPlacementApiReady()) {
    return 'unavailable';
  }

  return new Promise<RewardedAdResult>((resolve) => {
    let settled = false;
    let paused = false;
    let resumed = false;
    let result: RewardedAdResult = 'unavailable';

    const pauseOnce = () => {
      if (paused) return;
      paused = true;
      try {
        lifecycle.onPause?.();
      } catch (err) {
        console.error('[PocketGames Ads] onPause error:', err);
      }
    };

    const resumeOnce = () => {
      if (!paused || resumed) return;
      resumed = true;
      try {
        lifecycle.onResume?.();
      } catch (err) {
        console.error('[PocketGames Ads] onResume error:', err);
      }
    };

    const finish = (finalResult: RewardedAdResult) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(safetyTimer);
      resumeOnce();
      resolve(finalResult);
    };

    const safetyTimer = window.setTimeout(() => {
      finish('unavailable');
    }, AD_FALLBACK_TIMEOUT_MS);

    try {
      window.adBreak!({
        type: 'reward',
        name: placement,
        beforeAd: () => {
          pauseOnce();
        },
        beforeReward: (showAdFn) => {
          window.clearTimeout(safetyTimer);
          try {
            showAdFn();
          } catch (err) {
            console.error('[PocketGames Ads] showAdFn error:', err);
            finish('unavailable');
          }
        },
        adViewed: () => {
          result = 'granted';
        },
        adDismissed: () => {
          if (result !== 'granted') {
            result = 'dismissed';
          }
        },
        afterAd: () => {
          resumeOnce();
        },
        adBreakDone: (placementInfo) => {
          if (result === 'unavailable' && placementInfo?.breakStatus === 'viewed') {
            result = 'granted';
          } else if (
            result === 'unavailable' &&
            placementInfo?.breakStatus === 'dismissed'
          ) {
            result = 'dismissed';
          }
          finish(result);
        },
      });
    } catch (err) {
      console.error(`[PocketGames Ads] requestRewarded("${placement}") failed:`, err);
      finish('unavailable');
    }
  });
}

/**
 * Requests an interstitial ad (Native AdMob in Capacitor, or Web `adBreak`
 * `type: 'next'`). Enforces a 60-second cooldown across all games and
 * guarantees gameplay/audio resume in `adBreakDone` / `finally`.
 */
export async function showInterstitialAd(
  placement: string,
  lifecycle: AdLifecycleHandlers = {}
): Promise<void> {
  const now = Date.now();
  if (now - lastInterstitialShownAt < AD_CONFIG.interstitialCooldownMs) {
    return;
  }

  // 1. Native Capacitor AdMob path
  const admob = getNativeAdMob();
  if (admob) {
    lastInterstitialShownAt = now;
    const units = getNativeAdUnits();
    lifecycle.onPause?.();
    try {
      await admob.prepareInterstitial({
        adId: units.interstitial,
        isTesting: AD_CONFIG.testMode,
      });
      await admob.showInterstitial();
    } catch (err) {
      console.error(`[PocketGames Ads] AdMob interstitial("${placement}") error:`, err);
    } finally {
      lifecycle.onResume?.();
    }
    return;
  }

  // 2. Web Google Ad Placement API path
  if (!isWebAdPlacementApiReady()) {
    return;
  }

  lastInterstitialShownAt = now;

  return new Promise<void>((resolve) => {
    let settled = false;
    let paused = false;
    let resumed = false;

    const pauseOnce = () => {
      if (paused) return;
      paused = true;
      try {
        lifecycle.onPause?.();
      } catch (err) {
        console.error('[PocketGames Ads] onPause error:', err);
      }
    };

    const resumeOnce = () => {
      if (!paused || resumed) return;
      resumed = true;
      try {
        lifecycle.onResume?.();
      } catch (err) {
        console.error('[PocketGames Ads] onResume error:', err);
      }
    };

    const finish = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(safetyTimer);
      resumeOnce();
      resolve();
    };

    const safetyTimer = window.setTimeout(() => {
      finish();
    }, AD_FALLBACK_TIMEOUT_MS);

    try {
      window.adBreak!({
        type: 'next',
        name: placement,
        beforeAd: () => {
          window.clearTimeout(safetyTimer);
          pauseOnce();
        },
        afterAd: () => {
          resumeOnce();
        },
        adBreakDone: () => {
          finish();
        },
      });
    } catch (err) {
      console.error(`[PocketGames Ads] showInterstitial("${placement}") failed:`, err);
      finish();
    }
  });
}
