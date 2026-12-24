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

declare global {
  interface Window {
    adsbygoogle?: unknown[];
    adBreak?: (config: AdBreakConfig) => void;
    adConfig?: (config: AdConfigOptions) => void;
  }
}

const INTERSTITIAL_COOLDOWN_MS = 60_000;
const AD_FALLBACK_TIMEOUT_MS = 10_000;

let configured = false;
let lastInterstitialShownAt = 0;

function isAdPlacementApiReady(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.adBreak === 'function' &&
    typeof window.adConfig === 'function'
  );
}

/**
 * Configures the Google Ad Placement API (H5 Games Ads) once on startup.
 * Safe no-op when the AdSense script is not loaded yet (e.g., local dev).
 */
export function initAdPlacementApi(muted: boolean): void {
  if (configured || typeof window === 'undefined') return;
  configured = true;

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
 * Syncs the app's mute state with Google Ad Placement API.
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
 * Requests a rewarded ad via Google Ad Placement API (`type: 'reward'`).
 * Always pauses in `beforeAd`, resumes in `afterAd`, and guarantees resume
 * in `adBreakDone` (or on error/timeout). Falls back cleanly to `'unavailable'`
 * when `window.adBreak` is not loaded locally.
 */
export function requestRewardedAd(
  placement: string,
  lifecycle: AdLifecycleHandlers = {}
): Promise<RewardedAdResult> {
  if (!isAdPlacementApiReady()) {
    return Promise.resolve('unavailable');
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
          // Clear initial pre-load timeout once Google actually starts the rewarded flow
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
 * Requests an interstitial ad via Google Ad Placement API (`type: 'next'`).
 * Enforces a 60-second cooldown so full-screen ads cannot fire back-to-back,
 * guarantees gameplay/audio resume in `adBreakDone`, and no-ops cleanly locally.
 */
export function showInterstitialAd(
  placement: string,
  lifecycle: AdLifecycleHandlers = {}
): Promise<void> {
  const now = Date.now();
  if (now - lastInterstitialShownAt < INTERSTITIAL_COOLDOWN_MS) {
    return Promise.resolve();
  }

  if (!isAdPlacementApiReady()) {
    return Promise.resolve();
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
