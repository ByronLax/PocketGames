import type { GameSdk } from '../../sdk/types';
import { ClashVfxSystem } from '../../sdk/clashVfx';
import { publicAssetUrl } from '../../sdk/assetUrl';
import { FruitMergeAudio } from './audio';
import './fruit-merge.css';

// Preloaded Blender 5.3 Cycles borderless 3D fruit sprites (0..10)
const fruitSprites: (HTMLImageElement | null)[] = Array.from({ length: 11 }, () => null);
const fruitSpriteCbs = new Set<() => void>();
let fruitSpritesStarted = false;

function preloadFruitSprites(onLoad?: () => void): void {
  if (onLoad) fruitSpriteCbs.add(onLoad);
  if (fruitSpritesStarted || typeof Image === 'undefined') return;
  fruitSpritesStarted = true;
  for (let i = 0; i < 11; i++) {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      fruitSprites[i] = img;
      fruitSpriteCbs.forEach((cb) => cb());
    };
    img.src = publicAssetUrl(`models/fruit-merge/fruits/${i}.png`);
  }
}

// Measured pixel-exact sprite-to-hitbox fit per tier so EVERY fruit rests flush on the floor, walls & neighbors (zero floating gap!)
const FRUIT_SPRITE_FIT: readonly { scale: number; yShift: number }[] = [
  { scale: 3.16, yShift: 0.12 },  // 0: Cherry
  { scale: 3.08, yShift: 0.02 },  // 1: Strawberry
  { scale: 3.22, yShift: -0.02 }, // 2: Grape
  { scale: 3.04, yShift: 0.07 },  // 3: Tangerine
  { scale: 3.08, yShift: 0.09 },  // 4: Apple
  { scale: 3.45, yShift: -0.18 }, // 5: Pear
  { scale: 3.06, yShift: -0.02 }, // 6: Peach
  { scale: 3.62, yShift: -0.28 }, // 7: Pineapple
  { scale: 3.08, yShift: 0.02 },  // 8: Melon
  { scale: 3.04, yShift: 0.04 },  // 9: Watermelon
  { scale: 3.22, yShift: -0.04 }, // 10: Crown Melon
];

function getFruitSprite(tier: number): HTMLImageElement | null {
  if (!fruitSpritesStarted) preloadFruitSprites();
  const img = fruitSprites[tier];
  return img && img.complete && img.naturalWidth > 0 ? img : null;
}

type ThemeId = 'sunny-picnic' | 'berry-cream' | 'midnight-neon';
type DifficultyId = 'chill' | 'classic' | 'frenzy';
type ViewMode = 'home' | 'play';
type ModalMode = 'none' | 'themes' | 'settings' | 'how' | 'evo' | 'gameover';

interface FmDiffSpec {
  id: DifficultyId;
  label: string;
  desc: string;
  radiusScale: number;
  bounce: number;
  scoreMult: number;
  freePops: number;
}

const FM_DIFFS: readonly FmDiffSpec[] = [
  { id: 'chill', label: 'Chill', desc: 'Roomy jar • 2 free Pop boosters', radiusScale: 0.9, bounce: 0.1, scoreMult: 1, freePops: 2 },
  { id: 'classic', label: 'Classic', desc: 'Authentic kawaii merge physics', radiusScale: 1.02, bounce: 0.15, scoreMult: 1, freePops: 1 },
  { id: 'frenzy', label: 'Frenzy', desc: 'Plump bouncy fruits • 1.5× score!', radiusScale: 1.1, bounce: 0.26, scoreMult: 1.5, freePops: 1 },
];

interface FruitSpec {
  tier: number;
  name: string;
  radius: number;
  color: string;
  shade: string;
  highlight: string;
  leaf: string;
  points: number;
}

const FRUITS: FruitSpec[] = [
  { tier: 0, name: 'Cherry', radius: 16, color: '#ff1f4c', shade: '#990024', highlight: '#ff9eb5', leaf: '#00e676', points: 2 },
  { tier: 1, name: 'Strawberry', radius: 22, color: '#ff2b5e', shade: '#a8002b', highlight: '#ffa8be', leaf: '#00e65c', points: 4 },
  { tier: 2, name: 'Grape', radius: 28, color: '#a33bff', shade: '#5200a3', highlight: '#e5b8ff', leaf: '#00e676', points: 8 },
  { tier: 3, name: 'Tangerine', radius: 34, color: '#ff8800', shade: '#b83c00', highlight: '#ffe08a', leaf: '#00e65c', points: 14 },
  { tier: 4, name: 'Apple', radius: 41, color: '#ff1738', shade: '#8f0019', highlight: '#ff99a8', leaf: '#00f068', points: 22 },
  { tier: 5, name: 'Pear', radius: 48, color: '#c4f500', shade: '#648c00', highlight: '#f2ff99', leaf: '#00c853', points: 32 },
  { tier: 6, name: 'Peach', radius: 55, color: '#ff5ca8', shade: '#b81d62', highlight: '#ffcce3', leaf: '#00e676', points: 46 },
  { tier: 7, name: 'Pineapple', radius: 63, color: '#ffd400', shade: '#b56e00', highlight: '#fff799', leaf: '#00d957', points: 64 },
  { tier: 8, name: 'Melon', radius: 71, color: '#00e676', shade: '#007a3d', highlight: '#a8ffd4', leaf: '#00a846', points: 88 },
  { tier: 9, name: 'Watermelon', radius: 80, color: '#00c853', shade: '#005924', highlight: '#8cffb8', leaf: '#ff2454', points: 120 },
  { tier: 10, name: 'Crown Melon', radius: 88, color: '#ffb800', shade: '#994c00', highlight: '#fff5a6', leaf: '#ff2454', points: 200 },
];

interface FruitBody {
  id: number;
  tier: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  angle: number;
  va: number;
  scale: number;
  popT: number; // 0..1 elastic merge pop-in progress (1 = settled)
  squash: number;
  bornAt: number;
  happyUntil: number;
  aboveTime: number;
  isWild?: boolean;
}

interface MergeFusionAnim {
  tier: number; // source tier merging into tier+1
  ax: number;
  ay: number;
  aAngle: number;
  bx: number;
  by: number;
  bAngle: number;
  mx: number;
  my: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
  maxLife: number;
}

interface MergeFlash {
  x: number;
  y: number;
  maxR: number;
  color: string;
  life: number;
  maxLife: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
  life: number;
  maxLife: number;
  star?: boolean;
  droplet?: boolean;
  rot?: number;
}

interface MergeRing {
  x: number;
  y: number;
  maxR: number;
  color: string;
  life: number;
  maxLife: number;
}

interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  banner?: boolean;
}

interface SaveData {
  bestScore: number;
  bestByDiff: Record<DifficultyId, number>;
  difficulty: DifficultyId;
  theme: ThemeId;
  muted: boolean;
  sfxVolume: number;
  bgmVolume: number;
}

const STORAGE_KEY = 'pocketgames.fruit-merge.v1';

const THEMES: { id: ThemeId; name: string; bgImage: string; swatches: string[] }[] = [
  { id: 'sunny-picnic', name: 'Sunburst Orchard', bgImage: 'models/fruit-merge/bg.jpg', swatches: ['#ea580c', '#16a34a', '#fef3c7'] },
  { id: 'berry-cream', name: 'Berry Harvest', bgImage: '', swatches: ['#db2777', '#f59e0b', '#fdf2f8'] },
  { id: 'midnight-neon', name: 'Twilight Citrus', bgImage: '', swatches: ['#d97706', '#059669', '#1c1917'] },
];

