import {
  initAdPlacementApi,
  requestRewardedAd,
  setAdSoundMuted,
  setBannerAd,
  showInterstitialAd,
} from './ads';
import { createGameAudio } from './audio';
import { recordDailyActivity } from './dailyQuests';
import { gamepadManager, type GamepadActionHandler } from './gamepad';
import { triggerHaptic, type HapticStyle } from './haptics';
import { createNamespacedStorage } from './storage';
import type {
  AdLifecycleHandlers,
  GameEventHandler,
  GameEventMap,
  GameEventName,
  GameSdk,
  RewardedAdResult,
} from './types';

export type {
  GamepadAction,
  GamepadActionHandler,
  GamepadLayout,
  GamepadStateSnapshot,
} from './gamepad';
export type {
  AdLifecycleHandlers,
  GameAudio,
  GameEventHandler,
  GameEventMap,
  GameEventName,
  GameModule,
  GameRegistryEntry,
  GameSdk,
  GameStorage,
  RewardedAdResult,
  SfxPreset,
  ToneOptions,
} from './types';

const globalStorage = createNamespacedStorage('shell');
const MUTE_KEY = 'muted';
const BEST_SCORE_KEY = 'bestScore';

export function getGlobalMuted(): boolean {
  return globalStorage.get<boolean>(MUTE_KEY, false);
}

export function setGlobalMuted(muted: boolean): void {
  globalStorage.set<boolean>(MUTE_KEY, muted);
}

export function getBestScoreForGame(slug: string): number {
  const storage = createNamespacedStorage(slug);
  const val = storage.get<number>(BEST_SCORE_KEY, 0);
  return typeof val === 'number' && Number.isFinite(val) ? val : 0;
}

export interface CreateGameSdkOptions {
  onExit?: () => void;
  requestRewarded?: (placement: string) => Promise<RewardedAdResult>;
  showInterstitial?: (placement: string) => Promise<void>;
  setBanner?: (visible: boolean, placement?: string) => void;
}

