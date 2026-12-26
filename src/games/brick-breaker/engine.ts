import type { GameSdk } from '../../sdk/gameSdk';
import { ClashVfxSystem } from '../../sdk/clashVfx';
import { publicAssetUrl } from '../../sdk/assetUrl';
import { BrickBreakerAudio } from './audio';
import './brick-breaker.css';

type ThemeId = 'neon-arcade' | 'candy-blocks' | 'ocean-glow';
type DifficultyId = 'chill' | 'arcade' | 'extreme';
type LoadoutId = 'classic' | 'scatter' | 'plasma';
type ViewMode = 'home' | 'play';
type ModalMode = 'none' | 'themes' | 'settings' | 'how' | 'gameover';
type BrickKind = 'normal' | 'bomb' | 'laser-h' | 'laser-v' | 'split' | 'boss';
type OrbKind = 'ball' | 'zap-h' | 'zap-v' | 'fire';

const LOADOUTS: readonly { id: LoadoutId; label: string; desc: string }[] = [
  { id: 'classic', label: '🎯 Classic', desc: 'Precision pinpoint laser stream' },
  { id: 'scatter', label: '🔱 Twin Scatter', desc: 'Wide ±3.5° alternating spread volley' },
  { id: 'plasma', label: '🔥 Plasma Core', desc: 'Every 5th ball is a 2× Fireball!' },
];

interface DiffSpec {
  id: DifficultyId;
  label: string;
  desc: string;
  startBalls: number;
  hpMult: number;
  ballSpeed: number;
  extraOrbChance: number;
}

const DIFFICULTIES: readonly DiffSpec[] = [
  { id: 'chill', label: 'Chill', desc: '7 starting balls • Explosive chains', startBalls: 7, hpMult: 0.85, ballSpeed: 620, extraOrbChance: 0.55 },
  { id: 'arcade', label: 'Arcade', desc: '5 starting balls • Bombs & Lasers', startBalls: 5, hpMult: 1.2, ballSpeed: 680, extraOrbChance: 0.42 },
  { id: 'extreme', label: 'Extreme', desc: 'Hyper plasma • Armored Boss Waves', startBalls: 4, hpMult: 1.6, ballSpeed: 760, extraOrbChance: 0.45 },
];

const WAVE_PATTERNS: readonly number[][] = [
  [1, 1, 0, 2, 0, 1, 1], // Twin Wings
  [0, 1, 1, 2, 1, 1, 0], // Crystal Pyramid
  [1, 0, 1, 1, 1, 0, 1], // Royal Arch
  [2, 1, 0, 1, 0, 1, 2], // Fortress Towers
  [1, 0, 1, 0, 1, 0, 1], // Arcade Checker
  [0, 2, 1, 0, 1, 2, 0], // Twin Pillars
  [1, 1, 1, 0, 1, 1, 1], // Bridge Gate
  [0, 1, 2, 2, 2, 1, 0], // Diamond Core
  [2, 0, 1, 2, 1, 0, 2], // Crown Wave
  [1, 2, 0, 1, 0, 2, 1], // Chevron Strike
  [1, 1, 2, 1, 2, 1, 1], // Heavy Wall
  [0, 2, 0, 3, 0, 2, 0], // Boss Gem Core
];

const COLS = 7;
const MAX_ROWS = 9;
const STORAGE_KEY = 'pocketgames.brick-breaker.v1';

interface ThemeMeta {
  id: ThemeId;
  name: string;
  bgImage: string;
  accentHex: string;
  accentRgb: string;
  swatches: string[];
}

const THEMES: ThemeMeta[] = [
  {
    id: 'neon-arcade',
    name: 'Neon Cyber Arena',
    bgImage: 'models/brick-breaker/bg_neon.jpg',
    accentHex: '#00e5ff',
    accentRgb: '0, 229, 255',
    swatches: ['#6d28d9', '#00e5ff', '#ff2ba6'],
  },
  {
    id: 'candy-blocks',
    name: 'Candy Pop Arcade',
    bgImage: 'models/brick-breaker/bg_candy.jpg',
    accentHex: '#ff2ba6',
    accentRgb: '255, 43, 166',
    swatches: ['#ff2ba6', '#ffd400', '#a33bff'],
  },
  {
    id: 'ocean-glow',
    name: 'Ocean Prism Glow',
    bgImage: 'models/brick-breaker/bg_ocean.jpg',
    accentHex: '#00f5d4',
    accentRgb: '0, 245, 212',
    swatches: ['#0077b6', '#00f5d4', '#ff2ba6'],
  },
];

interface BrickPalette {
  top: string;
  faceTop: string;
  faceBot: string;
  side: string;
  base: string;
  glow: string;
  outline: string;
}

// Ultra-vibrant Candy-Arcade jewel palettes (zero dull or washed-out colors!)
const BRICK_PALETTES: BrickPalette[] = [
  // Electric Cyan Crystal
  { top: '#b8f7ff', faceTop: '#00d8ff', faceBot: '#0066e6', side: '#0047a8', base: '#001d4a', glow: '#00e5ff', outline: '#002c70' },
  // Neon Emerald Gem
  { top: '#baffd8', faceTop: '#00e66b', faceBot: '#008c3b', side: '#00662a', base: '#002e12', glow: '#00ff7b', outline: '#00471c' },
  // Liquid Sun Gold
  { top: '#fff9b0', faceTop: '#ffd400', faceBot: '#e67300', side: '#b84f00', base: '#4d1e00', glow: '#ffea00', outline: '#7c3200' },
  // Blaze Tangerine
  { top: '#ffd8a8', faceTop: '#ff7b00', faceBot: '#d93200', side: '#a61c00', base: '#470a00', glow: '#ff8c00', outline: '#751500' },
  // Hot Ruby Magenta
  { top: '#ffc2dc', faceTop: '#ff2468', faceBot: '#b5003e', side: '#85002c', base: '#3d0014', glow: '#ff2ba6', outline: '#610020' },
  // Royal Electric Violet
  { top: '#ebd1ff', faceTop: '#b042ff', faceBot: '#5b00d9', side: '#40009e', base: '#1e004d', glow: '#c76bff', outline: '#2d0070' },
];

const SPECIAL_PALETTES: Record<Exclude<BrickKind, 'normal'>, BrickPalette> = {
  bomb: { top: '#fff0b3', faceTop: '#ff5100', faceBot: '#b8001f', side: '#800014', base: '#3d0008', glow: '#ff6d00', outline: '#52000a' },
  'laser-h': { top: '#d4fcff', faceTop: '#00f0ff', faceBot: '#0062ff', side: '#003db8', base: '#001952', glow: '#00f5ff', outline: '#00297a' },
  'laser-v': { top: '#ffd1f7', faceTop: '#ff33cc', faceBot: '#8c00ff', side: '#5e00b8', base: '#270052', glow: '#ff47d6', outline: '#430082' },
  split: { top: '#ffffff', faceTop: '#ffe100', faceBot: '#ff8c00', side: '#cc5500', base: '#592000', glow: '#fff04d', outline: '#803300' },
  boss: { top: '#ffe4a3', faceTop: '#ff1744', faceBot: '#6a00f4', side: '#4300a3', base: '#1e004a', glow: '#ffd400', outline: '#3b0070' },
};

function getBrickPalette(br: Brick): BrickPalette {
  if (br.kind !== 'normal') return SPECIAL_PALETTES[br.kind];
  // Spread colors richly across the full 6-color neon jewel spectrum right from Wave 1!
  const tier = br.hp <= 1 ? 0 : br.hp === 2 ? 1 : br.hp === 3 ? 2 : br.hp <= 5 ? 3 : br.hp <= 9 ? 4 : 5;
  return BRICK_PALETTES[(tier + br.c) % BRICK_PALETTES.length];
}

interface Brick {
  id: number;
  r: number;
  c: number;
  hp: number;
  maxHp: number;
  kind: BrickKind;
  shield?: boolean;
  hitFlash?: number;
  spawnPop?: number;
  splitHits?: number;
}

interface FallingCoin {
  x: number;
  y: number;
  vy: number;
  spin: number;
}

interface BonusOrb {
  id: number;
  r: number;
  c: number;
  kind: OrbKind;
  triggeredThisTurn?: boolean;
  pulseFlash?: number;
}

interface Ball {
  x: number;
  y: number;
  vx: number;
  vy: number;
  fire: boolean;
  trail: { x: number; y: number }[];
  lastZapOrbId?: number;
  zapCooldown?: number;
}

interface PoppingBrick {
  x: number;
  y: number;
  bw: number;
  bh: number;
  pal: BrickPalette;
  life: number;
  maxLife: number;
}

interface LaserBeam {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  width: number;
  life: number;
  maxLife: number;
}

interface FloatText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  big?: boolean;
}

interface Shard {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vRot: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  isStar?: boolean;
}

interface HitRing {
  x: number;
  y: number;
  maxR: number;
  color: string;
  life: number;
  maxLife: number;
}

interface ComboBanner {
  text: string;
  colorTop: string;
  colorBot: string;
  life: number;
  maxLife: number;
}

interface SaveData {
  bestWave: number;
  bestScore: number;
  bestByDiff: Record<DifficultyId, number>;
  difficulty: DifficultyId;
  loadout: LoadoutId;
  theme: ThemeId;
  muted: boolean;
  sfxVolume: number;
  bgmVolume: number;
}

