export type Tube = number[];

export type BottleShapeId = 'classic' | 'heart' | 'flask' | 'potion' | 'crystal';

export type BgThemeId =
  | 'rainbow-sky'
  | 'candy-land'
  | 'mermaid-lagoon'
  | 'butterfly-garden'
  | 'strawberry-picnic'
  | 'cotton-candy'
  | 'peach-blossom'
  | 'sunny-meadow'
  | 'fairy-lavender'
  | 'twilight'
  | 'ocean'
  | 'sakura'
  | 'forest'
  | 'sunset';

export type ViewMode = 'home' | 'play';

export type ModalType = 'none' | 'levels' | 'themes' | 'howto' | 'settings';

export type PlayState = 'playing' | 'won' | 'deadlock';

export type LevelDifficulty = 'normal' | 'hard' | 'super-hard';

export interface LevelConfig {
  level: number;
  tubes: Tube[];
  difficulty: LevelDifficulty;
  isMystery: boolean;
  bonusCoins: number;
}

export interface TubeRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface PourAnimation {
  fromIndex: number;
  toIndex: number;
  color: number;
  count: number;
  progress: number; // 0..1
  duration: number; // ms
  sourceStartLen: number;
  targetStartLen: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  shape: 'circle' | 'star' | 'confetti';
  rotation: number;
  vRot: number;
}

export interface SplashRipple {
  tubeIndex: number;
  progress: number; // 0..1
  color: string;
}

export interface CorkAnim {
  tubeIndex: number;
  progress: number; // 0..1
}

export interface ShakeState {
  tubeIndex: number;
  timeLeft: number;
}

export interface LiquidColorDef {
  id: number;
  name: string;
  base: string;
  light: string;
  dark: string;
  symbol: string;
}

export interface BottleThemeDef {
  id: BottleShapeId;
  name: string;
  tagline: string;
  unlockLevel: number;
  coinCost: number;
}

export interface BgThemeDef {
  id: BgThemeId;
  name: string;
  tagline: string;
  unlockLevel: number;
  coinCost: number;
  topColor: string;
  midColor: string;
  bottomColor: string;
  accentGlow: string;
  particleType: 'bokeh' | 'bubbles' | 'petals' | 'fireflies' | 'dust' | 'sparkles';
  particleColor: string;
  cssGradient: string;
  bgImage?: string;
  isLight?: boolean;
  scene?: 'rainbow' | 'candy' | 'mermaid' | 'garden' | 'strawberry';
}

export interface WaterSortSettings {
  sfxEnabled: boolean;
  sfxVolume: number; // 0..1
  bgmVolume: number; // 0..1
  colorblind: boolean;
  challengeMode: boolean; // false = 4-segment standard, true = 5-segment challenge
}
