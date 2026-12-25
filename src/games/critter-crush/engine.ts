import type { GameSdk } from '../../sdk/gameSdk';
import { publicAssetUrl } from '../../sdk/threeUtils';
import { CritterCrushAudio } from './audio';
import { generateCrushLevel, TOTAL_CRUSH_LEVELS } from './levels';
import {
  CRUSH_THEMES,
  drawCrushPiece,
  getCrushTheme,
  type CrushThemeId,
  type PowerUpType,
} from './themes';
import './critter-crush.css';

const GRID = 8;
const STORAGE_KEY = 'pocketgames.critter-crush.v1';

type ViewMode = 'home' | 'play';
type ModalMode = 'none' | 'levels' | 'themes' | 'settings' | 'how' | 'win' | 'fail';

interface CellPiece {
  id: number;
  type: number;
  power: PowerUpType;
  yOffset: number; // smooth gravity drop offset in cells
  scale: number;
  phase: number;
}

interface LevelGoal {
  kind: 'collect' | 'jelly';
  typeId?: number;
  target: number;
  current: number;
}

interface SwapAnim {
  r1: number;
  c1: number;
  r2: number;
  c2: number;
  progress: number;
  reverting: boolean;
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
  isStar?: boolean;
  rot?: number;
}

interface BeamEffect {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  life: number;
  maxLife: number;
  jagged?: boolean;
}

interface ShockwaveEffect {
  x: number;
  y: number;
  maxR: number;
  color: string;
  life: number;
  maxLife: number;
}

interface RocketWave {
  cx: number;
  cy: number;
  dir: 'h' | 'v';
  color: string;
  life: number;
  maxLife: number;
}

interface FloatText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

interface SaveData {
  unlockedLevel: number;
  clearedLevels: number[];
  starsByLevel: Record<number, number>;
  theme: CrushThemeId;
  muted: boolean;
  sfxVolume: number;
  bgmVolume: number;
}

const SVG_BACK = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>`;
const SVG_HOME = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5L12 3l9 7.5"/><path d="M5 10v10h14V10"/></svg>`;
const SVG_SOUND_ON = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/></svg>`;
const SVG_SOUND_OFF = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>`;
const SVG_SETTINGS = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`;
const SVG_PALETTE = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="13.5" cy="6.5" r="1"/><circle cx="17.5" cy="10.5" r="1"/><circle cx="8.5" cy="7.5" r="1"/><circle cx="6.5" cy="12.5" r="1"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.9 0 1.6-.7 1.6-1.6 0-.4-.2-.8-.4-1.1-.3-.3-.4-.7-.4-1.1 0-.9.7-1.6 1.6-1.6H16c3.3 0 6-2.7 6-6 0-4.9-4.5-8.6-10-8.6z"/></svg>`;
const SVG_PLAY = `<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"/></svg>`;
const SVG_HAMMER = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M15 12l-8.5 8.5a2.12 2.12 0 1 1-3-3L12 9"/><path d="M17.64 15L22 10.64"/><path d="M20.91 11.7l-1.25-1.25c-.6-.6-.93-1.4-.93-2.25v-.86L16.01 4.6a5.56 5.56 0 0 0-3.94-1.64H9l.92.82A6.18 6.18 0 0 1 12 8.4v1.56l2 2h2.47l2.26 1.91"/></svg>`;
const SVG_SHUFFLE = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M16 3h5v5"/><path d="M4 20L21 3"/><path d="M21 16v5h-5"/><path d="M15 15l6 6"/><path d="M4 4l5 5"/></svg>`;

export class CritterCrushEngine {
  private container: HTMLElement;
  private sdk: GameSdk;
  private rootEl: HTMLDivElement;
  private audio: CritterCrushAudio;
  private save: SaveData;

  private view: ViewMode = 'home';
  private modal: ModalMode = 'none';
  private levelPage = 0;
  private currentLevel = 1;
  private currentLevelName = 'Sugar Square';
  private typeCount = 5;

  // Board & level state
  private board: (CellPiece | null)[][] = [];
  private jelly: number[][] = [];
  private goals: LevelGoal[] = [];
  private movesLeft = 22;
  private score = 0;
  private combo = 0;
  private nextPieceId = 1;
  private freeHammers = 1;
  private hammerArmed = false;
  private extraMovesUsed = false;

  // Interaction & animation state
  private selected: { r: number; c: number } | null = null;
  private dragStart: { r: number; c: number; x: number; y: number } | null = null;
  private swapAnim: SwapAnim | null = null;
  private resolveTimer = 0;
  private idleSec = 0;
  private hintPair: [{ r: number; c: number }, { r: number; c: number }] | null = null;
  private gpCursor: { r: number; c: number } | null = null;
  private particles: Particle[] = [];
  private beams: BeamEffect[] = [];
  private shockwaves: ShockwaveEffect[] = [];
  private rockets: RocketWave[] = [];
  private boardShakeAmt = 0;
  private texts: FloatText[] = [];

  // DOM & canvas
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private previewCanvas: HTMLCanvasElement | null = null;
  private movesEl: HTMLElement | null = null;
  private movesPillEl: HTMLElement | null = null;
  private goalsEl: HTMLElement | null = null;
  private scoreEl: HTMLElement | null = null;
  private comboBadgeEl: HTMLElement | null = null;
  private hammerBtnEl: HTMLButtonElement | null = null;
  private resizeObs: ResizeObserver | null = null;
  private boardPx = 320;
  private cellPx = 40;

  // Loop & lifecycle
  private rafId: number | null = null;
  private lastTime = 0;
  private timeSec = 0;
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
    this.currentLevel = this.save.unlockedLevel;
    this.audio = new CritterCrushAudio(
      this.save.muted,
      this.save.sfxVolume,
      this.save.bgmVolume,
      this.save.theme,
    );

    this.rootEl = document.createElement('div');
    this.rootEl.className = 'cc-root';
    this.applyThemeVars();
    this.container.appendChild(this.rootEl);

    this.rootEl.addEventListener('pointerdown', this.handleFirstUnlock, { passive: true });

    this.unsubAd = this.sdk.onAdLifecycle({
      onPause: () => {
        this.paused = true;
        this.audio.suspend();
      },
      onResume: () => {
        this.paused = false;
        this.lastTime = performance.now();
        this.audio.resume();
      },
    });

    this.unsubBack =
      this.sdk.onBackRequest?.(() => {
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
        if (this.paused || this.view !== 'play' || this.modal !== 'none') return false;
        this.audio.unlock();
        if (!this.gpCursor) this.gpCursor = { r: 3, c: 3 };
        if (action === 'up' || action === 'down' || action === 'left' || action === 'right') {
          const dr = action === 'down' ? 1 : action === 'up' ? -1 : 0;
          const dc = action === 'right' ? 1 : action === 'left' ? -1 : 0;
          const nr = Math.max(0, Math.min(GRID - 1, this.gpCursor.r + dr));
          const nc = Math.max(0, Math.min(GRID - 1, this.gpCursor.c + dc));
          if (this.selected && !this.hammerArmed) {
            this.trySwap(this.selected.r, this.selected.c, nr, nc);
            this.selected = null;
          } else {
            this.gpCursor = { r: nr, c: nc };
            this.audio.click();
          }
          return true;
        }
        if (action === 'confirm') {
          if (this.hammerArmed) {
            this.applyHammerAt(this.gpCursor.r, this.gpCursor.c);
          } else if (this.selected && this.selected.r === this.gpCursor.r && this.selected.c === this.gpCursor.c) {
            this.selected = null;
          } else {
            this.selected = { ...this.gpCursor };
            this.audio.click();
          }
          return true;
        }
        if (action === 'x') {
          void this.onHammerClick();
          return true;
        }
        if (action === 'y') {
          void this.onShuffleClick();
          return true;
        }
        return false;
      }) ?? null;