const SVG_BACK = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>`;
const SVG_HOME = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5L12 3l9 7.5"/><path d="M5 10v10h14V10"/></svg>`;
const SVG_SETTINGS = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`;

export class BrickBreakerEngine {
  private container: HTMLElement;
  private sdk: GameSdk;
  private rootEl: HTMLDivElement;
  private audio: BrickBreakerAudio;
  private save: SaveData;

  private view: ViewMode = 'home';
  private modal: ModalMode = 'none';
  private wave = 1;
  private score = 0;
  private ballCount = 6;
  private pendingExtraBalls = 0;
  private nextEntityId = 1;
  private launchX = 160;
  private nextLaunchX: number | null = null;
  private aimAngle = -Math.PI / 2;
  private aiming = false;
  private firing = false;
  private volleyElapsed = 0;
  private toSpawn = 0;
  private spawnTimer = 0;
  private turretKick = 0;
  private muzzleFlash = 0;
  private waveSlide = 0;

  // Fever / Overdrive & Active Powers!
  private fever = 0; // 0..100
  private overdriveActive = false;
  private fireVolleyArmed = false;
  private freeClear = 1;
  private freeFire = 1;

  private bricks: Brick[] = [];
  private orbs: BonusOrb[] = [];
  private balls: Ball[] = [];
  private coins: FallingCoin[] = [];
  private poppingBricks: PoppingBrick[] = [];
  private lasers: LaserBeam[] = [];
  private shards: Shard[] = [];
  private rings: HitRing[] = [];
  private popups: FloatText[] = [];
  private clashVfx = new ClashVfxSystem();
  private banner: ComboBanner | null = null;
  private flashAlpha = 0;
  private flashColor = '#ffffff';
  private runStartBest = 0;
  private shake = 0;
  private combo = 0;
  private hitPitch = 0;
  private volleyShotIdx = 0;
  private catcherX = 160;
  private draggingCatcher = false;

  // Offscreen ball sprites & aim raycast cache (zero per-frame gradient bloat!)
  private ballSpriteNormal: HTMLCanvasElement | null = null;
  private ballSpriteFire: HTMLCanvasElement | null = null;
  private aimCacheKey = '';
  private aimCachePath: Path2D | null = null;
  private aimCacheEnd = { x: 160, y: 100 };
  private boardVersion = 0;

  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private waveEl: HTMLElement | null = null;
  private scoreEl: HTMLElement | null = null;
  private ballsEl: HTMLElement | null = null;
  private feverFillEl: HTMLElement | null = null;
  private feverLblEl: HTMLElement | null = null;
  private speedBadgeEl: HTMLElement | null = null;
  private resizeObs: ResizeObserver | null = null;
  private w = 320;
  private h = 420;
  private cellW = 44;
  private cellH = 34;
  private maxRows = MAX_ROWS;
  private animTime = 0;

  private rafId: number | null = null;
  private lastTs = 0;
  private paused = false;
  private destroyed = false;
  private unsubAd: (() => void) | null = null;
  private unsubBack: (() => void) | null = null;
  private unsubGamepad: (() => void) | null = null;

  constructor(container: HTMLElement, sdk: GameSdk) {
    this.container = container;
    this.sdk = sdk;
    this.save = this.loadSave();
    this.audio = new BrickBreakerAudio(this.save.muted, this.save.sfxVolume, this.save.bgmVolume, this.save.theme);

    this.rootEl = document.createElement('div');
    this.rootEl.className = 'br-root';
    this.applyThemeVars();
    this.container.appendChild(this.rootEl);
    this.rootEl.addEventListener('pointerdown', this.onUnlock, { passive: true });

    this.unsubAd = this.sdk.onAdLifecycle({
      onPause: () => {
        this.paused = true;
        this.audio.suspend();
      },
      onResume: () => {
        this.paused = false;
        this.lastTs = performance.now();
        this.audio.resume();
      },
    });
    this.unsubBack =
      this.sdk.onBackRequest?.(() => {
        if (this.modal !== 'none') {
          this.modal = 'none';
          this.renderModal();
          return true;
        }
        if (this.view === 'play') {
          this.stopLoop();
          this.view = 'home';
          this.render();
          return true;
        }
        return false;
      }) ?? null;
    this.unsubGamepad =
      this.sdk.onGamepad?.((act) => {
        if (this.view !== 'play' || this.modal !== 'none') return false;
        this.audio.unlock();
        if (act === 'left') {
          this.aimAngle = Math.max(-Math.PI + 0.18, this.aimAngle - 0.12);
          return true;
        }
        if (act === 'right') {
          this.aimAngle = Math.min(-0.18, this.aimAngle + 0.12);
          return true;
        }
        if (act === 'confirm') {
          if (!this.firing) this.launchVolley();
          else this.recallBalls();
          return true;
        }
        return false;
      }) ?? null;

    this.render();
  }

  private onUnlock = (): void => this.audio.unlock();

  private getThemeMeta(): ThemeMeta {
    return THEMES.find((t) => t.id === this.save.theme) ?? THEMES[0];
  }

  private applyThemeVars(): void {
    const t = this.getThemeMeta();
    this.rootEl.dataset.theme = t.id;
    this.rootEl.style.setProperty('--br-bg-img', `url("${publicAssetUrl(t.bgImage)}")`);
  }

  private getDiff(): DiffSpec {
    return DIFFICULTIES.find((d) => d.id === this.save.difficulty) ?? DIFFICULTIES[1];
  }

  private loadSave(): SaveData {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const p = JSON.parse(raw) as Partial<SaveData>;
        const best = typeof p.bestWave === 'number' ? p.bestWave : 0;
        const bestScore = typeof p.bestScore === 'number' ? p.bestScore : 0;
        const diff: DifficultyId =
          p.difficulty === 'chill' || p.difficulty === 'arcade' || p.difficulty === 'extreme'
            ? p.difficulty
            : 'arcade';
        const loadout: LoadoutId =
          p.loadout === 'classic' || p.loadout === 'scatter' || p.loadout === 'plasma'
            ? p.loadout
            : 'classic';
        const bestByDiff: Record<DifficultyId, number> = {
          chill: p.bestByDiff?.chill ?? 0,
          arcade: p.bestByDiff?.arcade ?? best,
          extreme: p.bestByDiff?.extreme ?? 0,
        };
        return {
          bestWave: Math.max(best, bestByDiff.chill, bestByDiff.arcade, bestByDiff.extreme),
          bestScore,
          bestByDiff,
          difficulty: diff,
          loadout,
          theme: p.theme && THEMES.some((t) => t.id === p.theme) ? p.theme : 'neon-arcade',
          muted: Boolean(p.muted),
          sfxVolume: typeof p.sfxVolume === 'number' ? p.sfxVolume : 0.85,
          bgmVolume: typeof p.bgmVolume === 'number' ? p.bgmVolume : 0.4,
        };
      }
    } catch {
      // ignore
    }
    return {
      bestWave: 0,
      bestScore: 0,
      bestByDiff: { chill: 0, arcade: 0, extreme: 0 },
      difficulty: 'arcade',
      loadout: 'classic',
      theme: 'neon-arcade',
      muted: false,
      sfxVolume: 0.85,
      bgmVolume: 0.4,
    };
  }

  private persist(): void {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.save));
    } catch {
      // ignore
    }
  }

  private startGame(): void {
    const diff = this.getDiff();
    this.view = 'play';
    this.modal = 'none';
    this.wave = 1;
    this.score = 0;
    this.ballCount = diff.startBalls;
    this.pendingExtraBalls = 0;
    this.firing = false;
    this.volleyElapsed = 0;
    this.toSpawn = 0;
    this.turretKick = 0;
    this.muzzleFlash = 0;
    this.waveSlide = 0;
    this.fever = 0;
    this.overdriveActive = false;
    this.fireVolleyArmed = false;
    this.bricks = [];
    this.orbs = [];
    this.balls = [];
    this.coins = [];
    this.poppingBricks = [];
    this.lasers = [];
    this.shards = [];
    this.rings = [];
    this.popups = [];
    this.clashVfx.clear();
    this.banner = null;
    this.flashAlpha = 0;
    this.freeClear = diff.id === 'chill' ? 2 : 1;
    this.freeFire = diff.id === 'chill' ? 2 : 1;
    this.runStartBest = this.save.bestByDiff[diff.id] ?? 0;
    this.shake = 0;
    this.combo = 0;
    this.volleyShotIdx = 0;
    this.draggingCatcher = false;
    this.aimAngle = -Math.PI / 2;
    this.boardVersion++;

    // Seed TWO exciting opening rows on Wave 1 (with Bomb + Laser + Zapper Orb right away!)
    this.spawnWaveRow(false, true);
    this.spawnWaveRow(false, false);

    this.render();
    this.launchX = this.w / 2;
    this.catcherX = this.w / 2;
    this.startLoop();
  }

  private triggerBanner(text: string, colorTop: string, colorBot: string): void {
    this.banner = { text, colorTop, colorBot, life: 0, maxLife: 1.05 };
  }

  private addFever(amount: number): void {
    if (this.overdriveActive) return;
    this.fever = Math.min(100, this.fever + amount);
    if (this.fever >= 100) {
      this.overdriveActive = true;
      this.fireVolleyArmed = true;
      for (const b of this.balls) b.fire = true;
      this.flashAlpha = 0.42;
      this.flashColor = '#ffd400';
      this.shake = Math.max(this.shake, 9);
      this.audio.overdrive();
      this.triggerBanner('OVERDRIVE 2×!', '#ffffff', '#ff5100');
      this.sdk.vibrate?.('heavy');
    }
    this.syncHud();
  }

  private spawnWaveRow(animateSlide = true, isOpeningPreRow = false): void {
    const diff = this.getDiff();
    for (const b of this.bricks) b.r += 1;
    // Remove single-turn triggered zap/fire orbs before descending remaining +1 orbs
    this.orbs = this.orbs.filter((o) => !o.triggeredThisTurn);
    for (const o of this.orbs) o.r += 1;
    this.orbs = this.orbs.filter((o) => o.r < this.maxRows);
    if (animateSlide) this.waveSlide = 1;

    const effWave = isOpeningPreRow ? 1 : this.wave;
    const baseHp = Math.max(2, Math.round((effWave + Math.floor(effWave * 0.6) + 1) * diff.hpMult));
    const patIdx = isOpeningPreRow ? 1 : (this.wave - 1) % WAVE_PATTERNS.length;
    const pat = WAVE_PATTERNS[patIdx];
    const isBossWave = !isOpeningPreRow && this.wave >= 4 && this.wave % 4 === 0;

    const openCols = pat.map((v, idx) => (v === 0 ? idx : -1)).filter((i) => i >= 0);
    const brickCols = pat.map((v, idx) => (v > 0 ? idx : -1)).filter((i) => i >= 0);

    // Choose special brick slot(s) every wave so every turn has explosive tactical targets!
    const specialCol = brickCols.length > 0 ? brickCols[(effWave * 2 + (isOpeningPreRow ? 1 : 0)) % brickCols.length] : -1;
    const specialKind: BrickKind = isOpeningPreRow
      ? 'bomb'
      : isBossWave
        ? 'boss'
        : (['laser-h', 'bomb', 'split', 'laser-v'] as BrickKind[])[(this.wave - 1) % 4];

    // Pick orb slots: guaranteed +1 orb + frequent interactive Zapper/Fire orb!
    const ballOrbCol = openCols.length > 0 ? openCols[(effWave * 3) % openCols.length] : (effWave * 2) % COLS;
    let powerOrbCol = -1;
    let powerOrbKind: OrbKind = 'zap-h';
    if (openCols.length > 1 && (isOpeningPreRow || effWave <= 2 || Math.random() < diff.extraOrbChance + 0.25)) {
      powerOrbCol = openCols[(effWave * 3 + 1) % openCols.length];
      powerOrbKind = isOpeningPreRow
        ? 'zap-h'
        : (['fire', 'zap-v', 'zap-h'] as OrbKind[])[(this.wave - 1) % 3];
    }

    for (let c = 0; c < COLS; c++) {
      if (c === ballOrbCol) {
        this.orbs.push({ id: this.nextEntityId++, r: 0, c, kind: 'ball' });
      } else if (c === powerOrbCol) {
        this.orbs.push({ id: this.nextEntityId++, r: 0, c, kind: powerOrbKind });
      } else if (pat[c] > 0) {
        const isSpecial = c === specialCol;
        const kind: BrickKind = isSpecial ? specialKind : 'normal';
        const mult = kind === 'boss' ? 2.6 : pat[c] === 3 ? 2.1 : pat[c] === 2 ? 1.55 : 1;
        const bHp = Math.max(1, Math.round(baseHp * mult));
        // Armored Metallic Shield Bricks starting Wave 2 (cracks on hit 1, drops Gold Coin on shatter!)
        const shielded = !isOpeningPreRow && this.wave >= 2 && kind === 'normal' && pat[c] >= 2 && (c + this.wave) % 2 === 0;
        this.bricks.push({
          id: this.nextEntityId++,
          r: 0,
          c,
          hp: bHp,
          maxHp: bHp,
          kind,
          shield: shielded,
          spawnPop: 1,
          splitHits: 0,
        });
      }
    }
    this.boardVersion++;

    if (!isOpeningPreRow) {
      if (this.wave > (this.save.bestByDiff[diff.id] ?? 0)) {
        this.save.bestByDiff[diff.id] = this.wave;
      }
      if (this.wave > this.save.bestWave) {
        this.save.bestWave = this.wave;
      }
      if (this.score > this.save.bestScore) {
        this.save.bestScore = this.score;
      }
      this.persist();
      this.sdk.reportScore(this.save.bestWave);

      if (this.bricks.some((b) => b.r >= this.maxRows)) {
        this.audio.gameOver();
        this.modal = 'gameover';
        this.renderModal();
        void this.sdk.showInterstitial('brick_breaker_game_over');
      }
    }
  }

  private launchVolley(): void {
    if (this.firing || this.modal !== 'none') return;
    this.firing = true;
    this.volleyElapsed = 0;
    this.volleyShotIdx = 0;
    this.catcherX = this.launchX;
    this.syncDockState();
    this.toSpawn = this.ballCount;
    this.spawnTimer = 0;
    this.nextLaunchX = null;
    this.hitPitch = 0;
    this.combo = 0;
    this.audio.launch(this.fireVolleyArmed || this.overdriveActive);
  }

  private recallBalls(): void {
    if (!this.firing) return;
    this.toSpawn = 0;
    this.balls = [];
    this.finishTurn();
  }

  private finishTurn(): void {
    this.firing = false;
    this.volleyElapsed = 0;
    this.ballCount += this.pendingExtraBalls;
    this.pendingExtraBalls = 0;
    if (this.nextLaunchX !== null) this.launchX = this.nextLaunchX;
    this.catcherX = this.launchX;
    this.draggingCatcher = false;

    // Reset single-turn overdrive / fire boost after volley completes
    if (this.overdriveActive) {
      this.overdriveActive = false;
      this.fever = 0;
    }
    this.fireVolleyArmed = false;

    // Perfect Board Clear Bonus!!
    if (this.bricks.length === 0) {
      this.score += 1000 * this.wave;
      this.ballCount += 1;
      this.audio.boardClear();
      this.flashAlpha = 0.45;
      this.flashColor = '#00f5d4';
      this.triggerBanner('PERFECT CLEAR!', '#ffffff', '#00e66b');
      this.popups.push({ x: this.w / 2, y: this.h * 0.34, text: `+${1000 * this.wave} • +1 BALL!`, color: '#fde047', life: 1.3, big: true });
    } else {
      this.audio.waveAdvance();
    }

    this.wave += 1;
    this.spawnWaveRow(true, false);
    this.syncHud();
    this.syncDockState();
  }

  private syncHud(): void {
    if (this.waveEl) this.waveEl.textContent = String(this.wave);
    if (this.scoreEl) this.scoreEl.textContent = this.score.toLocaleString();
    if (this.ballsEl) this.ballsEl.textContent = `×${this.ballCount}`;
    if (this.feverFillEl) {
      this.feverFillEl.style.width = `${this.overdriveActive ? 100 : Math.round(this.fever)}%`;
      this.feverFillEl.classList.toggle('is-overdrive', this.overdriveActive || this.fireVolleyArmed);
    }
    if (this.feverLblEl) {
      this.feverLblEl.textContent = this.overdriveActive
        ? '🔥 OVERDRIVE 2× DMG!'
        : this.fireVolleyArmed
          ? '🔥 NOVA FIRE ARMED!'
          : `⚡ FEVER ${Math.round(this.fever)}%`;
    }
    if (this.speedBadgeEl) {
      const fast = this.firing && this.volleyElapsed > 4.2;
      this.speedBadgeEl.hidden = !fast;
    }
  }

  private syncDockState(): void {
    const recallBtn = this.rootEl.querySelector<HTMLButtonElement>('[data-ref="recall"]');
    if (recallBtn) {
      recallBtn.disabled = !this.firing;
      recallBtn.style.opacity = this.firing ? '1' : '0.48';
    }
    const fireBadge = this.rootEl.querySelector<HTMLElement>('[data-ref="fire"] .br-badge');
    if (fireBadge) {
      fireBadge.textContent = this.fireVolleyArmed ? 'ON' : this.freeFire > 0 ? 'FREE' : 'AD';
      fireBadge.className = `br-badge ${this.fireVolleyArmed || this.freeFire > 0 ? 'is-free' : 'is-ad'}`;
    }
    const clrBadge = this.rootEl.querySelector<HTMLElement>('[data-ref="clr"] .br-badge');
    if (clrBadge) {
      clrBadge.textContent = this.freeClear > 0 ? 'FREE' : 'AD';
      clrBadge.className = `br-badge ${this.freeClear > 0 ? 'is-free' : 'is-ad'}`;
    }
  }

  private brickRect(br: Brick): { x: number; y: number; w: number; h: number; cx: number; cy: number } {
    const x = br.c * this.cellW + 3;
    const y = br.r * this.cellH + 10;
    const w = this.cellW - 6;
    const h = this.cellH - 6;
    return { x, y, w, h, cx: x + w / 2, cy: y + h / 2 };
  }

  private spawnBrickShatter(br: Brick, count: number): void {
    const pal = getBrickPalette(br);
    const rc = this.brickRect(br);
    this.poppingBricks.push({ x: rc.cx, y: rc.cy, bw: rc.w, bh: rc.h, pal, life: 0, maxLife: 0.22 });
    this.rings.push({ x: rc.cx, y: rc.cy, maxR: this.cellW * 1.2, color: pal.glow, life: 0, maxLife: 0.36 });
    this.rings.push({ x: rc.cx, y: rc.cy, maxR: this.cellW * 0.68, color: '#ffffff', life: 0, maxLife: 0.22 });
    this.clashVfx.spawnBlast(
      rc.cx,
      rc.cy,
      br.kind === 'boss' ? this.cellW * 1.65 : br.kind === 'bomb' ? this.cellW * 1.45 : this.cellW * 0.72,
      pal.faceTop,
      br.kind === 'laser-h' || br.kind === 'laser-v' ? 'crystal' : br.kind === 'boss' ? 'elixir' : 'fire',
    );
    this.shake = Math.min(12, this.shake + (count >= 18 ? 4.5 : 2.2));
    for (let k = 0; k < count; k++) {
      const a = (Math.PI * 2 * k) / count + (Math.random() - 0.5) * 0.45;
      const spd = 95 + Math.random() * 225;
      this.shards.push({
        x: rc.cx + (Math.random() - 0.5) * 14,
        y: rc.cy + (Math.random() - 0.5) * 10,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 55,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 16,
        size: 4.5 + Math.random() * 5.2,
        color: k % 4 === 0 ? '#ffffff' : k % 3 === 0 ? pal.top : k % 2 === 0 ? pal.faceTop : pal.glow,
        life: 0,
        maxLife: 0.48 + Math.random() * 0.22,
        isStar: k % 3 === 0,
      });
    }
  }

  /**
   * Central damage pipeline supporting Bomb 3×3 chain reactions, Laser row/col blasts, Splitter cloning & Boss jackpots!
   */
  private damageBrick(br: Brick, dmg: number, depth = 0, piercing = false): void {
    if (br.hp <= 0) return;
    const rc = this.brickRect(br);
    // Armored Shield absorbs 1 normal hit and shatters with metallic sparks (Fireballs & blasts pierce straight through!)
    if (br.shield && !piercing && depth === 0) {
      br.shield = false;
      br.hitFlash = 1;
      this.audio.wallBounce();
      this.rings.push({ x: rc.cx, y: rc.cy, maxR: this.cellW * 0.9, color: '#cbd5e1', life: 0, maxLife: 0.28 });
      this.popups.push({ x: rc.cx, y: rc.cy - 8, text: '🛡️ CRACKED!', color: '#e2e8f0', life: 0.72 });
      this.clashVfx.spawnHit(rc.cx, rc.cy, '#cbd5e1', 0.9);
      return;
    }
    const hadShield = br.shield;
    br.shield = false;
    br.hp -= dmg;
    br.hitFlash = 1;
    this.score += dmg * 10 * (this.overdriveActive ? 2 : 1);
    this.addFever(dmg * 1.45);

    // Splitter Prism spawns bonus golden fireball mid-volley every 2 hits!
    if (br.kind === 'split' && this.balls.length < 75) {
      br.splitHits = (br.splitHits ?? 0) + 1;
      if (br.splitHits % 2 === 1 || br.hp <= 0) {
        const ang = -Math.PI * (0.25 + Math.random() * 0.5);
        const spd = this.getDiff().ballSpeed;
        this.balls.push({
          x: rc.cx,
          y: rc.cy,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          fire: true,
          trail: [],
        });
        this.audio.splitPrism();
        this.rings.push({ x: rc.cx, y: rc.cy, maxR: this.cellW * 1.1, color: '#ffe100', life: 0, maxLife: 0.34 });
        this.popups.push({ x: rc.cx, y: rc.cy - 8, text: 'SPLIT!', color: '#ffe100', life: 0.8 });
      }
    }

    if (br.hp > 0) {
      this.clashVfx.spawnHit(rc.cx, rc.cy, getBrickPalette(br).glow, 0.75);
      return;
    }

    // Remove dead brick first to prevent infinite recursion during chain blasts
    const idx = this.bricks.indexOf(br);
    if (idx >= 0) {
      this.bricks.splice(idx, 1);
      this.boardVersion++;
    }

    // Drop a catchable spinning Gold Coin from special or armored bricks!
    if (br.kind !== 'normal' || hadShield || Math.random() < 0.14) {
      this.coins.push({ x: rc.cx, y: rc.cy, vy: 115 + Math.random() * 45, spin: Math.random() * 6 });
    }

    this.score += br.kind === 'boss' ? 500 : br.kind !== 'normal' ? 150 : 50;
    this.spawnBrickShatter(br, br.kind === 'boss' || br.kind === 'bomb' ? 24 : 15);
    this.sdk.vibrate?.(br.kind !== 'normal' ? 'heavy' : 'light');

    if (depth > 4) return;

    if (br.kind === 'bomb') {
      // 3x3 NUCLEAR SHOCKWAVE CHAIN DETONATION!
      this.audio.bombExplosion();
      this.flashAlpha = Math.max(this.flashAlpha, 0.45);
      this.flashColor = '#ff9500';
      this.shake = 13;
      this.rings.push({ x: rc.cx, y: rc.cy, maxR: this.cellW * 2.5, color: '#ff5100', life: 0, maxLife: 0.46 });
      this.rings.push({ x: rc.cx, y: rc.cy, maxR: this.cellW * 1.7, color: '#ffd400', life: 0, maxLife: 0.34 });
      this.triggerBanner('BOOM!', '#ffffff', '#ff3d00');
      const blastDmg = Math.max(4, Math.ceil(this.wave * 1.5));
      const targets = this.bricks.filter((o) => Math.abs(o.r - br.r) <= 1 && Math.abs(o.c - br.c) <= 1);
      for (const t of targets) this.damageBrick(t, blastDmg, depth + 1);
    } else if (br.kind === 'laser-h') {
      this.fireRowLaser(br.r, rc.cy, '#00f5ff', Math.max(3, Math.ceil(this.wave * 1.2)), depth + 1);
      this.triggerBanner('LASER BLAST!', '#ffffff', '#00b4ff');
    } else if (br.kind === 'laser-v') {
      this.fireColLaser(br.c, rc.cx, '#ff47d6', Math.max(3, Math.ceil(this.wave * 1.2)), depth + 1);
      this.triggerBanner('PLASMA BEAM!', '#ffffff', '#ff2ba6');
    } else if (br.kind === 'boss') {
      this.audio.bombExplosion();
      this.pendingExtraBalls += 2;
      this.flashAlpha = 0.5;
      this.flashColor = '#ffd400';
      this.shake = 14;
      this.rings.push({ x: rc.cx, y: rc.cy, maxR: this.cellW * 3.0, color: '#ffd400', life: 0, maxLife: 0.52 });
      this.triggerBanner('BOSS CRUSHED!', '#fff9b0', '#ff2468');
      this.popups.push({ x: rc.cx, y: rc.cy, text: '+2 BALLS!', color: '#00ff7b', life: 1.15, big: true });
    } else {
      this.audio.shatter(br.maxHp >= 6);
    }
  }

  private fireRowLaser(row: number, cy: number, color: string, dmg: number, depth = 0): void {
    this.audio.laserBeam();
    this.shake = Math.max(this.shake, 7);
    this.flashAlpha = Math.max(this.flashAlpha, 0.22);
    this.flashColor = color;
    this.lasers.push({ x1: 0, y1: cy, x2: this.w, y2: cy, color, width: this.cellH * 0.72, life: 0, maxLife: 0.32 });
    const targets = this.bricks.filter((b) => b.r === row);
    for (const t of targets) this.damageBrick(t, dmg, depth);
  }

  private fireColLaser(col: number, cx: number, color: string, dmg: number, depth = 0): void {
    this.audio.laserBeam();
    this.shake = Math.max(this.shake, 7);
    this.flashAlpha = Math.max(this.flashAlpha, 0.22);
    this.flashColor = color;
    this.lasers.push({ x1: cx, y1: 0, x2: cx, y2: this.h - 24, color, width: this.cellW * 0.62, life: 0, maxLife: 0.32 });
    const targets = this.bricks.filter((b) => b.c === col);
    for (const t of targets) this.damageBrick(t, dmg, depth);
  }

  private async activateNovaFire(): Promise<void> {
    if (this.fireVolleyArmed || this.overdriveActive) return;
    if (this.freeFire <= 0) {
      const res = await this.sdk.requestRewarded('brick_breaker_nova_fire');
      if (res === 'dismissed') return;
    } else {
      this.freeFire -= 1;
    }
    this.fireVolleyArmed = true;
    for (const b of this.balls) b.fire = true;
    this.audio.overdrive();
    this.flashAlpha = 0.36;
    this.flashColor = '#ff7b00';
    this.shake = 8;
    this.triggerBanner('NOVA FIRE 2×!', '#fff9b0', '#ff3d00');
    this.sdk.vibrate?.('heavy');
    this.syncHud();
    this.syncDockState();
  }

  private async clearBottomRow(): Promise<void> {
    if (this.bricks.length === 0) return;
    if (this.freeClear <= 0) {
      const res = await this.sdk.requestRewarded('brick_breaker_clear_row');
      if (res === 'dismissed') return;
    } else {
      this.freeClear -= 1;
    }
    const maxR = Math.max(...this.bricks.map((b) => b.r));
    const cy = (maxR + 0.5) * this.cellH + 10;
    this.lasers.push({ x1: 0, y1: cy, x2: this.w, y2: cy, color: '#ff5100', width: this.cellH * 1.05, life: 0, maxLife: 0.42 });
    const targets = this.bricks.filter((b) => b.r === maxR);
    for (const br of targets) {
      const idx = this.bricks.indexOf(br);
      if (idx >= 0) this.bricks.splice(idx, 1);
      this.spawnBrickShatter(br, 16);
      this.score += 100;
    }
    this.shake = 12;
    this.flashAlpha = 0.4;
    this.flashColor = '#ff6d00';
    this.audio.rowClear();
    this.triggerBanner('ORBITAL SWEEP!', '#ffffff', '#ff5100');
    this.sdk.vibrate?.('heavy');
    this.modal = 'none';
    this.renderModal();
    this.syncHud();
    this.syncDockState();
  }

  private render(): void {
    this.stopLoop();
    this.resizeObs?.disconnect();
    this.resizeObs = null;
    this.rootEl.innerHTML = '';
    this.applyThemeVars();

    if (this.view === 'home') {
      const home = document.createElement('div');
      home.className = 'br-home';
      const best = this.save.bestByDiff[this.getDiff().id] ?? 0;
      const bestAll = this.save.bestWave;
      const pct = Math.min(100, Math.round((bestAll / 50) * 100));
      const heroSrc = publicAssetUrl('models/brick-breaker/hero.png');
      home.innerHTML = `
        <div class="br-top">
          <button class="br-hub-btn" data-act="hub">${SVG_BACK}<span>PocketGames</span></button>
          <div class="br-record-chip">🏆 Best Wave <strong>${bestAll}</strong></div>
          <button class="br-icon-btn" data-act="settings" aria-label="Settings">${SVG_SETTINGS}</button>
        </div>
        <div class="br-hero">
          <div class="br-hero-stage">
            <div class="br-hero-glow"></div>
            <img class="br-hero-img" src="${heroSrc}" alt="Brick Breaker 3D" draggable="false" />
            <span class="br-edition-badge">HYPER EDITION</span>
          </div>
          <h1 class="br-title">Brick Breaker</h1>
          <p class="br-sub">Trigger Bomb chains, Plasma Lasers, Fireballs &amp; Overdrive Fever!</p>
          <div class="br-home-progress">
            <div class="br-home-progress-top"><span>⚡ ${this.getDiff().label} Best: Wave <strong>${best}</strong></span><span>${pct}% to Wave 50</span></div>
            <div class="br-progress-track"><div class="br-progress-fill" style="width:${pct}%"></div></div>
          </div>
          <div class="br-diff-bar" role="group" aria-label="Difficulty">
            ${DIFFICULTIES.map((d) => `<button class="br-diff-pill is-${d.id} ${d.id === this.save.difficulty ? 'is-active' : ''}" data-diff="${d.id}"><strong>${d.label}</strong><span>Wave ${this.save.bestByDiff[d.id] ?? 0}</span></button>`).join('')}
          </div>
          <div class="br-diff-bar" role="group" aria-label="Turret Loadout" style="margin-top:4px;">
            ${LOADOUTS.map((l) => `<button class="br-diff-pill ${l.id === this.save.loadout ? 'is-active' : ''}" data-loadout="${l.id}"><strong>${l.label}</strong><span>${l.id === 'classic' ? 'Pinpoint' : l.id === 'scatter' ? 'Wide' : 'Fire 5th'}</span></button>`).join('')}
          </div>
          <div class="br-diff-desc">${this.getDiff().desc} • ${(LOADOUTS.find((l) => l.id === this.save.loadout) ?? LOADOUTS[0]).desc}</div>
        </div>
        <div class="br-actions">
          <button class="br-play-cta" data-act="play"><span>▶</span><span>PLAY ${this.getDiff().label.toUpperCase()}</span></button>
          <div class="br-home-grid">
            <button class="br-sec-btn" data-act="themes"><span class="br-sec-ic">🎨</span><span>Themes</span></button>
            <button class="br-sec-btn" data-act="settings"><span class="br-sec-ic">🔊</span><span>Sound</span></button>
            <button class="br-sec-btn" data-act="how"><span class="br-sec-ic">❓</span><span>How to Play</span></button>
          </div>
        </div>
      `;
      home.addEventListener('click', (e) => {
        const diffBtn = (e.target as HTMLElement).closest<HTMLElement>('[data-diff]');
        if (diffBtn?.dataset.diff) {
          this.audio.unlock();
          this.audio.click();
          this.save.difficulty = diffBtn.dataset.diff as DifficultyId;
          this.persist();
          this.render();
          return;
        }
        const loBtn = (e.target as HTMLElement).closest<HTMLElement>('[data-loadout]');
        if (loBtn?.dataset.loadout) {
          this.audio.unlock();
          this.audio.click();
          this.save.loadout = loBtn.dataset.loadout as LoadoutId;
          this.persist();
          this.render();
          return;
        }
        const act = (e.target as HTMLElement).closest<HTMLElement>('[data-act]')?.dataset.act;
        if (!act) return;
        this.audio.unlock();
        this.audio.click();
        if (act === 'hub') this.sdk.exitToHub?.();
        else if (act === 'play') this.startGame();
        else if (act === 'themes' || act === 'settings' || act === 'how') {
          this.modal = act;
          this.renderModal();
        }
      });
      this.rootEl.appendChild(home);
    } else {
      const play = document.createElement('div');
      play.className = 'br-play';
      play.innerHTML = `
        <div class="br-top">
          <button class="br-icon-btn" data-act="home" aria-label="Home">${SVG_HOME}</button>
          <div class="br-hud-mid">
            <div class="br-stat is-wave"><span class="br-stat-lbl">Wave</span><span class="br-stat-val" data-ref="wave">${this.wave}</span></div>
            <div class="br-stat is-score"><span class="br-stat-lbl">Score</span><span class="br-stat-val" data-ref="score">${this.score.toLocaleString()}</span></div>
            <div class="br-stat is-balls"><span class="br-stat-lbl">Balls</span><span class="br-stat-val" data-ref="balls">×${this.ballCount}</span></div>
          </div>
          <div class="br-top-right">
            <button class="br-icon-btn" data-act="themes" aria-label="Themes" title="Themes">🎨</button>
            <button class="br-icon-btn" data-act="restart" aria-label="Restart" title="Restart">↻</button>
            <button class="br-icon-btn" data-act="settings" aria-label="Settings">${SVG_SETTINGS}</button>
          </div>
        </div>
        <div class="br-fever-bar">
          <span class="br-fever-lbl" data-ref="fever-lbl">⚡ FEVER 0%</span>
          <div class="br-fever-track"><div class="br-fever-fill" data-ref="fever-fill" style="width:0%"></div></div>
          <span class="br-speed-pill" data-ref="speed" hidden>⏩ 2×</span>
        </div>
        <div class="br-stage"><canvas class="br-canvas" data-ref="canvas"></canvas></div>
        <div class="br-dock">
          <button class="br-dock-btn is-recall" data-act="recall" data-ref="recall" disabled style="opacity:0.48;"><span>⚡</span><span>Recall</span></button>
          <button class="br-dock-btn is-fire" data-act="fire" data-ref="fire"><span>🔥</span><span>Nova Fire</span><span class="br-badge ${this.freeFire > 0 ? 'is-free' : 'is-ad'}">${this.freeFire > 0 ? 'FREE' : 'AD'}</span></button>
          <button class="br-dock-btn is-clear" data-act="clear" data-ref="clr"><span>💥</span><span>Laser Sweep</span><span class="br-badge ${this.freeClear > 0 ? 'is-free' : 'is-ad'}">${this.freeClear > 0 ? 'FREE' : 'AD'}</span></button>
        </div>
      `;
      this.rootEl.appendChild(play);
      this.canvas = play.querySelector<HTMLCanvasElement>('[data-ref="canvas"]');
      this.ctx = this.canvas?.getContext('2d') ?? null;
      this.waveEl = play.querySelector('[data-ref="wave"]');
      this.scoreEl = play.querySelector('[data-ref="score"]');
      this.ballsEl = play.querySelector('[data-ref="balls"]');
      this.feverFillEl = play.querySelector('[data-ref="fever-fill"]');
      this.feverLblEl = play.querySelector('[data-ref="fever-lbl"]');
      this.speedBadgeEl = play.querySelector('[data-ref="speed"]');

      play.addEventListener('click', (e) => {
        const act = (e.target as HTMLElement).closest<HTMLElement>('[data-act]')?.dataset.act;
        if (!act) return;
        this.audio.unlock();
        if (act === 'home') {
          this.audio.click();
          this.stopLoop();
          this.view = 'home';
          this.render();
        } else if (act === 'themes') {
          this.audio.click();
          this.modal = 'themes';
          this.renderModal();
        } else if (act === 'settings') {
          this.audio.click();
          this.modal = 'settings';
          this.renderModal();
        } else if (act === 'recall') this.recallBalls();
        else if (act === 'fire') void this.activateNovaFire();
        else if (act === 'clear') void this.clearBottomRow();
        else if (act === 'restart') {
          this.audio.click();
          this.startGame();
        }
      });

      if (this.canvas) {
        this.canvas.addEventListener('pointerdown', (e) => {
          if (this.modal !== 'none') return;
          this.audio.unlock();
          if (this.firing) {
            this.draggingCatcher = true;
            const rect = this.canvas!.getBoundingClientRect();
            this.catcherX = Math.max(28, Math.min(this.w - 28, e.clientX - rect.left));
            return;
          }
          this.aiming = true;
          this.updateAim(e);
        });
        this.canvas.addEventListener('pointermove', (e) => {
          if (this.aiming) {
            this.updateAim(e);
          } else if (this.firing && this.draggingCatcher && this.canvas) {
            const rect = this.canvas.getBoundingClientRect();
            this.catcherX = Math.max(28, Math.min(this.w - 28, e.clientX - rect.left));
          }
        });
        this.canvas.addEventListener('pointerup', (e) => {
          if (this.draggingCatcher) {
            this.draggingCatcher = false;
            return;
          }
          if (!this.aiming) return;
          this.aiming = false;
          this.updateAim(e);
          this.launchVolley();
        });
        this.canvas.addEventListener('pointercancel', () => {
          this.aiming = false;
          this.draggingCatcher = false;
        });
        const stage = this.canvas.parentElement;
        if (stage) {
          this.resizeObs = new ResizeObserver(() =>
            window.requestAnimationFrame(() => {
              if (!this.destroyed) this.resize();
            }),
          );
          this.resizeObs.observe(stage);
        }
        this.resize();
      }
      this.syncHud();
      this.syncDockState();
    }
    this.renderModal();
  }

  private renderModal(): void {
    this.rootEl.querySelector('.br-modal-backdrop')?.remove();
    if (this.modal === 'none') return;
    const bg = document.createElement('div');
    bg.className = 'br-modal-backdrop';
    bg.setAttribute('role', 'dialog');
    bg.setAttribute('aria-modal', 'true');
    const card = document.createElement('div');
    card.className = 'br-modal';

    if (this.modal === 'themes') {
      card.innerHTML = `
        <div class="br-modal-head"><h2 class="br-modal-title">Themes</h2><button class="br-close" data-close="1">✕</button></div>
        ${THEMES.map((t) => `<button class="br-theme-opt${this.save.theme === t.id ? ' active' : ''}" style="display:flex;align-items:center;justify-content:space-between;padding:12px 14px;width:100%;font-weight:900;" data-tid="${t.id}"><span>${t.name}</span><span style="display:inline-flex;gap:5px;">${t.swatches.map((s) => `<span style="width:16px;height:16px;border-radius:50%;background:${s};box-shadow:0 2px 4px rgba(0,0,0,0.25);"></span>`).join('')}</span></button>`).join('')}
      `;
      card.addEventListener('click', (e) => {
        const tid = (e.target as HTMLElement).closest<HTMLElement>('[data-tid]')?.dataset.tid as ThemeId | undefined;
        if (!tid) return;
        this.save.theme = tid;
        this.applyThemeVars();
        this.audio.setTheme(tid);
        this.persist();
        this.renderModal();
      });
    } else if (this.modal === 'settings') {
      card.innerHTML = `
        <div class="br-modal-head"><h2 class="br-modal-title">Sound &amp; Settings</h2><button class="br-close" data-close="1">✕</button></div>
        <label style="font-weight:800;font-size:0.86rem;">Background Music<input style="width:100%;" type="range" min="0" max="100" value="${Math.round(this.save.bgmVolume * 100)}" data-s="bgm"/></label>
        <label style="font-weight:800;font-size:0.86rem;">Sound Effects<input style="width:100%;" type="range" min="0" max="100" value="${Math.round(this.save.sfxVolume * 100)}" data-s="sfx"/></label>
        <button class="br-btn-sec" data-act="mute">${this.save.muted ? 'Unmute All' : 'Mute All'}</button>
        <button class="br-btn-sec" data-act="themes">Switch Theme</button>
      `;
      card.addEventListener('input', (e) => {
        const inp = e.target as HTMLInputElement;
        if (inp.dataset.s === 'bgm') {
          this.save.bgmVolume = Number(inp.value) / 100;
          this.audio.setBgmVolume(this.save.bgmVolume);
          this.persist();
        } else if (inp.dataset.s === 'sfx') {
          this.save.sfxVolume = Number(inp.value) / 100;
          this.audio.setSfxVolume(this.save.sfxVolume);
          this.persist();
        }
      });
      card.addEventListener('click', (e) => {
        const act = (e.target as HTMLElement).closest<HTMLElement>('[data-act]')?.dataset.act;
        if (act === 'mute') {
          this.save.muted = !this.save.muted;
          this.audio.setMuted(this.save.muted);
          this.persist();
          this.renderModal();
        } else if (act === 'themes') {
          this.modal = 'themes';
          this.renderModal();
        }
      });
    } else if (this.modal === 'how') {
      card.innerHTML = `
        <div class="br-modal-head"><h2 class="br-modal-title">How to Play</h2><button class="br-close" data-close="1">✕</button></div>
        <ul style="margin:0;padding-left:18px;display:flex;flex-direction:column;gap:6px;font-weight:700;font-size:0.86rem;line-height:1.4;">
          <li>Drag to aim the laser sight &amp; release to fire plasma orbs!</li>
          <li><strong>🛡️ Armored Bricks</strong> crack on hit 1 (Fireballs pierce!) and drop spinning <strong>🪙 Gold Coins</strong> — slide the cannon during a volley to catch them for <strong>+150 Score &amp; +14% Fever!</strong></li>
          <li>Choose your <strong>Turret Loadout</strong> (Classic, Twin Scatter, or Plasma Core) on Home!</li>
          <li><strong>💣 Bomb Bricks</strong> detonate 3×3 chains &amp; fill the <strong>Fever Bar</strong> for <strong>OVERDRIVE 2× DMG!</strong></li>
        </ul>
        <button class="br-btn-primary" data-close="1">Let's Blast!</button>
      `;
    } else if (this.modal === 'gameover') {
      const diffId = this.getDiff().id;
      const bestNow = this.save.bestByDiff[diffId] ?? this.wave;
      const isRecord = this.wave > this.runStartBest && this.wave > 1;
      const rank =
        this.wave >= 35 ? 'MYTHIC' : this.wave >= 20 ? 'LEGEND' : this.wave >= 10 ? 'CRUSHER' : this.wave >= 5 ? 'BREAKER' : 'ROOKIE';
      const pct = Math.min(100, Math.round((this.wave / 50) * 100));
      card.classList.add('br-modal-end');
      card.innerHTML = `
        <div class="br-end-header">
          <div class="br-end-badge">${isRecord ? '🏆 NEW RECORD!' : `🎖️ ${rank}`}</div>
          <h2 class="br-end-title">Wave ${this.wave} Reached!</h2>
          <div class="br-end-sub">Score: ${this.score.toLocaleString()} • ${this.getDiff().label}</div>
        </div>
        <div class="br-end-body">
          <div class="br-stat-row">
            <div class="br-stat-tile is-wave"><span>Wave</span><strong>${this.wave}</strong></div>
            <div class="br-stat-tile is-best"><span>Best</span><strong>${bestNow}</strong></div>
            <div class="br-stat-tile is-balls"><span>Balls</span><strong>×${this.ballCount}</strong></div>
          </div>
          <div class="br-progress-track"><div class="br-progress-fill" style="width:${pct}%"></div></div>
          <div class="br-end-actions">
            <button class="br-btn-primary" data-act="revive">💥 Clear Bottom 2 Rows (AD)</button>
            <div class="br-end-subrow">
              <button class="br-btn-sec is-retry" data-act="retry">↺ Play Again</button>
              <button class="br-btn-sec" data-act="home">🏠 Home</button>
            </div>
          </div>
        </div>
      `;
      card.addEventListener('click', (e) => {
        const act = (e.target as HTMLElement).closest<HTMLElement>('[data-act]')?.dataset.act;
        if (act === 'revive') {
          void this.sdk.requestRewarded('brick_breaker_revive').then((res) => {
            if (res !== 'dismissed') {
              this.bricks = this.bricks.filter((b) => b.r < this.maxRows - 2);
              this.shake = 12;
              this.audio.revive();
              this.modal = 'none';
              this.renderModal();
            }
          });
        } else if (act === 'retry') {
          this.audio.click();
          this.startGame();
        } else if (act === 'home') {
          this.audio.click();
          this.modal = 'none';
          this.stopLoop();
          this.view = 'home';
          this.render();
        }
      });
    }

    bg.addEventListener('click', (e) => {
      if ((e.target === bg && this.modal !== 'gameover') || (e.target as HTMLElement).closest('[data-close]')) {
        this.modal = 'none';
        this.renderModal();
      }
    });
    bg.appendChild(card);
    this.rootEl.appendChild(bg);
  }

  private resize(): void {
    if (!this.canvas || !this.canvas.parentElement) return;
    const rect = this.canvas.parentElement.getBoundingClientRect();
    this.w = Math.max(240, Math.floor(rect.width));
    this.h = Math.max(300, Math.floor(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.floor(this.w * dpr);
    this.canvas.height = Math.floor(this.h * dpr);
    this.ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.cellW = this.w / COLS;
    this.cellH = Math.max(30, Math.min(Math.round(this.cellW * 0.74), (this.h - 68) / (MAX_ROWS + 1)));
    this.maxRows = Math.max(MAX_ROWS, Math.min(13, Math.floor((this.h - 70) / this.cellH)));
    this.launchX = Math.max(26, Math.min(this.w - 26, this.launchX));
    this.catcherX = Math.max(28, Math.min(this.w - 28, this.catcherX));
    this.aimCacheKey = '';
    this.bakeBallSprites(dpr);
  }

  private bakeBallSprites(dpr: number): void {
    const makeSprite = (fire: boolean): HTMLCanvasElement => {
      const r = fire ? 7.6 : 6.8;
      const radOut = Math.ceil(r * (fire ? 2.5 : 2.1));
      const dim = radOut * 2;
      const c = document.createElement('canvas');
      c.width = Math.ceil(dim * dpr);
      c.height = Math.ceil(dim * dpr);
      const bctx = c.getContext('2d');
      if (bctx) {
        bctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const cx = radOut;
        const cy = radOut;
        const aura = bctx.createRadialGradient(cx, cy, r * 0.25, cx, cy, r * (fire ? 2.4 : 2.0));
        if (fire) {
          aura.addColorStop(0, 'rgba(255, 230, 80, 0.92)');
          aura.addColorStop(0.5, 'rgba(255, 81, 0, 0.55)');
          aura.addColorStop(1, 'rgba(255, 36, 66, 0)');
        } else {
          aura.addColorStop(0, 'rgba(150, 240, 255, 0.85)');
          aura.addColorStop(1, 'rgba(0, 229, 255, 0)');
        }
        bctx.fillStyle = aura;
        bctx.beginPath();
        bctx.arc(cx, cy, r * (fire ? 2.4 : 2.0), 0, Math.PI * 2);
        bctx.fill();

        const sphere = bctx.createRadialGradient(cx - r * 0.35, cy - r * 0.35, r * 0.1, cx, cy, r);
        if (fire) {
          sphere.addColorStop(0, '#ffffff');
          sphere.addColorStop(0.35, '#fff04d');
          sphere.addColorStop(0.75, '#ff6d00');
          sphere.addColorStop(1, '#b8001f');
        } else {
          sphere.addColorStop(0, '#ffffff');
          sphere.addColorStop(0.42, '#b8f7ff');
          sphere.addColorStop(0.82, '#00b4ff');
          sphere.addColorStop(1, '#0049cc');
        }
        bctx.fillStyle = sphere;
        bctx.beginPath();
        bctx.arc(cx, cy, r, 0, Math.PI * 2);
        bctx.fill();

        bctx.fillStyle = '#ffffff';
        bctx.beginPath();
        bctx.arc(cx - r * 0.3, cy - r * 0.32, r * 0.28, 0, Math.PI * 2);
        bctx.fill();
      }
      return c;
    };
    this.ballSpriteNormal = makeSprite(false);
    this.ballSpriteFire = makeSprite(true);
  }

  private updateAim(e: PointerEvent): void {
    if (!this.canvas) return;
    const rect = this.canvas.getBoundingClientRect();
    const dx = e.clientX - rect.left - this.launchX;
    const dy = e.clientY - rect.top - (this.h - 24);
    this.aimAngle = Math.max(-Math.PI + 0.16, Math.min(-0.16, Math.atan2(dy, dx)));
  }

  private startLoop(): void {
    this.stopLoop();
    this.lastTs = performance.now();
    const tick = (now: number) => {
      if (this.destroyed) return;
      const dt = Math.min(0.03, Math.max(0.001, (now - this.lastTs) / 1000));
      this.lastTs = now;
      if (!this.paused && this.modal === 'none') {
        this.update(dt);
        this.draw();
      }
      this.rafId = window.requestAnimationFrame(tick);
    };
    this.rafId = window.requestAnimationFrame(tick);
  }

  private stopLoop(): void {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private update(dt: number): void {
    this.animTime += dt;
    if (this.turretKick > 0) this.turretKick = Math.max(0, this.turretKick - dt * 11);
    if (this.muzzleFlash > 0) this.muzzleFlash = Math.max(0, this.muzzleFlash - dt * 12);
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 32);
    if (this.flashAlpha > 0) this.flashAlpha = Math.max(0, this.flashAlpha - dt * 2.2);
    if (this.waveSlide > 0) this.waveSlide = Math.max(0, this.waveSlide - dt * 5.2);
    if (this.banner) {
      this.banner.life += dt;
      if (this.banner.life >= this.banner.maxLife) this.banner = null;
    }

    for (const br of this.bricks) {
      if (br.hitFlash && br.hitFlash > 0) br.hitFlash = Math.max(0, br.hitFlash - dt * 7.5);
      if (br.spawnPop && br.spawnPop > 0) br.spawnPop = Math.max(0, br.spawnPop - dt * 5);
    }
    for (const o of this.orbs) {
      if (o.pulseFlash && o.pulseFlash > 0) o.pulseFlash = Math.max(0, o.pulseFlash - dt * 5);
    }

    const gp = this.sdk.getGamepadState?.();
    if (gp?.connected && Math.abs(gp.stickX) > 0.16 && this.modal === 'none') {
      if (!this.firing) {
        this.aimAngle = Math.max(-Math.PI + 0.16, Math.min(-0.16, this.aimAngle + gp.stickX * 2.2 * dt));
      } else {
        this.catcherX = Math.max(28, Math.min(this.w - 28, this.catcherX + gp.stickX * 320 * dt));
      }
    }

    // Update falling Gold Coins (slide cannon during volley to catch for +150 Score & +14% Fever!)
    const turretY = this.h - 24;
    for (let i = this.coins.length - 1; i >= 0; i--) {
      const cn = this.coins[i];
      cn.y += cn.vy * dt;
      cn.vy = Math.min(260, cn.vy + 140 * dt);
      cn.spin += dt * 8.5;
      const catchX = this.firing ? this.catcherX : this.launchX;
      if (Math.abs(cn.y - turretY) < 22 && Math.abs(cn.x - catchX) < 38) {
        this.coins.splice(i, 1);
        this.score += 150;
        this.addFever(14);
        this.audio.orb();
        this.rings.push({ x: cn.x, y: turretY - 6, maxR: 26, color: '#ffd400', life: 0, maxLife: 0.28 });
        this.popups.push({ x: cn.x, y: turretY - 18, text: '🪙 +150!', color: '#fde047', life: 0.85 });
        this.syncHud();
        continue;
      }
      if (cn.y > this.h + 18) this.coins.splice(i, 1);
    }

    if (this.firing) {
      this.volleyElapsed += dt;
      // Smooth auto 2x speed-up if volley takes > 4.2s so gameplay ALWAYS stays brisk and snappy!
      const speedMult = this.volleyElapsed > 4.2 ? 1.85 : 1.0;
      if (this.speedBadgeEl) this.speedBadgeEl.hidden = speedMult <= 1;

      if (this.toSpawn > 0) {
        this.spawnTimer -= dt;
        if (this.spawnTimer <= 0) {
          this.spawnTimer = 0.055;
          this.toSpawn -= 1;
          this.volleyShotIdx += 1;
          this.turretKick = 1;
          this.muzzleFlash = 1;
          const isPlasmaFire = this.save.loadout === 'plasma' && this.volleyShotIdx % 5 === 0;
          const isFire = this.fireVolleyArmed || this.overdriveActive || isPlasmaFire;
          if (this.toSpawn % 2 === 0) this.audio.launch(isFire);
          const spd = this.getDiff().ballSpeed;
          const spread =
            this.save.loadout === 'scatter'
              ? (this.volleyShotIdx % 2 === 0 ? 0.062 : -0.062)
              : 0;
          const fireAng = Math.max(-Math.PI + 0.14, Math.min(-0.14, this.aimAngle + spread));
          this.balls.push({
            x: this.launchX + Math.cos(fireAng) * 16,
            y: this.h - 24 + Math.sin(fireAng) * 16,
            vx: Math.cos(fireAng) * spd,
            vy: Math.sin(fireAng) * spd,
            fire: isFire,
            trail: [],
          });
        }
      }

      const r = 7;
      const substeps = speedMult > 1 ? 3 : 2;
      const sdt = (dt * speedMult) / substeps;
      for (let s = 0; s < substeps; s++) {
        for (let i = this.balls.length - 1; i >= 0; i--) {
          const b = this.balls[i];
          if (b.zapCooldown && b.zapCooldown > 0) b.zapCooldown -= sdt;
          if (s === 0) {
            b.trail.push({ x: b.x, y: b.y });
            if (b.trail.length > 10) b.trail.shift();
          }
          b.x += b.vx * sdt;
          b.y += b.vy * sdt;

          if (b.x < r) {
            b.x = r;
            b.vx = Math.abs(b.vx);
            this.rings.push({ x: 2, y: b.y, maxR: 18, color: b.fire ? '#ffd400' : '#00f5ff', life: 0, maxLife: 0.2 });
            this.audio.wallBounce();
          }
          if (b.x > this.w - r) {
            b.x = this.w - r;
            b.vx = -Math.abs(b.vx);
            this.rings.push({ x: this.w - 2, y: b.y, maxR: 18, color: b.fire ? '#ffd400' : '#00f5ff', life: 0, maxLife: 0.2 });
            this.audio.wallBounce();
          }
          if (b.y < r) {
            b.y = r;
            b.vy = Math.abs(b.vy);
            this.rings.push({ x: b.x, y: 2, maxR: 18, color: b.fire ? '#ffd400' : '#00f5ff', life: 0, maxLife: 0.2 });
            this.audio.wallBounce();
          }

          // Interactive Mid-Volley Power-Up Orbs!
          for (let oi = this.orbs.length - 1; oi >= 0; oi--) {
            const o = this.orbs[oi];
            const ox = (o.c + 0.5) * this.cellW;
            const oy = (o.r + 0.5) * this.cellH + 10;
            if (Math.hypot(b.x - ox, b.y - oy) < 18) {
              if (o.kind === 'ball') {
                this.orbs.splice(oi, 1);
                this.pendingExtraBalls += 1;
                this.rings.push({ x: ox, y: oy, maxR: 30, color: '#00ff7b', life: 0, maxLife: 0.32 });
                this.popups.push({ x: ox, y: oy, text: '+1 BALL', color: '#00ff7b', life: 0.9 });
                this.audio.orb();
              } else if (o.kind === 'fire') {
                o.triggeredThisTurn = true;
                o.pulseFlash = 1;
                if (!b.fire) {
                  b.fire = true;
                  this.rings.push({ x: ox, y: oy, maxR: 32, color: '#ff7b00', life: 0, maxLife: 0.3 });
                  this.popups.push({ x: ox, y: oy, text: '🔥 FIREBALL!', color: '#ffd400', life: 0.85 });
                  this.audio.overdrive();
                }
              } else if ((o.kind === 'zap-h' || o.kind === 'zap-v') && (b.lastZapOrbId !== o.id || (b.zapCooldown ?? 0) <= 0)) {
                b.lastZapOrbId = o.id;
                b.zapCooldown = 0.22;
                o.triggeredThisTurn = true;
                o.pulseFlash = 1;
                if (o.kind === 'zap-h') {
                  this.fireRowLaser(o.r, oy, '#00f5ff', b.fire ? 2 : 1, 0);
                } else {
                  this.fireColLaser(o.c, ox, '#ff47d6', b.fire ? 2 : 1, 0);
                }
              }
            }
          }

          // Brick collisions (inlined AABB bounds — zero per-iteration brickRect allocations!)
          const cw = this.cellW;
          const ch = this.cellH;
          const bwIn = cw - 6;
          const bhIn = ch - 6;
          for (let bi = this.bricks.length - 1; bi >= 0; bi--) {
            const br = this.bricks[bi];
            const rx = br.c * cw + 3;
            const ry = br.r * ch + 10;
            const cx = b.x < rx ? rx : b.x > rx + bwIn ? rx + bwIn : b.x;
            const cy = b.y < ry ? ry : b.y > ry + bhIn ? ry + bhIn : b.y;
            const dx = b.x - cx;
            const dy = b.y - cy;
            if (dx * dx + dy * dy <= r * r) {
              if (Math.abs(dx) > Math.abs(dy)) b.vx = -b.vx;
              else b.vy = -b.vy;
              // Prevent pure horizontal traps
              if (Math.abs(b.vy) < 42) b.vy = b.vy >= 0 ? 48 : -48;

              const dmg = b.fire || this.overdriveActive ? 2 : 1;
              this.hitPitch = (this.hitPitch + 1) % 10;
              this.combo += 1;
              if (br.hp > dmg && !br.shield) this.audio.ricochet(this.hitPitch, b.fire);

              // Bright spark splash on impact
              for (let sp = 0; sp < (b.fire ? 4 : 2); sp++) {
                this.shards.push({
                  x: cx,
                  y: cy,
                  vx: (Math.random() - 0.5) * 165,
                  vy: -45 - Math.random() * 90,
                  rot: Math.random() * 6,
                  vRot: 12,
                  size: b.fire ? 4.2 : 3.2,
                  color: b.fire ? '#ffd400' : '#ffffff',
                  life: 0,
                  maxLife: 0.24,
                  isStar: b.fire,
                });
              }

              this.damageBrick(br, dmg, 0, b.fire || this.overdriveActive);
              this.syncHud();

              if (this.combo > 0 && this.combo % 15 === 0) {
                this.triggerBanner(`COMBO ×${this.combo}!`, '#fff9b0', '#ff2ba6');
              }
              break;
            }
          }

          if (b.y > this.h - 10) {
            if (this.nextLaunchX === null) {
              this.nextLaunchX = Math.max(26, Math.min(this.w - 26, b.x));
            }
            this.balls.splice(i, 1);
          }
        }
      }

      if (this.toSpawn === 0 && this.balls.length === 0) {
        this.finishTurn();
      }
    }

    for (let i = this.poppingBricks.length - 1; i >= 0; i--) {
      this.poppingBricks[i].life += dt;
      if (this.poppingBricks[i].life >= this.poppingBricks[i].maxLife) this.poppingBricks.splice(i, 1);
    }
    for (let i = this.lasers.length - 1; i >= 0; i--) {
      this.lasers[i].life += dt;
      if (this.lasers[i].life >= this.lasers[i].maxLife) this.lasers.splice(i, 1);
    }
    for (let i = this.shards.length - 1; i >= 0; i--) {
      const sh = this.shards[i];
      sh.life += dt;
      sh.vy += 440 * dt;
      sh.x += sh.vx * dt;
      sh.y += sh.vy * dt;
      sh.rot += sh.vRot * dt;
      if (sh.life >= sh.maxLife) this.shards.splice(i, 1);
    }
    for (let i = this.rings.length - 1; i >= 0; i--) {
      this.rings[i].life += dt;
      if (this.rings[i].life >= this.rings[i].maxLife) this.rings.splice(i, 1);
    }
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const p = this.popups[i];
      p.life -= dt;
      p.y -= 42 * dt;
      if (p.life <= 0) this.popups.splice(i, 1);
    }
    this.clashVfx.update(dt);
  }

  private traceBrickShape(
    ctx: CanvasRenderingContext2D,
    shape: 'chamfer' | 'hex' | 'pillow' | 'diamond' | 'vault',
    x: number,
    y: number,
    w: number,
    h: number,
  ): void {
    ctx.beginPath();
    if (shape === 'hex') {
      // Sleek 6-sided horizontal crystal prism with diamond prows
      const prow = Math.min(w * 0.18, h * 0.34);
      ctx.moveTo(x + prow, y);
      ctx.lineTo(x + w - prow, y);
      ctx.lineTo(x + w, y + h * 0.5);
      ctx.lineTo(x + w - prow, y + h);
      ctx.lineTo(x + prow, y + h);
      ctx.lineTo(x, y + h * 0.5);
      ctx.closePath();
    } else if (shape === 'diamond') {
      // Faceted 3D cut-diamond crystal (for Split Prism bricks!)
      const cx = x + w * 0.5;
      const cy = y + h * 0.5;
      const topW = w * 0.28;
      ctx.moveTo(cx - topW, y - 1.5);
      ctx.lineTo(cx + topW, y - 1.5);
      ctx.lineTo(x + w + 1, cy);
      ctx.lineTo(cx + topW, y + h + 1.5);
      ctx.lineTo(cx - topW, y + h + 1.5);
      ctx.lineTo(x - 1, cy);
      ctx.closePath();
    } else if (shape === 'chamfer' || shape === 'vault') {
      // 8-sided chamfered emerald-cut jewel ingot / heavy octagonal vault
      const cut = shape === 'vault' ? Math.min(w, h) * 0.28 : Math.min(w, h) * 0.24;
      ctx.moveTo(x + cut, y);
      ctx.lineTo(x + w - cut, y);
      ctx.lineTo(x + w, y + cut);
      ctx.lineTo(x + w, y + h - cut);
      ctx.lineTo(x + w - cut, y + h);
      ctx.lineTo(x + cut, y + h);
      ctx.lineTo(x, y + h - cut);
      ctx.lineTo(x, y + cut);
      ctx.closePath();
    } else {
      // Sculpted pillowed 3D arcade jewel block
      ctx.roundRect(x, y, w, h, Math.min(9, h * 0.32));
    }
  }

  private draw3DCrystalBrick(ctx: CanvasRenderingContext2D, br: Brick, slideOffsetPx: number): void {
    const pal = getBrickPalette(br);
    const flash = br.hitFlash ?? 0;
    const pop = br.spawnPop ?? 0;
    const jolt = flash > 0 ? Math.sin(flash * Math.PI * 3) * 2.8 : 0;
    const specialPulse = br.kind !== 'normal' ? 1 + Math.sin(this.animTime * 7.2 + br.id) * 0.032 : 1;
    const scale = (1 + Math.sin(flash * Math.PI) * 0.11) * (1 - pop * 0.35) * specialPulse;

    const rawX = br.c * this.cellW + 2.5 + jolt;
    const rawY = br.r * this.cellH + 9 - (br.r > 0 ? slideOffsetPx : slideOffsetPx * 0.6);
    const bw = this.cellW - 5;
    const bh = this.cellH - 8;
    const depth = br.kind === 'boss' ? 7.5 : 6.2;

    // Distinct 3D geometry silhouettes by brick kind + crisp geometric variety for normal bricks!
    const shape: 'chamfer' | 'hex' | 'pillow' | 'diamond' | 'vault' =
      br.kind === 'split'
        ? 'diamond'
        : br.kind === 'bomb' || br.kind === 'boss'
          ? 'vault'
          : br.kind === 'laser-h' || br.kind === 'laser-v'
            ? 'chamfer'
            : (['chamfer', 'pillow', 'hex'] as const)[(br.id + br.c) % 3];

    ctx.save();
    ctx.translate(rawX + bw / 2, rawY + bh / 2);
    ctx.scale(scale, scale);
    const x = -bw / 2;
    const y = -bh / 2 - 1.5;

    // 0. Protruding 3D metallic emitter nozzles for Laser-H / Laser-V bricks
    if (br.kind === 'laser-h') {
      const glowPulse = 0.65 + 0.35 * Math.sin(this.animTime * 11 + br.id);
      for (const dir of [-1, 1]) {
        const nx = dir < 0 ? x - 3.5 : x + bw - 2;
        ctx.fillStyle = '#001d4a';
        ctx.beginPath();
        ctx.roundRect(nx, -4.5 + depth * 0.55, 5.5, 9, 2);
        ctx.fill();
        ctx.fillStyle = '#d4fcff';
        ctx.strokeStyle = '#003db8';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(nx, -5, 5.5, 9, 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = `rgba(0, 245, 255, ${glowPulse})`;
        ctx.beginPath();
        ctx.arc(dir < 0 ? nx + 1.2 : nx + 4.3, -0.5, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (br.kind === 'laser-v') {
      const glowPulse = 0.65 + 0.35 * Math.sin(this.animTime * 11 + br.id);
      for (const dir of [-1, 1]) {
        const ny = dir < 0 ? y - 3.5 : y + bh + depth - 3.5;
        ctx.fillStyle = '#ffd1f7';
        ctx.strokeStyle = '#5e00b8';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(-6, ny, 12, 5, 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = `rgba(255, 71, 214, ${glowPulse})`;
        ctx.beginPath();
        ctx.arc(0, ny + 2.5, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 1. Fast grounded neon contact glow & deep 3D cast drop shadow (ZERO per-brick ctx.shadowBlur!)
    if (br.kind !== 'normal') {
      ctx.fillStyle = `${pal.glow}38`;
      this.traceBrickShape(ctx, shape, x - 2.5, y - 1, bw + 5, bh + depth + 4);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(4, 2, 18, 0.56)';
    this.traceBrickShape(ctx, shape, x + 1, y + depth + 3, bw, bh);
    ctx.fill();

    // 2. TRUE 3D EXTRUDED BOTTOM & SIDE DEPTH WALL (flat rich shade — zero gradient allocation!)
    ctx.fillStyle = pal.side;
    this.traceBrickShape(ctx, shape, x, y + depth, bw, bh);
    ctx.fill();
    this.traceBrickShape(ctx, shape, x, y + depth * 0.5, bw, bh);
    ctx.fill();
    // Crisp dark base contour + glossy specular bevel line along lower extrusion wall
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 1.5;
    this.traceBrickShape(ctx, shape, x, y + depth, bw, bh);
    ctx.stroke();

    // Specular edge reflection along front-left chamfer wall
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(x + bw * 0.16, y + bh + 0.5);
    ctx.lineTo(x + bw * 0.16, y + bh + depth - 1);
    ctx.moveTo(x + bw * 0.84, y + bh + 0.5);
    ctx.lineTo(x + bw * 0.84, y + bh + depth - 1);
    ctx.stroke();

    // 3. RAISED 3D TOP BEVEL DECK (saturated jewel outer rim!)
    const outerGrad = ctx.createLinearGradient(x, y, x + bw * 0.25, y + bh);
    outerGrad.addColorStop(0, '#ffffff');
    outerGrad.addColorStop(0.14, pal.top);
    outerGrad.addColorStop(0.52, pal.faceTop);
    outerGrad.addColorStop(0.88, pal.faceBot);
    outerGrad.addColorStop(1, pal.side);
    ctx.fillStyle = outerGrad;
    this.traceBrickShape(ctx, shape, x, y, bw, bh);
    ctx.fill();

    // 4. MULTI-FACET 3D CUT-GEM BEVELS & RAISED INNER TABLE!
    const insetX = Math.min(5.2, bw * 0.14);
    const insetY = Math.min(4.2, bh * 0.19);
    ctx.save();
    this.traceBrickShape(ctx, shape, x, y, bw, bh);
    ctx.clip();

    // Top lit specular bevel facet
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.beginPath();
    ctx.moveTo(x - 2, y - 2);
    ctx.lineTo(x + bw + 2, y - 2);
    ctx.lineTo(x + bw - insetX, y + insetY);
    ctx.lineTo(x + insetX, y + insetY);
    ctx.closePath();
    ctx.fill();

    // Left sunlit crystal bevel facet
    ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
    ctx.beginPath();
    ctx.moveTo(x - 2, y - 2);
    ctx.lineTo(x + insetX, y + insetY);
    ctx.lineTo(x + insetX, y + bh - insetY);
    ctx.lineTo(x - 2, y + bh + 2);
    ctx.closePath();
    ctx.fill();

    // Bottom shadowed crystal bevel facet
    ctx.fillStyle = 'rgba(8, 2, 26, 0.36)';
    ctx.beginPath();
    ctx.moveTo(x - 2, y + bh + 2);
    ctx.lineTo(x + insetX, y + bh - insetY);
    ctx.lineTo(x + bw - insetX, y + bh - insetY);
    ctx.lineTo(x + bw + 2, y + bh + 2);
    ctx.closePath();
    ctx.fill();

    // Right shaded crystal bevel facet
    ctx.fillStyle = 'rgba(8, 2, 26, 0.22)';
    ctx.beginPath();
    ctx.moveTo(x + bw + 2, y - 2);
    ctx.lineTo(x + bw + 2, y + bh + 2);
    ctx.lineTo(x + bw - insetX, y + bh - insetY);
    ctx.lineTo(x + bw - insetX, y + insetY);
    ctx.closePath();
    ctx.fill();

    // Raised inner 3D crystal table face
    const tblGrad = ctx.createLinearGradient(x, y + insetY, x, y + bh - insetY);
    tblGrad.addColorStop(0, pal.faceTop);
    tblGrad.addColorStop(0.55, pal.faceBot);
    tblGrad.addColorStop(1, pal.side);
    ctx.fillStyle = tblGrad;
    this.traceBrickShape(ctx, shape, x + insetX, y + insetY, bw - insetX * 2, bh - insetY * 2);
    ctx.fill();

    // Subtle crisp inner table highlight rim
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.48)';
    ctx.lineWidth = 1.1;
    this.traceBrickShape(ctx, shape, x + insetX, y + insetY, bw - insetX * 2, bh - insetY * 2);
    ctx.stroke();

    // Diagonal wet-glass crystal reflection sweep across top deck
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.beginPath();
    ctx.moveTo(x + 2, y + bh);
    ctx.lineTo(x + bw * 0.42, y);
    ctx.lineTo(x + bw * 0.62, y);
    ctx.lineTo(x + bw * 0.22, y + bh);
    ctx.closePath();
    ctx.fill();

    // Progressive crystalline fracture cracks as HP drops
    if (br.maxHp >= 3 && br.hp <= br.maxHp * 0.6) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.82)';
      ctx.lineWidth = 1.45;
      ctx.beginPath();
      ctx.moveTo(x + 4, y + 4);
      ctx.lineTo(x + bw * 0.34, y + bh * 0.45);
      ctx.lineTo(x + bw * 0.24, y + bh - 4);
      if (br.hp <= br.maxHp * 0.35) {
        ctx.moveTo(x + bw - 4, y + bh - 4);
        ctx.lineTo(x + bw * 0.68, y + bh * 0.52);
        ctx.lineTo(x + bw * 0.78, y + 4);
      }
      ctx.stroke();
    }
    ctx.restore();

    // Crisp top deck outline (metallic silver-steel bezel for Armored Shield bricks!)
    ctx.strokeStyle = br.shield ? '#e2e8f0' : br.kind === 'boss' || br.kind === 'bomb' ? '#ffd400' : pal.outline;
    ctx.lineWidth = br.shield ? 3.2 : br.kind === 'boss' || br.kind === 'bomb' ? 2.1 : 1.5;
    this.traceBrickShape(ctx, shape, x, y, bw, bh);
    ctx.stroke();

    if (br.shield) {
      // Riveted steel armor band + tiny shield pip in upper-left corner
      ctx.fillStyle = '#f8fafc';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.1;
      for (const [rx, ry] of [[x + 5, y + 5], [x + bw - 5, y + 5], [x + 5, y + bh - 5], [x + bw - 5, y + bh - 5]]) {
        ctx.beginPath();
        ctx.arc(rx, ry, 2.0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    // 5. PERIMETER 3D SPECIAL DETAILS (Center stays 100% clear for the bold 3D number!)
    if (br.kind === 'bomb') {
      // Caution gold hazard stripes along the 3D bottom extrusion wall + live sparking 3D bomb fuse at top-right!
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(x + 8, y + bh + 1, bw - 16, 4.4, 2);
      ctx.clip();
      ctx.fillStyle = '#180c24';
      ctx.fillRect(x + 8, y + bh + 1, bw - 16, 4.4);
      ctx.fillStyle = '#ffd400';
      for (let sx = x + 6; sx < x + bw - 6; sx += 7) {
        ctx.beginPath();
        ctx.moveTo(sx, y + bh + 6);
        ctx.lineTo(sx + 3.5, y + bh + 6);
        ctx.lineTo(sx + 6, y + bh + 0.5);
        ctx.lineTo(sx + 2.5, y + bh + 0.5);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // Mini glossy black 3D bomb cap tucked cleanly in top-left chamfer corner
      ctx.fillStyle = '#180c24';
      ctx.beginPath();
      ctx.arc(x + 8.5, y + 8.5, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(x + 7.2, y + 7.2, 1.3, 0, Math.PI * 2);
      ctx.fill();

      // Sparking metallic mini-fuse on upper-right rim
      const fx = x + bw - 6;
      const fy = y + 3;
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(fx - 3, fy + 2);
      ctx.quadraticCurveTo(fx + 1, fy - 4, fx + 4, fy - 2.5);
      ctx.stroke();
      const spk = this.animTime % 0.22 < 0.11;
      ctx.fillStyle = spk ? '#ffffff' : '#ffea00';
      ctx.beginPath();
      ctx.arc(fx + 4, fy - 2.5, spk ? 3.2 : 2.3, 0, Math.PI * 2);
      ctx.fill();
    } else if (br.kind === 'laser-h' || br.kind === 'laser-v') {
      // Glowing perimeter chevron ticks on outer rim
      ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.beginPath();
      if (br.kind === 'laser-h') {
        ctx.moveTo(x + 3.5, y + bh * 0.5);
        ctx.lineTo(x + 8, y + bh * 0.5 - 3.5);
        ctx.lineTo(x + 8, y + bh * 0.5 + 3.5);
        ctx.moveTo(x + bw - 3.5, y + bh * 0.5);
        ctx.lineTo(x + bw - 8, y + bh * 0.5 - 3.5);
        ctx.lineTo(x + bw - 8, y + bh * 0.5 + 3.5);
      } else {
        ctx.moveTo(0, y + 2.5);
        ctx.lineTo(-4, y + 6.5);
        ctx.lineTo(4, y + 6.5);
        ctx.moveTo(0, y + bh - 2.5);
        ctx.lineTo(-4, y + bh - 6.5);
        ctx.lineTo(4, y + bh - 6.5);
      }
      ctx.fill();
    } else if (br.kind === 'split') {
      // Prismatic sparkling star glints on left & right diamond wings!
      const gl = 0.6 + 0.4 * Math.sin(this.animTime * 9 + br.id);
      for (const sx of [x + 6, x + bw - 6]) {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        for (let k = 0; k < 8; k++) {
          const a = (k * Math.PI) / 4;
          const rr = (k % 2 === 0 ? 4.2 : 1.5) * gl;
          if (k === 0) ctx.moveTo(sx + Math.cos(a) * rr, y + bh * 0.5 + Math.sin(a) * rr);
          else ctx.lineTo(sx + Math.cos(a) * rr, y + bh * 0.5 + Math.sin(a) * rr);
        }
        ctx.closePath();
        ctx.fill();
      }
    } else if (br.kind === 'boss') {
      // 4 bolted 3D golden corner rivets + gleaming golden crown mounted at top rim + recessed HP bar in extrusion wall!
      ctx.fillStyle = '#ffd400';
      ctx.strokeStyle = '#702a00';
      ctx.lineWidth = 1;
      for (const [rx, ry] of [
        [x + 6, y + 6],
        [x + bw - 6, y + 6],
        [x + 6, y + bh - 6],
        [x + bw - 6, y + bh - 6],
      ]) {
        ctx.beginPath();
        ctx.arc(rx, ry, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      // 3D golden crown crest perched cleanly atop the brick
      ctx.fillStyle = '#ffea00';
      ctx.strokeStyle = '#7c2d12';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(-7, y + 1);
      ctx.lineTo(-8, y - 5.5);
      ctx.lineTo(-3.2, y - 2);
      ctx.lineTo(0, y - 7.5);
      ctx.lineTo(3.2, y - 2);
      ctx.lineTo(8, y - 5.5);
      ctx.lineTo(7, y + 1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Integrated recessed HP meter along the 3D bottom extrusion wall
      const frac = Math.max(0, Math.min(1, br.hp / br.maxHp));
      ctx.fillStyle = 'rgba(0, 0, 0, 0.72)';
      ctx.fillRect(x + 7, y + bh + 1.5, bw - 14, 3.8);
      ctx.fillStyle = '#ffd400';
      ctx.fillRect(x + 7, y + bh + 1.5, (bw - 14) * frac, 3.8);
    }

    // Corner diamond specular twinkle on every normal crystal
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.beginPath();
    ctx.arc(x + insetX + 1.5, y + insetY + 1, 1.6, 0, Math.PI * 2);
    ctx.fill();

    // White impact flash
    if (flash > 0) {
      ctx.globalAlpha = flash * 0.78;
      ctx.fillStyle = '#ffffff';
      this.traceBrickShape(ctx, shape, x, y, bw, bh);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    // 6. BOLD 3D EXTRUDED NUMBER DEAD-CENTER IN THE MIDDLE OF THE BRICK!
    const hpStr = String(br.hp);
    const fontSize = hpStr.length >= 3 ? 13 : hpStr.length === 2 ? 15 : 16.5;
    const numY = y + bh * 0.5 + 0.5;

    // Soft dark crystal-well halo behind centered digits (fast flat ellipse — zero radial gradient!)
    ctx.fillStyle = 'rgba(8, 3, 24, 0.34)';
    ctx.beginPath();
    ctx.ellipse(0, numY, 13, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = `900 ${fontSize}px Fredoka, Nunito, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // 3D Extruded Numeral Base Shadow (thick 3D drop extrusion!)
    ctx.lineWidth = 4.2;
    ctx.strokeStyle = '#070216';
    ctx.strokeText(hpStr, 0, numY + 2.2);
    ctx.fillStyle = '#070216';
    ctx.fillText(hpStr, 0, numY + 2.2);

    // Crisp comic-bevel outline around upper numeral face
    ctx.lineWidth = 3.6;
    ctx.strokeStyle = pal.outline;
    ctx.strokeText(hpStr, 0, numY);

    ctx.fillStyle = br.kind === 'boss' ? '#fff59d' : '#ffffff';
    ctx.fillText(hpStr, 0, numY);

    ctx.restore();
  }

  /**
   * Sculpted, Floating 3D Shaped Power-Up Models (NO plain circles!):
   * - 'ball': Chunky 3D Extruded Emerald Plus-Cross Crystal (+1)
   * - 'fire': Sculpted 3D Blazing Teardrop Multi-Tongue Flame Gem
   * - 'zap-h': 3D Electric Cyan Twin-Winged Horizontal Plasma Bolt
   * - 'zap-v': 3D Electric Magenta-Gold Jagged Vertical Thunderbolt
   */
  private draw3DPowerUp(ctx: CanvasRenderingContext2D, o: BonusOrb, ox: number, oy: number): void {
    const pulse = 0.5 + 0.5 * Math.sin(this.animTime * 6.8 + o.id * 1.3);
    const bob = Math.sin(this.animTime * 4.2 + o.id * 1.7) * 2.4;
    const boost = 1 + (o.pulseFlash ?? 0) * 0.36;

    ctx.save();
    ctx.translate(ox, oy + bob);
    ctx.scale(boost, boost);

    if (o.kind === 'ball') {
      // 1. 3D EXTRUDED EMERALD PLUS-CROSS CRYSTAL (+1 Extra Ball!)
      const aura = ctx.createRadialGradient(0, 0, 3, 0, 0, 21 + pulse * 4);
      aura.addColorStop(0, 'rgba(186, 255, 216, 0.85)');
      aura.addColorStop(0.55, 'rgba(0, 255, 123, 0.38)');
      aura.addColorStop(1, 'rgba(0, 255, 123, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, 21 + pulse * 4, 0, Math.PI * 2);
      ctx.fill();

      const tracePlus = (dy: number) => {
        const a = 5.4;
        const b = 13.8;
        ctx.beginPath();
        ctx.moveTo(-a, -b + dy);
        ctx.lineTo(a, -b + dy);
        ctx.lineTo(a, -a + dy);
        ctx.lineTo(b, -a + dy);
        ctx.lineTo(b, a + dy);
        ctx.lineTo(a, a + dy);
        ctx.lineTo(a, b + dy);
        ctx.lineTo(-a, b + dy);
        ctx.lineTo(-a, a + dy);
        ctx.lineTo(-b, a + dy);
        ctx.lineTo(-b, -a + dy);
        ctx.lineTo(-a, -a + dy);
        ctx.closePath();
      };

      // 3D thick dark-emerald extrusion wall
      ctx.fillStyle = '#004d20';
      ctx.lineJoin = 'round';
      tracePlus(4.2);
      ctx.fill();
      ctx.strokeStyle = '#002910';
      ctx.lineWidth = 2.4;
      ctx.stroke();

      // Main luminous 3D emerald crystal face
      const g = ctx.createLinearGradient(-10, -14, 10, 14);
      g.addColorStop(0, '#e8fff2');
      g.addColorStop(0.32, '#00ff7b');
      g.addColorStop(0.75, '#00b84c');
      g.addColorStop(1, '#00702c');
      ctx.fillStyle = g;
      tracePlus(0);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.9;
      ctx.stroke();

      // Top bevel sheen on vertical & horizontal arms
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.fillRect(-3.6, -12, 7.2, 4);
      ctx.fillRect(-12, -3.6, 7.5, 3);

      // Orbiting bright sparkle speck
      const ang = this.animTime * 3.8 + o.id;
      ctx.fillStyle = '#fff9b0';
      ctx.beginPath();
      ctx.arc(Math.cos(ang) * 15, Math.sin(ang) * 15, 2.3, 0, Math.PI * 2);
      ctx.fill();

      // Crisp embossed "+1" right in center
      ctx.font = '900 10.5px Fredoka, Nunito, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 3.2;
      ctx.strokeStyle = '#003816';
      ctx.strokeText('+1', 0, 0.5);
      ctx.fillStyle = '#ffffff';
      ctx.fillText('+1', 0, 0.5);
    } else if (o.kind === 'fire') {
      // 2. SCULPTED 3D BLAZING MULTI-TONGUE FLAME GEM!
      const flicker = Math.sin(this.animTime * 14 + o.id) * 1.4;
      const aura = ctx.createRadialGradient(0, 1, 3, 0, 1, 22 + pulse * 4);
      aura.addColorStop(0, 'rgba(255, 240, 120, 0.92)');
      aura.addColorStop(0.55, 'rgba(255, 92, 0, 0.48)');
      aura.addColorStop(1, 'rgba(255, 24, 58, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 1, 22 + pulse * 4, 0, Math.PI * 2);
      ctx.fill();

      const traceFlame = (dy: number) => {
        ctx.beginPath();
        ctx.moveTo(0, -16 - flicker + dy);
        ctx.bezierCurveTo(6.5, -10 + dy, 13.5, -3 + dy, 13, 4.5 + dy);
        ctx.bezierCurveTo(12.5, 11.5 + dy, 6.5, 14.5 + dy, 0, 14.5 + dy);
        ctx.bezierCurveTo(-6.5, 14.5 + dy, -12.5, 11.5 + dy, -13, 4.5 + dy);
        ctx.bezierCurveTo(-13.5, -2.5 + dy, -9, -8.5 + dy, -6.2, -10.5 + dy);
        ctx.quadraticCurveTo(-6.5, -4.5 + dy, -3.5, -4 + dy);
        ctx.quadraticCurveTo(-5, -11.5 + dy, 0, -16 - flicker + dy);
        ctx.closePath();
      };

      // Thick ruby-obsidian 3D extruded base
      ctx.fillStyle = '#6b0012';
      traceFlame(3.8);
      ctx.fill();

      // Blazing 3D molten flame body
      const fg = ctx.createRadialGradient(-2, 3, 1.5, 0, 2, 16);
      fg.addColorStop(0, '#ffffff');
      fg.addColorStop(0.28, '#fff04d');
      fg.addColorStop(0.62, '#ff6d00');
      fg.addColorStop(1, '#c80024');
      ctx.fillStyle = fg;
      traceFlame(0);
      ctx.fill();
      ctx.strokeStyle = '#fff5a6';
      ctx.lineWidth = 1.7;
      ctx.stroke();

      // Inner white-gold incandescent heart tongue
      ctx.fillStyle = '#fffde7';
      ctx.beginPath();
      ctx.moveTo(0, -4.5);
      ctx.bezierCurveTo(5.5, 1, 6.5, 7.5, 0, 10.5);
      ctx.bezierCurveTo(-6.5, 7.5, -5.5, 1, 0, -4.5);
      ctx.closePath();
      ctx.fill();

      // Rising floating spark ember
      const emY = -17 - ((this.animTime * 18 + o.id * 5) % 8);
      ctx.fillStyle = '#fff9b0';
      ctx.beginPath();
      ctx.arc(Math.sin(this.animTime * 9) * 4, emY, 1.9, 0, Math.PI * 2);
      ctx.fill();
    } else if (o.kind === 'zap-h') {
      // 3. 3D WINGED HORIZONTAL PLASMA DIAMOND BOLT (◄⚡►)
      const aura = ctx.createRadialGradient(0, 0, 3, 0, 0, 22 + pulse * 4);
      aura.addColorStop(0, 'rgba(200, 252, 255, 0.9)');
      aura.addColorStop(0.55, 'rgba(0, 229, 255, 0.45)');
      aura.addColorStop(1, 'rgba(0, 110, 255, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, 22 + pulse * 4, 0, Math.PI * 2);
      ctx.fill();

      const traceWing = (dy: number) => {
        ctx.beginPath();
        ctx.moveTo(-17.5, dy);
        ctx.lineTo(-7, -10.5 + dy);
        ctx.lineTo(-4.5, -5.5 + dy);
        ctx.lineTo(4.5, -5.5 + dy);
        ctx.lineTo(7, -10.5 + dy);
        ctx.lineTo(17.5, dy);
        ctx.lineTo(7, 10.5 + dy);
        ctx.lineTo(4.5, 5.5 + dy);
        ctx.lineTo(-4.5, 5.5 + dy);
        ctx.lineTo(-7, 10.5 + dy);
        ctx.closePath();
      };

      // Deep 3D extruded sapphire base
      ctx.fillStyle = '#002c80';
      ctx.lineJoin = 'round';
      traceWing(4);
      ctx.fill();

      // Electric cyan 3D metallic face
      const zg = ctx.createLinearGradient(0, -11, 0, 11);
      zg.addColorStop(0, '#ffffff');
      zg.addColorStop(0.32, '#00f5ff');
      zg.addColorStop(0.75, '#0077ff');
      zg.addColorStop(1, '#0038a8');
      ctx.fillStyle = zg;
      traceWing(0);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.7;
      ctx.stroke();

      // Glowing white horizontal plasma core beam across the wings
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(-10.5, -2.1, 21, 4.2, 2.1);
      ctx.fill();
    } else {
      // 4. 3D JAGGED ELECTRIC THUNDERBOLT (Vertical Plasma Laser!)
      const aura = ctx.createRadialGradient(0, 0, 3, 0, 0, 22 + pulse * 4);
      aura.addColorStop(0, 'rgba(255, 215, 250, 0.92)');
      aura.addColorStop(0.55, 'rgba(255, 51, 204, 0.45)');
      aura.addColorStop(1, 'rgba(130, 0, 255, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, 22 + pulse * 4, 0, Math.PI * 2);
      ctx.fill();

      const traceBolt = (dy: number) => {
        ctx.beginPath();
        ctx.moveTo(3.5, -15.5 + dy);
        ctx.lineTo(-10.5, 1.5 + dy);
        ctx.lineTo(-1.5, 1.5 + dy);
        ctx.lineTo(-5.5, 15.5 + dy);
        ctx.lineTo(10.5, -2 + dy);
        ctx.lineTo(1.5, -2 + dy);
        ctx.closePath();
      };

      // Deep 3D extruded violet shadow wall
      ctx.fillStyle = '#480082';
      ctx.lineJoin = 'round';
      traceBolt(4.2);
      ctx.fill();

      // Vibrant electric magenta-gold 3D thunderbolt face
      const bg = ctx.createLinearGradient(-8, -15, 8, 15);
      bg.addColorStop(0, '#ffffff');
      bg.addColorStop(0.28, '#ffea00');
      bg.addColorStop(0.65, '#ff33cc');
      bg.addColorStop(1, '#7c00ff');
      ctx.fillStyle = bg;
      traceBolt(0);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.7;
      ctx.stroke();

      // Inner white lightning vein highlight
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(1.2, -10);
      ctx.lineTo(-4.5, -0.5);
      ctx.lineTo(2.5, -0.5);
      ctx.lineTo(-2, 9.5);
      ctx.stroke();
    }

    ctx.restore();
  }

  private draw3DPlasmaBall(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, fire: boolean): void {
    const sprite = fire ? this.ballSpriteFire : this.ballSpriteNormal;
    if (sprite && r <= 8.2) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const dw = sprite.width / dpr;
      const dh = sprite.height / dpr;
      ctx.drawImage(sprite, x - dw / 2, y - dh / 2, dw, dh);
      return;
    }
    ctx.save();
    const aura = ctx.createRadialGradient(x, y, r * 0.25, x, y, r * (fire ? 2.4 : 2.0));
    if (fire) {
      aura.addColorStop(0, 'rgba(255, 230, 80, 0.92)');
      aura.addColorStop(0.5, 'rgba(255, 81, 0, 0.55)');
      aura.addColorStop(1, 'rgba(255, 36, 66, 0)');
    } else {
      aura.addColorStop(0, 'rgba(150, 240, 255, 0.85)');
      aura.addColorStop(1, 'rgba(0, 229, 255, 0)');
    }
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(x, y, r * (fire ? 2.4 : 2.0), 0, Math.PI * 2);
    ctx.fill();

    const sphere = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
    if (fire) {
      sphere.addColorStop(0, '#ffffff');
      sphere.addColorStop(0.35, '#fff04d');
      sphere.addColorStop(0.75, '#ff6d00');
      sphere.addColorStop(1, '#b8001f');
    } else {
      sphere.addColorStop(0, '#ffffff');
      sphere.addColorStop(0.42, '#b8f7ff');
      sphere.addColorStop(0.82, '#00b4ff');
      sphere.addColorStop(1, '#0049cc');
    }
    ctx.fillStyle = sphere;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x - r * 0.3, y - r * 0.32, r * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawArena(ctx: CanvasRenderingContext2D): void {
    const t = this.getThemeMeta();
    const rgb = this.overdriveActive ? '255, 212, 0' : t.accentRgb;

    // Open translucent atmospheric wash (NO opaque dark box hiding the scenic skyline!)
    const bg = ctx.createLinearGradient(0, 0, 0, this.h);
    bg.addColorStop(0, 'rgba(8, 10, 32, 0.20)');
    bg.addColorStop(0.55, 'rgba(10, 12, 38, 0.14)');
    bg.addColorStop(1, 'rgba(6, 8, 28, 0.30)');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, this.w, this.h);

    // Sleek animated plasma laser bounce rails along left, right & top ceiling
    const railPulse = 0.52 + 0.22 * Math.sin(this.animTime * 4.5);
    const topGlow = ctx.createLinearGradient(0, 0, 0, 10);
    topGlow.addColorStop(0, `rgba(${rgb}, ${railPulse * 0.85})`);
    topGlow.addColorStop(1, `rgba(${rgb}, 0)`);
    ctx.fillStyle = topGlow;
    ctx.fillRect(0, 0, this.w, 10);
    ctx.fillStyle = `rgba(${rgb}, ${Math.min(1, railPulse + 0.22)})`;
    ctx.fillRect(0, 0, this.w, 1.8);

    for (const side of [0, 1]) {
      const x0 = side === 0 ? 0 : this.w;
      const g = ctx.createLinearGradient(x0, 0, side === 0 ? 12 : this.w - 12, 0);
      g.addColorStop(0, `rgba(${rgb}, ${railPulse})`);
      g.addColorStop(1, `rgba(${rgb}, 0)`);
      ctx.fillStyle = g;
      ctx.fillRect(side === 0 ? 0 : this.w - 12, 0, 12, this.h);

      // Hairline luminous laser wire + rising plasma charge pulse bead
      ctx.fillStyle = `rgba(${rgb}, ${Math.min(1, railPulse + 0.22)})`;
      ctx.fillRect(side === 0 ? 0 : this.w - 2, 0, 2, this.h);

      const pY = this.h - ((this.animTime * 155 + side * 260) % Math.max(40, this.h));
      const pg = ctx.createRadialGradient(side === 0 ? 1 : this.w - 1, pY, 0.5, side === 0 ? 1 : this.w - 1, pY, 14);
      pg.addColorStop(0, '#ffffff');
      pg.addColorStop(0.45, `rgba(${rgb}, 0.85)`);
      pg.addColorStop(1, `rgba(${rgb}, 0)`);
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.arc(side === 0 ? 1 : this.w - 1, pY, 14, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle animated rising cyber energy motes for living atmospheric depth
    ctx.save();
    for (let i = 0; i < 10; i++) {
      const px = ((i * 97.3 + 41) % Math.max(1, this.w - 24)) + 12;
      const py = this.h - (((this.animTime * (22 + (i % 4) * 9) + i * 113) % (this.h + 40)) - 20);
      const a = 0.14 + 0.18 * Math.sin(this.animTime * 3.2 + i * 1.9);
      ctx.fillStyle = `rgba(${rgb}, ${a})`;
      ctx.beginPath();
      ctx.arc(px, py, 1.8 + (i % 3) * 0.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Smooth radial launch pad spotlight at bottom cannon
    const fg = ctx.createRadialGradient(this.launchX, this.h, 6, this.launchX, this.h, Math.min(this.w * 0.58, this.h * 0.42));
    fg.addColorStop(0, `rgba(${rgb}, ${this.overdriveActive || this.fireVolleyArmed ? 0.48 : 0.30})`);
    fg.addColorStop(1, `rgba(${rgb}, 0)`);
    ctx.fillStyle = fg;
    ctx.fillRect(0, 0, this.w, this.h);
  }

  private draw(): void {
    if (!this.ctx) return;
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.w, this.h);
    ctx.save();
    if (this.shake > 0.2) {
      ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    }

    this.drawArena(ctx);

    const slideEase = this.waveSlide * this.waveSlide * this.cellH;

    // 1. 3D Sculpted Jewel & Special Bricks
    for (const br of this.bricks) {
      this.draw3DCrystalBrick(ctx, br, slideEase);
    }

    // 2. Popping Brick Bloat-Flash Shatter Layer
    for (const pb of this.poppingBricks) {
      const t = pb.life / pb.maxLife;
      const sc = t < 0.4 ? 1 + (t / 0.4) * 0.35 : 1.35 * (1 - ((t - 0.4) / 0.6) * 0.85);
      const alpha = Math.max(0, 1 - t);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(pb.x, pb.y);
      ctx.scale(sc, sc);
      ctx.fillStyle = pb.pal.glow;
      ctx.globalAlpha = alpha * 0.42;
      ctx.beginPath();
      ctx.roundRect(-pb.bw * 0.62, -pb.bh * 0.62, pb.bw * 1.24, pb.bh * 1.24, 10);
      ctx.fill();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(-pb.bw / 2, -pb.bh / 2, pb.bw, pb.bh, 8);
      ctx.fill();
      ctx.restore();
    }

    // 3. Sculpted 3D Shaped Power-Up Models (3D Emerald +1 Cross, 3D Flame, 3D Winged Plasma Bolt, 3D Thunderbolt!)
    for (const o of this.orbs) {
      const ox = (o.c + 0.5) * this.cellW;
      const oy = (o.r + 0.5) * this.cellH + 10 - (o.r > 0 ? slideEase : slideEase * 0.6);
      this.draw3DPowerUp(ctx, o, ox, oy);
    }

    // 4. Danger Warning Line
    ctx.save();
    ctx.setLineDash([7, 6]);
    ctx.strokeStyle = 'rgba(255, 36, 104, 0.65)';
    ctx.lineWidth = 2;
    const dangerY = this.maxRows * this.cellH + 8;
    ctx.beginPath();
    ctx.moveTo(6, dangerY);
    ctx.lineTo(this.w - 6, dangerY);
    ctx.stroke();
    ctx.restore();

    // 5. Smart Multi-Bounce Laser Sight + Impact Reticle (cached on aimAngle & boardVersion!)
    const turretY = this.h - 24;
    if (!this.firing && this.modal === 'none') {
      ctx.save();
      const cacheKey = `${Math.round(this.aimAngle * 500)}|${Math.round(this.launchX)}|${this.boardVersion}|${this.w}|${this.h}`;
      if (this.aimCacheKey !== cacheKey || !this.aimCachePath) {
        let ax = this.launchX;
        let ay = turretY;
        let vx = Math.cos(this.aimAngle);
        let vy = Math.sin(this.aimAngle);
        const aimPath = new Path2D();
        aimPath.moveTo(ax, ay);
        const cw = this.cellW;
        const ch = this.cellH;
        const bwIn = cw - 6;
        const bhIn = ch - 6;
        for (let step = 0; step < 115; step++) {
          ax += vx * 8;
          ay += vy * 8;
          if (ax < 7) {
            ax = 7;
            vx = -vx;
          } else if (ax > this.w - 7) {
            ax = this.w - 7;
            vx = -vx;
          }
          aimPath.lineTo(ax, ay);
          let hit = ay < 10;
          if (!hit) {
            for (const br of this.bricks) {
              const rx = br.c * cw + 3;
              const ry = br.r * ch + 10;
              if (ax >= rx - 6 && ax <= rx + bwIn + 6 && ay >= ry - 6 && ay <= ry + bhIn + 6) {
                hit = true;
                break;
              }
            }
          }
          if (hit) break;
        }
        this.aimCachePath = aimPath;
        this.aimCacheEnd = { x: ax, y: ay };
        this.aimCacheKey = cacheKey;
      }
      const laserCol = this.fireVolleyArmed || this.overdriveActive ? '#ffd400' : '#00f5ff';
      ctx.setLineDash([7, 7]);
      ctx.lineDashOffset = -this.animTime * 48;
      ctx.strokeStyle = `${laserCol}44`;
      ctx.lineWidth = 6.5;
      ctx.stroke(this.aimCachePath);
      ctx.strokeStyle = laserCol;
      ctx.lineWidth = 2.8;
      ctx.stroke(this.aimCachePath);
      ctx.setLineDash([]);

      // Glowing lock-on crosshair at impact point!
      const retR = 8 + Math.sin(this.animTime * 10) * 2;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(this.aimCacheEnd.x, this.aimCacheEnd.y, retR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = laserCol;
      ctx.beginPath();
      ctx.arc(this.aimCacheEnd.x, this.aimCacheEnd.y, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 5.5 Spinning Falling Gold Coins!
    for (const cn of this.coins) {
      const rx = Math.max(3, Math.abs(Math.cos(cn.spin)) * 10);
      ctx.save();
      ctx.translate(cn.x, cn.y);
      ctx.fillStyle = '#92400e';
      ctx.beginPath();
      ctx.ellipse(0, 2, rx + 1.2, 10.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd400';
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fff9c4';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();
    }

    // 6. Sculpted Borderless 3D Clash Armored Plasma Cannon Turret (slides during volley to catch Gold Coins!)
    ctx.save();
    const isHot = this.fireVolleyArmed || this.overdriveActive;
    const drawTurretX = this.firing ? this.catcherX : this.launchX;
    // Turret drop shadow
    ctx.fillStyle = 'rgba(6, 4, 22, 0.55)';
    ctx.beginPath();
    ctx.roundRect(drawTurretX - 33, this.h - 12, 66, 12, 6);
    ctx.fill();

    // Chunky sculpted armored base chassis
    const baseGrad = ctx.createLinearGradient(drawTurretX - 32, this.h - 17, drawTurretX + 32, this.h - 3);
    baseGrad.addColorStop(0, '#1e293b');
    baseGrad.addColorStop(0.35, '#64748b');
    baseGrad.addColorStop(0.55, '#cbd5e1');
    baseGrad.addColorStop(1, '#0f172a');
    ctx.fillStyle = baseGrad;
    ctx.beginPath();
    ctx.roundRect(drawTurretX - 32, this.h - 16, 64, 13, 6.5);
    ctx.fill();

    // Accent trim band across base (no harsh thin outline)
    ctx.fillStyle = isHot ? '#ff9d00' : '#00d8ff';
    ctx.beginPath();
    ctx.roundRect(drawTurretX - 24, this.h - 11.5, 48, 4, 2);
    ctx.fill();

    // Rotating 3D railgun barrel with metallic bands & recoil pistons!
    ctx.save();
    ctx.translate(drawTurretX, turretY);
    ctx.rotate(this.aimAngle + Math.PI / 2);
    ctx.translate(0, this.turretKick * 6);
    const barrelGrad = ctx.createLinearGradient(-11, 0, 11, 0);
    barrelGrad.addColorStop(0, '#0f172a');
    barrelGrad.addColorStop(0.3, '#64748b');
    barrelGrad.addColorStop(0.52, '#f8fafc');
    barrelGrad.addColorStop(0.8, '#334155');
    barrelGrad.addColorStop(1, '#0b1124');
    ctx.fillStyle = barrelGrad;
    ctx.beginPath();
    ctx.roundRect(-10.5, -26, 21, 26, 7);
    ctx.fill();
    // Flared energy collar
    ctx.fillStyle = isHot ? '#ff8800' : '#00d8ff';
    ctx.beginPath();
    ctx.roundRect(-12.5, -23.5, 25, 5.5, 3);
    ctx.fill();

    if (this.muzzleFlash > 0.05) {
      ctx.globalAlpha = this.muzzleFlash;
      ctx.fillStyle = isHot ? '#ffd400' : '#ffffff';
      ctx.beginPath();
      ctx.arc(0, -27, 12 * this.muzzleFlash, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.restore();

    this.draw3DPlasmaBall(ctx, drawTurretX, turretY, 9, isHot);

    if (this.toSpawn > 0 || !this.firing) {
      const rem = this.firing ? this.toSpawn : this.ballCount;
      const label = `×${rem}`;
      ctx.font = '900 12px Fredoka, Nunito, sans-serif';
      const pillW = Math.max(32, ctx.measureText(label).width + 14);
      const pillX = drawTurretX + 34 + pillW > this.w - 6 ? drawTurretX - 22 - pillW : drawTurretX + 22;
      const pillY = turretY - 16;
      // Sculpted borderless Clash ivory-gold count badge!
      ctx.fillStyle = isHot ? '#b45309' : '#0c4a6e';
      ctx.beginPath();
      ctx.roundRect(pillX, pillY + 2.5, pillW, 19, 9.5);
      ctx.fill();
      const pillGrad = ctx.createLinearGradient(pillX, pillY, pillX, pillY + 19);
      pillGrad.addColorStop(0, isHot ? '#ffe04d' : '#38bdf8');
      pillGrad.addColorStop(1, isHot ? '#f59e0b' : '#0284c7');
      ctx.fillStyle = pillGrad;
      ctx.beginPath();
      ctx.roundRect(pillX, pillY, pillW, 19, 9.5);
      ctx.fill();

      ctx.fillStyle = isHot ? '#3b1900' : '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, pillX + pillW / 2, pillY + 10);
    }
    ctx.restore();

    // 7. Blazing Active Balls with Additive Comet Trails
    for (const b of this.balls) {
      if (b.trail.length >= 2) {
        ctx.save();
        ctx.lineCap = 'round';
        for (let ti = 1; ti < b.trail.length; ti++) {
          const p0 = b.trail[ti - 1];
          const p1 = b.trail[ti];
          const frac = ti / b.trail.length;
          ctx.strokeStyle = b.fire ? `rgba(255, 140, 0, ${frac * 0.72})` : `rgba(0, 229, 255, ${frac * 0.6})`;
          ctx.lineWidth = 2 + frac * (b.fire ? 10 : 8);
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();
        }
        ctx.restore();
      }
      this.draw3DPlasmaBall(ctx, b.x, b.y, b.fire ? 7.6 : 6.8, b.fire);
    }

    // 8. Blinding Plasma Laser Beams (fast layered bloom — ZERO shadowBlur!)
    for (const ls of this.lasers) {
      const t = ls.life / ls.maxLife;
      const alpha = Math.max(0, 1 - t);
      ctx.save();
      ctx.lineCap = 'round';
      ctx.globalAlpha = alpha * 0.34;
      ctx.strokeStyle = ls.color;
      ctx.lineWidth = Math.max(8, ls.width * 2.1 * (1 - t * 0.55));
      ctx.beginPath();
      ctx.moveTo(ls.x1, ls.y1);
      ctx.lineTo(ls.x2, ls.y2);
      ctx.stroke();
      ctx.globalAlpha = alpha;
      ctx.lineWidth = Math.max(4, ls.width * (1 - t * 0.55));
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(2, ls.width * 0.36 * (1 - t * 0.4));
      ctx.stroke();
      ctx.restore();
    }

    // 9. Expanding Shockwave Rings
    for (const rg of this.rings) {
      const t = rg.life / rg.maxLife;
      const rad = 6 + (rg.maxR - 6) * (1 - Math.pow(1 - t, 3));
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - t);
      ctx.strokeStyle = rg.color;
      ctx.lineWidth = Math.max(2, 6 * (1 - t));
      ctx.beginPath();
      ctx.arc(rg.x, rg.y, rad, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 10. Tumbling Glowing Crystal Shards & Stars
    for (const sh of this.shards) {
      const alpha = Math.max(0, 1 - sh.life / sh.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(sh.x, sh.y);
      ctx.rotate(sh.rot);
      ctx.fillStyle = sh.color;
      if (sh.isStar) {
        const rr = sh.size * (0.65 + 0.5 * alpha);
        ctx.beginPath();
        for (let k = 0; k < 10; k++) {
          const a = (k * Math.PI) / 5;
          const rad = k % 2 === 0 ? rr : rr * 0.42;
          if (k === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
          else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
        }
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.moveTo(0, -sh.size);
        ctx.lineTo(sh.size * 0.82, 0.22 * sh.size);
        ctx.lineTo(-sh.size * 0.68, sh.size * 0.85);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    // 10.5 Clash of Clans Multi-Puff Fireball & Smoke Cloud Blasts!
    this.clashVfx.draw(ctx);

    // 11. Screen-Flash Overlay on Explosions & Overdrive
    if (this.flashAlpha > 0.01) {
      ctx.save();
      ctx.globalAlpha = this.flashAlpha;
      ctx.fillStyle = this.flashColor;
      ctx.fillRect(0, 0, this.w, this.h);
      ctx.restore();
    }

    // 12. Floating Popups
    for (const pop of this.popups) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, pop.life * 1.5);
      ctx.font = pop.big ? '900 18px Fredoka, Nunito, sans-serif' : '900 14px Fredoka, Nunito, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(12, 4, 34, 0.85)';
      ctx.strokeText(pop.text, pop.x, pop.y);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    }

    // 13. Giant Arcade Starburst Hype Banner ("BOOM!", "LASER BLAST!", "OVERDRIVE 2×!", "PERFECT CLEAR!")
    if (this.banner) {
      const b = this.banner;
      const t = b.life / b.maxLife;
      const popIn = t < 0.16 ? 0.35 + (t / 0.16) * 0.85 : t < 0.28 ? 1.2 - ((t - 0.16) / 0.12) * 0.18 : 1.02;
      const alpha = t > 0.72 ? Math.max(0, 1 - (t - 0.72) / 0.28) : 1;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(this.w / 2, this.h * 0.44 - t * 20);
      ctx.scale(popIn, popIn);

      ctx.save();
      ctx.rotate(this.animTime * 2.1);
      for (let i = 0; i < 12; i++) {
        ctx.rotate(Math.PI / 6);
        const rayG = ctx.createLinearGradient(0, 0, this.w * 0.36, 0);
        rayG.addColorStop(0, 'rgba(255, 240, 120, 0.72)');
        rayG.addColorStop(1, 'rgba(255, 240, 120, 0)');
        ctx.fillStyle = rayG;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(this.w * 0.36, -12);
        ctx.lineTo(this.w * 0.36, 12);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      const fSize = Math.round(Math.max(26, this.w * 0.095));
      ctx.font = `900 ${fSize}px Fredoka, Nunito, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 9;
      ctx.strokeStyle = '#2a044a';
      ctx.strokeText(b.text, 0, 4);
      ctx.lineWidth = 4.5;
      ctx.strokeStyle = '#ffffff';
      ctx.strokeText(b.text, 0, 0);
      const tg = ctx.createLinearGradient(0, -fSize * 0.5, 0, fSize * 0.5);
      tg.addColorStop(0, b.colorTop);
      tg.addColorStop(1, b.colorBot);
      ctx.fillStyle = tg;
      ctx.fillText(b.text, 0, 0);
      ctx.restore();
    }

    ctx.restore();
  }

  destroy(): void {
    this.destroyed = true;
    this.stopLoop();
    this.resizeObs?.disconnect();
    this.rootEl.removeEventListener('pointerdown', this.onUnlock);
    this.unsubAd?.();
    this.unsubBack?.();
    this.unsubGamepad?.();
    this.sdk.setBanner?.(false);
    this.audio.dispose();
    this.rootEl.remove();
  }
}
