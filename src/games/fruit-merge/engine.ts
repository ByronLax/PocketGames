import type { GameSdk } from '../../sdk/types';
import { publicAssetUrl } from '../../sdk/threeUtils';
import { FruitMergeAudio } from './audio';
import './fruit-merge.css';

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
  { id: 'classic', label: 'Classic', desc: 'Authentic kawaii merge physics', radiusScale: 1, bounce: 0.14, scoreMult: 1, freePops: 1 },
  { id: 'frenzy', label: 'Frenzy', desc: 'Plump bouncy fruits • 1.5× score!', radiusScale: 1.06, bounce: 0.22, scoreMult: 1.5, freePops: 1 },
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
  squash: number;
  bornAt: number;
  aboveTime: number;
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
  { id: 'sunny-picnic', name: 'Tropical Paradise', bgImage: 'models/fruit-merge/bg.jpg', swatches: ['#ffd400', '#ff6d00', '#00e676'] },
  { id: 'berry-cream', name: 'Candy Orchard', bgImage: 'models/critter-crush/bg_candy.jpg', swatches: ['#ff2ba6', '#a33bff', '#ffd400'] },
  { id: 'midnight-neon', name: 'Cosmic Juice', bgImage: 'models/critter-crush/bg_cosmic.jpg', swatches: ['#a33bff', '#ff2454', '#00d8ff'] },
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
  private shakeBtnEl: HTMLButtonElement | null = null;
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
  private particles: Particle[] = [];
  private rings: MergeRing[] = [];
  private texts: FloatingText[] = [];
  private nextId = 1;
  private score = 0;
  private currentTier = 0;
  private nextTier = 1;
  private aimX = 170;
  private isDragging = false;
  private dropCooldown = 0;
  private shakeCooldown = 0;
  private freePopsLeft = 1;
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
    this.particles = [];
    this.rings = [];
    this.texts = [];
    this.score = 0;
    this.currentTier = this.pickSpawnTier();
    this.nextTier = this.pickSpawnTier();
    this.dropCooldown = 0;
    this.shakeCooldown = 0;
    this.freePopsLeft = this.getDiff().freePops;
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
    this.rootEl.style.setProperty('--fm-bg-img', `url('${publicAssetUrl(tDef.bgImage)}')`);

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
          <svg width="84" height="84" viewBox="0 0 84 84" fill="none">
            <circle cx="42" cy="48" r="29" fill="#00c853" stroke="#005222" stroke-width="3.5"/>
            <circle cx="42" cy="48" r="23" fill="#ff2454"/>
            <path d="M28 38c3-6 10-9 19-8" stroke="#ffd1dc" stroke-width="4" stroke-linecap="round"/>
            <circle cx="34" cy="46" r="3" fill="#1b073d"/>
            <circle cx="50" cy="46" r="3" fill="#1b073d"/>
            <circle cx="33" cy="45" r="1.1" fill="#ffffff"/>
            <circle cx="49" cy="45" r="1.1" fill="#ffffff"/>
            <path d="M38 53c2 2.8 6 2.8 8 0" stroke="#1b073d" stroke-width="2.6" stroke-linecap="round"/>
            <circle cx="22" cy="23" r="11" fill="#ff8800" stroke="#fff3b0" stroke-width="2.6"/>
            <circle cx="62" cy="21" r="9" fill="#ff1f4c" stroke="#fff3b0" stroke-width="2.6"/>
          </svg>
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
            <canvas class="fm-next-canvas" width="56" height="56" data-ref="next"></canvas>
          </button>
        </div>
        <button class="fm-icon-btn fm-btn-settings" data-act="settings" aria-label="Settings">${SVG_SETTINGS}</button>
      </div>

      <button class="fm-evo-bar" data-act="evo" aria-label="View fruit evolution chart" title="Tap for Fruit Chart">
        ${FRUITS.slice(0, 10)
          .map(
            (f, i) =>
              `<span class="fm-evo-dot" style="background:radial-gradient(circle at 30% 30%, ${f.highlight}, ${f.color} 55%, ${f.shade});width:${9 + i}px;height:${9 + i}px;" title="${f.name}"></span>${i < 9 ? '<span class="fm-evo-arrow">›</span>' : ''}`,
          )
          .join('')}
      </button>

      <div class="fm-stage-wrap">
        <canvas class="fm-canvas" data-ref="canvas"></canvas>
      </div>

      <div class="fm-dock">
        <button class="fm-dock-btn fm-dock-shake" data-act="shake" data-ref="shake">${SVG_SHAKE}<span>Shake</span></button>
        <button class="fm-dock-btn fm-dock-pop" data-act="pop" data-ref="pop">${SVG_POP}<span>Pop Small</span><span class="fm-corner-badge is-free">${this.freePopsLeft > 0 ? 'FREE' : 'AD'}</span></button>
        <button class="fm-dock-btn fm-dock-restart" data-act="restart">${SVG_RESTART}<span>Restart</span></button>
      </div>
    `;

    this.rootEl.appendChild(play);
    this.canvas = play.querySelector<HTMLCanvasElement>('[data-ref="canvas"]');
    this.ctx = this.canvas?.getContext('2d') ?? null;
    this.nextCanvas = play.querySelector<HTMLCanvasElement>('[data-ref="next"]');
    this.scoreValEl = play.querySelector<HTMLElement>('[data-ref="score"]');
    this.bestValEl = play.querySelector<HTMLElement>('[data-ref="best"]');
    this.popBtnEl = play.querySelector<HTMLButtonElement>('[data-ref="pop"]');
    this.shakeBtnEl = play.querySelector<HTMLButtonElement>('[data-ref="shake"]');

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
          this.rootEl.style.setProperty('--fm-bg-img', `url('${publicAssetUrl(chosen.bgImage)}')`);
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
        <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:8px;max-height:280px;overflow-y:auto;">
          ${FRUITS.map(
            (f) => `
            <div style="display:flex;align-items:center;gap:8px;padding:6px 8px;border-radius:12px;background:rgba(128,128,128,0.1);">
              <span style="width:18px;height:18px;border-radius:50%;background:${f.color};border:2px solid #fff;flex-shrink:0;"></span>
              <span style="font-size:0.8rem;font-weight:800;flex:1;">${f.name}</span>
              <span style="font-size:0.72rem;font-weight:800;opacity:0.7;">+${f.points}</span>
            </div>
          `,
          ).join('')}
        </div>
        <button class="fm-btn-primary" data-close="1">Back to Jar</button>
      `;
    } else if (this.modal === 'how') {
      card.innerHTML = `
        <div class="fm-modal-head">
          <h2 class="fm-modal-title">How to Play</h2>
          <button class="fm-close-btn" data-close="1">✕</button>
        </div>
        <ul class="fm-rules-list">
          <li>Slide your finger or tap anywhere to aim and drop the fruit into the jar.</li>
          <li>When two identical fruits touch, they merge into the next bigger fruit!</li>
          <li>Chain quick merges for juicy Combo bonuses and reach the Giant Watermelon.</li>
          <li>Don't let fruits stay above the dashed red line at the top of the jar.</li>
          <li>Use <strong>Shake</strong> to settle gaps or <strong>Pop Small</strong> to clear tight spots!</li>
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

    this.canvas.width = Math.floor(w * dpr);
    this.canvas.height = Math.floor(h * dpr);
    if (this.ctx) {
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    const oldW = this.worldW;
    this.worldW = w;
    this.worldH = h;
    const padX = Math.max(12, Math.floor(w * 0.05));
    this.jarLeft = padX;
    this.jarRight = w - padX;
    this.jarTop = 64;
    this.jarBottom = h - 12;
    this.dangerY = this.jarTop + 34;

    if (oldW > 0 && this.bodies.length > 0) {
      const ratio = w / oldW;
      for (const b of this.bodies) {
        b.x = Math.max(this.jarLeft + b.r, Math.min(this.jarRight - b.r, b.x * ratio));
        b.y = Math.min(this.jarBottom - b.r, b.y);
      }
    }
    this.aimX = Math.max(this.jarLeft + 24, Math.min(this.jarRight - 24, this.aimX));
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

  private tryDropFruit(): void {
    if (this.dropCooldown > 0 || this.gameOverTriggered || this.modal !== 'none') return;
    const rad = this.fruitR(this.currentTier);
    const x = Math.max(this.jarLeft + rad + 2, Math.min(this.jarRight - rad - 2, this.aimX));
    this.bodies.push({
      id: this.nextId++,
      tier: this.currentTier,
      x,
      y: this.jarTop - 16,
      vx: (Math.random() - 0.5) * 14,
      vy: 40,
      r: rad,
      angle: 0,
      va: (Math.random() - 0.5) * 0.8,
      scale: 1,
      squash: -0.14,
      bornAt: performance.now(),
      aboveTime: 0,
    });
    this.audio.drop();
    this.sdk.vibrate?.('light');
    this.dropCooldown = 0.42;
    this.currentTier = this.nextTier;
    this.nextTier = this.pickSpawnTier();
    this.drawNextPreview();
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
      this.rings.push({ x, y, maxR: ringR, color, life: 0, maxLife: 0.38 });
    }
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 85 + Math.random() * 170;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 55,
        r: 3.5 + Math.random() * 4.8,
        color: i % 3 === 0 ? '#fff59d' : color,
        life: 0,
        maxLife: 0.5 + Math.random() * 0.28,
        star: i % 2 === 0,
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
      if (!this.paused) {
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
    for (let i = this.texts.length - 1; i >= 0; i--) {
      const t = this.texts[i];
      t.life += dt;
      t.y -= 42 * dt;
      if (t.life >= t.maxLife) this.texts.splice(i, 1);
    }

    if (this.gameOverTriggered || this.modal !== 'none') return;

    // Smooth analog stick aiming for controllers & handhelds
    const gp = this.sdk.getGamepadState?.();
    if (gp && gp.connected && Math.abs(gp.stickX) > 0.16) {
      const r = FRUITS[this.currentTier].radius;
      this.aimX = Math.max(
        this.jarLeft + r + 4,
        Math.min(this.jarRight - r - 4, this.aimX + gp.stickX * 290 * dt),
      );
    }

    // 6-substep 2D circle physics for crisp, jitter-free stacking
    const substeps = 6;
    const sdt = dt / substeps;
    const gravity = 980;
    const mergedIds = new Set<number>();
    const newMerges: { tier: number; x: number; y: number; vx: number; vy: number }[] = [];

    for (let step = 0; step < substeps; step++) {
      for (const b of this.bodies) {
        b.vy += gravity * sdt;
        b.x += b.vx * sdt;
        b.y += b.vy * sdt;
        b.angle += b.va * sdt;
        b.vx *= 0.996;
        b.vy *= 0.998;
        b.va *= 0.985;
        if (b.scale > 1) {
          b.scale = Math.max(1, b.scale - sdt * 2.2);
        }
        b.squash *= Math.pow(0.06, sdt);

        // Jar walls & floor
        if (b.x - b.r < this.jarLeft) {
          b.x = this.jarLeft + b.r;
          b.vx = Math.abs(b.vx) * 0.25;
        } else if (b.x + b.r > this.jarRight) {
          b.x = this.jarRight - b.r;
          b.vx = -Math.abs(b.vx) * 0.25;
        }
        if (b.y + b.r > this.jarBottom) {
          if (b.vy > 180 && step === 0) {
            this.audio.bounce(b.vy / 650);
            b.squash = Math.min(0.24, b.vy / 1500);
          }
          b.y = this.jarBottom - b.r;
          b.vy = -Math.abs(b.vy) * 0.16;
          b.vx *= 0.88;
        }
      }

      // Circle-circle collisions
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
            // Check merge!
            if (a.tier === b.tier && a.tier < FRUITS.length - 1) {
              mergedIds.add(a.id);
              mergedIds.add(b.id);
              newMerges.push({
                tier: a.tier + 1,
                x: (a.x + b.x) * 0.5,
                y: (a.y + b.y) * 0.5,
                vx: (a.vx + b.vx) * 0.35,
                vy: Math.min(0, (a.vy + b.vy) * 0.35) - 65,
              });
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

            const rvx = b.vx - a.vx;
            const rvy = b.vy - a.vy;
            const velAlongNormal = rvx * nx + rvy * ny;
            if (velAlongNormal < 0) {
              if (-velAlongNormal > 150 && step === 0) {
                const jello = Math.min(0.2, -velAlongNormal / 1600);
                a.squash = Math.max(a.squash, jello);
                b.squash = Math.max(b.squash, jello);
              }
              const restitution = this.getDiff().bounce;
              const jImp = (-(1 + restitution) * velAlongNormal) / (1 / massA + 1 / massB);
              a.vx -= (jImp * nx) / massA;
              a.vy -= (jImp * ny) / massA;
              b.vx += (jImp * nx) / massB;
              b.vy += (jImp * ny) / massB;

              // Gentle tangential roll
              const tx = -ny;
              const ty = nx;
              const vt = rvx * tx + rvy * ty;
              a.va += (vt * 0.004) / Math.max(14, a.r);
              b.va -= (vt * 0.004) / Math.max(14, b.r);
            }
          }
        }
      }
    }

    if (mergedIds.size > 0) {
      this.bodies = this.bodies.filter((b) => !mergedIds.has(b.id));
      for (const m of newMerges) {
        const spec = FRUITS[m.tier];
        const mRad = this.fruitR(m.tier);
        this.comboCount += 1;
        this.comboTimer = 1.15;
        const clampedX = Math.max(this.jarLeft + mRad, Math.min(this.jarRight - mRad, m.x));
        const clampedY = Math.min(this.jarBottom - mRad, m.y);
        this.bodies.push({
          id: this.nextId++,
          tier: m.tier,
          x: clampedX,
          y: clampedY,
          vx: m.vx,
          vy: m.vy,
          r: mRad,
          angle: 0,
          va: 0,
          scale: 1.26,
          squash: 0.24,
          bornAt: now,
          aboveTime: 0,
        });
        const basePts = this.comboCount > 1 ? Math.round(spec.points * (1 + (this.comboCount - 1) * 0.35)) : spec.points;
        const bonus = Math.round(basePts * this.getDiff().scoreMult);
        const bigMerge = this.comboCount >= 2 || m.tier >= 5;
        const bannerText = m.tier >= 9 ? `${spec.name.toUpperCase()}!` : this.comboCount > 1 ? `JUICY ×${this.comboCount}!` : m.tier >= 5 ? `${spec.name.toUpperCase()}!` : undefined;
        this.addScore(bonus, clampedX, clampedY - mRad * 0.5, bannerText, bigMerge);
        const diffId = this.getDiff().id;
        if (this.score > (this.save.bestByDiff[diffId] ?? 0)) {
          this.save.bestByDiff[diffId] = this.score;
          this.persistSave();
        }
        if (m.tier >= 5 || this.comboCount >= 2) {
          this.jarShakeAmt = Math.max(this.jarShakeAmt, Math.min(9, 3.5 + m.tier * 0.7));
        }
        this.spawnBurst(clampedX, clampedY, spec.color, 12 + m.tier * 2, mRad * 2.1);
        this.audio.merge(m.tier, this.comboCount);
        this.sdk.vibrate?.(m.tier >= 7 ? 'heavy' : 'medium');
        if (m.tier >= 9) {
          this.showToast(`🎉 ${spec.name.toUpperCase()} MASTER!`);
          this.sdk.vibrate?.('success');
        }
      }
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
    ctx.clearRect(0, 0, 56, 56);
    this.drawFruit(ctx, 28, 30, 18, FRUITS[this.nextTier], 0, 1);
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

    // Open-top 3D Royal Crystal Glass Jar with golden bezel rim & rich contrast backdrop!
    const jarW = this.jarRight - this.jarLeft;
    const jarH = this.jarBottom - this.jarTop;
    ctx.save();
    ctx.fillStyle = 'rgba(10, 6, 30, 0.38)';
    ctx.beginPath();
    ctx.ellipse(this.jarLeft + jarW / 2, this.jarBottom + 5, jarW * 0.48, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Rich deep translucent glass interior so bright tropical fruits POP dramatically
    const jarGrad = ctx.createLinearGradient(0, this.jarTop, 0, this.jarBottom);
    jarGrad.addColorStop(0, isDark ? 'rgba(20, 12, 56, 0.74)' : 'rgba(24, 20, 62, 0.68)');
    jarGrad.addColorStop(1, isDark ? 'rgba(10, 6, 34, 0.84)' : 'rgba(16, 16, 48, 0.82)');
    ctx.beginPath();
    ctx.roundRect(this.jarLeft, this.jarTop, jarW, jarH, [6, 6, 26, 26]);
    ctx.fillStyle = jarGrad;
    ctx.fill();

    // Glowing golden outer bezel lip + crystal rim
    ctx.lineWidth = 6.5;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#ffd43b';
    ctx.shadowColor = 'rgba(255, 212, 59, 0.5)';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.moveTo(this.jarLeft - 7, this.jarTop);
    ctx.lineTo(this.jarLeft, this.jarTop + 6);
    ctx.lineTo(this.jarLeft, this.jarBottom - 22);
    ctx.quadraticCurveTo(this.jarLeft, this.jarBottom, this.jarLeft + 22, this.jarBottom);
    ctx.lineTo(this.jarRight - 22, this.jarBottom);
    ctx.quadraticCurveTo(this.jarRight, this.jarBottom, this.jarRight, this.jarBottom - 22);
    ctx.lineTo(this.jarRight, this.jarTop + 6);
    ctx.lineTo(this.jarRight + 7, this.jarTop);
    ctx.stroke();

    ctx.shadowBlur = 0;
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.stroke();

    // Crystal glass specular streaks
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.fillRect(this.jarLeft + 11, this.jarTop + 14, 10, jarH - 36);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.fillRect(this.jarRight - 18, this.jarTop + 22, 6, jarH - 46);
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

    // Aim guide & current fruit waiting to drop
    if (!this.gameOverTriggered && this.dropCooldown <= 0.12) {
      const spec = FRUITS[this.currentTier];
      const aimRad = this.fruitR(this.currentTier);
      const clampedAim = Math.max(this.jarLeft + aimRad + 2, Math.min(this.jarRight - aimRad - 2, this.aimX));

      ctx.save();
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.moveTo(clampedAim, this.jarTop - 16);
      ctx.lineTo(clampedAim, this.jarBottom - 8);
      ctx.lineWidth = 2;
      ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.22)' : 'rgba(74,44,29,0.22)';
      ctx.stroke();
      ctx.restore();

      this.drawFruit(ctx, clampedAim, this.jarTop - 22, aimRad, spec, 0, 1);
    }

    // Active fruits with jelly squash-and-stretch + danger expressions
    for (const b of this.bodies) {
      const isNervous = now - b.bornAt > 950 && b.y - b.r < this.dangerY + 24;
      const isBlinking = !isNervous && ((Math.floor(now / 140) + b.id * 7) % 29 === 0);
      this.drawFruit(ctx, b.x, b.y, b.r, FRUITS[b.tier], b.angle, b.scale, b.squash, isNervous, isBlinking);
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

    // Expanding merge shockwave rings
    for (const rg of this.rings) {
      const t = rg.life / rg.maxLife;
      const rad = rg.maxR * (0.25 + 0.75 * (1 - Math.pow(1 - t, 3)));
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - t);
      ctx.strokeStyle = rg.color;
      ctx.shadowColor = rg.color;
      ctx.shadowBlur = 14;
      ctx.lineWidth = Math.max(2, 6 * (1 - t));
      ctx.beginPath();
      ctx.arc(rg.x, rg.y, rad, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Juice droplets & spinning star confetti
    for (const p of this.particles) {
      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(p.x, p.y);
      ctx.fillStyle = p.color;
      if (p.star) {
        ctx.rotate(p.rot ?? 0);
        const rr = p.r * 1.35 * (0.5 + 0.5 * alpha);
        ctx.beginPath();
        for (let k = 0; k < 4; k++) {
          const a = (k * Math.PI) / 2;
          ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
          ctx.lineTo(Math.cos(a + Math.PI / 4) * rr * 0.35, Math.sin(a + Math.PI / 4) * rr * 0.35);
        }
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.r * alpha, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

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
  ): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale * (1 + squash), scale * (1 - squash * 0.78));
    ctx.rotate(angle);

    // 3D Candy-Jelly Contact Drop Shadow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
    ctx.beginPath();
    ctx.arc(r * 0.05, r * 0.12, r * 0.99, 0, Math.PI * 2);
    ctx.fill();

    // 5-Stop 3D Translucent Glazed Jelly Sphere Body
    const grad = ctx.createRadialGradient(-r * 0.34, -r * 0.38, r * 0.08, 0, 0, r);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.22, spec.highlight);
    grad.addColorStop(0.55, spec.color);
    grad.addColorStop(0.88, spec.shade);
    grad.addColorStop(1, spec.highlight);

    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.lineWidth = Math.max(2, r * 0.085);
    ctx.strokeStyle = spec.shade;
    ctx.stroke();
    ctx.lineWidth = Math.max(1.2, r * 0.045);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.58)';
    ctx.beginPath();
    ctx.arc(0, 0, r - Math.max(2, r * 0.09), 0, Math.PI * 2);
    ctx.stroke();

    // Strawberry seeds
    if (spec.tier === 1) {
      ctx.fillStyle = '#fff59d';
      for (const [sx, sy] of [[-0.4, -0.3], [0.4, -0.3], [-0.45, 0.3], [0.45, 0.3], [0, 0.52]]) {
        ctx.beginPath();
        ctx.arc(r * sx, r * sy, Math.max(1.1, r * 0.055), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Pineapple criss-cross texture
    if (spec.tier === 7) {
      ctx.strokeStyle = 'rgba(181, 110, 0, 0.32)';
      ctx.lineWidth = 2;
      for (const off of [-0.4, 0, 0.4]) {
        ctx.beginPath();
        ctx.moveTo(r * (off - 0.5), -r * 0.55);
        ctx.lineTo(r * (off + 0.5), r * 0.55);
        ctx.stroke();
      }
    }

    // Watermelon bold stripes
    if (spec.tier === 9) {
      ctx.strokeStyle = 'rgba(0, 62, 26, 0.58)';
      ctx.lineWidth = 5;
      for (const offset of [-0.45, 0, 0.45]) {
        ctx.beginPath();
        ctx.arc(r * offset, 0, r * 0.72, -0.7, 0.7);
        ctx.stroke();
      }
    }

    // Crown Melon royal golden crown on top!
    if (spec.tier === 10) {
      ctx.fillStyle = '#fff08a';
      ctx.strokeStyle = '#994c00';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-r * 0.35, -r * 0.82);
      ctx.lineTo(-r * 0.25, -r * 1.15);
      ctx.lineTo(0, -r * 0.94);
      ctx.lineTo(r * 0.25, -r * 1.15);
      ctx.lineTo(r * 0.35, -r * 0.82);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Crisp Curved Candy-Glaze Specular Window Highlight + Pinpoint Sparkle Dot!
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.32, -r * 0.36, r * 0.28, r * 0.14, -0.58, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
    ctx.beginPath();
    ctx.arc(-r * 0.54, -r * 0.08, Math.max(1.5, r * 0.08), 0, Math.PI * 2);
    ctx.fill();

    // Cute leaf/stem on top
    ctx.fillStyle = spec.leaf;
    ctx.beginPath();
    ctx.ellipse(r * 0.14, -r * 0.92, r * 0.24, r * 0.12, -0.35, 0, Math.PI * 2);
    ctx.fill();

    // Kawaii expressive face (calm, blinking, or nervous near danger line!)
    const eyeX = r * 0.28;
    const eyeY = -r * 0.04;
    const eyeR = Math.max(1.8, r * 0.085);

    if (nervous) {
      // Cute > < squinting worried eyes + wavy mouth + sweat drop
      ctx.strokeStyle = '#24192b';
      ctx.lineWidth = Math.max(1.5, r * 0.065);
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

      // Little surprised 'o' mouth
      ctx.beginPath();
      ctx.arc(0, eyeY + r * 0.2, Math.max(1.8, r * 0.085), 0, Math.PI * 2);
      ctx.stroke();

      // Blue sweat droplet
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(r * 0.54, -r * 0.24, Math.max(2, r * 0.09), 0, Math.PI * 2);
      ctx.fill();
    } else if (blinking) {
      ctx.strokeStyle = '#24192b';
      ctx.lineWidth = Math.max(1.5, r * 0.06);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(-eyeX, eyeY + eyeR * 0.3, eyeR, Math.PI + 0.25, -0.25);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(eyeX, eyeY + eyeR * 0.3, eyeR, Math.PI + 0.25, -0.25);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, eyeY + r * 0.1, r * 0.15, 0.2, Math.PI - 0.2);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#24192b';
      ctx.beginPath();
      ctx.arc(-eyeX, eyeY, eyeR, 0, Math.PI * 2);
      ctx.arc(eyeX, eyeY, eyeR, 0, Math.PI * 2);
      ctx.fill();

      // Eye catchlights
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-eyeX - eyeR * 0.3, eyeY - eyeR * 0.3, eyeR * 0.34, 0, Math.PI * 2);
      ctx.arc(eyeX - eyeR * 0.3, eyeY - eyeR * 0.3, eyeR * 0.34, 0, Math.PI * 2);
      ctx.fill();

      // Little smile
      ctx.strokeStyle = '#24192b';
      ctx.lineWidth = Math.max(1.4, r * 0.06);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, eyeY + r * 0.1, r * 0.15, 0.2, Math.PI - 0.2);
      ctx.stroke();
    }

    // Rosy cheeks
    ctx.fillStyle = 'rgba(255, 110, 140, 0.38)';
    ctx.beginPath();
    ctx.ellipse(-eyeX * 1.45, eyeY + r * 0.16, r * 0.13, r * 0.075, 0, 0, Math.PI * 2);
    ctx.ellipse(eyeX * 1.45, eyeY + r * 0.16, r * 0.13, r * 0.075, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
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