    this.render();
    this.startLoop();
  }

  private handleFirstUnlock = (): void => {
    this.audio.unlock();
  };

  private loadSave(): SaveData {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const p = JSON.parse(raw) as Partial<SaveData>;
        return {
          unlockedLevel: typeof p.unlockedLevel === 'number' && p.unlockedLevel >= 1 ? p.unlockedLevel : 1,
          clearedLevels: Array.isArray(p.clearedLevels) ? p.clearedLevels : [],
          starsByLevel: p.starsByLevel && typeof p.starsByLevel === 'object' ? p.starsByLevel : {},
          theme: p.theme && CRUSH_THEMES.some((t) => t.id === p.theme) ? p.theme : 'farm',
          muted: Boolean(p.muted),
          sfxVolume: typeof p.sfxVolume === 'number' ? p.sfxVolume : 0.85,
          bgmVolume: typeof p.bgmVolume === 'number' ? p.bgmVolume : 0.4,
        };
      }
    } catch {
      // ignore
    }
    return {
      unlockedLevel: 1,
      clearedLevels: [],
      starsByLevel: {},
      theme: 'farm',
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

  private applyThemeVars(): void {
    const theme = getCrushTheme(this.save.theme);
    this.rootEl.dataset.dark = theme.isDark ? '1' : '0';
    this.rootEl.dataset.theme = theme.id;
    this.rootEl.style.setProperty('--cc-bg', theme.bgGradient);
    this.rootEl.style.setProperty('--cc-accent', theme.accent);
    this.rootEl.style.setProperty('--cc-accent-2', theme.accent2);
    this.rootEl.style.setProperty('--cc-board-frame', theme.boardFrame);
    this.audio.setTheme(this.save.theme);
  }

  private showToast(msg: string): void {
    const old = this.rootEl.querySelector('.cc-toast');
    if (old) old.remove();
    if (this.toastTimer !== null) window.clearTimeout(this.toastTimer);
    const el = document.createElement('div');
    el.className = 'cc-toast';
    el.textContent = msg;
    this.rootEl.appendChild(el);
    this.toastTimer = window.setTimeout(() => {
      el.remove();
      this.toastTimer = null;
    }, 1800);
  }

  private makePiece(type: number, power: PowerUpType = 'none', yOffset = 0): CellPiece {
    return {
      id: this.nextPieceId++,
      type,
      power,
      yOffset,
      scale: 1,
      phase: Math.random() * Math.PI * 2,
    };
  }

  private startLevel(levelNum: number): void {
    const def = generateCrushLevel(levelNum);
    this.currentLevel = def.level;
    this.currentLevelName = def.name;
    this.typeCount = def.typeCount;
    this.movesLeft = def.moves;
    this.score = 0;
    this.combo = 0;
    this.freeHammers = 1;
    this.hammerArmed = false;
    this.extraMovesUsed = false;
    this.selected = null;
    this.dragStart = null;
    this.swapAnim = null;
    this.resolveTimer = 0;
    this.idleSec = 0;
    this.hintPair = null;
    this.particles = [];
    this.beams = [];
    this.shockwaves = [];
    this.rockets = [];
    this.boardShakeAmt = 0;
    this.texts = [];

    this.jelly = def.jelly.map((row) => [...row]);
    this.goals = def.goals.map((g) => ({
      kind: g.kind,
      typeId: g.typeId,
      target: g.target,
      current: 0,
    }));

    this.generateInitialBoard();
    this.view = 'play';
    this.modal = 'none';
    this.render();
  }

  private generateInitialBoard(): void {
    this.board = Array.from({ length: GRID }, () => Array<CellPiece | null>(GRID).fill(null));
    for (let r = 0; r < GRID; r++) {
      for (let c = 0; c < GRID; c++) {
        let type = Math.floor(Math.random() * this.typeCount);
        let guard = 0;
        while (
          guard < 20 &&
          ((c >= 2 && this.board[r][c - 1]?.type === type && this.board[r][c - 2]?.type === type) ||
            (r >= 2 && this.board[r - 1][c]?.type === type && this.board[r - 2][c]?.type === type))
        ) {
          type = (type + 1) % this.typeCount;
          guard++;
        }
        this.board[r][c] = this.makePiece(type, 'none', -0.4 - r * 0.12);
      }
    }
    if (!this.findAnyValidMove()) {
      this.shuffleBoardSilent();
    }
  }

  private goHome(): void {
    this.view = 'home';
    this.modal = 'none';
    this.render();
  }

  private render(): void {
    if (this.resizeObs) {
      this.resizeObs.disconnect();
      this.resizeObs = null;
    }
    this.rootEl.innerHTML = '';
    this.applyThemeVars();

    if (this.view === 'home') {
      this.renderHome();
    } else {
      this.renderPlay();
    }
    this.renderModalOnly();
  }

  private renderHome(): void {
    const theme = getCrushTheme(this.save.theme);
    const totalStars = Object.values(this.save.starsByLevel).reduce((acc, s) => acc + s, 0);
    const pct = Math.min(100, Math.round((this.save.unlockedLevel / TOTAL_CRUSH_LEVELS) * 100));
    const heroSrc = publicAssetUrl('models/critter-crush/hero.png');
    const home = document.createElement('div');
    home.className = 'cc-home';
    home.innerHTML = `
      <div class="cc-home-top">
        <button class="cc-hub-btn" data-act="hub">${SVG_BACK}<span>PocketGames</span></button>
        <div class="cc-stars-chip">⭐ <strong>${totalStars}</strong> Stars</div>
        <div class="cc-top-icons">
          <button class="cc-icon-btn" data-act="mute" aria-label="Toggle sound">${this.save.muted ? SVG_SOUND_OFF : SVG_SOUND_ON}</button>
          <button class="cc-icon-btn" data-act="settings" aria-label="Settings">${SVG_SETTINGS}</button>
        </div>
      </div>

      <div class="cc-hero">
        <div class="cc-hero-stage">
          <div class="cc-hero-glow"></div>
          <img class="cc-hero-img" src="${heroSrc}" alt="Critter Crush 3D" draggable="false" />
          <span class="cc-edition-badge">3D DELUXE</span>
        </div>
        <h1 class="cc-title">Critter Crush</h1>
        <p class="cc-subtitle">Match adorable animated critters, candies, ocean pals &amp; gems!</p>
        <canvas class="cc-preview-canvas" width="420" height="128" data-ref="preview"></canvas>
        <div class="cc-home-progress">
          <div class="cc-home-progress-top">
            <span>🌟 Level <strong>${this.save.unlockedLevel}</strong> / ${TOTAL_CRUSH_LEVELS} • ${theme.name}</span>
            <span>${pct}%</span>
          </div>
          <div class="cc-progress-track"><div class="cc-progress-fill" style="width:${pct}%"></div></div>
        </div>
      </div>

      <div class="cc-home-actions">
        <button class="cc-play-cta" data-act="play">${SVG_PLAY}<span>PLAY LEVEL ${this.save.unlockedLevel}</span></button>
        <div class="cc-home-grid">
          <button class="cc-secondary-btn" data-act="levels"><span class="cc-sec-ic">🗺️</span><span>Levels (${TOTAL_CRUSH_LEVELS})</span></button>
          <button class="cc-secondary-btn" data-act="themes"><span class="cc-sec-ic">🎨</span><span>Themes</span></button>
          <button class="cc-secondary-btn" data-act="how"><span class="cc-sec-ic">❓</span><span>How to Play</span></button>
        </div>
      </div>
    `;

    home.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLElement>('[data-act]');
      if (!btn) return;
      this.audio.unlock();
      this.audio.click();
      const act = btn.dataset.act;
      if (act === 'hub') this.sdk.exitToHub?.();
      else if (act === 'play') this.startLevel(this.save.unlockedLevel);
      else if (act === 'mute') this.toggleMute();
      else if (act === 'levels') {
        this.levelPage = Math.floor((this.save.unlockedLevel - 1) / 30);
        this.modal = 'levels';
        this.renderModalOnly();
      } else if (act === 'themes') {
        this.modal = 'themes';
        this.renderModalOnly();
      } else if (act === 'settings') {
        this.modal = 'settings';
        this.renderModalOnly();
      } else if (act === 'how') {
        this.modal = 'how';
        this.renderModalOnly();
      }
    });

    this.rootEl.appendChild(home);
    this.previewCanvas = home.querySelector<HTMLCanvasElement>('[data-ref="preview"]');
    this.canvas = null;
    this.ctx = null;
  }

  private renderPlay(): void {
    const play = document.createElement('div');
    play.className = 'cc-play';
    play.innerHTML = `
      <div class="cc-hud">
        <button class="cc-icon-btn" data-act="home" aria-label="Home">${SVG_HOME}</button>
        <div class="cc-hud-mid">
          <div class="cc-moves-pill" data-ref="moves-pill">
            <span class="cc-hud-label">Moves</span>
            <span class="cc-hud-num" data-ref="moves">${this.movesLeft}</span>
          </div>
          <button class="cc-level-pill" data-act="levels" title="${this.currentLevelName}">
            <span class="cc-hud-label">LV ▾</span>
            <span class="cc-hud-num">${this.currentLevel}</span>
          </button>
          <div class="cc-score-pill">
            <span class="cc-hud-label">Score</span>
            <span class="cc-hud-num" data-ref="score">${this.score.toLocaleString()}</span>
          </div>
        </div>
        <button class="cc-icon-btn" data-act="settings" aria-label="Settings">${SVG_SETTINGS}</button>
      </div>

      <div class="cc-goals-bar">
        <div class="cc-goals-list" data-ref="goals"></div>
        <div class="cc-combo-pill" data-ref="combo" hidden>🔥 ×2</div>
        <div class="cc-star-meter">
          <div class="cc-star-track"><div class="cc-star-fill" data-ref="star-fill" style="width:0%"></div></div>
          <div class="cc-star-row" data-ref="stars"><span>★</span><span>★</span><span>★</span></div>
        </div>
      </div>

      <div class="cc-board-wrap">
        <canvas class="cc-canvas" data-ref="canvas"></canvas>
      </div>

      <div class="cc-dock">
        <button class="cc-dock-btn cc-dock-hammer" data-act="hammer" data-ref="hammer">${SVG_HAMMER}<span>Hammer</span><span class="cc-corner-badge is-free">${this.freeHammers > 0 ? 'FREE' : 'AD'}</span></button>
        <button class="cc-dock-btn cc-dock-shuffle" data-act="shuffle">${SVG_SHUFFLE}<span>Shuffle</span><span class="cc-corner-badge is-ad">AD</span></button>
        <button class="cc-dock-btn cc-dock-themes" data-act="themes">${SVG_PALETTE}<span>Themes</span></button>
      </div>
    `;

    this.rootEl.appendChild(play);
    this.previewCanvas = null;
    this.canvas = play.querySelector<HTMLCanvasElement>('[data-ref="canvas"]');
    this.ctx = this.canvas?.getContext('2d') ?? null;
    this.movesEl = play.querySelector<HTMLElement>('[data-ref="moves"]');
    this.movesPillEl = play.querySelector<HTMLElement>('[data-ref="moves-pill"]');
    this.goalsEl = play.querySelector<HTMLElement>('[data-ref="goals"]');
    this.scoreEl = play.querySelector<HTMLElement>('[data-ref="score"]');
    this.comboBadgeEl = play.querySelector<HTMLElement>('[data-ref="combo"]');
    this.hammerBtnEl = play.querySelector<HTMLButtonElement>('[data-ref="hammer"]');

    play.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLElement>('[data-act]');
      if (!btn) return;
      this.audio.unlock();
      const act = btn.dataset.act;
      if (act === 'home') {
        this.audio.click();
        this.goHome();
      } else if (act === 'levels') {
        this.audio.click();
        this.levelPage = Math.floor((this.currentLevel - 1) / 30);
        this.modal = 'levels';
        this.renderModalOnly();
      } else if (act === 'settings') {
        this.audio.click();
        this.modal = 'settings';
        this.renderModalOnly();
      } else if (act === 'themes') {
        this.audio.click();
        this.modal = 'themes';
        this.renderModalOnly();
      } else if (act === 'hammer') {
        void this.onHammerClick();
      } else if (act === 'shuffle') {
        void this.onShuffleClick();
      }
    });

    if (this.canvas) {
      this.canvas.addEventListener('pointerdown', this.onPointerDown);
      this.canvas.addEventListener('pointermove', this.onPointerMove);
      this.canvas.addEventListener('pointerup', this.onPointerUp);
      this.canvas.addEventListener('pointercancel', this.onPointerUp);

      const wrap = this.canvas.parentElement;
      if (wrap) {
        this.resizeObs = new ResizeObserver(() => {
          window.requestAnimationFrame(() => {
            if (!this.destroyed) this.resizeCanvas();
          });
        });
        this.resizeObs.observe(wrap);
      }
      this.resizeCanvas();
    }

    this.syncHud();
  }

  private renderModalOnly(): void {
    const old = this.rootEl.querySelector('.cc-modal-backdrop');
    if (old) old.remove();
    if (this.modal === 'none') return;

    const backdrop = document.createElement('div');
    backdrop.className = 'cc-modal-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    const card = document.createElement('div');
    card.className = 'cc-modal';

    if (this.modal === 'themes') {
      card.innerHTML = `
        <div class="cc-modal-head">
          <h2 class="cc-modal-title">Themes</h2>
          <button class="cc-close-btn" data-close="1">✕</button>
        </div>
        <div class="cc-theme-list">
          ${CRUSH_THEMES.map(
            (t) => `
            <button class="cc-theme-opt ${this.save.theme === t.id ? 'active' : ''}" data-theme-id="${t.id}">
              <div class="cc-theme-meta">
                <strong>${t.name}</strong>
                <span>${t.tagline}</span>
              </div>
              <span class="cc-swatch-row">${t.swatches.map((s) => `<span class="cc-swatch" style="background:${s}"></span>`).join('')}</span>
            </button>
          `,
          ).join('')}
        </div>
      `;
      card.addEventListener('click', (e) => {
        const opt = (e.target as HTMLElement).closest<HTMLElement>('[data-theme-id]');
        if (opt?.dataset.themeId) {
          this.save.theme = opt.dataset.themeId as CrushThemeId;
          this.persistSave();
          this.applyThemeVars();
          this.audio.match(2, 0); // Instant preview of the theme's unique sound!
          if (this.view === 'home') {
            this.render();
          } else {
            this.syncHud();
            this.renderModalOnly();
          }
        }
      });
    } else if (this.modal === 'levels') {
      const pageSize = 30;
      const totalLevels = Math.max(TOTAL_CRUSH_LEVELS, this.save.unlockedLevel + 4);
      const totalPages = Math.ceil(totalLevels / pageSize);
      const start = this.levelPage * pageSize + 1;
      const end = Math.min(totalLevels, start + pageSize - 1);
      const tabs = Array.from({ length: totalPages }, (_, p) => {
        const s = p * pageSize + 1;
        const e = Math.min(totalLevels, s + pageSize - 1);
        return `<button class="cc-page-tab ${p === this.levelPage ? 'is-active' : ''}" data-page="${p}">${s}–${e}</button>`;
      }).join('');
      card.innerHTML = `
        <div class="cc-modal-head">
          <h2 class="cc-modal-title">Select Level (${TOTAL_CRUSH_LEVELS})</h2>
          <button class="cc-close-btn" data-close="1">✕</button>
        </div>
        <div class="cc-page-tabs">${tabs}</div>
        <div class="cc-level-grid">
          ${Array.from({ length: end - start + 1 }, (_, i) => {
            const lvl = start + i;
            const unlocked = lvl <= this.save.unlockedLevel;
            const cleared = this.save.clearedLevels.includes(lvl);
            const stars = this.save.starsByLevel[lvl] ?? (cleared ? 1 : 0);
            const starTxt = cleared ? `<span style="display:block;font-size:0.55rem;line-height:1;color:#fde047;">${'★'.repeat(stars)}</span>` : '';
            return `<button class="cc-lvl-cell ${cleared ? 'cleared' : ''} ${!unlocked ? 'locked' : ''}" style="flex-direction:column;gap:1px;" data-lvl="${lvl}" ${!unlocked ? 'disabled' : ''}><span>${unlocked ? lvl : '🔒'}</span>${starTxt}</button>`;
          }).join('')}
        </div>
      `;
      card.addEventListener('click', (e) => {
        const pg = (e.target as HTMLElement).closest<HTMLElement>('[data-page]')?.dataset.page;
        if (pg !== undefined) {
          this.audio.click();
          this.levelPage = Number(pg);
          this.renderModalOnly();
          return;
        }
        const btn = (e.target as HTMLElement).closest<HTMLElement>('[data-lvl]');
        if (!btn) return;
        const lvl = Number(btn.dataset.lvl);
        if (lvl <= this.save.unlockedLevel) {
          this.audio.click();
          this.startLevel(lvl);
        }
      });
    } else if (this.modal === 'settings') {
      card.innerHTML = `
        <div class="cc-modal-head">
          <h2 class="cc-modal-title">Sound &amp; Settings</h2>
          <button class="cc-close-btn" data-close="1">✕</button>
        </div>
        <div class="cc-slider-group">
          <div class="cc-slider-label"><span>Background Music</span><span data-ref="bgm-pct">${Math.round(this.save.bgmVolume * 100)}%</span></div>
          <input class="cc-slider" type="range" min="0" max="100" value="${Math.round(this.save.bgmVolume * 100)}" data-slider="bgm" />
        </div>
        <div class="cc-slider-group">
          <div class="cc-slider-label"><span>Sound Effects</span><span data-ref="sfx-pct">${Math.round(this.save.sfxVolume * 100)}%</span></div>
          <input class="cc-slider" type="range" min="0" max="100" value="${Math.round(this.save.sfxVolume * 100)}" data-slider="sfx" />
        </div>
        <button class="cc-btn-secondary" data-act="toggle-mute">${this.save.muted ? 'Unmute All Audio' : 'Mute All Audio'}</button>
        <button class="cc-btn-secondary" data-act="open-themes">Switch Theme (${getCrushTheme(this.save.theme).name})</button>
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
    } else if (this.modal === 'how') {
      card.innerHTML = `
        <div class="cc-modal-head">
          <h2 class="cc-modal-title">How to Play</h2>
          <button class="cc-close-btn" data-close="1">✕</button>
        </div>
        <ul class="cc-rules-list">
          <li>Swipe or tap two neighboring pieces to match <strong>3 or more</strong> in a row!</li>
          <li><strong>Match 4</strong> creates a Striped Rocket that blasts an entire row or column.</li>
          <li><strong>Match 5 (L/T)</strong> creates a Bomb that blasts a 3×3 area; <strong>5 in a line</strong> makes a Rainbow Star!</li>
          <li>Combine two Power-Ups next to each other for giant chain blasts!</li>
          <li>Switch between <strong>Farm Friends, Cute Pets, Sweet Candy, Ocean, Space &amp; Gems</strong> — each has its own animations &amp; sounds!</li>
        </ul>
        <button class="cc-btn-primary" data-close="1">Let's Play!</button>
      `;
    } else if (this.modal === 'win') {
      const earnedStars = this.computeEarnedStars();
      const rating = earnedStars === 3 ? 'SWEET VICTORY!' : earnedStars === 2 ? 'SUPER CRUSH!' : 'LEVEL CLEAR!';
      const pct = Math.min(100, Math.round((this.save.unlockedLevel / TOTAL_CRUSH_LEVELS) * 100));
      card.classList.add('cc-modal-end');
      card.innerHTML = `
        <div class="cc-end-header is-win">
          <div class="cc-end-badge">🏆 ${rating}</div>
          <h2 class="cc-end-title">Level ${this.currentLevel} Clear!</h2>
          <div class="cc-stars-stage" aria-label="${earnedStars} out of 3 stars">
            ${[1, 2, 3].map((n) => `<span class="cc-star-big ${n <= earnedStars ? 'is-lit' : ''}" style="--d:${n * 95}ms">★</span>`).join('')}
          </div>
        </div>
        <div class="cc-end-body">
          <div class="cc-stat-row">
            <div class="cc-stat-tile is-score"><span>Score</span><strong>${this.score.toLocaleString()}</strong></div>
            <div class="cc-stat-tile is-stars"><span>Stars</span><strong>${earnedStars} / 3</strong></div>
            <div class="cc-stat-tile is-prog"><span>Campaign</span><strong>${pct}%</strong></div>
          </div>
          <div class="cc-progress-track"><div class="cc-progress-fill" style="width:${pct}%"></div></div>
          <div class="cc-end-actions">
            <button class="cc-btn-primary" data-act="next">▶ Next Level (${Math.min(TOTAL_CRUSH_LEVELS, this.currentLevel + 1)}) →</button>
            <div class="cc-end-subrow">
              <button class="cc-btn-secondary" data-act="replay">↺ Replay</button>
              <button class="cc-btn-secondary" data-act="levels">🗺️ Levels</button>
            </div>
          </div>
        </div>
      `;
      card.addEventListener('click', (e) => {
        const btn = (e.target as HTMLElement).closest<HTMLElement>('[data-act]');
        if (!btn) return;
        this.audio.click();
        if (btn.dataset.act === 'next') void this.goNextLevel();
        else if (btn.dataset.act === 'replay') this.startLevel(this.currentLevel);
        else if (btn.dataset.act === 'levels') {
          this.levelPage = Math.floor((this.currentLevel - 1) / 30);
          this.modal = 'levels';
          this.renderModalOnly();
        }
      });
    } else if (this.modal === 'fail') {
      const doneGoals = this.goals.filter((g) => g.current >= g.target).length;
      const totalGoals = Math.max(1, this.goals.length);
      const goalPct = Math.round((doneGoals / totalGoals) * 100);
      card.classList.add('cc-modal-end');
      card.innerHTML = `
        <div class="cc-end-header is-fail">
          <div class="cc-end-badge">💔 SO CLOSE!</div>
          <h2 class="cc-end-title">Out of Moves!</h2>
          <div class="cc-end-sub">Level ${this.currentLevel} • ${this.currentLevelName}</div>
        </div>
        <div class="cc-end-body">
          <div class="cc-stat-row">
            <div class="cc-stat-tile is-score"><span>Score</span><strong>${this.score.toLocaleString()}</strong></div>
            <div class="cc-stat-tile is-stars"><span>Goals</span><strong>${doneGoals}/${totalGoals}</strong></div>
            <div class="cc-stat-tile is-prog"><span>Progress</span><strong>${goalPct}%</strong></div>
          </div>
          <div class="cc-end-actions">
            ${!this.extraMovesUsed ? `<button class="cc-btn-primary" data-act="extra">⚡ +5 Extra Moves (AD)</button>` : ''}
            <div class="cc-end-subrow">
              <button class="cc-btn-secondary is-retry" data-act="retry">↺ Retry Level</button>
              <button class="cc-btn-secondary" data-act="go-home">🏠 Home</button>
            </div>
          </div>
        </div>
      `;
      card.addEventListener('click', (e) => {
        const btn = (e.target as HTMLElement).closest<HTMLElement>('[data-act]');
        if (!btn) return;
        this.audio.click();
        if (btn.dataset.act === 'extra') void this.handleExtraMoves();
        else if (btn.dataset.act === 'retry') this.startLevel(this.currentLevel);
        else if (btn.dataset.act === 'go-home') this.goHome();
      });
    }

    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop && this.modal !== 'win' && this.modal !== 'fail') {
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

  private computeEarnedStars(): number {
    const starTarget = 1200 + this.currentLevel * 350;
    const pct = Math.min(100, Math.round((this.score / starTarget) * 100));
    return pct >= 90 ? 3 : pct >= 50 ? 2 : 1;
  }

  private toggleMute(): void {
    this.save.muted = !this.save.muted;
    this.audio.setMuted(this.save.muted);
    this.persistSave();
    const btn = this.rootEl.querySelector('[data-act="mute"]');
    if (btn) btn.innerHTML = this.save.muted ? SVG_SOUND_OFF : SVG_SOUND_ON;
  }

  private syncHud(): void {
    if (this.movesEl) this.movesEl.textContent = String(this.movesLeft);
    if (this.movesPillEl) this.movesPillEl.classList.toggle('is-low', this.movesLeft <= 5);
    if (this.scoreEl) this.scoreEl.textContent = this.score.toLocaleString();
    if (this.comboBadgeEl) {
      if (this.combo >= 2) {
        this.comboBadgeEl.hidden = false;
        this.comboBadgeEl.textContent = `🔥 ×${this.combo}`;
      } else {
        this.comboBadgeEl.hidden = true;
      }
    }
    const starTarget = 1200 + this.currentLevel * 350;
    const pct = Math.min(100, Math.round((this.score / starTarget) * 100));
    const fillEl = this.rootEl.querySelector<HTMLElement>('[data-ref="star-fill"]');
    if (fillEl) fillEl.style.width = `${pct}%`;
    const starsWrap = this.rootEl.querySelector<HTMLElement>('[data-ref="stars"]');
    if (starsWrap) {
      const earned = pct >= 95 ? 3 : pct >= 55 ? 2 : pct >= 22 ? 1 : 0;
      Array.from(starsWrap.children).forEach((el, i) => {
        el.classList.toggle('is-lit', i < earned);
      });
    }

    if (this.goalsEl) {
      const theme = getCrushTheme(this.save.theme);
      this.goalsEl.innerHTML = this.goals
        .map((g, idx) => {
          const done = g.current >= g.target;
          const rem = Math.max(0, g.target - g.current);
          if (g.kind === 'jelly') {
            return `<span class="cc-goal-pill ${done ? 'is-done' : ''}"><span class="cc-goal-dot" style="background:#38bdf8"></span>${done ? '✓' : `Ice ${rem}`}</span>`;
          }
          const spec = theme.pieces[(g.typeId ?? 0) % theme.pieces.length];
          return `<span class="cc-goal-pill ${done ? 'is-done' : ''}"><canvas class="cc-goal-icon" width="40" height="40" data-goal-idx="${idx}"></canvas>${done ? '✓' : `${spec.name} ${rem}`}</span>`;
        })
        .join('');
      // Render mini live-themed character icons into the goal chips!
      this.goals.forEach((g, idx) => {
        if (g.kind !== 'collect') return;
        const c = this.goalsEl?.querySelector<HTMLCanvasElement>(`[data-goal-idx="${idx}"]`);
        const gctx = c?.getContext('2d');
        if (gctx) {
          gctx.clearRect(0, 0, 40, 40);
          drawCrushPiece(gctx, this.save.theme, g.typeId ?? 0, 'none', 20, 21, 16, 0, 0, 1, false);
        }
      });
    }

    if (this.hammerBtnEl) {
      this.hammerBtnEl.classList.toggle('is-armed', this.hammerArmed);
      const tag = this.hammerBtnEl.querySelector('.cc-corner-badge');
      if (tag) {
        tag.textContent = this.hammerArmed ? 'TAP' : this.freeHammers > 0 ? 'FREE' : 'AD';
        tag.className = `cc-corner-badge ${this.hammerArmed || this.freeHammers > 0 ? 'is-free' : 'is-ad'}`;
      }
    }
  }

  private resizeCanvas(): void {
    if (!this.canvas || !this.canvas.parentElement) return;
    const rect = this.canvas.parentElement.getBoundingClientRect();
    const side = Math.max(220, Math.floor(Math.min(rect.width, rect.height)));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.boardPx = side;
    this.cellPx = side / GRID;
    this.canvas.style.width = `${side}px`;
    this.canvas.style.height = `${side}px`;
    this.canvas.width = Math.floor(side * dpr);
    this.canvas.height = Math.floor(side * dpr);
    if (this.ctx) this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  private cellFromPointer(e: PointerEvent): { r: number; c: number } | null {
    if (!this.canvas) return null;
    const rect = this.canvas.getBoundingClientRect();
    const c = Math.floor((e.clientX - rect.left) / this.cellPx);
    const r = Math.floor((e.clientY - rect.top) / this.cellPx);
    if (r < 0 || r >= GRID || c < 0 || c >= GRID) return null;
    return { r, c };
  }

  private onPointerDown = (e: PointerEvent): void => {
    if (this.modal !== 'none' || this.swapAnim || this.resolveTimer > 0) return;
    this.audio.unlock();
    const cell = this.cellFromPointer(e);
    if (!cell) return;
    this.gpCursor = null;
    this.idleSec = 0;
    this.hintPair = null;

    if (this.hammerArmed) {
      this.applyHammerAt(cell.r, cell.c);
      return;
    }

    this.dragStart = { r: cell.r, c: cell.c, x: e.clientX, y: e.clientY };
    this.canvas?.setPointerCapture?.(e.pointerId);
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (!this.dragStart || this.swapAnim || this.resolveTimer > 0) return;
    const dx = e.clientX - this.dragStart.x;
    const dy = e.clientY - this.dragStart.y;
    const threshold = Math.max(14, this.cellPx * 0.35);
    if (Math.abs(dx) < threshold && Math.abs(dy) < threshold) return;

    const { r, c } = this.dragStart;
    const nr = Math.abs(dy) > Math.abs(dx) ? r + (dy > 0 ? 1 : -1) : r;
    const nc = Math.abs(dx) >= Math.abs(dy) ? c + (dx > 0 ? 1 : -1) : c;
    this.dragStart = null;
    this.selected = null;
    if (nr >= 0 && nr < GRID && nc >= 0 && nc < GRID) {
      this.trySwap(r, c, nr, nc);
    }
  };

  private onPointerUp = (): void => {
    if (!this.dragStart) return;
    const { r, c } = this.dragStart;
    this.dragStart = null;

    if (!this.selected) {
      this.selected = { r, c };
      this.audio.click();
    } else if (this.selected.r === r && this.selected.c === c) {
      this.selected = null;
    } else if (Math.abs(this.selected.r - r) + Math.abs(this.selected.c - c) === 1) {
      const s = this.selected;
      this.selected = null;
      this.trySwap(s.r, s.c, r, c);
    } else {
      this.selected = { r, c };
      this.audio.click();
    }
  };

  private trySwap(r1: number, c1: number, r2: number, c2: number): void {
    if (this.swapAnim || this.resolveTimer > 0 || this.movesLeft <= 0) return;
    if (Math.abs(r1 - r2) + Math.abs(c1 - c2) !== 1) return;
    if (!this.board[r1][c1] || !this.board[r2][c2]) return;

    this.audio.swap();
    this.swapAnim = { r1, c1, r2, c2, progress: 0, reverting: false };
  }

  private finishSwap(anim: SwapAnim): void {
    const { r1, c1, r2, c2 } = anim;
    const a = this.board[r1][c1];
    const b = this.board[r2][c2];
    if (!a || !b) return;

    // Perform swap in grid
    this.board[r1][c1] = b;
    this.board[r2][c2] = a;

    // Check special Power-Up + Power-Up or Rainbow swaps!
    const isRainbowSwap = a.power === 'rainbow' || b.power === 'rainbow';
    const isDoublePower = a.power !== 'none' && b.power !== 'none';

    if (isRainbowSwap || isDoublePower) {
      this.movesLeft = Math.max(0, this.movesLeft - 1);
      this.combo = 1;
      const toClear = new Set<string>([`${r1},${c1}`, `${r2},${c2}`]);

      if (isRainbowSwap) {
        const targetType = a.power === 'rainbow' ? b.type : a.type;
        const originR = a.power === 'rainbow' ? r2 : r1;
        const originC = a.power === 'rainbow' ? c2 : c1;
        const ox = (originC + 0.5) * this.cellPx;
        const oy = (originR + 0.5) * this.cellPx;
        this.boardShakeAmt = Math.max(this.boardShakeAmt, 9);
        this.shockwaves.push({ x: ox, y: oy, maxR: this.cellPx * 3.2, color: '#facc15', life: 0, maxLife: 0.45 });
        for (let r = 0; r < GRID; r++) {
          for (let c = 0; c < GRID; c++) {
            if (this.board[r][c]?.type === targetType) {
              toClear.add(`${r},${c}`);
              const tx = (c + 0.5) * this.cellPx;
              const ty = (r + 0.5) * this.cellPx;
              this.beams.push({
                x1: ox,
                y1: oy,
                x2: tx,
                y2: ty,
                color: '#fde047',
                life: 0,
                maxLife: 0.42,
                jagged: true,
              });
              this.shockwaves.push({ x: tx, y: ty, maxR: this.cellPx * 0.85, color: '#38bdf8', life: 0, maxLife: 0.32 });
            }
          }
        }
      } else {
        // Double power-up combo!
        const cx = (c2 + 0.5) * this.cellPx;
        const cy = (r2 + 0.5) * this.cellPx;
        const rad = a.power === 'bomb' && b.power === 'bomb' ? 2 : 1;
        this.boardShakeAmt = Math.max(this.boardShakeAmt, rad === 2 ? 10 : 8);
        if (a.power === 'bomb' || b.power === 'bomb') {
          this.shockwaves.push({ x: cx, y: cy, maxR: this.cellPx * (rad + 1.4), color: '#fb923c', life: 0, maxLife: 0.42 });
          this.spawnBurst(cx, cy, '#fde047', 20, true);
          for (let dr = -rad; dr <= rad; dr++) {
            for (let dc = -rad; dc <= rad; dc++) {
              const rr = r2 + dr;
              const cc = c2 + dc;
              if (rr >= 0 && rr < GRID && cc >= 0 && cc < GRID) toClear.add(`${rr},${cc}`);
            }
          }
        }
        if (a.power === 'row' || a.power === 'col' || b.power === 'row' || b.power === 'col') {
          this.rockets.push({ cx, cy, dir: 'h', color: '#fde047', life: 0, maxLife: 0.36 });
          this.rockets.push({ cx, cy, dir: 'v', color: '#38bdf8', life: 0, maxLife: 0.36 });
          for (let i = 0; i < GRID; i++) {
            toClear.add(`${r2},${i}`);
            toClear.add(`${i},${c2}`);
          }
        }
      }

      this.audio.powerBlast();
      this.sdk.vibrate?.('heavy');
      this.clearCellsAndCascade(toClear, null);
      return;
    }

    const groups = this.findMatchGroups();
    if (groups.length === 0) {
      // Revert swap with wobble!
      this.board[r1][c1] = a;
      this.board[r2][c2] = b;
      this.audio.invalid();
      this.swapAnim = { r1, c1, r2, c2, progress: 0, reverting: true };
      return;
    }

    this.movesLeft = Math.max(0, this.movesLeft - 1);
    this.combo = 0;
    this.processMatches(groups, { r: r2, c: c2 });
  }

  private findMatchGroups(): { cells: { r: number; c: number }[]; dir: 'h' | 'v'; type: number }[] {
    const groups: { cells: { r: number; c: number }[]; dir: 'h' | 'v'; type: number }[] = [];

    // Horizontal runs
    for (let r = 0; r < GRID; r++) {
      let c = 0;
      while (c < GRID) {
        const p = this.board[r][c];
        if (!p || p.power === 'rainbow') {
          c++;
          continue;
        }
        let end = c + 1;
        while (end < GRID && this.board[r][end]?.type === p.type && this.board[r][end]?.power !== 'rainbow') {
          end++;
        }
        if (end - c >= 3) {
          const cells = [];
          for (let k = c; k < end; k++) cells.push({ r, c: k });
          groups.push({ cells, dir: 'h', type: p.type });
        }
        c = end;
      }
    }

    // Vertical runs
    for (let c = 0; c < GRID; c++) {
      let r = 0;
      while (r < GRID) {
        const p = this.board[r][c];
        if (!p || p.power === 'rainbow') {
          r++;
          continue;
        }
        let end = r + 1;
        while (end < GRID && this.board[end][c]?.type === p.type && this.board[end][c]?.power !== 'rainbow') {
          end++;
        }
        if (end - r >= 3) {
          const cells = [];
          for (let k = r; k < end; k++) cells.push({ r: k, c });
          groups.push({ cells, dir: 'v', type: p.type });
        }
        r = end;
      }
    }

    return groups;
  }

  private processMatches(
    groups: { cells: { r: number; c: number }[]; dir: 'h' | 'v'; type: number }[],
    pivot: { r: number; c: number } | null,
  ): void {
    this.combo += 1;
    const toClear = new Set<string>();
    const cellHitCount = new Map<string, number>();
    let spawnPower: { r: number; c: number; type: number; power: PowerUpType } | null = null;
    let mainType = groups[0]?.type ?? 0;

    for (const g of groups) {
      for (const cell of g.cells) {
        const key = `${cell.r},${cell.c}`;
        toClear.add(key);
        cellHitCount.set(key, (cellHitCount.get(key) ?? 0) + 1);
      }
      if (g.cells.length >= 5) {
        const pos = g.cells[Math.floor(g.cells.length / 2)];
        spawnPower = { r: pos.r, c: pos.c, type: g.type, power: 'rainbow' };
      } else if (g.cells.length === 4 && (!spawnPower || spawnPower.power !== 'rainbow')) {
        const pos =
          pivot && g.cells.some((x) => x.r === pivot.r && x.c === pivot.c)
            ? pivot
            : g.cells[1];
        spawnPower = {
          r: pos.r,
          c: pos.c,
          type: g.type,
          power: g.dir === 'h' ? 'col' : 'row',
        };
      }
    }

    // L/T intersection -> Wrapped Bomb!
    if (!spawnPower || (spawnPower.power !== 'rainbow' && spawnPower.power !== 'bomb')) {
      for (const [key, count] of cellHitCount.entries()) {
        if (count >= 2) {
          const [rs, cs] = key.split(',').map(Number);
          const p = this.board[rs][cs];
          if (p) {
            spawnPower = { r: rs, c: cs, type: p.type, power: 'bomb' };
            break;
          }
        }
      }
    }

    this.audio.match(this.combo, mainType);
    this.sdk.vibrate?.(spawnPower ? 'medium' : 'light');
    if (spawnPower) {
      const label =
        spawnPower.power === 'rainbow'
          ? 'RAINBOW!'
          : spawnPower.power === 'bomb'
            ? 'BOMB!'
            : 'ROCKET!';
      this.texts.push({
        x: (spawnPower.c + 0.5) * this.cellPx,
        y: (spawnPower.r + 0.3) * this.cellPx,
        text: label,
        color: '#fde047',
        life: 0,
        maxLife: 0.95,
      });
    }
    this.clearCellsAndCascade(toClear, spawnPower);
  }

  private clearCellsAndCascade(
    initialClear: Set<string>,
    spawnPower: { r: number; c: number; type: number; power: PowerUpType } | null,
  ): void {
    // Expand any triggered power-ups inside the cleared set
    const toClear = new Set<string>(initialClear);
    const queue = Array.from(initialClear);
    const expanded = new Set<string>();

    while (queue.length > 0) {
      const key = queue.shift()!;
      if (expanded.has(key)) continue;
      expanded.add(key);
      const [r, c] = key.split(',').map(Number);
      const p = this.board[r][c];
      if (!p || p.power === 'none') continue;

      this.audio.powerBlast();
      this.sdk.vibrate?.('heavy');
      const ox = (c + 0.5) * this.cellPx;
      const oy = (r + 0.5) * this.cellPx;
      if (p.power === 'row') {
        this.boardShakeAmt = Math.max(this.boardShakeAmt, 5);
        this.rockets.push({ cx: ox, cy: oy, dir: 'h', color: '#fde047', life: 0, maxLife: 0.34 });
        this.spawnBurst(ox, oy, '#fde047', 12, true);
        for (let k = 0; k < GRID; k++) {
          const nk = `${r},${k}`;
          if (!toClear.has(nk)) {
            toClear.add(nk);
            queue.push(nk);
          }
        }
      } else if (p.power === 'col') {
        this.boardShakeAmt = Math.max(this.boardShakeAmt, 5);
        this.rockets.push({ cx: ox, cy: oy, dir: 'v', color: '#38bdf8', life: 0, maxLife: 0.34 });
        this.spawnBurst(ox, oy, '#38bdf8', 12, true);
        for (let k = 0; k < GRID; k++) {
          const nk = `${k},${c}`;
          if (!toClear.has(nk)) {
            toClear.add(nk);
            queue.push(nk);
          }
        }
      } else if (p.power === 'bomb') {
        this.boardShakeAmt = Math.max(this.boardShakeAmt, 7.5);
        this.shockwaves.push({ x: ox, y: oy, maxR: this.cellPx * 2.3, color: '#fb923c', life: 0, maxLife: 0.4 });
        this.spawnBurst(ox, oy, '#fde047', 18, true);
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            const rr = r + dr;
            const cc = c + dc;
            if (rr >= 0 && rr < GRID && cc >= 0 && cc < GRID) {
              const nk = `${rr},${cc}`;
              if (!toClear.has(nk)) {
                toClear.add(nk);
                queue.push(nk);
              }
            }
          }
        }
      }
    }

    const theme = getCrushTheme(this.save.theme);
    let sumX = 0;
    let sumY = 0;
    let clearedCount = 0;

    for (const key of toClear) {
      const [r, c] = key.split(',').map(Number);
      const p = this.board[r][c];
      if (!p) continue;
      clearedCount++;
      const cx = (c + 0.5) * this.cellPx;
      const cy = (r + 0.5) * this.cellPx;
      sumX += cx;
      sumY += cy;

      const spec = theme.pieces[p.type % theme.pieces.length];
      this.spawnBurst(cx, cy, spec.color, 8, this.combo >= 2 || clearedCount >= 4);

      // Update goals
      for (const g of this.goals) {
        if (g.kind === 'collect' && g.typeId === p.type) {
          g.current = Math.min(g.target, g.current + 1);
        }
      }
      if (this.jelly[r][c] > 0) {
        this.jelly[r][c] -= 1;
        this.spawnBurst(cx, cy, '#bae6fd', 5, true);
        for (const g of this.goals) {
          if (g.kind === 'jelly') g.current = Math.min(g.target, g.current + 1);
        }
      }

      this.board[r][c] = null;
    }

    if (spawnPower) {
      const sp = this.makePiece(spawnPower.type, spawnPower.power, 0);
      sp.scale = 1.48; // juicy elastic pop-in on newly created power-up!
      this.board[spawnPower.r][spawnPower.c] = sp;
      this.shockwaves.push({
        x: (spawnPower.c + 0.5) * this.cellPx,
        y: (spawnPower.r + 0.5) * this.cellPx,
        maxR: this.cellPx * 1.45,
        color: '#fde047',
        life: 0,
        maxLife: 0.36,
      });
    }

    const gained = clearedCount * 30 * Math.max(1, this.combo);
    this.score += gained;
    if (clearedCount > 0) {
      const avgX = sumX / clearedCount;
      const avgY = sumY / clearedCount;
      if (this.combo >= 2 || clearedCount >= 4) {
        this.boardShakeAmt = Math.max(this.boardShakeAmt, this.combo >= 3 ? 5.2 : 2.8);
        this.shockwaves.push({
          x: avgX,
          y: avgY,
          maxR: this.cellPx * (1.2 + Math.min(1.4, this.combo * 0.25)),
          color: this.combo >= 3 ? '#f472b6' : '#fde047',
          life: 0,
          maxLife: 0.38,
        });
      }
      const callout =
        this.combo >= 4
          ? 'UNSTOPPABLE!'
          : this.combo === 3
            ? 'MEGA CRUSH!'
            : this.combo === 2
              ? 'SWEET!'
              : clearedCount >= 4
                ? `SUPER +${gained}!`
                : `+${gained}`;
      const col = this.combo >= 2 || clearedCount >= 4 ? '#fde047' : '#ffffff';
      this.texts.push({ x: avgX, y: avgY, text: callout, color: col, life: 0, maxLife: 0.92 });
    }

    // Apply gravity and refill columns smoothly
    for (let c = 0; c < GRID; c++) {
      let writeR = GRID - 1;
      for (let r = GRID - 1; r >= 0; r--) {
        const p = this.board[r][c];
        if (p) {
          if (writeR !== r) {
            p.yOffset -= writeR - r;
            this.board[writeR][c] = p;
            this.board[r][c] = null;
          }
          writeR--;
        }
      }
      let spawnIdx = 1;
      for (let r = writeR; r >= 0; r--) {
        const t = Math.floor(Math.random() * this.typeCount);
        this.board[r][c] = this.makePiece(t, 'none', -(writeR + 1 + spawnIdx * 0.25));
        spawnIdx++;
      }
    }

    this.syncHud();
    this.resolveTimer = 0.24;
  }

  private findAnyValidMove(): [{ r: number; c: number }, { r: number; c: number }] | null {
    for (let r = 0; r < GRID; r++) {
      for (let c = 0; c < GRID; c++) {
        const p = this.board[r][c];
        if (!p) continue;
        const dirs = [
          { r: r, c: c + 1 },
          { r: r + 1, c: c },
        ];
        for (const d of dirs) {
          if (d.r >= GRID || d.c >= GRID) continue;
          const q = this.board[d.r][d.c];
          if (!q) continue;
          if (p.power === 'rainbow' || q.power === 'rainbow' || (p.power !== 'none' && q.power !== 'none')) {
            return [{ r, c }, d];
          }
          this.board[r][c] = q;
          this.board[d.r][d.c] = p;
          const hasMatch = this.findMatchGroups().length > 0;
          this.board[r][c] = p;
          this.board[d.r][d.c] = q;
          if (hasMatch) return [{ r, c }, d];
        }
      }
    }
    return null;
  }

  private shuffleBoardSilent(): void {
    const types: number[] = [];
    for (let r = 0; r < GRID; r++) {
      for (let c = 0; c < GRID; c++) {
        const p = this.board[r][c];
        if (p && p.power === 'none') types.push(p.type);
      }
    }
    for (let attempt = 0; attempt < 16; attempt++) {
      for (let i = types.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = types[i];
        types[i] = types[j];
        types[j] = tmp;
      }
      let idx = 0;
      for (let r = 0; r < GRID; r++) {
        for (let c = 0; c < GRID; c++) {
          const p = this.board[r][c];
          if (p && p.power === 'none') {
            p.type = types[idx++];
            p.yOffset = -0.35;
          }
        }
      }
      if (this.findMatchGroups().length === 0 && this.findAnyValidMove()) {
        return;
      }
    }
    for (let r = 0; r < GRID; r++) {
      for (let c = 0; c < GRID; c++) {
        const p = this.board[r][c];
        if (!p || p.power !== 'none') continue;
        let guard = 0;
        while (
          guard < 12 &&
          ((c >= 2 && this.board[r][c - 1]?.type === p.type && this.board[r][c - 2]?.type === p.type) ||
            (r >= 2 && this.board[r - 1][c]?.type === p.type && this.board[r - 2][c]?.type === p.type))
        ) {
          p.type = (p.type + 1) % this.typeCount;
          guard++;
        }
      }
    }
  }

  private async onHammerClick(): Promise<void> {
    if (this.modal !== 'none') return;
    if (this.hammerArmed) {
      this.hammerArmed = false;
      this.syncHud();
      return;
    }
    if (this.freeHammers <= 0) {
      const res = await this.sdk.requestRewarded('critter_crush_hammer');
      if (res === 'dismissed') {
        this.showToast('Hammer cancelled');
        return;
      }
    }
    this.hammerArmed = true;
    this.audio.click();
    this.showToast('Tap any piece to smash it!');
    this.syncHud();
  }

  private applyHammerAt(r: number, c: number): void {
    this.hammerArmed = false;
    if (this.freeHammers > 0) this.freeHammers -= 1;
    this.combo = 1;
    const ox = (c + 0.5) * this.cellPx;
    const oy = (r + 0.5) * this.cellPx;
    this.boardShakeAmt = Math.max(this.boardShakeAmt, 5.5);
    this.shockwaves.push({ x: ox, y: oy, maxR: this.cellPx * 1.4, color: '#fde047', life: 0, maxLife: 0.34 });
    this.spawnBurst(ox, oy, '#fde047', 12, true);
    this.audio.powerBlast();
    this.clearCellsAndCascade(new Set([`${r},${c}`]), null);
  }

  private async onShuffleClick(): Promise<void> {
    if (this.modal !== 'none') return;
    const res = await this.sdk.requestRewarded('critter_crush_shuffle');
    if (res === 'dismissed') return;
    this.shuffleBoardSilent();
    this.audio.powerBlast();
    this.showToast('Board shuffled!');
  }

  private async handleExtraMoves(): Promise<void> {
    const res = await this.sdk.requestRewarded('critter_crush_extra_moves');
    if (res === 'dismissed') return;
    this.extraMovesUsed = true;
    this.movesLeft += 5;
    this.modal = 'none';
    this.renderModalOnly();
    this.syncHud();
    this.audio.powerBlast();
    this.showToast('+5 Extra Moves added!');
  }

  private async goNextLevel(): Promise<void> {
    await this.sdk.showInterstitial('critter_crush_next_level');
    this.startLevel(this.currentLevel + 1);
  }

  private spawnBurst(x: number, y: number, color: string, count: number, stars = false): void {
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + Math.random() * 0.45;
      const spd = (stars ? 95 : 65) + Math.random() * (stars ? 165 : 130);
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 35,
        r: (stars ? 5 : 3.2) + Math.random() * 3.8,
        color: stars && i % 2 === 0 ? '#ffffff' : color,
        life: 0,
        maxLife: (stars ? 0.52 : 0.42) + Math.random() * 0.22,
        isStar: stars || i % 3 === 0,
        rot: Math.random() * Math.PI,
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
        this.timeSec += dt;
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
    if (this.view !== 'play') return;

    // Smooth gravity fall with landing elastic bounce
    for (let r = 0; r < GRID; r++) {
      for (let c = 0; c < GRID; c++) {
        const p = this.board[r][c];
        if (!p) continue;
        if (p.yOffset < 0) {
          p.yOffset = Math.min(0, p.yOffset + dt * 15.5);
          if (p.yOffset === 0) {
            p.scale = 1.14;
          }
        } else if (p.scale > 1) {
          p.scale = Math.max(1, p.scale - dt * 1.4);
        }
      }
    }

    // Swap animation
    if (this.swapAnim) {
      this.swapAnim.progress += dt * 6.5;
      if (this.swapAnim.progress >= 1) {
        const done = this.swapAnim;
        this.swapAnim = null;
        if (!done.reverting) {
          this.finishSwap(done);
        }
      }
    }

    // Cascade match resolution
    if (this.resolveTimer > 0) {
      this.resolveTimer -= dt;
      if (this.resolveTimer <= 0) {
        const groups = this.findMatchGroups();
        if (groups.length > 0) {
          this.processMatches(groups, null);
        } else {
          this.combo = 0;
          if (this.comboBadgeEl) this.comboBadgeEl.hidden = true;
          // Check win / fail / deadlock
          const allDone = this.goals.every((g) => g.current >= g.target);
          if (allDone && this.modal === 'none') {
            // Celebratory Bonus Moves Party fireworks!
            const bonusMoves = Math.min(5, this.movesLeft);
            for (let b = 0; b < bonusMoves; b++) {
              const bx = (0.15 + Math.random() * 0.7) * this.boardPx;
              const by = (0.15 + Math.random() * 0.7) * this.boardPx;
              this.shockwaves.push({ x: bx, y: by, maxR: this.cellPx * 1.9, color: '#fde047', life: 0, maxLife: 0.48 });
              this.spawnBurst(bx, by, b % 2 === 0 ? '#facc15' : '#38bdf8', 14, true);
            }
            if (this.movesLeft > 0) {
              this.score += this.movesLeft * 150;
              this.texts.push({
                x: this.boardPx / 2,
                y: this.boardPx * 0.42,
                text: `BONUS +${this.movesLeft * 150}!`,
                color: '#fde047',
                life: 0,
                maxLife: 1.0,
              });
              this.movesLeft = 0;
            }
            this.syncHud();
            this.audio.win();
            this.sdk.vibrate?.('success');
            const earned = this.computeEarnedStars();
            this.save.starsByLevel[this.currentLevel] = Math.max(
              this.save.starsByLevel[this.currentLevel] ?? 0,
              earned,
            );
            if (!this.save.clearedLevels.includes(this.currentLevel)) {
              this.save.clearedLevels.push(this.currentLevel);
            }
            if (this.currentLevel >= this.save.unlockedLevel) {
              this.save.unlockedLevel = this.currentLevel + 1;
            }
            this.sdk.reportScore(this.save.unlockedLevel);
            this.persistSave();
            this.modal = 'win';
            this.renderModalOnly();
          } else if (this.movesLeft <= 0 && this.modal === 'none') {
            this.audio.fail();
            this.modal = 'fail';
            this.renderModalOnly();
          } else if (!this.findAnyValidMove()) {
            this.shuffleBoardSilent();
            this.showToast('No moves — auto-shuffled!');
          }
        }
      }
    } else if (this.modal === 'none' && !this.swapAnim) {
      this.idleSec += dt;
      if (this.idleSec > 4.5 && !this.hintPair) {
        this.hintPair = this.findAnyValidMove();
      }
    }

    // Particles, beams, shockwaves, rockets & shake
    if (this.boardShakeAmt > 0) {
      this.boardShakeAmt = Math.max(0, this.boardShakeAmt - dt * 32);
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      p.vy += 320 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.rot !== undefined) p.rot += dt * 7;
      if (p.life >= p.maxLife) this.particles.splice(i, 1);
    }
    for (let i = this.beams.length - 1; i >= 0; i--) {
      this.beams[i].life += dt;
      if (this.beams[i].life >= this.beams[i].maxLife) this.beams.splice(i, 1);
    }
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      this.shockwaves[i].life += dt;
      if (this.shockwaves[i].life >= this.shockwaves[i].maxLife) this.shockwaves.splice(i, 1);
    }
    for (let i = this.rockets.length - 1; i >= 0; i--) {
      this.rockets[i].life += dt;
      if (this.rockets[i].life >= this.rockets[i].maxLife) this.rockets.splice(i, 1);
    }
    for (let i = this.texts.length - 1; i >= 0; i--) {
      this.texts[i].life += dt;
      this.texts[i].y -= 36 * dt;
      if (this.texts[i].life >= this.texts[i].maxLife) this.texts.splice(i, 1);
    }
  }

  private draw(): void {
    // Animate Home live character showcase!
    if (this.view === 'home' && this.previewCanvas) {
      const pctx = this.previewCanvas.getContext('2d');
      if (pctx) {
        pctx.clearRect(0, 0, 420, 128);
        for (let i = 0; i < 4; i++) {
          const bounce = Math.sin(this.timeSec * 3.2 + i * 1.1) * 5;
          drawCrushPiece(pctx, this.save.theme, i, 'none', 64 + i * 98, 66 + bounce, 36, this.timeSec, i * 1.4, 1, false);
        }
      }
      return;
    }

    if (!this.ctx) return;
    const ctx = this.ctx;
    const theme = getCrushTheme(this.save.theme);
    const cs = this.cellPx;

    ctx.clearRect(0, 0, this.boardPx, this.boardPx);

    ctx.save();
    if (this.boardShakeAmt > 0.2) {
      ctx.translate(
        (Math.random() - 0.5) * this.boardShakeAmt,
        (Math.random() - 0.5) * this.boardShakeAmt,
      );
    }

    // Board frame
    ctx.fillStyle = theme.boardBg;
    ctx.beginPath();
    ctx.roundRect(0, 0, this.boardPx, this.boardPx, 20);
    ctx.fill();

    // 3D Sculpted Candy-Crush Tile Cells + Single/Double Layer Crystal Glacier Jelly!
    for (let r = 0; r < GRID; r++) {
      for (let c = 0; c < GRID; c++) {
        const x = c * cs + 2;
        const y = r * cs + 2;
        const s = cs - 4;
        ctx.fillStyle = (r + c) % 2 === 0 ? theme.cellA : theme.cellB;
        ctx.beginPath();
        ctx.roundRect(x, y, s, s, 9);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
        ctx.lineWidth = 1;
        ctx.stroke();

        const jLvl = this.jelly[r][c];
        if (jLvl > 0) {
          // 3D Crystal Frosting / Double-Layer Glacier Block!
          const jGrad = ctx.createLinearGradient(x, y, x, y + s);
          if (jLvl >= 2) {
            jGrad.addColorStop(0, 'rgba(224, 242, 254, 0.85)');
            jGrad.addColorStop(0.5, 'rgba(56, 189, 248, 0.68)');
            jGrad.addColorStop(1, 'rgba(2, 132, 199, 0.72)');
          } else {
            jGrad.addColorStop(0, 'rgba(224, 242, 254, 0.55)');
            jGrad.addColorStop(1, 'rgba(56, 189, 248, 0.36)');
          }
          ctx.fillStyle = jGrad;
          ctx.beginPath();
          ctx.roundRect(x + 1, y + 1, s - 2, s - 2, 8);
          ctx.fill();
          ctx.strokeStyle = jLvl >= 2 ? '#ffffff' : 'rgba(186, 230, 253, 0.9)';
          ctx.lineWidth = jLvl >= 2 ? 2.6 : 1.8;
          ctx.stroke();

          // Glossy diagonal ice sheen
          ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
          ctx.beginPath();
          ctx.roundRect(x + 4, y + 3, s - 8, s * 0.28, 5);
          ctx.fill();
        }
      }
    }

    // Idle hint shimmer ring
    if (this.hintPair) {
      const pulse = 0.5 + 0.5 * Math.sin(this.timeSec * 8);
      ctx.save();
      ctx.strokeStyle = `rgba(250, 204, 21, ${0.45 + pulse * 0.5})`;
      ctx.lineWidth = 3;
      for (const h of this.hintPair) {
        ctx.beginPath();
        ctx.roundRect(h.c * cs + 3, h.r * cs + 3, cs - 6, cs - 6, 10);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Pieces
    for (let r = 0; r < GRID; r++) {
      for (let c = 0; c < GRID; c++) {
        const p = this.board[r][c];
        if (!p) continue;
        let cx = (c + 0.5) * cs;
        let cy = (r + 0.5 + p.yOffset) * cs;

        let drawScale = p.scale;
        if (this.swapAnim) {
          const t = this.swapAnim.reverting
            ? Math.sin(this.swapAnim.progress * Math.PI) * 0.5
            : this.swapAnim.progress;
          const hop = Math.sin(this.swapAnim.progress * Math.PI) * 0.16;
          if (r === this.swapAnim.r1 && c === this.swapAnim.c1) {
            cx += (this.swapAnim.c2 - this.swapAnim.c1) * cs * t;
            cy += (this.swapAnim.r2 - this.swapAnim.r1) * cs * t;
            drawScale *= 1 + hop;
          } else if (r === this.swapAnim.r2 && c === this.swapAnim.c2) {
            cx += (this.swapAnim.c1 - this.swapAnim.c2) * cs * t;
            cy += (this.swapAnim.r1 - this.swapAnim.r2) * cs * t;
            drawScale *= 1 - hop * 0.45;
          }
        }

        const isSel = Boolean(this.selected && this.selected.r === r && this.selected.c === c);
        drawCrushPiece(ctx, this.save.theme, p.type, p.power, cx, cy, cs * 0.45, this.timeSec, p.phase, drawScale, isSel);
      }
    }

    // Expanding Shockwave Rings (Bomb / Rainbow / Hammer blasts!)
    for (const sw of this.shockwaves) {
      const t = sw.life / sw.maxLife;
      const ease = 1 - Math.pow(1 - t, 3);
      const rad = Math.max(4, sw.maxR * ease);
      const alpha = Math.max(0, 1 - t);
      ctx.save();
      ctx.globalAlpha = alpha * 0.42;
      const fillGrad = ctx.createRadialGradient(sw.x, sw.y, rad * 0.15, sw.x, sw.y, rad);
      fillGrad.addColorStop(0, '#ffffff');
      fillGrad.addColorStop(0.55, sw.color);
      fillGrad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = fillGrad;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, rad, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = alpha;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(2, 8 * (1 - t));
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, rad, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Twin Plasma Rocket Waves (Row / Column blasters!)
    for (const rk of this.rockets) {
      const t = rk.life / rk.maxLife;
      const alpha = Math.max(0, 1 - t);
      const dist = this.boardPx * t * 1.15;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.lineCap = 'round';
      // Wide glowing energy corridor
      ctx.strokeStyle = rk.color;
      ctx.lineWidth = Math.max(6, this.cellPx * 0.56 * (1 - t * 0.6));
      ctx.beginPath();
      if (rk.dir === 'h') {
        ctx.moveTo(Math.max(0, rk.cx - dist), rk.cy);
        ctx.lineTo(Math.min(this.boardPx, rk.cx + dist), rk.cy);
      } else {
        ctx.moveTo(rk.cx, Math.max(0, rk.cy - dist));
        ctx.lineTo(rk.cx, Math.min(this.boardPx, rk.cy + dist));
      }
      ctx.stroke();

      // White-hot inner laser core
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(3, this.cellPx * 0.22 * (1 - t * 0.5));
      ctx.stroke();

      // Bright flying comet tips shooting both ways!
      for (const sign of [-1, 1]) {
        const tx = rk.dir === 'h' ? rk.cx + sign * dist : rk.cx;
        const ty = rk.dir === 'v' ? rk.cy + sign * dist : rk.cy;
        if (tx >= 0 && tx <= this.boardPx && ty >= 0 && ty <= this.boardPx) {
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(tx, ty, Math.max(4, this.cellPx * 0.22 * alpha), 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    // Crackling Electric Lightning Beams (Rainbow Color Bomb!)
    for (const b of this.beams) {
      const alpha = Math.max(0, 1 - b.life / b.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      const drawBolt = (width: number, color: string) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.beginPath();
        ctx.moveTo(b.x1, b.y1);
        if (b.jagged) {
          const segs = 5;
          for (let i = 1; i < segs; i++) {
            const frac = i / segs;
            const mx = b.x1 + (b.x2 - b.x1) * frac + (Math.random() - 0.5) * 16;
            const my = b.y1 + (b.y2 - b.y1) * frac + (Math.random() - 0.5) * 16;
            ctx.lineTo(mx, my);
          }
        }
        ctx.lineTo(b.x2, b.y2);
        ctx.stroke();
      };

      drawBolt(10 * alpha, b.color);
      drawBolt(4 * alpha, '#ffffff');
      ctx.restore();
    }

    // Spinning Star Confetti & Juice Particles
    for (const p of this.particles) {
      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      if (p.isStar) {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot ?? 0);
        const rr = p.r * (0.6 + 0.6 * alpha);
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
          const a = (i * Math.PI) / 5;
          const rad = i % 2 === 0 ? rr : rr * 0.45;
          if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
          else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
        }
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * alpha, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Floating callouts
    for (const t of this.texts) {
      const alpha = Math.max(0, 1 - t.life / t.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = '800 21px Fredoka, Nunito, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 4.5;
      ctx.strokeStyle = 'rgba(20, 16, 36, 0.72)';
      ctx.strokeText(t.text, t.x, t.y);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
      ctx.restore();
    }

    // Controller cursor
    if (this.gpCursor) {
      ctx.save();
      ctx.strokeStyle = this.selected ? '#facc15' : '#38bdf8';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.roundRect(this.gpCursor.c * cs + 2, this.gpCursor.r * cs + 2, cs - 4, cs - 4, 10);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  destroy(): void {
    this.destroyed = true;
    this.stopLoop();
    if (this.toastTimer !== null) window.clearTimeout(this.toastTimer);
    if (this.resizeObs) this.resizeObs.disconnect();
    if (this.canvas) {
      this.canvas.removeEventListener('pointerdown', this.onPointerDown);
      this.canvas.removeEventListener('pointermove', this.onPointerMove);
      this.canvas.removeEventListener('pointerup', this.onPointerUp);
      this.canvas.removeEventListener('pointercancel', this.onPointerUp);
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