export function createGameSdk(
  slug: string,
  options: CreateGameSdkOptions = {}
): GameSdk {
  const storage = createNamespacedStorage(slug);
  const listeners = new Map<GameEventName, Set<GameEventHandler<GameEventName>>>();
  const backHandlers = new Set<() => boolean>();
  const adLifecycleHandlers = new Set<AdLifecycleHandlers>();
  const gamepadUnsubs = new Set<() => void>();

  const handleBack = (): boolean => {
    for (const fn of Array.from(backHandlers).reverse()) {
      try {
        if (fn()) return true;
      } catch (err) {
        console.error('[PocketGames SDK] back handler error:', err);
      }
    }
    return false;
  };

  gamepadManager.init();
  gamepadManager.setBackFallback(() => {
    if (handleBack()) return true;
    options.onExit?.();
    return Boolean(options.onExit);
  });

  let muted = getGlobalMuted();
  let paused = false;

  const audio = createGameAudio(() => muted);
  initAdPlacementApi(muted);

  const notifyAdPause = (): void => {
    audio.suspend();
    for (const h of Array.from(adLifecycleHandlers)) {
      try {
        h.onPause?.();
      } catch (err) {
        console.error('[PocketGames SDK] ad onPause handler error:', err);
      }
    }
  };

  const notifyAdResume = (): void => {
    if (!muted && !paused) {
      audio.resume();
    }
    for (const h of Array.from(adLifecycleHandlers)) {
      try {
        h.onResume?.();
      } catch (err) {
        console.error('[PocketGames SDK] ad onResume handler error:', err);
      }
    }
  };

  const emit: GameSdk['emit'] = (event, ...args) => {
    const set = listeners.get(event);
    if (!set || set.size === 0) return;
    const payload = args[0] as GameEventMap[typeof event];
    for (const fn of Array.from(set)) {
      try {
        (fn as GameEventHandler<typeof event>)(payload);
      } catch (err) {
        console.error(`[PocketGames SDK] listener error for "${event}":`, err);
      }
    }
  };

  const on: GameSdk['on'] = (event, handler) => {
    let set = listeners.get(event);
    if (!set) {
      set = new Set();
      listeners.set(event, set);
    }
    const wrapped = handler as GameEventHandler<GameEventName>;
    set.add(wrapped);
    return () => {
      set?.delete(wrapped);
    };
  };

  const getBestScore = (): number => {
    const val = storage.get<number>(BEST_SCORE_KEY, 0);
    return typeof val === 'number' && Number.isFinite(val) ? val : 0;
  };

  const setBestScore = (score: number): number => {
    const clean = Math.max(0, Math.floor(score));
    const current = getBestScore();
    if (clean > current) {
      storage.set(BEST_SCORE_KEY, clean);
      return clean;
    }
    return current;
  };

  return {
    slug,
    on,
    emit,
    storage,
    audio,
    getBestScore,
    setBestScore,
    reportReady(title?: string) {
      emit('ready', { title });
    },
    reportScore(score: number, meta?: Record<string, unknown>) {
      const clean = Math.max(0, Math.floor(score));
      const bestScore = setBestScore(clean);
      recordDailyActivity(slug, clean);
      emit('score', { score: clean, bestScore, meta });
      return bestScore;
    },
    vibrate(style: HapticStyle = 'light') {
      triggerHaptic(style);
    },
    reportGameOver(score: number, reason?: string) {
      const clean = Math.max(0, Math.floor(score));
      const bestScore = setBestScore(clean);
      emit('gameOver', { score: clean, bestScore, reason });
    },
    requestRestart() {
      emit('restart');
    },
    exitToHub() {
      emit('exit');
      options.onExit?.();
    },
    onBackRequest(handler: () => boolean) {
      backHandlers.add(handler);
      return () => {
        backHandlers.delete(handler);
      };
    },
    handleBack,
    onGamepad(handler: GamepadActionHandler) {
      const unsub = gamepadManager.subscribe(handler);
      gamepadUnsubs.add(unsub);
      return () => {
        unsub();
        gamepadUnsubs.delete(unsub);
      };
    },
    getGamepadState() {
      return gamepadManager.getState();
    },
    async requestRewarded(placement: string): Promise<RewardedAdResult> {
      if (options.requestRewarded) {
        notifyAdPause();
        try {
          return await options.requestRewarded(placement);
        } catch (err) {
          console.error(`[PocketGames SDK] requestRewarded("${placement}") error:`, err);
          return 'unavailable';
        } finally {
          notifyAdResume();
        }
      }
      return requestRewardedAd(placement, {
        onPause: notifyAdPause,
        onResume: notifyAdResume,
      });
    },
    async showInterstitial(placement: string): Promise<void> {
      if (options.showInterstitial) {
        notifyAdPause();
        try {
          await options.showInterstitial(placement);
        } catch (err) {
          console.error(`[PocketGames SDK] showInterstitial("${placement}") error:`, err);
        } finally {
          notifyAdResume();
        }
        return;
      }
      return showInterstitialAd(placement, {
        onPause: notifyAdPause,
        onResume: notifyAdResume,
      });
    },
    onAdLifecycle(handlers: AdLifecycleHandlers) {
      adLifecycleHandlers.add(handlers);
      return () => {
        adLifecycleHandlers.delete(handlers);
      };
    },
    setBanner(visible: boolean, placement?: string) {
      if (options.setBanner) {
        options.setBanner(visible, placement);
        return;
      }
      setBannerAd(visible, placement);
    },
    isMuted() {
      return muted;
    },
    setMuted(nextMuted: boolean) {
      muted = Boolean(nextMuted);
      setGlobalMuted(muted);
      setAdSoundMuted(muted);
      if (muted) {
        audio.suspend();
      } else {
        audio.resume();
      }
      emit('mute', { muted });
    },
    isPaused() {
      return paused;
    },
    setPaused(nextPaused: boolean) {
      const normalized = Boolean(nextPaused);
      if (paused === normalized) return;
      paused = normalized;
      if (paused) {
        audio.suspend();
      } else if (!muted) {
        audio.resume();
      }
      emit('pause', { paused });
    },
    destroy() {
      audio.dispose();
      listeners.clear();
      backHandlers.clear();
      adLifecycleHandlers.clear();
      for (const unsub of gamepadUnsubs) unsub();
      gamepadUnsubs.clear();
      gamepadManager.setBackFallback(null);
    },
  };
}
