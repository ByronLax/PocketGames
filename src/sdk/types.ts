import type { GamepadActionHandler, GamepadStateSnapshot } from './gamepad';
import type { HapticStyle } from './haptics';

export type GameEventMap = {
  ready: { title?: string };
  score: { score: number; bestScore: number; meta?: Record<string, unknown> };
  gameOver: { score: number; bestScore: number; reason?: string };
  restart: undefined;
  mute: { muted: boolean };
  pause: { paused: boolean };
  exit: undefined;
};

export type GameEventName = keyof GameEventMap;
export type GameEventHandler<K extends GameEventName> = (
  payload: GameEventMap[K]
) => void;

export interface GameStorage {
  readonly prefix: string;
  key(name: string): string;
  get<T>(name: string, fallback: T): T;
  set<T>(name: string, value: T): void;
  remove(name: string): void;
}

export interface ToneOptions {
  frequency: number;
  endFrequency?: number;
  duration?: number;
  delay?: number;
  type?: OscillatorType;
  volume?: number;
}

export type SfxPreset =
  | 'tap'
  | 'select'
  | 'pour'
  | 'place'
  | 'clear'
  | 'combo'
  | 'win'
  | 'lose'
  | 'undo'
  | 'error';

export interface GameAudio {
  isMuted(): boolean;
  playTone(options: ToneOptions): void;
  playChord(frequencies: number[], options?: Partial<ToneOptions>): void;
  playSfx(preset: SfxPreset, intensity?: number): void;
  suspend(): void;
  resume(): void;
  dispose(): void;
}

export type RewardedAdResult = 'granted' | 'dismissed' | 'unavailable';

export interface AdLifecycleHandlers {
  onPause?: () => void;
  onResume?: () => void;
}

export interface GameSdk {
  readonly slug: string;
  on<K extends GameEventName>(
    event: K,
    handler: GameEventHandler<K>
  ): () => void;
  emit<K extends GameEventName>(
    event: K,
    ...args: GameEventMap[K] extends undefined
      ? [payload?: undefined]
      : [payload: GameEventMap[K]]
  ): void;
  readonly storage: GameStorage;
  readonly audio: GameAudio;
  getBestScore(): number;
  setBestScore(score: number): number;
  reportReady(title?: string): void;
  reportScore(score: number, meta?: Record<string, unknown>): number;
  reportGameOver(score: number, reason?: string): void;
  requestRestart(): void;
  exitToHub?: () => void;
  onBackRequest?: (handler: () => boolean) => () => void;
  handleBack?: () => boolean;
  onGamepad?: (handler: GamepadActionHandler) => () => void;
  getGamepadState?: () => GamepadStateSnapshot;
  vibrate?: (style?: HapticStyle) => void;
  requestRewarded(placement: string): Promise<RewardedAdResult>;
  showInterstitial(placement: string): Promise<void>;
  onAdLifecycle(handlers: AdLifecycleHandlers): () => void;
  setBanner?: (visible: boolean, placement?: string) => void;
  isMuted(): boolean;
  setMuted(muted: boolean): void;
  isPaused(): boolean;
  setPaused(paused: boolean): void;
  destroy(): void;
}

export interface GameModule {
  mount(container: HTMLElement, sdk: GameSdk): void;
  unmount(): void;
}

export interface GameRegistryEntry {
  slug: string;
  title: string;
  genre: string;
  description: string;
  controlsHint: string;
  accent: string;
  badgeLabel?: string;
  scoreUnit?: string;
  customChrome?: boolean;
  playStoreUrl?: string;
  load: () => Promise<GameModule>;
}