const SVG_BACK = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>`;
const SVG_HOME = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5L12 3l9 7.5"/><path d="M5 10v10h14V10"/></svg>`;
const SVG_SOUND_ON = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a10 10 0 0 1 0 14"/></svg>`;
const SVG_SOUND_OFF = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>`;
const SVG_SETTINGS = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`;
const SVG_PALETTE = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="13.5" cy="6.5" r="1"/><circle cx="17.5" cy="10.5" r="1"/><circle cx="8.5" cy="7.5" r="1"/><circle cx="6.5" cy="12.5" r="1"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.9 0 1.6-.7 1.6-1.6 0-.4-.2-.8-.4-1.1-.3-.3-.4-.7-.4-1.1 0-.9.7-1.6 1.6-1.6H16c3.3 0 6-2.7 6-6 0-4.9-4.5-8.6-10-8.6z"/></svg>`;
const SVG_HELP = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`;
const SVG_PLAY = `<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"/></svg>`;
const SVG_SHAKE = `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M2 10c1-2 1-4 0-6"/><path d="M22 10c-1-2-1-4 0-6"/><path d="M7 6h10l1 13a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L7 6z"/></svg>`;
const SVG_POP = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v4"/><path d="M12 18v4"/><path d="M4.93 4.93l2.83 2.83"/><path d="M16.24 16.24l2.83 2.83"/><path d="M2 12h4"/><path d="M18 12h4"/></svg>`;
const SVG_RESTART = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>`;

export class FruitMergeEngine {
  private container: HTMLElement;
  private sdk: GameSdk;
  private rootEl: HTMLDivElement;
  private audio: FruitMergeAudio;
  private save: SaveData;

  private view: ViewMode = 'home';
  private modal: ModalMode = 'none';

  // Play DOM refs
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private nextCanvas: HTMLCanvasElement | null = null;
  private scoreValEl: HTMLElement | null = null;
  private bestValEl: HTMLElement | null = null;
  private popBtnEl: HTMLButtonElement | null = null;
  private upgradeBtnEl: HTMLButtonElement | null = null;
  private shakeBtnEl: HTMLButtonElement | null = null;
  private feverFillEl: HTMLElement | null = null;
  private orderTextEl: HTMLElement | null = null;
  private resizeObs: ResizeObserver | null = null;

  // World geometry (logical pixels)
  private worldW = 340;
  private worldH = 440;
  private jarLeft = 20;
  private jarRight = 320;
  private jarTop = 76;
  private jarBottom = 426;
  private dangerY = 112;

  // Game state
  private bodies: FruitBody[] = [];
  private fusions: MergeFusionAnim[] = [];
  private mergeFlashes: MergeFlash[] = [];
  private particles: Particle[] = [];
  private rings: MergeRing[] = [];
  private texts: FloatingText[] = [];
  private clashVfx = new ClashVfxSystem();
  private nextId = 1;
  private score = 0;
  private currentTier = 0;
  private nextTier = 1;
  private aimX = 170;
  private isDragging = false;
  private dropCooldown = 0;
  private shakeCooldown = 0;
  private freePopsLeft = 1;
  private freeUpgradesLeft = 1;
  private upgradeMode = false;
  private fever = 0; // 0..100
  private feverTimer = 0; // >0 => 10s 2× Juicy Fever!
  private nextDropIsWild = false;
  private orderTier = 3; // Starts at Tangerine -> Apple -> Pear -> Peach -> Pineapple -> Melon
  private ordersCompleted = 0;
  private revivedThisRun = false;
  private gameOverTriggered = false;
  private comboCount = 0;
  private comboTimer = 0;
  private jarShakeAmt = 0;

  // Loop & lifecycle
  private rafId: number | null = null;
  private lastTime = 0;
  private paused = false;
  private destroyed = false;
  private toastTimer: number | null = null;
  private unsubAd: (() => void) | null = null;
  private unsubBack: (() => void) | null = null;
  private unsubGamepad: (() => void) | null = null;

  constructor(container: HTMLElement, sdk: GameSdk) {
    this.container = container;
    this.sdk = sdk;
    this.save = this.loadSave();
    this.audio = new FruitMergeAudio(this.save.muted, this.save.sfxVolume, this.save.bgmVolume);
    this.audio.setTheme(this.save.theme);

    this.rootEl = document.createElement('div');
    this.rootEl.className = 'fm-root';
    this.rootEl.dataset.theme = this.save.theme;
    this.container.appendChild(this.rootEl);

    this.rootEl.addEventListener('pointerdown', this.handleFirstUnlock, { passive: true });
    preloadFruitSprites(() => {
      if (!this.destroyed) {
        this.drawNextPreview();
        if (this.view === 'home') this.drawHomeHero();
        else this.drawEvoBar();
      }
    });

    this.unsubAd = this.sdk.onAdLifecycle?.({
      onPause: () => {
        this.paused = true;
        this.audio.suspend();
      },
      onResume: () => {
        this.paused = false;
        this.lastTime = performance.now();
        this.audio.resume();
      },
    }) ?? null;

    this.unsubBack = this.sdk.onBackRequest?.(() => {
      if (this.modal !== 'none') {
        this.modal = 'none';
        this.renderModalOnly();
        return true;
      }
      if (this.view === 'play') {
        this.goHome();
        return true;
      }
      return false;
    }) ?? null;

    this.unsubGamepad =
      this.sdk.onGamepad?.((action) => {
        if (this.paused || this.view !== 'play' || this.modal !== 'none' || this.gameOverTriggered) {
          return false;
        }
        this.audio.unlock();
        const r = FRUITS[this.currentTier].radius;
        if (action === 'left') {
          this.aimX = Math.max(this.jarLeft + r + 4, this.aimX - 24);
          return true;
        }
        if (action === 'right') {
          this.aimX = Math.min(this.jarRight - r - 4, this.aimX + 24);
          return true;
        }
        if (action === 'confirm') {
          this.tryDropFruit();
          return true;
        }
        if (action === 'x') {
          this.triggerShake();
          return true;
        }
        if (action === 'y') {
          void this.triggerPopSmallest();
          return true;
        }
        return false;
      }) ?? null;

    this.render();
  }

  private handleFirstUnlock = (): void => {
    this.audio.unlock();
  };

  private getDiff(): FmDiffSpec {
    return FM_DIFFS.find((d) => d.id === this.save.difficulty) ?? FM_DIFFS[1];
  }

  private fruitR(tier: number): number {
    return Math.round(FRUITS[tier].radius * this.getDiff().radiusScale);
  }

  private loadSave(): SaveData {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<SaveData>;
        const best = typeof parsed.bestScore === 'number' ? parsed.bestScore : 0;
        const diff: DifficultyId =
          parsed.difficulty === 'chill' || parsed.difficulty === 'classic' || parsed.difficulty === 'frenzy'
            ? parsed.difficulty
            : 'classic';
        const bestByDiff: Record<DifficultyId, number> = {
          chill: parsed.bestByDiff?.chill ?? 0,
          classic: parsed.bestByDiff?.classic ?? best,
          frenzy: parsed.bestByDiff?.frenzy ?? 0,
        };
        return {
          bestScore: Math.max(best, bestByDiff.chill, bestByDiff.classic, bestByDiff.frenzy),
          bestByDiff,
          difficulty: diff,
          theme: parsed.theme && THEMES.some((t) => t.id === parsed.theme) ? parsed.theme : 'sunny-picnic',
          muted: Boolean(parsed.muted),
          sfxVolume: typeof parsed.sfxVolume === 'number' ? parsed.sfxVolume : 0.85,
          bgmVolume: typeof parsed.bgmVolume === 'number' ? parsed.bgmVolume : 0.4,
        };
      }
    } catch {
      // ignore storage errors
    }
    return {
      bestScore: 0,
      bestByDiff: { chill: 0, classic: 0, frenzy: 0 },
      difficulty: 'classic',
      theme: 'sunny-picnic',
      muted: false,
      sfxVolume: 0.85,
      bgmVolume: 0.4,
    };
  }

  private persistSave(): void {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.save));
    } catch {
      // ignore
    }
  }

  private showToast(msg: string): void {
    const existing = this.rootEl.querySelector('.fm-toast');
    if (existing) existing.remove();
    if (this.toastTimer !== null) window.clearTimeout(this.toastTimer);

    const el = document.createElement('div');
    el.className = 'fm-toast';
    el.textContent = msg;
    this.rootEl.appendChild(el);
    this.toastTimer = window.setTimeout(() => {
      el.remove();
      this.toastTimer = null;
    }, 1800);
  }

  private pickSpawnTier(): number {
    const r = Math.random();
    if (r < 0.3) return 0;
    if (r < 0.56) return 1;
    if (r < 0.78) return 2;
    if (r < 0.93) return 3;
    return 4;
  }

  private startNewGame(): void {
    this.view = 'play';
    this.modal = 'none';
    this.bodies = [];
    this.fusions = [];
    this.mergeFlashes = [];
    this.particles = [];
    this.rings = [];
    this.texts = [];
    this.clashVfx.clear();
    this.score = 0;
    this.currentTier = this.pickSpawnTier();
    this.nextTier = this.pickSpawnTier();
    this.dropCooldown = 0;
    this.shakeCooldown = 0;
    this.freePopsLeft = this.getDiff().freePops;
    this.freeUpgradesLeft = 1;
    this.upgradeMode = false;
    this.fever = 0;
    this.feverTimer = 0;
    this.nextDropIsWild = false;
    this.orderTier = 3;
    this.ordersCompleted = 0;
    this.revivedThisRun = false;
    this.gameOverTriggered = false;
    this.comboCount = 0;
    this.comboTimer = 0;
    this.jarShakeAmt = 0;

    this.render();
    this.startLoop();
  }

  private goHome(): void {
    this.stopLoop();
    this.view = 'home';
    this.modal = 'none';
    this.render();
  }

  private render(): void {
    this.stopLoop();
    if (this.resizeObs) {
      this.resizeObs.disconnect();
      this.resizeObs = null;
    }
    this.rootEl.innerHTML = '';
    this.rootEl.dataset.theme = this.save.theme;
    const tDef = THEMES.find((t) => t.id === this.save.theme) ?? THEMES[0];
    this.rootEl.style.setProperty(
      '--fm-bg-img',
      tDef.bgImage ? `url('${publicAssetUrl(tDef.bgImage)}')` : 'none',
    );

    if (this.view === 'home') {
      this.renderHome();
    } else {
      this.renderPlay();
    }
    this.renderModalOnly();
  }

  private renderHome(): void {
    const home = document.createElement('div');
    home.className = 'fm-home';
    home.innerHTML = `
      <div class="fm-home-top">
        <button class="fm-hub-btn" data-act="hub">${SVG_BACK}<span>PocketGames</span></button>
        <div class="fm-top-icons">
          <button class="fm-icon-btn fm-btn-sound" data-act="mute" aria-label="Toggle sound">${this.save.muted ? SVG_SOUND_OFF : SVG_SOUND_ON}</button>
          <button class="fm-icon-btn fm-btn-settings" data-act="settings" aria-label="Settings">${SVG_SETTINGS}</button>
        </div>
      </div>

      <div class="fm-hero">
        <div class="fm-kicker">🍉 JUICY TROPICAL PHYSICS</div>
        <div class="fm-logo-badge">
          <canvas class="fm-hero-canvas" width="420" height="208" data-ref="home-hero"></canvas>
        </div>
        <h1 class="fm-title">FRUIT MERGE</h1>
        <p class="fm-subtitle">Drop glossy tropical fruits, chain juicy combos, and grow the Giant Crown Melon!</p>
        <div class="fm-diff-bar" role="group" aria-label="Difficulty">
          ${FM_DIFFS.map((d) => `<button class="fm-diff-pill ${d.id === this.save.difficulty ? 'is-active' : ''}" data-diff="${d.id}"><strong>${d.label}</strong><span>Best ${(this.save.bestByDiff[d.id] ?? 0).toLocaleString()}</span></button>`).join('')}
        </div>
        <div class="fm-diff-desc">${this.getDiff().desc}</div>
      </div>

      <div class="fm-home-actions">
        <button class="fm-play-cta" data-act="play">${SVG_PLAY}<span>PLAY ${this.getDiff().label.toUpperCase()}</span></button>
        <div class="fm-home-grid">
          <button class="fm-secondary-btn" data-act="themes">${SVG_PALETTE}<span>Themes</span></button>
          <button class="fm-secondary-btn" data-act="evo">${SVG_POP}<span>Fruits</span></button>
          <button class="fm-secondary-btn" data-act="how">${SVG_HELP}<span>How to Play</span></button>
        </div>
      </div>
    `;

    home.addEventListener('click', (e) => {
      const diffBtn = (e.target as HTMLElement).closest<HTMLElement>('[data-diff]');
      if (diffBtn?.dataset.diff) {
        this.audio.unlock();
        this.audio.click();
        this.save.difficulty = diffBtn.dataset.diff as DifficultyId;
        this.persistSave();
        this.render();
        return;
      }
      const btn = (e.target as HTMLElement).closest<HTMLElement>('[data-act]');
      if (!btn) return;
      this.audio.unlock();
      this.audio.click();
      const act = btn.dataset.act;
      if (act === 'hub') this.sdk.exitToHub?.();
      else if (act === 'play') this.startNewGame();
      else if (act === 'mute') this.toggleMute();
      else if (act === 'themes') {
        this.modal = 'themes';
        this.renderModalOnly();
      } else if (act === 'settings') {
        this.modal = 'settings';
        this.renderModalOnly();
      } else if (act === 'evo') {
        this.modal = 'evo';
        this.renderModalOnly();
      } else if (act === 'how') {
        this.modal = 'how';
        this.renderModalOnly();
      }
    });

    this.rootEl.appendChild(home);
    this.drawHomeHero();
  }

  private drawHomeHero(): void {
    const heroCanvas = this.rootEl.querySelector<HTMLCanvasElement>('[data-ref="home-hero"]');
    if (heroCanvas) {
      const hctx = heroCanvas.getContext('2d');
      if (hctx) {
        hctx.setTransform(2, 0, 0, 2, 0, 0);
        hctx.clearRect(0, 0, 210, 104);
        // Showcase 5 iconic Blender 3D shaped fruits (Grape, Pear, Strawberry, Apple & Pineapple!)
        this.drawFruit(hctx, 32, 60, 22, FRUITS[2], -0.14, 1, 0, false, false, false, true);
        this.drawFruit(hctx, 178, 59, 23, FRUITS[5], 0.14, 1, 0, false, false, false, true);
        this.drawFruit(hctx, 68, 62, 26, FRUITS[1], -0.08, 1, 0, false, false, false, true);
        this.drawFruit(hctx, 144, 62, 26, FRUITS[4], 0.08, 1, 0, false, false, false, true);
        this.drawFruit(hctx, 105, 58, 30, FRUITS[7], 0, 1, 0, false, false, false, true);
      }
    }
  }

  private renderPlay(): void {
    const play = document.createElement('div');
    play.className = 'fm-play';
    play.innerHTML = `
      <div class="fm-hud">
        <button class="fm-icon-btn fm-btn-home" data-act="home" aria-label="Home">${SVG_HOME}</button>
        <div class="fm-hud-scores">
          <div class="fm-score-box fm-box-score">
            <span class="fm-score-label">SCORE</span>
            <span class="fm-score-val" data-ref="score">${this.score}</span>
          </div>
          <div class="fm-score-box fm-box-best">
            <span class="fm-score-label">BEST</span>
            <span class="fm-score-val" data-ref="best">${this.save.bestScore.toLocaleString()}</span>
          </div>
          <button class="fm-next-box" data-act="swap-next" title="Tap to swap Current & Next fruit">
            <span class="fm-score-label">NEXT ⇄</span>
            <canvas class="fm-next-canvas" width="112" height="112" data-ref="next"></canvas>
          </button>
        </div>
        <button class="fm-icon-btn fm-btn-settings" data-act="settings" aria-label="Settings">${SVG_SETTINGS}</button>
      </div>

      <div class="fm-order-strip">
        <span class="fm-order-pill" data-ref="order">🎯 Merge ${FRUITS[this.orderTier].name} → +${this.getOrderReward()}</span>
        <div class="fm-fever-wrap">
          <span class="fm-fever-ic">🔥</span>
          <div class="fm-fever-track"><div class="fm-fever-fill" data-ref="fever" style="width:${Math.round(this.fever)}%"></div></div>
        </div>
      </div>

      <button class="fm-evo-bar" data-act="evo" aria-label="View fruit evolution chart" title="Tap for Fruit Chart">
        <canvas class="fm-evo-canvas" width="760" height="64" data-ref="evo-bar"></canvas>
      </button>

      <div class="fm-stage-wrap">
        <canvas class="fm-canvas" data-ref="canvas"></canvas>
      </div>

      <div class="fm-dock">
        <button class="fm-dock-btn fm-dock-shake" data-act="shake" data-ref="shake">${SVG_SHAKE}<span>Shake</span></button>
        <button class="fm-dock-btn fm-dock-pop" data-act="upgrade" data-ref="upgrade"><span>✨</span><span>Evolve +1</span><span class="fm-corner-badge is-free">${this.freeUpgradesLeft > 0 ? 'FREE' : 'AD'}</span></button>
        <button class="fm-dock-btn fm-dock-pop" data-act="pop" data-ref="pop">${SVG_POP}<span>Pop Small</span><span class="fm-corner-badge is-free">${this.freePopsLeft > 0 ? 'FREE' : 'AD'}</span></button>
        <button class="fm-dock-btn fm-dock-restart" data-act="restart">${SVG_RESTART}</button>
      </div>
    `;

    this.rootEl.appendChild(play);
    this.canvas = play.querySelector<HTMLCanvasElement>('[data-ref="canvas"]');
    this.ctx = this.canvas?.getContext('2d') ?? null;
    this.nextCanvas = play.querySelector<HTMLCanvasElement>('[data-ref="next"]');
    this.scoreValEl = play.querySelector<HTMLElement>('[data-ref="score"]');
    this.bestValEl = play.querySelector<HTMLElement>('[data-ref="best"]');
    this.popBtnEl = play.querySelector<HTMLButtonElement>('[data-ref="pop"]');
    this.upgradeBtnEl = play.querySelector<HTMLButtonElement>('[data-ref="upgrade"]');
    this.shakeBtnEl = play.querySelector<HTMLButtonElement>('[data-ref="shake"]');
    this.feverFillEl = play.querySelector<HTMLElement>('[data-ref="fever"]');
    this.orderTextEl = play.querySelector<HTMLElement>('[data-ref="order"]');

    play.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLElement>('[data-act]');
      if (!btn) return;
      this.audio.unlock();
      const act = btn.dataset.act;
      if (act === 'home') {
        this.audio.click();
        this.goHome();
      } else if (act === 'settings') {
        this.audio.click();
        this.modal = 'settings';
        this.renderModalOnly();
      } else if (act === 'shake') {
        this.triggerShake();
      } else if (act === 'upgrade') {
        void this.armUpgradeBooster();
      } else if (act === 'pop') {
        void this.triggerPopSmallest();
      } else if (act === 'restart') {
        this.audio.click();
        this.startNewGame();
      } else if (act === 'swap-next') {
        if (!this.gameOverTriggered && this.modal === 'none') {
          const tmp = this.currentTier;
          this.currentTier = this.nextTier;
          this.nextTier = tmp;
          this.audio.click();
          this.sdk.vibrate?.('light');
          this.drawNextPreview();
          this.showToast('Swapped fruit!');
        }
      } else if (act === 'evo') {
        this.audio.click();
        this.modal = 'evo';
        this.renderModalOnly();
      }
    });

    if (this.canvas) {
      this.canvas.addEventListener('pointerdown', this.onPointerDown);
      this.canvas.addEventListener('pointermove', this.onPointerMove);
      this.canvas.addEventListener('pointerup', this.onPointerUp);
      this.canvas.addEventListener('pointercancel', this.onPointerCancel);

      const stageWrap = this.canvas.parentElement;
      if (stageWrap) {
        this.resizeObs = new ResizeObserver(() => {
          window.requestAnimationFrame(() => {
            if (!this.destroyed) this.resizeCanvas();
          });
        });
        this.resizeObs.observe(stageWrap);
      }
      this.resizeCanvas();
    }

    this.drawNextPreview();
    this.drawEvoBar();
  }

  private drawEvoBar(): void {
    const evoCanvas = this.rootEl.querySelector<HTMLCanvasElement>('[data-ref="evo-bar"]');
    if (evoCanvas) {
      const ectx = evoCanvas.getContext('2d');
      if (ectx) {
        ectx.setTransform(2, 0, 0, 2, 0, 0);
        ectx.clearRect(0, 0, 380, 32);
        const count = 10;
        const step = 380 / count;
        for (let i = 0; i < count; i++) {
          const cx = step * (i + 0.5);
          const rad = 7.8 + i * 0.42;
          this.drawFruit(ectx, cx, 18.5, rad, FRUITS[i], 0, 1, 0, false, false, false, true);
          if (i < count - 1) {
            ectx.fillStyle = 'rgba(255, 255, 255, 0.55)';
            ectx.font = '900 10px Nunito, sans-serif';
            ectx.textAlign = 'center';
            ectx.textBaseline = 'middle';
            ectx.fillText('›', cx + step * 0.5, 17);
          }
        }
      }
    }
  }

  private renderModalOnly(): void {
    const old = this.rootEl.querySelector('.fm-modal-backdrop');
    if (old) old.remove();
    if (this.modal === 'none') return;

    const backdrop = document.createElement('div');
    backdrop.className = 'fm-modal-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    const card = document.createElement('div');
    card.className = 'fm-modal';

    if (this.modal === 'themes') {
      card.innerHTML = `
        <div class="fm-modal-head">
          <h2 class="fm-modal-title">Themes</h2>
          <button class="fm-close-btn" data-close="1">✕</button>
        </div>
        <div class="fm-theme-list">
          ${THEMES.map(
            (t) => `
            <button class="fm-theme-opt ${this.save.theme === t.id ? 'active' : ''}" data-theme-id="${t.id}">
              <span>${t.name}</span>
              <span class="fm-swatch-row">${t.swatches.map((s) => `<span class="fm-swatch" style="background:${s}"></span>`).join('')}</span>
            </button>
          `,
          ).join('')}
        </div>
      `;
      card.addEventListener('click', (e) => {
        const opt = (e.target as HTMLElement).closest<HTMLElement>('[data-theme-id]');
        if (opt?.dataset.themeId) {
          this.audio.click();
          this.save.theme = opt.dataset.themeId as ThemeId;
          this.audio.setTheme(this.save.theme);
          this.rootEl.dataset.theme = this.save.theme;
          const chosen = THEMES.find((t) => t.id === this.save.theme) ?? THEMES[0];
          this.rootEl.style.setProperty(
            '--fm-bg-img',
            chosen.bgImage ? `url('${publicAssetUrl(chosen.bgImage)}')` : 'none',
          );
          this.persistSave();
          this.renderModalOnly();
        }
      });
    } else if (this.modal === 'settings') {
      card.innerHTML = `
        <div class="fm-modal-head">
          <h2 class="fm-modal-title">Sound & Settings</h2>
          <button class="fm-close-btn" data-close="1">✕</button>
        </div>
        <div class="fm-slider-group">
          <div class="fm-slider-label"><span>Background Music</span><span data-ref="bgm-pct">${Math.round(this.save.bgmVolume * 100)}%</span></div>
          <input class="fm-slider" type="range" min="0" max="100" value="${Math.round(this.save.bgmVolume * 100)}" data-slider="bgm" />
        </div>
        <div class="fm-slider-group">
          <div class="fm-slider-label"><span>Sound Effects</span><span data-ref="sfx-pct">${Math.round(this.save.sfxVolume * 100)}%</span></div>
          <input class="fm-slider" type="range" min="0" max="100" value="${Math.round(this.save.sfxVolume * 100)}" data-slider="sfx" />
        </div>
        <button class="fm-btn-secondary" data-act="toggle-mute">${this.save.muted ? 'Unmute All Audio' : 'Mute All Audio'}</button>
        ${this.view === 'play' ? `<button class="fm-btn-secondary" data-act="open-themes">Change Theme</button>` : ''}
      `;
      card.addEventListener('input', (e) => {
        const input = e.target as HTMLInputElement;
        if (input.dataset.slider === 'bgm') {
          this.save.bgmVolume = Number(input.value) / 100;
          this.save.muted = false;
          this.audio.setMuted(false);
          this.audio.setBgmVolume(this.save.bgmVolume);
          const lbl = card.querySelector('[data-ref="bgm-pct"]');
          if (lbl) lbl.textContent = `${input.value}%`;
          this.persistSave();
        } else if (input.dataset.slider === 'sfx') {
          this.save.sfxVolume = Number(input.value) / 100;
          this.save.muted = false;
          this.audio.setMuted(false);
          this.audio.setSfxVolume(this.save.sfxVolume);
          const lbl = card.querySelector('[data-ref="sfx-pct"]');
          if (lbl) lbl.textContent = `${input.value}%`;
          this.persistSave();
        }
      });
      card.addEventListener('click', (e) => {
        const btn = (e.target as HTMLElement).closest<HTMLElement>('[data-act]');
        if (!btn) return;
        if (btn.dataset.act === 'toggle-mute') {
          this.toggleMute();
          this.renderModalOnly();
        } else if (btn.dataset.act === 'open-themes') {
          this.audio.click();
          this.modal = 'themes';
          this.renderModalOnly();
        }
      });
    } else if (this.modal === 'evo') {
      card.innerHTML = `
        <div class="fm-modal-head">
          <h2 class="fm-modal-title">Fruit Evolution</h2>
          <button class="fm-close-btn" data-close="1">✕</button>
        </div>
        <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:8px;max-height:380px;overflow-y:auto;">
          ${FRUITS.map(
            (f) => `
            <div style="${f.tier === 10 ? 'grid-column:span 2;background:linear-gradient(135deg,rgba(255,212,0,0.22),rgba(255,115,0,0.22));border:1.5px solid rgba(255,212,59,0.65);' : 'background:rgba(128,128,128,0.14);'}display:flex;align-items:center;gap:8px;padding:6px 10px;border-radius:12px;">
              <canvas width="72" height="72" data-evo-tier="${f.tier}" style="width:32px;height:32px;flex-shrink:0;"></canvas>
              <span style="font-size:0.82rem;font-weight:800;flex:1;white-space:nowrap;">${f.name}</span>
              <span style="font-size:0.74rem;font-weight:900;color:${f.tier === 10 ? '#ffd43b' : 'inherit'};opacity:${f.tier === 10 ? 1 : 0.78};">+${f.points}</span>
            </div>
          `,
          ).join('')}
        </div>
        <button class="fm-btn-primary" data-close="1">Back to Jar</button>
      `;
      card.querySelectorAll<HTMLCanvasElement>('[data-evo-tier]').forEach((cv) => {
        const tier = Number(cv.dataset.evoTier);
        const ectx = cv.getContext('2d');
        if (ectx && FRUITS[tier]) {
          ectx.setTransform(2, 0, 0, 2, 0, 0);
          this.drawFruit(ectx, 18, 20.5, 12.2, FRUITS[tier], 0, 1, 0, false, false, false, true);
        }
      });
    } else if (this.modal === 'how') {
      card.innerHTML = `
        <div class="fm-modal-head">
          <h2 class="fm-modal-title">How to Play</h2>
          <button class="fm-close-btn" data-close="1">✕</button>
        </div>
        <ul class="fm-rules-list">
          <li>Slide your finger or tap anywhere to aim and drop the fruit into the jar.</li>
          <li>When two identical fruits touch, they merge into the next bigger fruit!</li>
          <li>Complete <strong>🎯 Fruit Orders</strong> and fill the <strong>🔥 Juicy Fever Bar</strong> for <strong>10s 2× Score + a Golden Wild Fruit</strong> that merges with ANY fruit!</li>
          <li>Use <strong>✨ Evolve +1</strong> to tap &amp; upgrade any fruit, <strong>Shake</strong> to settle gaps, or <strong>Pop Small</strong> to clear space!</li>
        </ul>
        <button class="fm-btn-primary" data-close="1">Got It!</button>
      `;
    } else if (this.modal === 'gameover') {
      const isNewBest = this.score > 0 && this.score >= this.save.bestScore;
      card.classList.add('fm-modal-banner');
      card.innerHTML = `
        <div class="fm-go-hero ${isNewBest ? 'is-best' : ''}">
          <div class="fm-go-kicker">${isNewBest ? '🏆 NEW RECORD!' : 'ROUND COMPLETE'}</div>
          <h2 class="fm-go-title">${isNewBest ? 'JUICY HIGH SCORE!' : 'JAR FULL!'}</h2>
        </div>
        <div class="fm-go-body">
          <div class="fm-over-stats">
            <div class="fm-over-card">
              <span class="fm-score-label">SCORE</span>
              <span class="fm-score-val">${this.score.toLocaleString()}</span>
            </div>
            <div class="fm-over-card is-gold">
              <span class="fm-score-label">BEST</span>
              <span class="fm-score-val">${this.save.bestScore.toLocaleString()}</span>
            </div>
          </div>
          ${
            !this.revivedThisRun
              ? `<button class="fm-btn-primary" data-act="revive">✨ Continue & Clear Top (AD)</button>`
              : ''
          }
          <button class="fm-btn-primary is-green" data-act="again">🍉 Play Again</button>
          <button class="fm-btn-secondary" data-act="go-home">Back to Home</button>
        </div>
      `;
      card.addEventListener('click', (e) => {
        const btn = (e.target as HTMLElement).closest<HTMLElement>('[data-act]');
        if (!btn) return;
        this.audio.click();
        if (btn.dataset.act === 'revive') {
          void this.handleRevive();
        } else if (btn.dataset.act === 'again') {
          this.startNewGame();
        } else if (btn.dataset.act === 'go-home') {
          this.goHome();
        }
      });
    }

    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop && this.modal !== 'gameover') {
        this.modal = 'none';
        this.renderModalOnly();
      } else if ((e.target as HTMLElement).closest('[data-close]')) {
        this.audio.click();
        this.modal = 'none';
        this.renderModalOnly();
      }
    });

    backdrop.appendChild(card);
    this.rootEl.appendChild(backdrop);
  }

  private toggleMute(): void {
    this.save.muted = !this.save.muted;
    this.audio.setMuted(this.save.muted);
    this.persistSave();
    const muteBtn = this.rootEl.querySelector('[data-act="mute"]');
    if (muteBtn) muteBtn.innerHTML = this.save.muted ? SVG_SOUND_OFF : SVG_SOUND_ON;
  }

  private resizeCanvas(): void {
    if (!this.canvas || !this.canvas.parentElement) return;
    const rect = this.canvas.parentElement.getBoundingClientRect();
    const w = Math.max(240, Math.floor(rect.width));
    const h = Math.max(300, Math.floor(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.floor(w * dpr);
    const targetH = Math.floor(h * dpr);

    const oldW = this.worldW;
    const oldJarLeft = this.jarLeft;
    const oldJarW = Math.max(1, this.jarRight - this.jarLeft);
    const dimsChanged = this.canvas.width !== targetW || this.canvas.height !== targetH || this.worldW !== w || this.worldH !== h;

    if (dimsChanged) {
      this.canvas.width = targetW;
      this.canvas.height = targetH;
      if (this.ctx) {
        this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    }

    this.worldW = w;
    this.worldH = h;
    // Keep crisp portrait-proportioned crystal jar on widescreen/desktop while filling mobile cleanly!
    const padX = Math.max(12, Math.floor(w * 0.04));
    const maxJarW = Math.min(w - padX * 2, Math.max(336, Math.floor(h * 0.78)));
    const jarW = Math.max(220, maxJarW);
    this.jarLeft = Math.floor((w - jarW) / 2);
    this.jarRight = this.jarLeft + jarW;
    this.jarTop = 64;
    this.jarBottom = h - 12;
    this.dangerY = this.jarTop + 34;

    if (oldW > 0 && this.bodies.length > 0 && dimsChanged) {
      for (const b of this.bodies) {
        const rel = (b.x - oldJarLeft) / oldJarW;
        b.x = Math.max(this.jarLeft + b.r, Math.min(this.jarRight - b.r, this.jarLeft + rel * jarW));
        b.y = Math.min(this.jarBottom - b.r, b.y);
      }
    }
    this.aimX = Math.max(this.jarLeft + 24, Math.min(this.jarRight - 24, this.aimX));
    if (dimsChanged) {
      this.draw(performance.now());
    }
  }

  private getCanvasX(e: PointerEvent): number {
    if (!this.canvas) return this.worldW / 2;
    const rect = this.canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const r = FRUITS[this.currentTier].radius;
    return Math.max(this.jarLeft + r + 4, Math.min(this.jarRight - r - 4, x));
  }

  private onPointerDown = (e: PointerEvent): void => {
    if (this.modal !== 'none' || this.gameOverTriggered) return;
    this.audio.unlock();
    if (this.upgradeMode && this.canvas) {
      const rect = this.canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      let hit: FruitBody | null = null;
      let bestD = Infinity;
      for (const b of this.bodies) {
        if (b.tier >= FRUITS.length - 1) continue;
        const d = Math.hypot(b.x - px, b.y - py);
        if (d <= b.r + 14 && d < bestD) {
          bestD = d;
          hit = b;
        }
      }
      if (hit) {
        this.upgradeMode = false;
        this.upgradeBtnEl?.classList.remove('is-armed');
        hit.tier = Math.min(FRUITS.length - 1, hit.tier + 1);
        hit.r = this.fruitR(hit.tier);
        hit.popT = 0;
        hit.scale = 0.4;
        hit.squash = 0.25;
        hit.happyUntil = performance.now() + 900;
        const spec = FRUITS[hit.tier];
        this.spawnBurst(hit.x, hit.y, '#ffd400', 18, hit.r * 2.2);
        this.audio.merge(hit.tier, 2);
        this.sdk.vibrate?.('heavy');
        this.addScore(spec.points * 2, hit.x, hit.y - hit.r * 0.5, '✨ EVOLVED!', true);
        this.checkOrderAndFever(hit.tier, hit.x, hit.y);
      } else {
        this.upgradeMode = false;
        this.upgradeBtnEl?.classList.remove('is-armed');
        this.freeUpgradesLeft += 1;
        this.syncUpgradeBadge();
        this.showToast('Upgrade cancelled');
      }
      return;
    }
    this.isDragging = true;
    this.aimX = this.getCanvasX(e);
    this.canvas?.setPointerCapture?.(e.pointerId);
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (!this.isDragging || this.modal !== 'none') return;
    this.aimX = this.getCanvasX(e);
  };

  private onPointerUp = (e: PointerEvent): void => {
    if (!this.isDragging) return;
    this.isDragging = false;
    this.aimX = this.getCanvasX(e);
    this.tryDropFruit();
  };

  private onPointerCancel = (): void => {
    this.isDragging = false;
  };

  private getOrderReward(): number {
    return 150 + this.ordersCompleted * 75 + this.orderTier * 30;
  }

  private syncOrderAndFeverUi(): void {
    if (this.feverFillEl) {
      const pct = this.feverTimer > 0 ? Math.round((this.feverTimer / 10) * 100) : Math.round(this.fever);
      this.feverFillEl.style.width = `${Math.max(0, Math.min(100, pct))}%`;
      this.feverFillEl.classList.toggle('is-fever', this.feverTimer > 0);
    }
    if (this.orderTextEl) {
      this.orderTextEl.textContent =
        this.feverTimer > 0
          ? `🔥 FEVER 2× (${Math.ceil(this.feverTimer)}s)${this.nextDropIsWild ? ' • ⭐ WILD!' : ''}`
          : `🎯 Merge ${FRUITS[this.orderTier].name} → +${this.getOrderReward()}`;
    }
  }

  private checkOrderAndFever(mergedTier: number, x: number, y: number): void {
    if (mergedTier >= this.orderTier) {
      const rew = this.getOrderReward();
      this.ordersCompleted += 1;
      this.orderTier = Math.min(9, 3 + (this.ordersCompleted % 6));
      this.addScore(rew, x, y - 34, '🎯 ORDER!', true);
      this.fever = Math.min(100, this.fever + 25);
    }
    if (this.feverTimer <= 0) {
      this.fever = Math.min(100, this.fever + 12 + mergedTier * 4);
      if (this.fever >= 100) {
        this.fever = 100;
        this.feverTimer = 10;
        this.nextDropIsWild = true;
        this.showToast('🔥 JUICY FEVER 2× + ⭐ GOLDEN WILD READY!');
        this.audio.merge(8, 3);
      }
    }
    this.syncOrderAndFeverUi();
  }

  private syncUpgradeBadge(): void {
    if (!this.upgradeBtnEl) return;
    const tag = this.upgradeBtnEl.querySelector('.fm-corner-badge');
    if (tag) {
      tag.textContent = this.freeUpgradesLeft > 0 ? 'FREE' : 'AD';
      tag.className = `fm-corner-badge ${this.freeUpgradesLeft > 0 ? 'is-free' : 'is-ad'}`;
    }
  }

  private async armUpgradeBooster(): Promise<void> {
    if (this.gameOverTriggered || this.bodies.length === 0) {
      this.showToast('Drop a fruit first!');
      return;
    }
    if (this.upgradeMode) {
      this.upgradeMode = false;
      this.upgradeBtnEl?.classList.remove('is-armed');
      this.freeUpgradesLeft += 1;
      this.syncUpgradeBadge();
      return;
    }
    if (this.freeUpgradesLeft <= 0) {
      const res = await this.sdk.requestRewarded?.('fruit_merge_upgrade');
      if (res === 'dismissed') return;
    } else {
      this.freeUpgradesLeft -= 1;
    }
    this.upgradeMode = true;
    this.upgradeBtnEl?.classList.add('is-armed');
    this.syncUpgradeBadge();
    this.showToast('✨ Tap any fruit in the jar to Evolve +1!');
  }

  private tryDropFruit(): void {
    if (this.dropCooldown > 0 || this.gameOverTriggered || this.modal !== 'none') return;
    const isWild = this.nextDropIsWild;
    if (isWild) {
      this.nextDropIsWild = false;
      this.syncOrderAndFeverUi();
    }
    const rad = isWild ? this.fruitR(2) : this.fruitR(this.currentTier);
    const x = Math.max(this.jarLeft + rad + 2, Math.min(this.jarRight - rad - 2, this.aimX));
    this.bodies.push({
      id: this.nextId++,
      tier: isWild ? 2 : this.currentTier,
      x,
      y: this.jarTop - 16,
      vx: (Math.random() - 0.5) * 10,
      vy: 65,
      r: rad,
      angle: 0,
      va: (Math.random() - 0.5) * 0.6,
      scale: 1,
      popT: 1,
      squash: -0.16,
      bornAt: performance.now(),
      happyUntil: 0,
      aboveTime: 0,
      isWild,
    });
    this.audio.drop(isWild ? 4 : this.currentTier);
    this.sdk.vibrate?.('light');
    this.dropCooldown = 0.40;
    if (!isWild) {
      this.currentTier = this.nextTier;
      this.nextTier = this.pickSpawnTier();
      this.drawNextPreview();
    }
  }

  private triggerShake(): void {
    if (this.shakeCooldown > 0 || this.bodies.length === 0 || this.gameOverTriggered) return;
    this.audio.shake();
    this.shakeCooldown = 8;
    this.jarShakeAmt = 10;
    for (const b of this.bodies) {
      b.vy -= 180 + Math.random() * 110;
      b.vx += (Math.random() - 0.5) * 200;
    }
    this.showToast('Jar shaken!');
  }

  private async triggerPopSmallest(): Promise<void> {
    if (this.gameOverTriggered || this.bodies.length === 0) {
      this.showToast('Drop some fruits first!');
      return;
    }
    if (this.freePopsLeft <= 0) {
      const res = await this.sdk.requestRewarded?.('fruit_merge_pop_small');
      if (res === 'dismissed') {
        this.showToast('Reward cancelled');
        return;
      }
    } else {
      this.freePopsLeft -= 1;
    }

    const sorted = [...this.bodies].sort((a, b) => a.tier - b.tier || a.y - b.y);
    const targets = sorted.slice(0, Math.min(3, sorted.length));
    const targetIds = new Set(targets.map((t) => t.id));
    for (const t of targets) {
      this.spawnBurst(t.x, t.y, FRUITS[t.tier].color, 12);
    }
    this.bodies = this.bodies.filter((b) => !targetIds.has(b.id));
    this.audio.popSmall();
    this.showToast(`Popped ${targets.length} small fruit${targets.length > 1 ? 's' : ''}!`);
    if (this.popBtnEl) {
      const tag = this.popBtnEl.querySelector('.fm-corner-badge');
      if (tag) {
        tag.textContent = this.freePopsLeft > 0 ? 'FREE' : 'AD';
        tag.className = `fm-corner-badge ${this.freePopsLeft > 0 ? 'is-free' : 'is-ad'}`;
      }
    }
  }

  private async handleRevive(): Promise<void> {
    const res = await this.sdk.requestRewarded?.('fruit_merge_revive');
    if (res === 'dismissed') {
      this.showToast('Revive cancelled');
      return;
    }
    this.revivedThisRun = true;
    this.gameOverTriggered = false;
    this.modal = 'none';
    this.renderModalOnly();

    // Clear the highest 45% of fruits so the player has breathing room
    const sortedByHeight = [...this.bodies].sort((a, b) => a.y - b.y);
    const removeCount = Math.max(2, Math.ceil(sortedByHeight.length * 0.45));
    const toRemove = new Set(sortedByHeight.slice(0, removeCount).map((b) => b.id));
    for (const b of this.bodies) {
      if (toRemove.has(b.id)) {
        this.spawnBurst(b.x, b.y, FRUITS[b.tier].color, 14);
      } else {
        b.aboveTime = 0;
      }
    }
    this.bodies = this.bodies.filter((b) => !toRemove.has(b.id));
    this.audio.popSmall();
    this.showToast('Top cleared! Keep merging!');
  }

  private addScore(pts: number, x: number, y: number, label?: string, banner = false): void {
    this.score += pts;
    if (this.score > this.save.bestScore) {
      this.save.bestScore = this.score;
      this.persistSave();
    }
    this.sdk.reportScore(this.score);
    if (this.scoreValEl) this.scoreValEl.textContent = this.score.toLocaleString();
    if (this.bestValEl) this.bestValEl.textContent = this.save.bestScore.toLocaleString();

    this.texts.push({
      x,
      y,
      text: label ? `${label} +${pts}` : `+${pts}`,
      color: banner ? '#ffd400' : '#ffffff',
      life: 0,
      maxLife: banner ? 1.15 : 0.85,
      banner,
    });
  }

  private spawnBurst(x: number, y: number, color: string, count: number, ringR = 0): void {
    if (ringR > 0) {
      this.rings.push({ x, y, maxR: ringR * 1.15, color, life: 0, maxLife: 0.44 });
      this.rings.push({ x, y, maxR: ringR * 0.72, color: '#fff8c5', life: 0, maxLife: 0.28 });
      this.mergeFlashes.push({ x, y, maxR: ringR * 0.88, color, life: 0, maxLife: 0.24 });
      this.clashVfx.spawnBlast(x, y, Math.max(34, ringR * 0.58), color, 'fire');
    } else {
      this.clashVfx.spawnHit(x, y, color, 1.15);
    }
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const spd = 110 + Math.random() * 210;
      const isDroplet = i % 3 !== 0;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 75,
        r: isDroplet ? 4.2 + Math.random() * 5.2 : 4.0 + Math.random() * 4.5,
        color: i % 4 === 0 ? '#fff7a6' : color,
        life: 0,
        maxLife: 0.52 + Math.random() * 0.3,
        star: !isDroplet,
        droplet: isDroplet,
        rot: Math.random() * Math.PI * 2,
      });
    }
  }

  private startLoop(): void {
    this.stopLoop();
    this.lastTime = performance.now();
    const tick = (now: number) => {
      if (this.destroyed) return;
      const dt = Math.min(0.033, Math.max(0.001, (now - this.lastTime) / 1000));
      this.lastTime = now;
      if (!this.paused && this.modal === 'none') {
        this.update(dt, now);
        this.draw(now);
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

  private update(dt: number, now: number): void {
    if (this.dropCooldown > 0) this.dropCooldown = Math.max(0, this.dropCooldown - dt);
    if (this.shakeCooldown > 0) {
      this.shakeCooldown = Math.max(0, this.shakeCooldown - dt);
      if (this.shakeBtnEl) this.shakeBtnEl.disabled = this.shakeCooldown > 0;
    } else if (this.shakeBtnEl && this.shakeBtnEl.disabled) {
      this.shakeBtnEl.disabled = false;
    }
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.comboCount = 0;
    }
    if (this.feverTimer > 0) {
      this.feverTimer = Math.max(0, this.feverTimer - dt);
      if (this.feverTimer === 0) this.fever = 0;
      this.syncOrderAndFeverUi();
    }
    if (this.jarShakeAmt > 0) {
      this.jarShakeAmt = Math.max(0, this.jarShakeAmt - dt * 28);
    }

    // Update particles, rings & floating texts
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      p.vy += 420 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.rot !== undefined) p.rot += dt * 7;
      if (p.life >= p.maxLife) this.particles.splice(i, 1);
    }
    for (let i = this.rings.length - 1; i >= 0; i--) {
      this.rings[i].life += dt;
      if (this.rings[i].life >= this.rings[i].maxLife) this.rings.splice(i, 1);
    }
    for (let i = this.mergeFlashes.length - 1; i >= 0; i--) {
      this.mergeFlashes[i].life += dt;
      if (this.mergeFlashes[i].life >= this.mergeFlashes[i].maxLife) this.mergeFlashes.splice(i, 1);
    }
    this.clashVfx.update(dt);
    for (let i = this.texts.length - 1; i >= 0; i--) {
      const t = this.texts[i];
      t.life += dt;
      t.y -= 42 * dt;
      if (t.life >= t.maxLife) this.texts.splice(i, 1);
    }

    if (this.gameOverTriggered || this.modal !== 'none') return;

    // Advance Act-1 Magnetic Merge Fusions and pop into the bigger fruit at peak!
    for (let i = this.fusions.length - 1; i >= 0; i--) {
      const f = this.fusions[i];
      f.life += dt;
      if (f.life >= f.maxLife) {
        this.fusions.splice(i, 1);
        this.completeMergeFusion(f, now);
      }
    }

    // Smooth analog stick aiming for controllers & handhelds
    const gp = this.sdk.getGamepadState?.();
    if (gp && gp.connected && Math.abs(gp.stickX) > 0.16) {
      const r = FRUITS[this.currentTier].radius;
      this.aimX = Math.max(
        this.jarLeft + r + 4,
        Math.min(this.jarRight - r - 4, this.aimX + gp.stickX * 290 * dt),
      );
    }

    // Adaptive substep physics: drops to 3 fast substeps + 1 pass when the jar pile is peacefully settled!
    let totalSpeedSq = 0;
    for (const b of this.bodies) {
      totalSpeedSq += b.vx * b.vx + b.vy * b.vy;
    }
    const isCalm = this.bodies.length > 4 && totalSpeedSq < 1800 && this.fusions.length === 0 && this.dropCooldown <= 0;
    const substeps = isCalm ? 3 : 8;
    const solverPasses = isCalm ? 1 : 2;
    const sdt = dt / substeps;
    const gravity = 1340;
    const mergedIds = new Set<number>();

    for (let step = 0; step < substeps; step++) {
      for (const b of this.bodies) {
        b.vy += gravity * sdt;
        b.x += b.vx * sdt;
        b.y += b.vy * sdt;
        b.angle += b.va * sdt;
        b.vx *= 0.9985;
        b.vy *= 0.9992;
        b.va *= 0.988;

        // Elastic overshoot pop-in spring curve when freshly merged!
        if (b.popT < 1) {
          b.popT = Math.min(1, b.popT + sdt * 3.8);
          const t = b.popT;
          // Springy Suika pop: 0.36 -> 1.30 -> 0.93 -> 1.05 -> 1.0
          b.scale = t >= 1 ? 1 : 1 - Math.exp(-t * 6.5) * Math.cos(t * Math.PI * 3.1) * 0.64;
        } else if (b.scale !== 1) {
          b.scale = 1;
        }
        // Subtle airborne stretch when falling quickly, damped jello decay on impact
        if (b.vy > 360 && b.y + b.r < this.jarBottom - 8) {
          const airStretch = -Math.min(0.11, (b.vy - 360) / 3800);
          b.squash += (airStretch - b.squash) * Math.min(1, sdt * 16);
        } else {
          b.squash *= Math.pow(0.035, sdt);
        }

        // Jar walls with crystal clink sound & wall rolling
        if (b.x - b.r < this.jarLeft) {
          const impact = Math.abs(b.vx);
          if (impact > 95 && step === 0) {
            this.audio.bounce(impact / 420, b.tier, 'wall');
            b.squash = Math.max(b.squash, Math.min(0.18, impact / 1600));
          }
          b.x = this.jarLeft + b.r;
          b.vx = Math.abs(b.vx) * 0.24;
          b.va += (b.vy * 0.015) / Math.max(14, b.r);
        } else if (b.x + b.r > this.jarRight) {
          const impact = Math.abs(b.vx);
          if (impact > 95 && step === 0) {
            this.audio.bounce(impact / 420, b.tier, 'wall');
            b.squash = Math.max(b.squash, Math.min(0.18, impact / 1600));
          }
          b.x = this.jarRight - b.r;
          b.vx = -Math.abs(b.vx) * 0.24;
          b.va -= (b.vy * 0.015) / Math.max(14, b.r);
        }

        // Jar floor with cushioned thump, jello squash & true rolling traction!
        if (b.y + b.r > this.jarBottom) {
          if (b.vy > 115 && step === 0) {
            this.audio.bounce(b.vy / 560, b.tier, 'floor');
            b.squash = Math.min(0.28, b.vy / 1280);
          }
          b.y = this.jarBottom - b.r;
          const floorBounce = Math.min(0.24, this.getDiff().bounce + 0.04);
          b.vy = Math.abs(b.vy) > 48 ? -Math.abs(b.vy) * floorBounce : 0;
          b.vx *= 0.945;
          // Sync spin cleanly to horizontal ground speed so fruits visibly roll!
          const targetVa = b.vx / Math.max(12, b.r);
          b.va += (targetVa - b.va) * 0.45;
          if (Math.abs(b.vx) < 2.2) {
            b.vx = 0;
            b.va *= 0.7;
          }
        }
      }

      // Circle-circle collisions (adaptive 1-2 solver passes for rock-solid snug stacking & high FPS!)
      for (let pass = 0; pass < solverPasses; pass++) {
        for (let i = 0; i < this.bodies.length; i++) {
          const a = this.bodies[i];
          if (mergedIds.has(a.id)) continue;
          for (let j = i + 1; j < this.bodies.length; j++) {
            const b = this.bodies[j];
            if (mergedIds.has(b.id)) continue;

            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const minDist = a.r + b.r;
            const distSq = dx * dx + dy * dy;

            if (distSq < minDist * minDist) {
              // Trigger 2-Act Magnetic Merge Fusion when two matching fruits OR a Golden Wild Fruit touch!
              const wildMerge = Boolean(a.isWild || b.isWild);
              const baseTier = wildMerge
                ? Math.max(a.isWild ? -1 : a.tier, b.isWild ? -1 : b.tier)
                : a.tier;
              if (
                ((wildMerge && baseTier >= 0) || a.tier === b.tier) &&
                baseTier < FRUITS.length - 1
              ) {
                mergedIds.add(a.id);
                mergedIds.add(b.id);
                const mx = (a.x + b.x) * 0.5;
                const my = (a.y + b.y) * 0.5;
                this.fusions.push({
                  tier: baseTier,
                  ax: a.x,
                  ay: a.y,
                  aAngle: a.angle,
                  bx: b.x,
                  by: b.y,
                  bAngle: b.angle,
                  mx,
                  my,
                  vx: (a.vx + b.vx) * 0.35,
                  vy: Math.min(0, (a.vy + b.vy) * 0.35) - 95,
                  r: Math.max(a.r, b.r),
                  life: 0,
                  maxLife: 0.115,
                });
                this.audio.mergeZip(baseTier);
                break;
              }

              const dist = Math.sqrt(distSq) || 0.001;
              const nx = dx / dist;
              const ny = dy / dist;
              const overlap = minDist - dist;

              const massA = a.r * a.r;
              const massB = b.r * b.r;
              const totalMass = massA + massB;
              const pushA = (overlap * massB) / totalMass;
              const pushB = (overlap * massA) / totalMass;

              a.x -= nx * pushA;
              a.y -= ny * pushA;
              b.x += nx * pushB;
              b.y += ny * pushB;

              // Keep inside walls/floor during relaxation so nothing pokes out
              a.x = Math.max(this.jarLeft + a.r, Math.min(this.jarRight - a.r, a.x));
              a.y = Math.min(this.jarBottom - a.r, a.y);
              b.x = Math.max(this.jarLeft + b.r, Math.min(this.jarRight - b.r, b.x));
              b.y = Math.min(this.jarBottom - b.r, b.y);

              if (pass === 0) {
                const rvx = b.vx - a.vx;
                const rvy = b.vy - a.vy;
                const velAlongNormal = rvx * nx + rvy * ny;
                if (velAlongNormal < 0) {
                  const impactSpeed = -velAlongNormal;
                  if (impactSpeed > 110 && step === 0) {
                    const jello = Math.min(0.26, impactSpeed / 1350);
                    a.squash = Math.max(a.squash, jello);
                    b.squash = Math.max(b.squash, jello);
                    this.audio.bounce(impactSpeed / 540, Math.min(a.tier, b.tier), 'fruit');
                  }
                  const restitution = impactSpeed > 65 ? this.getDiff().bounce : 0.02;
                  const jImp = (-(1 + restitution) * velAlongNormal) / (1 / massA + 1 / massB);
                  a.vx -= (jImp * nx) / massA;
                  a.vy -= (jImp * ny) / massA;
                  b.vx += (jImp * nx) / massB;
                  b.vy += (jImp * ny) / massB;

                  // Real tangential friction + rolling torque so fruits tumble naturally off shoulders!
                  const tx = -ny;
                  const ty = nx;
                  const vt = rvx * tx + rvy * ty;
                  const mu = 0.22;
                  const jt = Math.max(-Math.abs(jImp) * mu, Math.min(Math.abs(jImp) * mu, (-vt * 0.42) / (1 / massA + 1 / massB)));
                  a.vx -= (jt * tx) / massA;
                  a.vy -= (jt * ty) / massA;
                  b.vx += (jt * tx) / massB;
                  b.vy += (jt * ty) / massB;

                  const spinTransfer = (vt * 0.012);
                  a.va += spinTransfer / Math.max(14, a.r);
                  b.va -= spinTransfer / Math.max(14, b.r);
                }
              }
            }
          }
        }
      }
    }

    if (mergedIds.size > 0) {
      this.bodies = this.bodies.filter((b) => !mergedIds.has(b.id));
    }

    // Check overflow danger line (forgiving 2.2s grace for settled fruits)
    for (const b of this.bodies) {
      const age = now - b.bornAt;
      if (age > 950 && b.y - b.r < this.dangerY) {
        b.aboveTime += dt;
        if (b.aboveTime >= 2.2) {
          this.triggerGameOver();
          break;
        }
      } else {
        b.aboveTime = Math.max(0, b.aboveTime - dt * 2);
      }
    }
  }

  private completeMergeFusion(f: MergeFusionAnim, now: number): void {
    const nextTier = Math.min(FRUITS.length - 1, f.tier + 1);
    const spec = FRUITS[nextTier];
    const mRad = this.fruitR(nextTier);
    this.comboCount += 1;
    this.comboTimer = 1.35;
    const clampedX = Math.max(this.jarLeft + mRad, Math.min(this.jarRight - mRad, f.mx));
    const clampedY = Math.min(this.jarBottom - mRad, f.my);

    // Subtle Suika radial shock-nudge to neighboring fruits so big merges feel physically alive!
    const pushRange = mRad * 2.55;
    for (const other of this.bodies) {
      const dx = other.x - clampedX;
      const dy = other.y - clampedY;
      const dist = Math.hypot(dx, dy);
      if (dist > 0.1 && dist < pushRange) {
        const strength = (1 - dist / pushRange) * (115 + nextTier * 16);
        other.vx += (dx / dist) * strength;
        other.vy += (dy / dist) * strength - 32;
        other.squash = Math.max(other.squash, 0.14);
      }
    }

    this.bodies.push({
      id: this.nextId++,
      tier: nextTier,
      x: clampedX,
      y: clampedY,
      vx: f.vx,
      vy: f.vy,
      r: mRad,
      angle: 0,
      va: 0,
      scale: 0.36,
      popT: 0,
      squash: 0.28,
      bornAt: now,
      happyUntil: now + 760,
      aboveTime: 0,
    });

    const basePts = this.comboCount > 1 ? Math.round(spec.points * (1 + (this.comboCount - 1) * 0.35)) : spec.points;
    const feverMult = this.feverTimer > 0 ? 2 : 1;
    const bonus = Math.round(basePts * this.getDiff().scoreMult * feverMult);
    const bigMerge = this.comboCount >= 2 || nextTier >= 5 || feverMult > 1;
    const bannerText =
      nextTier >= 9
        ? `${spec.name.toUpperCase()}!`
        : this.comboCount > 1
          ? `JUICY ×${this.comboCount}!`
          : nextTier >= 4
            ? `${spec.name.toUpperCase()}!`
            : undefined;
    this.addScore(bonus, clampedX, clampedY - mRad * 0.55, bannerText, bigMerge);
    this.checkOrderAndFever(nextTier, clampedX, clampedY);

    const diffId = this.getDiff().id;
    if (this.score > (this.save.bestByDiff[diffId] ?? 0)) {
      this.save.bestByDiff[diffId] = this.score;
      this.persistSave();
    }
    if (nextTier >= 4 || this.comboCount >= 2) {
      this.jarShakeAmt = Math.max(this.jarShakeAmt, Math.min(10, 3.8 + nextTier * 0.72));
    }
    this.spawnBurst(clampedX, clampedY, spec.color, 14 + nextTier * 2, mRad * 2.15);
    this.audio.merge(nextTier, this.comboCount);
    this.sdk.vibrate?.(nextTier >= 7 ? 'heavy' : 'medium');
    if (nextTier >= 9) {
      this.showToast(`🎉 ${spec.name.toUpperCase()} MASTER!`);
      this.sdk.vibrate?.('success');
    }
  }

  private triggerGameOver(): void {
    this.gameOverTriggered = true;
    this.audio.gameOver();
    this.modal = 'gameover';
    this.renderModalOnly();
    void this.sdk.showInterstitial?.('fruit_merge_game_over');
  }

  private drawNextPreview(): void {
    if (!this.nextCanvas) return;
    const ctx = this.nextCanvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    ctx.clearRect(0, 0, 56, 56);
    this.drawFruit(ctx, 28, 32, 16.5, FRUITS[this.nextTier], 0, 1, 0, false, false, false, true);
  }

  private draw(now: number): void {
    if (!this.ctx) return;
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.worldW, this.worldH);

    ctx.save();
    if (this.jarShakeAmt > 0) {
      ctx.translate((Math.random() - 0.5) * this.jarShakeAmt, (Math.random() - 0.5) * this.jarShakeAmt * 0.5);
    }

    const isDark = this.save.theme === 'midnight-neon';

    // Open-top Sculpted Frosted-Crystal Orchard Vessel with optical glass sheen & drifting sunlit motes!
    const jarW = this.jarRight - this.jarLeft;
    const jarH = this.jarBottom - this.jarTop;
    ctx.save();
    // Subtle sunlit drifting orchard dust motes
    for (let i = 0; i < 8; i++) {
      const mx = ((i * 79.3 + 24) % Math.max(1, this.worldW - 24)) + 12 + Math.sin(now * 0.0012 + i) * 9;
      const my = this.worldH - (((now * 0.015 * (0.7 + (i % 3) * 0.3) + i * 87) % (this.worldH + 20)) - 10);
      const ma = 0.16 + 0.16 * Math.sin(now * 0.0028 + i * 1.7);
      ctx.fillStyle = isDark ? `rgba(255, 220, 130, ${ma})` : `rgba(255, 255, 230, ${ma + 0.12})`;
      ctx.beginPath();
      ctx.arc(mx, my, 2 + (i % 3) * 0.7, 0, Math.PI * 2);
      ctx.fill();
    }

    // Soft grounded shadow under crystal jar base
    ctx.fillStyle = 'rgba(20, 12, 6, 0.24)';
    ctx.beginPath();
    ctx.ellipse(this.jarLeft + jarW / 2, this.jarBottom + 5, jarW * 0.45, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Translucent orchard crystal glass body (lets sunlit orchard & juice splash shine softly through!)
    const jarGrad = ctx.createLinearGradient(0, this.jarTop, 0, this.jarBottom);
    jarGrad.addColorStop(0, isDark ? 'rgba(22, 14, 58, 0.56)' : 'rgba(255, 252, 244, 0.34)');
    jarGrad.addColorStop(0.55, isDark ? 'rgba(16, 10, 44, 0.64)' : 'rgba(255, 248, 232, 0.42)');
    jarGrad.addColorStop(1, isDark ? 'rgba(10, 6, 34, 0.76)' : 'rgba(240, 249, 255, 0.56)');
    ctx.beginPath();
    ctx.roundRect(this.jarLeft, this.jarTop, jarW, jarH, [6, 6, 28, 28]);
    ctx.fillStyle = jarGrad;
    ctx.fill();

    // Soft crystal glass edge rim (warm sunlit amber refraction + crisp specular glass lip)
    const traceVessel = () => {
      ctx.beginPath();
      ctx.moveTo(this.jarLeft - 6, this.jarTop);
      ctx.lineTo(this.jarLeft, this.jarTop + 6);
      ctx.lineTo(this.jarLeft, this.jarBottom - 26);
      ctx.quadraticCurveTo(this.jarLeft, this.jarBottom, this.jarLeft + 26, this.jarBottom);
      ctx.lineTo(this.jarRight - 26, this.jarBottom);
      ctx.quadraticCurveTo(this.jarRight, this.jarBottom, this.jarRight, this.jarBottom - 26);
      ctx.lineTo(this.jarRight, this.jarTop + 6);
      ctx.lineTo(this.jarRight + 6, this.jarTop);
    };

    ctx.lineCap = 'round';
    ctx.lineWidth = 6.5;
    ctx.strokeStyle = isDark ? 'rgba(253, 224, 71, 0.46)' : 'rgba(255, 255, 255, 0.58)';
    traceVessel();
    ctx.stroke();

    ctx.lineWidth = 2.2;
    ctx.strokeStyle = isDark ? 'rgba(255, 248, 200, 0.88)' : 'rgba(255, 255, 255, 0.94)';
    traceVessel();
    ctx.stroke();

    // Curved optical glass specular streaks along left & right inner glass walls
    const specL = ctx.createLinearGradient(this.jarLeft + 8, this.jarTop, this.jarLeft + 22, this.jarTop);
    specL.addColorStop(0, 'rgba(255, 255, 255, 0.28)');
    specL.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = specL;
    ctx.beginPath();
    ctx.roundRect(this.jarLeft + 9, this.jarTop + 14, 12, jarH - 40, 6);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.beginPath();
    ctx.roundRect(this.jarRight - 16, this.jarTop + 24, 5, jarH - 56, 3);
    ctx.fill();
    ctx.restore();

    // Danger dashed line
    let maxDanger = 0;
    for (const b of this.bodies) {
      if (b.aboveTime > maxDanger) maxDanger = b.aboveTime;
    }
    ctx.save();
    ctx.setLineDash([7, 7]);
    ctx.beginPath();
    ctx.moveTo(this.jarLeft + 6, this.dangerY);
    ctx.lineTo(this.jarRight - 6, this.dangerY);
    ctx.lineWidth = maxDanger > 0.2 ? 3 : 2;
    const pulse = maxDanger > 0.2 ? 0.55 + 0.45 * Math.sin(now * 0.015) : 0.45;
    ctx.strokeStyle = `rgba(239, 68, 68, ${pulse})`;
    ctx.stroke();
    ctx.restore();

    // Aim guide, precision ghost landing ring & current fruit (or Golden Wild Star!) waiting to drop
    if (!this.gameOverTriggered && this.dropCooldown <= 0.12) {
      const isWildDrop = this.nextDropIsWild;
      const spec = isWildDrop ? FRUITS[10] : FRUITS[this.currentTier];
      const aimRad = isWildDrop ? this.fruitR(2) : this.fruitR(this.currentTier);
      const clampedAim = Math.max(this.jarLeft + aimRad + 2, Math.min(this.jarRight - aimRad - 2, this.aimX));

      // Compute exact landing Y by checking highest resting body in the drop column
      let landY = this.jarBottom - aimRad - 2;
      for (const b of this.bodies) {
        const dx = Math.abs(b.x - clampedAim);
        const minDist = b.r + aimRad;
        if (dx < minDist) {
          const hitY = b.y - Math.sqrt(Math.max(0, minDist * minDist - dx * dx));
          if (hitY < landY && hitY > this.jarTop - aimRad) {
            landY = hitY;
          }
        }
      }

      ctx.save();
      // Glowing pearl bead drop guide
      const startY = this.jarTop - 6;
      for (let py = startY; py < landY - aimRad * 0.7; py += 14) {
        ctx.fillStyle = isDark ? 'rgba(255, 255, 255, 0.36)' : 'rgba(92, 52, 22, 0.28)';
        ctx.beginPath();
        ctx.arc(clampedAim, py, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }

      // Soft translucent ghost landing silhouette ring
      const pulseR = 1 + 0.045 * Math.sin(now * 0.008);
      ctx.globalAlpha = 0.26;
      ctx.fillStyle = spec.color;
      ctx.beginPath();
      ctx.arc(clampedAim, landY, aimRad * 0.94 * pulseR, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.62;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.2;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.arc(clampedAim, landY, aimRad * 0.96 * pulseR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      if (isWildDrop) {
        this.drawWildStarFruit(ctx, clampedAim, this.jarTop - 22, aimRad, now);
      } else {
        this.drawFruit(ctx, clampedAim, this.jarTop - 22, aimRad, spec, 0, 1);
      }
    }

    // Active fruits with jelly squash-and-stretch + danger & fresh-merge happy expressions!
    for (const b of this.bodies) {
      if (b.isWild) {
        this.drawWildStarFruit(ctx, b.x, b.y, b.r, now);
      } else {
        const isNervous = now - b.bornAt > 950 && b.y - b.r < this.dangerY + 24;
        const isHappy = !isNervous && now < b.happyUntil;
        const isBlinking = !isNervous && !isHappy && ((Math.floor(now / 140) + b.id * 7) % 29 === 0);
        this.drawFruit(ctx, b.x, b.y, b.r, FRUITS[b.tier], b.angle, b.scale, b.squash, isNervous, isBlinking, isHappy);
      }
      if (this.upgradeMode && b.tier < FRUITS.length - 1) {
        ctx.save();
        ctx.strokeStyle = `rgba(253, 224, 71, ${0.65 + 0.35 * Math.sin(now * 0.012)})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r + 3, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      if (b.aboveTime > 0.35) {
        const ratio = Math.min(1, b.aboveTime / 2.2);
        ctx.save();
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r + 4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = '#ef4444';
        ctx.stroke();
        ctx.restore();
      }
    }

    // Act-1 Magnetic Pull-In Merge Fusions (fruits visibly zip & swirl into each other with glowing energy!)
    for (const f of this.fusions) {
      const t = Math.min(1, f.life / f.maxLife);
      const ease = t * t * (3 - 2 * t);
      const ax = f.ax + (f.mx - f.ax) * ease;
      const ay = f.ay + (f.my - f.ay) * ease;
      const bx = f.bx + (f.mx - f.bx) * ease;
      const by = f.by + (f.my - f.by) * ease;
      const spec = FRUITS[f.tier];
      const nextSpec = FRUITS[Math.min(FRUITS.length - 1, f.tier + 1)];

      ctx.save();
      // Glowing fusion energy ribbon linking the two merging fruits (fast layered stroke — ZERO shadowBlur!)
      ctx.strokeStyle = `${nextSpec.color}66`;
      ctx.lineWidth = Math.max(8, f.r * 0.86 * (1 - t * 0.4));
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
      ctx.stroke();
      ctx.strokeStyle = '#fff9c4';
      ctx.lineWidth = Math.max(4, f.r * 0.44 * (1 - t * 0.4));
      ctx.stroke();
      ctx.restore();

      const shrink = 1 - ease * 0.35;
      const spin = ease * 1.4;
      this.drawFruit(ctx, ax, ay, f.r, spec, f.aAngle + spin, shrink, ease * 0.25, false, false, true);
      this.drawFruit(ctx, bx, by, f.r, spec, f.bAngle - spin, shrink, ease * 0.25, false, false, true);

      // Rising luminous white-gold flash core at midpoint right as they fuse!
      ctx.save();
      const fg = ctx.createRadialGradient(f.mx, f.my, 2, f.mx, f.my, f.r * (0.6 + ease * 1.15));
      fg.addColorStop(0, `rgba(255, 255, 255, ${0.4 + ease * 0.6})`);
      fg.addColorStop(0.55, `${nextSpec.color}aa`);
      fg.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(f.mx, f.my, f.r * (0.6 + ease * 1.15), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Act-2 Radiant Merge Flash Blooms
    for (const fl of this.mergeFlashes) {
      const t = fl.life / fl.maxLife;
      const rad = fl.maxR * (0.45 + 0.65 * (1 - Math.pow(1 - t, 3)));
      ctx.save();
      ctx.globalAlpha = Math.max(0, (1 - t) * 0.85);
      const fg = ctx.createRadialGradient(fl.x, fl.y, 1, fl.x, fl.y, rad);
      fg.addColorStop(0, '#ffffff');
      fg.addColorStop(0.42, '#fff5a8');
      fg.addColorStop(0.75, fl.color);
      fg.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(fl.x, fl.y, rad, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Expanding merge shockwave rings (ZERO shadowBlur!)
    for (const rg of this.rings) {
      const t = rg.life / rg.maxLife;
      const rad = rg.maxR * (0.25 + 0.75 * (1 - Math.pow(1 - t, 3)));
      ctx.save();
      ctx.globalAlpha = Math.max(0, (1 - t) * 0.3);
      ctx.strokeStyle = rg.color;
      ctx.lineWidth = Math.max(4, 12 * (1 - t));
      ctx.beginPath();
      ctx.arc(rg.x, rg.y, rad, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = Math.max(0, 1 - t);
      ctx.lineWidth = Math.max(2, 6 * (1 - t));
      ctx.stroke();
      ctx.restore();
    }

    // Glossy teardrop juice splash droplets & spinning star confetti
    for (const p of this.particles) {
      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(p.x, p.y);
      ctx.fillStyle = p.color;
      if (p.star) {
        ctx.rotate(p.rot ?? 0);
        const rr = p.r * 1.45 * (0.45 + 0.55 * alpha);
        ctx.beginPath();
        for (let k = 0; k < 4; k++) {
          const a = (k * Math.PI) / 2;
          ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
          ctx.lineTo(Math.cos(a + Math.PI / 4) * rr * 0.35, Math.sin(a + Math.PI / 4) * rr * 0.35);
        }
        ctx.closePath();
        ctx.fill();
      } else if (p.droplet) {
        // Glossy teardrop juice droplet stretched along its flight trajectory!
        const ang = Math.atan2(p.vy, p.vx);
        const spdStretch = Math.min(2.2, 1.15 + Math.hypot(p.vx, p.vy) / 280);
        const dr = p.r * (0.35 + 0.65 * alpha);
        ctx.rotate(ang);
        ctx.beginPath();
        ctx.ellipse(0, 0, dr * spdStretch, dr * 0.72, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
        ctx.beginPath();
        ctx.ellipse(dr * 0.28, -dr * 0.18, dr * 0.45, dr * 0.22, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.r * alpha, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Clash of Clans Billowing Sunburst & Smoke Puffs on Merges!
    this.clashVfx.draw(ctx);

    // Floating score popups & comic starburst merge banners
    for (const t of this.texts) {
      const alpha = Math.max(0, 1 - t.life / t.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(t.x, t.y);
      if (t.banner) {
        ctx.save();
        ctx.rotate(now * 0.0016);
        ctx.beginPath();
        for (let k = 0; k < 20; k++) {
          const a = (k * Math.PI) / 10;
          const rr = k % 2 === 0 ? 58 : 34;
          const bx = Math.cos(a) * rr;
          const by = Math.sin(a) * rr * 0.5;
          if (k === 0) ctx.moveTo(bx, by);
          else ctx.lineTo(bx, by);
        }
        ctx.closePath();
        const sg = ctx.createRadialGradient(0, 0, 4, 0, 0, 58);
        sg.addColorStop(0, '#fff7aa');
        sg.addColorStop(0.55, '#ff8800');
        sg.addColorStop(1, '#ff1e8a');
        ctx.fillStyle = sg;
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#ffffff';
        ctx.stroke();
        ctx.restore();
      }
      ctx.font = `800 ${t.banner ? 19 : 18}px Fredoka, Nunito, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#240844';
      ctx.strokeText(t.text, 0, 0);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, 0, 0);
      ctx.restore();
    }

    ctx.restore();
  }

  private traceFruitSilhouette(ctx: CanvasRenderingContext2D, tier: number, r: number): void {
    ctx.beginPath();
    if (tier === 0) {
      // 0. CHERRY — Twin-lobed heart-dipped plump ruby cherry!
      ctx.moveTo(0, -r * 0.72);
      ctx.bezierCurveTo(r * 0.36, -r * 1.06, r * 1.02, -r * 0.82, r * 0.98, -r * 0.08);
      ctx.bezierCurveTo(r * 0.94, r * 0.62, r * 0.44, r * 1.0, 0, r * 0.98);
      ctx.bezierCurveTo(-r * 0.44, r * 1.0, -r * 0.94, r * 0.62, -r * 0.98, -r * 0.08);
      ctx.bezierCurveTo(-r * 1.02, -r * 0.82, -r * 0.36, -r * 1.06, 0, -r * 0.72);
      ctx.closePath();
    } else if (tier === 1) {
      // 1. STRAWBERRY — Broad upper shoulders tapering smoothly to a plump pointed berry tip!
      ctx.moveTo(0, -r * 0.84);
      ctx.bezierCurveTo(r * 0.78, -r * 0.88, r * 1.04, -r * 0.38, r * 0.92, r * 0.14);
      ctx.bezierCurveTo(r * 0.76, r * 0.68, r * 0.28, r * 1.02, 0, r * 1.02);
      ctx.bezierCurveTo(-r * 0.28, r * 1.02, -r * 0.76, r * 0.68, -r * 0.92, r * 0.14);
      ctx.bezierCurveTo(-r * 1.04, -r * 0.38, -r * 0.78, -r * 0.88, 0, -r * 0.84);
      ctx.closePath();
    } else if (tier === 3) {
      // 3. TANGERINE — Flattened oblate citrus mandarin with subtle top navel dip!
      ctx.moveTo(0, -r * 0.82);
      ctx.bezierCurveTo(r * 0.64, -r * 0.94, r * 1.06, -r * 0.56, r * 1.05, r * 0.02);
      ctx.bezierCurveTo(r * 1.04, r * 0.66, r * 0.58, r * 0.92, 0, r * 0.92);
      ctx.bezierCurveTo(-r * 0.58, r * 0.92, -r * 1.04, r * 0.66, -r * 1.05, r * 0.02);
      ctx.bezierCurveTo(-r * 1.06, -r * 0.56, -r * 0.64, -r * 0.94, 0, -r * 0.82);
      ctx.closePath();
    } else if (tier === 4) {
      // 4. APPLE — Iconic twin-lobed apple shoulders with top stem dip & twin-lobed base!
      ctx.moveTo(0, -r * 0.7);
      ctx.bezierCurveTo(r * 0.42, -r * 1.05, r * 1.06, -r * 0.84, r * 1.0, -r * 0.1);
      ctx.bezierCurveTo(r * 0.94, r * 0.66, r * 0.48, r * 1.04, r * 0.16, r * 0.94);
      ctx.quadraticCurveTo(0, r * 0.86, -r * 0.16, r * 0.94);
      ctx.bezierCurveTo(-r * 0.48, r * 1.04, -r * 0.94, r * 0.66, -r * 1.0, -r * 0.1);
      ctx.bezierCurveTo(-r * 1.06, -r * 0.84, -r * 0.42, -r * 1.05, 0, -r * 0.7);
      ctx.closePath();
    } else if (tier === 5) {
      // 5. PEAR — Authentic tapered gourd/teardrop pear neck flowing into a plump lower belly!
      ctx.moveTo(0, -r * 1.0);
      ctx.bezierCurveTo(r * 0.4, -r * 0.98, r * 0.54, -r * 0.56, r * 0.66, -r * 0.22);
      ctx.bezierCurveTo(r * 0.86, r * 0.04, r * 1.04, r * 0.26, r * 0.98, r * 0.56);
      ctx.bezierCurveTo(r * 0.9, r * 0.92, r * 0.46, r * 1.02, 0, r * 0.99);
      ctx.bezierCurveTo(-r * 0.46, r * 1.02, -r * 0.9, r * 0.92, -r * 0.98, r * 0.56);
      ctx.bezierCurveTo(-r * 1.04, r * 0.26, -r * 0.86, r * 0.04, -r * 0.66, -r * 0.22);
      ctx.bezierCurveTo(-r * 0.54, -r * 0.56, -r * 0.4, -r * 0.98, 0, -r * 1.0);
      ctx.closePath();
    } else if (tier === 6) {
      // 6. PEACH — Velvety heart-cleft peach with plump top lobes & cute pointed bottom tip!
      ctx.moveTo(0, -r * 0.74);
      ctx.bezierCurveTo(r * 0.48, -r * 1.04, r * 1.04, -r * 0.66, r * 0.98, -r * 0.04);
      ctx.bezierCurveTo(r * 0.94, r * 0.54, r * 0.36, r * 0.9, 0, r * 1.03);
      ctx.bezierCurveTo(-r * 0.36, r * 0.9, -r * 0.94, r * 0.54, -r * 0.98, -r * 0.04);
      ctx.bezierCurveTo(-r * 1.04, -r * 0.66, -r * 0.48, -r * 1.04, 0, -r * 0.74);
      ctx.closePath();
    } else if (tier === 7) {
      // 7. PINEAPPLE — Plump scalloped golden tropical barrel oval!
      ctx.moveTo(0, -r * 0.9);
      ctx.bezierCurveTo(r * 0.74, -r * 0.9, r * 0.94, -r * 0.42, r * 0.92, r * 0.06);
      ctx.bezierCurveTo(r * 0.9, r * 0.68, r * 0.56, r * 1.0, 0, r * 1.0);
      ctx.bezierCurveTo(-r * 0.56, r * 1.0, -r * 0.9, r * 0.68, -r * 0.92, r * 0.06);
      ctx.bezierCurveTo(-r * 0.94, -r * 0.42, -r * 0.74, -r * 0.9, 0, -r * 0.9);
      ctx.closePath();
    } else if (tier === 8 || tier === 10) {
      // 8. CANTALOUPE / 10. ROYAL CROWN MELON — Sculpted 10-lobe fluted melon contour!
      const lobes = 10;
      for (let i = 0; i < lobes; i++) {
        const a1 = (i * Math.PI * 2) / lobes - Math.PI / 2;
        const aMid = ((i + 0.5) * Math.PI * 2) / lobes - Math.PI / 2;
        const a2 = ((i + 1) * Math.PI * 2) / lobes - Math.PI / 2;
        const rIn = r * 0.93;
        const rOut = r * 1.04;
        const x1 = Math.cos(a1) * rIn;
        const y1 = Math.sin(a1) * rIn * 0.96;
        const cx = Math.cos(aMid) * rOut;
        const cy = Math.sin(aMid) * rOut * 0.96;
        const x2 = Math.cos(a2) * rIn;
        const y2 = Math.sin(a2) * rIn * 0.96;
        if (i === 0) ctx.moveTo(x1, y1);
        ctx.quadraticCurveTo(cx, cy, x2, y2);
      }
      ctx.closePath();
    } else if (tier === 9) {
      // 9. WATERMELON — Plump iconic slightly oblong melon oval!
      ctx.ellipse(0, 0, r * 1.04, r * 0.95, 0, 0, Math.PI * 2);
    } else {
      ctx.arc(0, 0, r, 0, Math.PI * 2);
    }
  }

  private draw3DLeaf(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    len: number,
    wid: number,
    rot: number,
    brightCol = '#80ff9b',
    midCol = '#00e65c',
    darkCol = '#00702c',
  ): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    // Cast AO shadow beneath leaf
    ctx.fillStyle = 'rgba(10, 4, 28, 0.28)';
    ctx.beginPath();
    ctx.moveTo(0, len * 0.14);
    ctx.quadraticCurveTo(len * 0.5, -wid + len * 0.14, len, len * 0.14);
    ctx.quadraticCurveTo(len * 0.5, wid + len * 0.14, 0, len * 0.14);
    ctx.closePath();
    ctx.fill();

    // 3D glossy sculpted leaf gradient
    const lg = ctx.createLinearGradient(0, -wid, len, wid);
    lg.addColorStop(0, brightCol);
    lg.addColorStop(0.45, midCol);
    lg.addColorStop(1, darkCol);
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(len * 0.5, -wid, len, 0);
    ctx.quadraticCurveTo(len * 0.5, wid, 0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = darkCol;
    ctx.lineWidth = Math.max(1.1, len * 0.08);
    ctx.stroke();

    // Specular midrib vein
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.lineWidth = Math.max(0.9, len * 0.06);
    ctx.beginPath();
    ctx.moveTo(len * 0.12, 0);
    ctx.quadraticCurveTo(len * 0.45, -wid * 0.12, len * 0.82, 0);
    ctx.stroke();
    ctx.restore();
  }

  private drawFruit(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    r: number,
    spec: FruitSpec,
    angle: number,
    scale: number,
    squash = 0,
    nervous = false,
    blinking = false,
    happy = false,
    iconMode = false,
  ): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale * (1 + squash), scale * (1 - squash * 0.78));
    ctx.rotate(angle);

    // Primary Path: Genuine Blender 5.3 Cycles borderless 3D sculpted fruit + live expressive Pixar eyes!
    const sprite = getFruitSprite(spec.tier);
    if (sprite) {
      const fit = FRUIT_SPRITE_FIT[spec.tier] ?? { scale: 3.05, yShift: 0 };
      const sz = iconMode ? r * (spec.tier === 7 || spec.tier === 10 ? 2.65 : 2.52) : r * fit.scale;
      const yShift = iconMode ? (spec.tier === 7 || spec.tier === 10 ? -r * 0.14 : -r * 0.05) : r * fit.yShift;
      // Fast ambient contact shadow ellipse (replaces expensive per-fruit ctx.shadowBlur!)
      ctx.fillStyle = 'rgba(32, 18, 6, 0.16)';
      ctx.beginPath();
      ctx.ellipse(0, r * 0.14, r * 0.94, r * 0.88, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.drawImage(sprite, -sz * 0.5, -sz * 0.5 + yShift, sz, sz);

      const faceY = spec.tier === 0 ? 0.24 : spec.tier === 5 ? 0.18 : spec.tier === 7 || spec.tier === 10 ? 0.06 : 0.04;
      const faceScale = spec.tier === 0 ? 0.76 : 0.98;
      this.drawFruitFace(ctx, r * faceScale, faceY, nervous, blinking, happy);
      ctx.restore();
      return;
    }

    // SPECIAL TIER 0: 3D SCULPTED TWIN CHERRIES WITH ARCHED V-STEM + LEAF! (100% distinct from Apple!)
    if (spec.tier === 0) {
      // Arched 3D wooden V-stem joining both cherries
      ctx.strokeStyle = '#4d2208';
      ctx.lineWidth = Math.max(2, r * 0.14);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-r * 0.36, -r * 0.14);
      ctx.quadraticCurveTo(-r * 0.16, -r * 0.92, r * 0.08, -r * 1.12);
      ctx.moveTo(r * 0.44, -r * 0.04);
      ctx.quadraticCurveTo(r * 0.36, -r * 0.8, r * 0.08, -r * 1.12);
      ctx.stroke();
      this.draw3DLeaf(ctx, r * 0.08, -r * 1.06, r * 0.66, r * 0.25, -0.32);

      // Back right cherry + front hero left-center cherry
      const pair: [number, number, number][] = [
        [0.4, 0.22, 0.62],
        [-0.3, 0.24, 0.68],
      ];
      for (const [cx, cy, sr] of pair) {
        const px = cx * r;
        const py = cy * r;
        const cr = sr * r;
        ctx.fillStyle = 'rgba(20, 0, 18, 0.34)';
        ctx.beginPath();
        ctx.arc(px + cr * 0.06, py + cr * 0.14, cr * 1.02, 0, Math.PI * 2);
        ctx.fill();

        const cg = ctx.createRadialGradient(px - cr * 0.34, py - cr * 0.38, cr * 0.08, px, py + cr * 0.08, cr * 1.1);
        cg.addColorStop(0, '#ffffff');
        cg.addColorStop(0.2, '#ffb3c6');
        cg.addColorStop(0.52, '#ff1240');
        cg.addColorStop(0.86, '#8c0020');
        cg.addColorStop(1, '#ff6b8b');
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.arc(px, py, cr, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#660016';
        ctx.lineWidth = Math.max(1.2, r * 0.075);
        ctx.stroke();

        ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
        ctx.beginPath();
        ctx.ellipse(px - cr * 0.3, py - cr * 0.32, cr * 0.28, cr * 0.14, -0.5, 0, Math.PI * 2);
        ctx.fill();
      }
      this.drawFruitFace(ctx, r * 0.72, 0.34, nervous, blinking);
      ctx.restore();
      return;
    }

    // SPECIAL TIER 2: 3D SCULPTED 7-BERRY GRAPE CLUSTER!
    if (spec.tier === 2) {
      // Curly woody vine stem + 3D leaf at crown
      ctx.strokeStyle = '#4d2a0d';
      ctx.lineWidth = Math.max(2.2, r * 0.12);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.58);
      ctx.quadraticCurveTo(r * 0.08, -r * 1.05, r * 0.28, -r * 1.12);
      ctx.stroke();
      this.draw3DLeaf(ctx, r * 0.04, -r * 0.86, r * 0.62, r * 0.26, -0.35);

      const br = r * 0.44;
      const berries: [number, number][] = [
        [-0.5, -0.4],
        [0.5, -0.4],
        [0, -0.52],
        [-0.54, 0.14],
        [0.54, 0.14],
        [0, 0.62],
        [0, 0.06], // Front central hero berry
      ];
      for (const [bx, by] of berries) {
        const px = bx * r;
        const py = by * r;
        // Contact AO shadow for each individual 3D berry
        ctx.fillStyle = 'rgba(20, 4, 48, 0.34)';
        ctx.beginPath();
        ctx.arc(px + br * 0.06, py + br * 0.14, br * 1.02, 0, Math.PI * 2);
        ctx.fill();

        const gg = ctx.createRadialGradient(px - br * 0.34, py - br * 0.38, br * 0.08, px, py + br * 0.08, br * 1.08);
        gg.addColorStop(0, '#ffffff');
        gg.addColorStop(0.22, '#f0ccff');
        gg.addColorStop(0.55, spec.color);
        gg.addColorStop(0.88, spec.shade);
        gg.addColorStop(1, '#d896ff');
        ctx.fillStyle = gg;
        ctx.beginPath();
        ctx.arc(px, py, br, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#33006b';
        ctx.lineWidth = Math.max(1.2, r * 0.06);
        ctx.stroke();

        // Crisp liquid-candy specular highlight dot on each berry
        ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
        ctx.beginPath();
        ctx.ellipse(px - br * 0.3, py - br * 0.32, br * 0.26, br * 0.14, -0.5, 0, Math.PI * 2);
        ctx.fill();
      }
      // Expressive face right across the plush grape cluster!
      this.drawFruitFace(ctx, r * 0.92, 0.04, nervous, blinking);
      ctx.restore();
      return;
    }

    // PINEAPPLE DRAMATIC 5-BLADE SPIKY 3D TROPICAL CROWN (behind top edge!)
    if (spec.tier === 7) {
      const crownLeaves: [number, number, number][] = [
        [-0.42, -0.78, -0.72],
        [0.42, -0.78, 0.72],
        [-0.2, -0.86, -0.34],
        [0.2, -0.86, 0.34],
        [0, -0.92, 0],
      ];
      for (const [lx, ly, ang] of crownLeaves) {
        ctx.save();
        ctx.translate(lx * r, ly * r);
        ctx.rotate(ang);
        const h = ang === 0 ? r * 0.62 : Math.abs(ang) < 0.5 ? r * 0.52 : r * 0.42;
        const w = r * 0.18;
        const lg = ctx.createLinearGradient(-w, -h, w, 0);
        lg.addColorStop(0, '#a8ffbc');
        lg.addColorStop(0.45, '#00e65c');
        lg.addColorStop(1, '#006b2b');
        ctx.fillStyle = lg;
        ctx.strokeStyle = '#00471c';
        ctx.lineWidth = Math.max(1.4, r * 0.045);
        ctx.beginPath();
        ctx.moveTo(-w, r * 0.08);
        ctx.quadraticCurveTo(-w * 0.4, -h * 0.55, 0, -h);
        ctx.quadraticCurveTo(w * 0.4, -h * 0.55, w, r * 0.08);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

    // 1. Soft 3D Contact Drop Shadow beneath fruit silhouette
    ctx.save();
    ctx.translate(r * 0.04, r * 0.13);
    ctx.fillStyle = 'rgba(12, 6, 36, 0.3)';
    this.traceFruitSilhouette(ctx, spec.tier, r);
    ctx.fill();
    ctx.restore();

    // 2. 3D Extruded lower rim thickness contour
    ctx.save();
    ctx.translate(0, r * 0.065);
    ctx.fillStyle = spec.shade;
    this.traceFruitSilhouette(ctx, spec.tier, r);
    ctx.fill();
    ctx.restore();

    // 3. Multi-Stop Candy-Crush 3D Volumetric Jelly/Fruit Body Fill!
    const grad = ctx.createRadialGradient(-r * 0.34, -r * 0.4, r * 0.06, r * 0.06, r * 0.12, r * 1.18);
    if (spec.tier === 6) {
      // Peach velvety sunset pink-to-gold blush!
      grad.addColorStop(0, '#fff7d6');
      grad.addColorStop(0.22, '#ffd08a');
      grad.addColorStop(0.55, '#ff5ca8');
      grad.addColorStop(0.86, '#a81354');
      grad.addColorStop(1, '#ff9ec7');
    } else if (spec.tier === 5) {
      // Pear sunny chartreuse-to-golden-blush!
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.22, '#f5ffb3');
      grad.addColorStop(0.56, '#b8f200');
      grad.addColorStop(0.86, '#4f7a00');
      grad.addColorStop(1, '#d9ff66');
    } else {
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.16, spec.highlight);
      grad.addColorStop(0.5, spec.color);
      grad.addColorStop(0.84, spec.shade);
      grad.addColorStop(1, spec.highlight);
    }
    ctx.fillStyle = grad;
    this.traceFruitSilhouette(ctx, spec.tier, r);
    ctx.fill();

    // 4. Clipped Surface Sculpting, Bounce-Light Rim & Fruit Textures!
    ctx.save();
    this.traceFruitSilhouette(ctx, spec.tier, r);
    ctx.clip();

    // Bottom-right luminous subsurface bounce-light rim (Candy Crush 3D depth secret!)
    ctx.save();
    ctx.translate(r * 0.06, -r * 0.08);
    ctx.strokeStyle = spec.highlight;
    ctx.globalAlpha = 0.56;
    ctx.lineWidth = Math.max(2.2, r * 0.14);
    this.traceFruitSilhouette(ctx, spec.tier, r);
    ctx.stroke();
    ctx.restore();

    // Top-left crisp translucent Fresnel inner rim
    ctx.save();
    ctx.translate(-r * 0.04, r * 0.06);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = Math.max(1.5, r * 0.085);
    this.traceFruitSilhouette(ctx, spec.tier, r);
    ctx.stroke();
    ctx.restore();

    // Fruit-specific sculpted 3D surface textures!
    if (spec.tier === 1) {
      // STRAWBERRY: Dimpled recessed 3D golden seeds!
      const seeds: [number, number][] = [
        [-0.48, -0.32],
        [0.48, -0.32],
        [0, -0.44],
        [-0.56, 0.16],
        [0.56, 0.16],
        [-0.28, 0.54],
        [0.28, 0.54],
        [0, 0.74],
      ];
      for (const [sx, sy] of seeds) {
        const px = r * sx;
        const py = r * sy;
        ctx.fillStyle = 'rgba(110, 0, 28, 0.45)';
        ctx.beginPath();
        ctx.ellipse(px, py + r * 0.03, Math.max(1.3, r * 0.075), Math.max(1.7, r * 0.1), sx * 0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff59d';
        ctx.beginPath();
        ctx.ellipse(px, py, Math.max(1.1, r * 0.055), Math.max(1.5, r * 0.082), sx * 0.35, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (spec.tier === 3) {
      // TANGERINE: Subtle glossy citrus-peel micro-dimples!
      ctx.fillStyle = 'rgba(160, 48, 0, 0.22)';
      for (const [px, py] of [
        [-0.65, 0.32],
        [-0.48, 0.54],
        [0.64, 0.28],
        [0.46, 0.56],
        [0.68, -0.18],
        [-0.66, -0.22],
      ]) {
        ctx.beginPath();
        ctx.arc(px * r, py * r, Math.max(1.2, r * 0.042), 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (spec.tier === 6) {
      // PEACH: Sculpted 3D vertical cleft groove crease!
      ctx.strokeStyle = 'rgba(148, 12, 68, 0.35)';
      ctx.lineWidth = Math.max(2.2, r * 0.075);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.72);
      ctx.quadraticCurveTo(r * 0.34, -r * 0.1, r * 0.12, r * 0.92);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 240, 210, 0.45)';
      ctx.lineWidth = Math.max(1.6, r * 0.05);
      ctx.beginPath();
      ctx.moveTo(-r * 0.06, -r * 0.68);
      ctx.quadraticCurveTo(r * 0.26, -r * 0.1, r * 0.04, r * 0.88);
      ctx.stroke();
    } else if (spec.tier === 7) {
      // PINEAPPLE: Sculpted 3D quilted golden diamond scales!
      ctx.strokeStyle = 'rgba(148, 68, 0, 0.42)';
      ctx.lineWidth = Math.max(1.8, r * 0.042);
      for (const off of [-0.75, -0.38, 0, 0.38, 0.75]) {
        ctx.beginPath();
        ctx.moveTo(r * (off - 0.85), -r * 0.95);
        ctx.lineTo(r * (off + 0.85), r * 0.95);
        ctx.moveTo(r * (off + 0.85), -r * 0.95);
        ctx.lineTo(r * (off - 0.85), r * 0.95);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(255, 250, 180, 0.42)';
      for (const [dx, dy] of [
        [-0.42, -0.45],
        [0, -0.45],
        [0.42, -0.45],
        [-0.55, 0.42],
        [0.55, 0.42],
        [0, 0.66],
      ]) {
        ctx.beginPath();
        ctx.arc(dx * r, dy * r, r * 0.055, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (spec.tier === 8 || spec.tier === 10) {
      // CANTALOUPE / ROYAL CROWN MELON: Sculpted 3D meridian flutes!
      for (const rx of [-0.52, -0.22, 0.22, 0.52]) {
        ctx.strokeStyle = spec.tier === 10 ? 'rgba(150, 72, 0, 0.28)' : 'rgba(0, 92, 42, 0.3)';
        ctx.lineWidth = Math.max(2, r * 0.045);
        ctx.beginPath();
        ctx.moveTo(0, -r * 0.96);
        ctx.quadraticCurveTo(rx * r * 1.4, 0, 0, r * 0.96);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
        ctx.lineWidth = Math.max(1.4, r * 0.03);
        ctx.beginPath();
        ctx.moveTo(-r * 0.03, -r * 0.94);
        ctx.quadraticCurveTo((rx - 0.06) * r * 1.4, 0, -r * 0.03, r * 0.94);
        ctx.stroke();
      }
    } else if (spec.tier === 9) {
      // WATERMELON: Wavy curved 3D dark-emerald tiger stripes!
      ctx.strokeStyle = 'rgba(0, 62, 24, 0.66)';
      ctx.lineWidth = Math.max(3.2, r * 0.095);
      ctx.lineCap = 'round';
      for (const offset of [-0.6, -0.22, 0.22, 0.6]) {
        ctx.beginPath();
        ctx.moveTo(r * offset * 0.45, -r * 0.96);
        ctx.bezierCurveTo(
          r * (offset * 1.35 + 0.08),
          -r * 0.32,
          r * (offset * 1.35 - 0.08),
          r * 0.32,
          r * offset * 0.45,
          r * 0.96,
        );
        ctx.stroke();
      }
    }

    // Crisp Candy-Crush Liquid-Glaze Specular Window Highlight + Sparkle Dot!
    const glossY = spec.tier === 5 ? -r * 0.22 : -r * 0.38;
    const glossX = spec.tier === 5 ? -r * 0.26 : -r * 0.34;
    const gl = ctx.createLinearGradient(glossX - r * 0.24, glossY - r * 0.24, glossX + r * 0.24, glossY + r * 0.24);
    gl.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
    gl.addColorStop(0.55, 'rgba(255, 255, 255, 0.34)');
    gl.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = gl;
    ctx.beginPath();
    ctx.ellipse(glossX, glossY, r * 0.31, r * 0.16, -0.55, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.beginPath();
    ctx.arc(glossX - r * 0.18, glossY + r * 0.26, Math.max(1.5, r * 0.085), 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    // 5. Sleek glossy dark colored outline
    ctx.lineWidth = Math.max(1.7, r * 0.072);
    ctx.strokeStyle = spec.shade;
    ctx.lineJoin = 'round';
    this.traceFruitSilhouette(ctx, spec.tier, r);
    ctx.stroke();

    // 6. Sculpted 3D Stems, Calyx Crowns, Leaves & Royal Gold Crown!
    if (spec.tier === 0) {
      // Cherry graceful curved 3D wooden stem + arched leaf!
      ctx.strokeStyle = '#5c2c0c';
      ctx.lineWidth = Math.max(2, r * 0.14);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.72);
      ctx.quadraticCurveTo(r * 0.06, -r * 1.15, r * 0.38, -r * 1.24);
      ctx.stroke();
      this.draw3DLeaf(ctx, r * 0.08, -r * 0.92, r * 0.68, r * 0.28, -0.45);
    } else if (spec.tier === 1) {
      // Strawberry symmetrical 5-point scalloped 3D emerald calyx crown!
      ctx.fillStyle = 'rgba(80, 0, 20, 0.28)';
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.74, r * 0.62, r * 0.16, 0, 0, Math.PI * 2);
      ctx.fill();
      for (const [ang, len] of [
        [2.72, 0.56],
        [2.16, 0.44],
        [1.57, 0.38],
        [0.98, 0.44],
        [0.42, 0.56],
      ]) {
        this.draw3DLeaf(ctx, 0, -r * 0.84, r * len, r * 0.16, -ang);
      }
      // Small bright green calyx button
      ctx.fillStyle = '#00c853';
      ctx.strokeStyle = '#005c22';
      ctx.lineWidth = Math.max(1.2, r * 0.05);
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.85, r * 0.21, r * 0.1, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (spec.tier === 3) {
      // Tangerine recessed green citrus navel star + perked leaf!
      ctx.fillStyle = '#008c3a';
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.82, r * 0.19, r * 0.09, 0, 0, Math.PI * 2);
      ctx.fill();
      this.draw3DLeaf(ctx, r * 0.02, -r * 0.84, r * 0.54, r * 0.22, -0.42);
    } else if (spec.tier === 4 || spec.tier === 5) {
      // Apple / Pear curved 3D wooden stem + arched emerald leaf!
      const stemTop = spec.tier === 5 ? -r * 0.96 : -r * 0.74;
      ctx.fillStyle = 'rgba(80, 12, 12, 0.28)';
      ctx.beginPath();
      ctx.ellipse(0, stemTop + r * 0.04, r * 0.22, r * 0.08, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#6b3410';
      ctx.lineWidth = Math.max(2.4, r * 0.1);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, stemTop);
      ctx.quadraticCurveTo(r * 0.06, stemTop - r * 0.28, r * 0.18, stemTop - r * 0.34);
      ctx.stroke();
      this.draw3DLeaf(ctx, r * 0.04, stemTop - r * 0.1, r * 0.52, r * 0.21, -0.42);
    } else if (spec.tier === 6) {
      // Peach twin sculpted 3D leaves framing top cleft!
      this.draw3DLeaf(ctx, -r * 0.02, -r * 0.78, r * 0.5, r * 0.2, -2.65);
      this.draw3DLeaf(ctx, r * 0.02, -r * 0.78, r * 0.52, r * 0.21, -0.48);
    } else if (spec.tier === 8 || spec.tier === 9) {
      // Melon / Watermelon coiled 3D spiral vine tendril + leaf!
      ctx.strokeStyle = '#006b2e';
      ctx.lineWidth = Math.max(2.4, r * 0.06);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.92);
      ctx.bezierCurveTo(-r * 0.08, -r * 1.15, r * 0.22, -r * 1.2, r * 0.18, -r * 1.02);
      ctx.stroke();
      this.draw3DLeaf(ctx, -r * 0.02, -r * 0.94, r * 0.38, r * 0.16, -2.7);
    } else if (spec.tier === 10) {
      // ROYAL CROWN MELON — Ornate 3D Jeweled Golden Crown casting shadow!
      ctx.fillStyle = 'rgba(80, 28, 0, 0.38)';
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.84, r * 0.42, r * 0.1, 0, 0, Math.PI * 2);
      ctx.fill();

      const cg = ctx.createLinearGradient(-r * 0.38, -r * 1.22, r * 0.38, -r * 0.8);
      cg.addColorStop(0, '#fffce0');
      cg.addColorStop(0.45, '#ffd400');
      cg.addColorStop(1, '#c25900');
      ctx.fillStyle = cg;
      ctx.strokeStyle = '#6b2c00';
      ctx.lineWidth = Math.max(2, r * 0.032);
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(-r * 0.36, -r * 0.84);
      ctx.lineTo(-r * 0.42, -r * 1.18);
      ctx.lineTo(-r * 0.18, -r * 1.02);
      ctx.lineTo(0, -r * 1.26);
      ctx.lineTo(r * 0.18, -r * 1.02);
      ctx.lineTo(r * 0.42, -r * 1.18);
      ctx.lineTo(r * 0.36, -r * 0.84);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 3D Crown Jewels (Ruby, Sapphire, Emerald!)
      for (const [jx, jy, jc] of [
        [-0.22, -0.94, '#00aeff'],
        [0, -0.98, '#ff1744'],
        [0.22, -0.94, '#00e676'],
      ] as const) {
        ctx.fillStyle = jc;
        ctx.beginPath();
        ctx.arc(jx * r, jy * r, r * 0.065, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc((jx - 0.02) * r, (jy - 0.02) * r, r * 0.022, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 7. Expressive Candy-Crush 3D Glossy Glass Eyes & Cheeks!
    const faceYOff = spec.tier === 5 ? 0.24 : spec.tier === 1 ? -0.02 : 0.02;
    this.drawFruitFace(ctx, r, faceYOff, nervous, blinking);

    ctx.restore();
  }

  private drawWildStarFruit(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, now: number): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(now * 0.0022);
    ctx.fillStyle = 'rgba(255, 212, 0, 0.35)';
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd400';
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (let k = 0; k < 10; k++) {
      const a = (k * Math.PI) / 5 - Math.PI / 2;
      const rad = k % 2 === 0 ? r * 1.05 : r * 0.56;
      if (k === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
      else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-r * 0.2, -r * 0.22, r * 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawFruitFace(
    ctx: CanvasRenderingContext2D,
    r: number,
    yOff: number,
    nervous: boolean,
    blinking: boolean,
    happy = false,
  ): void {
    const eyeX = r * 0.29;
    const eyeY = r * (yOff - 0.04);
    const eyeR = Math.max(2.0, r * 0.115);

    // Fast translucent rosy cheeks (ZERO per-fruit createRadialGradient allocations!)
    ctx.fillStyle = happy ? 'rgba(255, 62, 130, 0.54)' : 'rgba(255, 82, 138, 0.36)';
    for (const sx of [-eyeX * 1.42, eyeX * 1.42]) {
      const cy = eyeY + r * 0.18;
      ctx.beginPath();
      ctx.ellipse(sx, cy, r * 0.16, r * 0.095, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    if (happy) {
      // Joyful fresh-merge "^ ^" beaming eyes & open happy grin!
      ctx.strokeStyle = '#1f102e';
      ctx.lineWidth = Math.max(1.8, r * 0.08);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(-eyeX, eyeY + eyeR * 0.25, eyeR * 0.95, Math.PI + 0.2, -0.2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(eyeX, eyeY + eyeR * 0.25, eyeR * 0.95, Math.PI + 0.2, -0.2);
      ctx.stroke();

      ctx.fillStyle = '#ff2b6a';
      ctx.beginPath();
      ctx.arc(0, eyeY + r * 0.12, r * 0.17, 0.1, Math.PI - 0.1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      return;
    }

    if (nervous) {
      ctx.strokeStyle = '#1f102e';
      ctx.lineWidth = Math.max(1.6, r * 0.072);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(-eyeX - eyeR, eyeY - eyeR * 0.7);
      ctx.lineTo(-eyeX + eyeR * 0.5, eyeY);
      ctx.lineTo(-eyeX - eyeR, eyeY + eyeR * 0.7);
      ctx.moveTo(eyeX + eyeR, eyeY - eyeR * 0.7);
      ctx.lineTo(eyeX - eyeR * 0.5, eyeY);
      ctx.lineTo(eyeX + eyeR, eyeY + eyeR * 0.7);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, eyeY + r * 0.2, Math.max(1.8, r * 0.085), 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(r * 0.54, eyeY - r * 0.22, Math.max(2, r * 0.09), 0, Math.PI * 2);
      ctx.fill();
    } else if (blinking) {
      ctx.strokeStyle = '#1f102e';
      ctx.lineWidth = Math.max(1.6, r * 0.068);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(-eyeX, eyeY + eyeR * 0.3, eyeR * 0.9, Math.PI + 0.25, -0.25);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(eyeX, eyeY + eyeR * 0.3, eyeR * 0.9, Math.PI + 0.25, -0.25);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, eyeY + r * 0.12, r * 0.15, 0.2, Math.PI - 0.2);
      ctx.stroke();
    } else {
      // Fast glossy glass marble eyes (layered dark-indigo + iris crescent + twin catchlights — ZERO gradients!)
      for (const sx of [-eyeX, eyeX]) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.beginPath();
        ctx.arc(sx, eyeY, eyeR * 1.15, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#140626';
        ctx.beginPath();
        ctx.arc(sx, eyeY + eyeR * 0.03, eyeR * 0.92, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#5b21b6';
        ctx.beginPath();
        ctx.arc(sx, eyeY + eyeR * 0.34, eyeR * 0.45, 0, Math.PI * 2);
        ctx.fill();

        // Studio specular primary & secondary catchlights
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(sx - eyeR * 0.3, eyeY - eyeR * 0.3, eyeR * 0.36, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(sx + eyeR * 0.28, eyeY + eyeR * 0.28, eyeR * 0.16, 0, Math.PI * 2);
        ctx.fill();
      }

      // Happy glossy smile
      ctx.strokeStyle = '#1f102e';
      ctx.lineWidth = Math.max(1.5, r * 0.065);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, eyeY + r * 0.12, r * 0.15, 0.2, Math.PI - 0.2);
      ctx.stroke();
    }
  }

  destroy(): void {
    this.destroyed = true;
    this.stopLoop();
    if (this.toastTimer !== null) {
      window.clearTimeout(this.toastTimer);
      this.toastTimer = null;
    }
    if (this.resizeObs) {
      this.resizeObs.disconnect();
      this.resizeObs = null;
    }
    if (this.canvas) {
      this.canvas.removeEventListener('pointerdown', this.onPointerDown);
      this.canvas.removeEventListener('pointermove', this.onPointerMove);
      this.canvas.removeEventListener('pointerup', this.onPointerUp);
      this.canvas.removeEventListener('pointercancel', this.onPointerCancel);
    }
    this.rootEl.removeEventListener('pointerdown', this.handleFirstUnlock);
    this.unsubAd?.();
    this.unsubBack?.();
    this.unsubGamepad?.();
    this.sdk.setBanner?.(false);
    this.audio.dispose();
    this.rootEl.remove();
  }
}
