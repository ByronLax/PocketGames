import type { GameSdk } from '../../sdk/gameSdk';
import { ClashVfxSystem } from '../../sdk/clashVfx';
import { isRealAdProviderActive } from '../../sdk/ads';
import { publicAssetUrl } from '../../sdk/assetUrl';
import { BlockBlastAudio } from './audio';
import './block-blast.css';
import {
  GRID_SIZE,
  canPieceFitAnywhere,
  canPlacePiece,
  clearReviveZone,
  createEmptyGrid,
  generateDockPieces,
  getBlockColorDef,
  getPreviewClearedLines,
  hasAnyValidMove,
  type BoardGrid,
  type DockPiece,
} from './pieces';
import {
  BB_BLOCK_STYLES,
  BB_THEMES,
  getBbTheme,
  type BbBlockStyleId,
  type BbThemeDef,
  type BbThemeId,
} from './themes';

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface DragState {
  pointerId: number;
  dockIndex: number;
  piece: DockPiece;
  startX: number;
  startY: number;
  curX: number;
  curY: number;
  isTouch: boolean;
  moved: boolean;
  liftProgress: number;
}

interface SnapBackAnim {
  dockIndex: number;
  piece: DockPiece;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  progress: number;
}

interface ClearFlash {
  r: number;
  c: number;
  color: string;
  life: number;
  maxLife: number;
}

type ParticleShape = 'diamond' | 'bubble' | 'spark' | 'chip' | 'heart' | 'star';

interface BlockParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  rot: number;
  vRot: number;
  shape: ParticleShape;
  gravity: number;
}

interface PlacePop {
  r: number;
  c: number;
  progress: number;
}

interface FloatingText {
  x: number;
  y: number;
  text: string;
  subText?: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
  banner?: boolean;
}

interface ClearBeam {
  axis: 'row' | 'col';
  index: number;
  color: string;
  life: number;
  maxLife: number;
}

interface ShockRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  life: number;
  maxLife: number;
}

const BB_ICONS = {
  back: `<svg class="bb-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>`,
  home: `<svg class="bb-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5L12 3l9 7.5"/><path d="M5 9.5V19a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 19V9.5"/><path d="M9.5 20.5V14h5v6.5"/></svg>`,
  soundOn: `<svg class="bb-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5L6 9H3v6h3l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.8 5.5a9.2 9.2 0 0 1 0 13"/></svg>`,
  soundOff: `<svg class="bb-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5L6 9H3v6h3l5 4V5z"/><path d="M22 9l-6 6"/><path d="M16 9l6 6"/></svg>`,
  settings: `<svg class="bb-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.08a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.08a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`,
  themes: `<svg class="bb-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.8-.8 1.8-1.8 0-.5-.2-.9-.5-1.2-.3-.3-.4-.7-.4-1.1 0-.9.7-1.6 1.6-1.6h2.1A4.4 4.4 0 0 0 21 10.9C21 6.5 17 3 12 3z"/><circle cx="7.8" cy="11.2" r="1.1" fill="currentColor"/><circle cx="10.8" cy="7.8" r="1.1" fill="currentColor"/><circle cx="15.2" cy="8.2" r="1.1" fill="currentColor"/></svg>`,
  howto: `<svg class="bb-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.2a2.7 2.7 0 0 1 5.1.9c0 1.8-2.6 2.2-2.6 3.7"/><circle cx="12" cy="17.2" r="0.8" fill="currentColor"/></svg>`,
  restart: `<svg class="bb-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>`,
  reroll: `<svg class="bb-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M16 3h5v5"/><path d="M4 20L21 3"/><path d="M21 16v5h-5"/><path d="M15 15l6 6"/><path d="M4 4l5 5"/></svg>`,
  bomb: `<svg class="bb-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="14" r="7"/><path d="M15.5 9.5L18 7"/><path d="M19 3v2"/><path d="M21 5h-2"/><path d="M17.5 4.5l1 1"/></svg>`,
  crown: `<svg class="bb-svg" style="width:14px;height:14px" viewBox="0 0 24 24" fill="#fbbf24"><path d="M3 18h18l-1.5-10-4.5 4-3-6-3 6-4.5-4L3 18z"/></svg>`,
  play: `<svg class="bb-svg" viewBox="0 0 24 24" fill="currentColor"><path d="M6.5 4.8c0-1.1 1.2-1.8 2.1-1.2l11.4 7.2c.9.6.9 1.9 0 2.4L8.6 20.4c-.9.6-2.1-.1-2.1-1.2V4.8z"/></svg>`,
  heart: `<svg class="bb-svg" viewBox="0 0 24 24" fill="currentColor"><path d="M12 21s-7-4.5-9.5-8.5C.8 9.6 2.2 5.5 6 4.7c2.1-.4 4.2.5 6 2.4 1.8-1.9 3.9-2.8 6-2.4 3.8.8 5.2 4.9 3.5 7.8C19 16.5 12 21 12 21z"/></svg>`,
  close: `<svg class="bb-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg>`,
};

const STORAGE_SFX_KEY = 'sfxEnabled';
const STORAGE_SFX_VOL_KEY = 'sfxVolume';
const STORAGE_BGM_VOL_KEY = 'bgmVolume';
const STORAGE_THEME_KEY = 'selectedTheme';
const STORAGE_BLOCK_STYLE_KEY = 'selectedBlockStyle';
const STORAGE_PATTERN_KEY = 'patternAssist';
const STORAGE_DIFF_KEY = 'difficulty';
const INTERSTITIAL_COOLDOWN_MS = 60_000;
const INTERSTITIAL_EVERY_N_GAME_OVERS = 2;

type BbDifficultyId = 'chill' | 'classic' | 'master' | 'quest';
type BbViewMode = 'home' | 'play';
type BbModalType = 'none' | 'themes' | 'howto' | 'settings';

const BB_DIFFS: readonly { id: BbDifficultyId; label: string; desc: string; rerolls: number; bombs: number; mult: number }[] = [
  { id: 'chill', label: 'Chill', desc: 'Open board • 2 Rerolls & 2 Bombs', rerolls: 2, bombs: 2, mult: 1 },
  { id: 'classic', label: 'Classic', desc: '8×8 Arcade • Star Gems refill Bombs!', rerolls: 1, bombs: 1, mult: 1 },
  { id: 'quest', label: 'Quest', desc: 'Clear sparkling Star Gems to advance Stages!', rerolls: 1, bombs: 1, mult: 1.25 },
  { id: 'master', label: 'Master', desc: 'Pre-seeded board • 1.5× Score!', rerolls: 1, bombs: 1, mult: 1.5 },
];

export class BlockBlastEngine {
  private readonly container: HTMLElement;
  private readonly sdk: GameSdk;
  private readonly audio: BlockBlastAudio;

  // Persistent prefs
  private localSfxEnabled = true;
  private sfxVolume = 0.85;
  private bgmVolume = 0.45;
  private selectedTheme: BbThemeId = 'midnight-neon';
  private selectedBlockStyle: BbBlockStyleId = 'glossy';
  private difficulty: BbDifficultyId = 'classic';
  private patternAssist = false;

  // Navigation & Modal state
  private viewMode: BbViewMode = 'home';
  private activeModal: BbModalType = 'none';
  private themeTab: 'board' | 'blocks' = 'board';

  // DOM elements
  private rootEl: HTMLDivElement;
  private homeViewEl!: HTMLDivElement;
  private playViewEl!: HTMLDivElement;
  private homeBestEl!: HTMLSpanElement;
  private homeSoundBtn!: HTMLButtonElement;
  private scoreValEl!: HTMLDivElement;
  private bestValEl!: HTMLSpanElement;
  private streakPillEl!: HTMLSpanElement;
  private questPillEl!: HTMLSpanElement;
  private rerollBtn!: HTMLButtonElement;
  private rerollBadgeEl!: HTMLSpanElement;
  private bombBtn!: HTMLButtonElement;
  private bombBadgeEl!: HTMLSpanElement;
  private soundBtn!: HTMLButtonElement;
  private stageEl!: HTMLDivElement;
  private canvas!: HTMLCanvasElement;
  private ctx!: CanvasRenderingContext2D;
  private bannerSlotEl!: HTMLDivElement;
  private overlayHostEl!: HTMLDivElement;
  private modalHostEl!: HTMLDivElement;

  // Core game state
  private grid: BoardGrid = createEmptyGrid();
  private dock: (DockPiece | null)[] = [null, null, null];
  private dockCanFit: [boolean, boolean, boolean] = [true, true, true];
  private gemCells = new Set<string>();
  private gemsCollectedRun = 0;
  private gemsTowardReward = 0;
  private handsDealt = 0;
  private questStage = 1;
  private questStageTotalGems = 0;
  private bombsLeft = 1;
  private bombMode = false;
  private bombHoverCell: { r: number; c: number } | null = null;
  private score = 0;
  private bestAtRunStart = 0;
  private newBestCelebrated = false;
  private streak = 0;
  private clearedInCurrentHand = false;
  private linesClearedRun = 0;
  private bestComboRun = 0;
  private bestStreakRun = 0;
  private rerollsLeft = 1;
  private gameOver = false;
  private reviveUsedThisRun = false;
  private revivePending = false;

  // Interstitial guards
  private gameOverCount = 0;
  private lastInterstitialAt = 0;
  private runToken = 0;

  // Interaction state
  private drag: DragState | null = null;
  private snapBack: SnapBackAnim | null = null;
  private selectedDockIndex: number | null = null;
  private hoverBoardPos: { r: number; c: number } | null = null;
  private dockShake: { index: number; timeLeft: number } | null = null;

  // Visual juice
  private clearFlashes: ClearFlash[] = [];
  private clearBeams: ClearBeam[] = [];
  private shockRings: ShockRing[] = [];
  private particles: BlockParticle[] = [];
  private placePops: PlacePop[] = [];
  private floatingTexts: FloatingText[] = [];
  private clashVfx = new ClashVfxSystem();
  private boardShakeTime = 0;
  private boardShakeStrength = 0;
  private timeSec = 0;

  // Layout geometry
  private width = 0;
  private height = 0;
  private dpr = 1;
  private boardRect: Rect = { x: 0, y: 0, w: 0, h: 0 };
  private cellSize = 0;
  private dockRects: Rect[] = [];

  // Offscreen render caches (eliminates ~130 gradients/frame)
  private boardBgCache: HTMLCanvasElement | null = null;
  private boardBgCacheKey = '';
  private blockSpriteCache = new Map<string, HTMLCanvasElement>();

  // Lifecycle & cleanup
  private rafId: number | null = null;
  private lastTimestamp = 0;
  private paused = false;
  private destroyed = false;
  private timers = new Set<number>();

  private resizeObserver: ResizeObserver | null = null;
  private unsubRestart: (() => void) | null = null;
  private unsubPause: (() => void) | null = null;
  private unsubMute: (() => void) | null = null;
  private unsubBack: (() => void) | null = null;
  private unsubAdLifecycle: (() => void) | null = null;
  private unsubGamepad: (() => void) | null = null;
  private adPaused = false;

  constructor(container: HTMLElement, sdk: GameSdk) {
    this.container = container;
    this.sdk = sdk;

    this.localSfxEnabled = this.sdk.storage.get<boolean>(STORAGE_SFX_KEY, true);
    const savedSfxVol = this.sdk.storage.get<number>(STORAGE_SFX_VOL_KEY, 0.85);
    this.sfxVolume = Number.isFinite(savedSfxVol)
      ? Math.max(0, Math.min(1, savedSfxVol))
      : 0.85;
    const savedBgmVol = this.sdk.storage.get<number>(STORAGE_BGM_VOL_KEY, 0.45);
    this.bgmVolume = Number.isFinite(savedBgmVol)
      ? Math.max(0, Math.min(1, savedBgmVol))
      : 0.45;
    const savedTheme = this.sdk.storage.get<BbThemeId>(
      STORAGE_THEME_KEY,
      'midnight-neon'
    );
    this.selectedTheme = BB_THEMES.some((t) => t.id === savedTheme)
      ? savedTheme
      : 'midnight-neon';
    const savedStyle = this.sdk.storage.get<BbBlockStyleId>(
      STORAGE_BLOCK_STYLE_KEY,
      'glossy'
    );
    this.selectedBlockStyle = BB_BLOCK_STYLES.some((s) => s.id === savedStyle)
      ? savedStyle
      : 'glossy';
    const savedDiff = this.sdk.storage.get<BbDifficultyId>(STORAGE_DIFF_KEY, 'classic');
    this.difficulty = BB_DIFFS.some((d) => d.id === savedDiff) ? savedDiff : 'classic';
    this.patternAssist = this.sdk.storage.get<boolean>(STORAGE_PATTERN_KEY, false);

    this.audio = new BlockBlastAudio(
      () => this.sdk.isMuted(),
      () => (this.localSfxEnabled ? this.sfxVolume : 0),
      () => (this.localSfxEnabled ? this.bgmVolume : 0)
    );

    this.rootEl = document.createElement('div');
    this.rootEl.className = 'bb-root';
    this.buildDom();
    this.container.appendChild(this.rootEl);

    // Reserve bottom banner space only when running with a live native banner adapter
    if (isRealAdProviderActive() && window.Capacitor?.isNativePlatform?.()) {
      this.bannerSlotEl.classList.add('has-banner');
    }
    this.sdk.setBanner?.(true, 'block_blast_bottom');

    this.rootEl.addEventListener('pointerdown', this.onUnlockAudio, { passive: true });
    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    this.canvas.addEventListener('pointermove', this.onPointerMove);
    this.canvas.addEventListener('pointerup', this.onPointerUp);
    this.canvas.addEventListener('pointercancel', this.onPointerCancel);
    window.addEventListener('keydown', this.onKeyDown);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.stageEl);

    this.unsubRestart = this.sdk.on('restart', () => {
      if (this.viewMode === 'play') {
        this.startFreshRun();
      }
    });
    this.unsubPause = this.sdk.on('pause', ({ paused }) => {
      this.paused = paused;
      if (paused) {
        this.drag = null;
        this.audio.suspend();
      } else if (!this.destroyed) {
        this.audio.resume();
        this.lastTimestamp = performance.now();
        this.ensureLoop();
      }
    });
    this.unsubMute = this.sdk.on('mute', () => {
      this.audio.syncVolumes();
      this.syncSoundButtons();
    });
    this.unsubBack =
      this.sdk.onBackRequest?.(() => {
        if (this.activeModal !== 'none') {
          this.closeModal();
          return true;
        }
        if (this.viewMode === 'play') {
          this.setViewMode('home');
          return true;
        }
        return false;
      }) ?? null;
    this.unsubAdLifecycle = this.sdk.onAdLifecycle({
      onPause: () => {
        this.adPaused = true;
        this.drag = null;
        this.audio.suspend();
      },
      onResume: () => {
        this.adPaused = false;
        if (!this.destroyed && !this.paused) {
          this.audio.resume();
          this.lastTimestamp = performance.now();
          this.ensureLoop();
        }
      },
    });
    this.unsubGamepad =
      this.sdk.onGamepad?.((action) => {
        if (
          this.paused ||
          this.adPaused ||
          this.viewMode !== 'play' ||
          this.activeModal !== 'none' ||
          this.gameOver
        ) {
          return false;
        }
        this.audio.unlock();
        const available = this.dock
          .map((p, idx) => (p ? idx : -1))
          .filter((idx) => idx !== -1);
        if (available.length === 0) return false;

        if (
          this.selectedDockIndex === null ||
          !this.dock[this.selectedDockIndex]
        ) {
          this.selectedDockIndex = available[0];
        }
        const piece = this.dock[this.selectedDockIndex]!;
        const maxR = Math.max(0, GRID_SIZE - piece.rows);
        const maxC = Math.max(0, GRID_SIZE - piece.cols);

        if (!this.hoverBoardPos) {
          this.hoverBoardPos = {
            r: Math.min(maxR, Math.floor((GRID_SIZE - piece.rows) / 2)),
            c: Math.min(maxC, Math.floor((GRID_SIZE - piece.cols) / 2)),
          };
        } else {
          this.hoverBoardPos.r = Math.max(0, Math.min(maxR, this.hoverBoardPos.r));
          this.hoverBoardPos.c = Math.max(0, Math.min(maxC, this.hoverBoardPos.c));
        }

        if (action === 'lb' || action === 'rb' || action === 'y') {
          const curIdx = available.indexOf(this.selectedDockIndex);
          const step = action === 'lb' ? -1 : 1;
          this.selectedDockIndex =
            available[(curIdx + step + available.length) % available.length];
          const nextP = this.dock[this.selectedDockIndex]!;
          this.hoverBoardPos = {
            r: Math.max(0, Math.min(GRID_SIZE - nextP.rows, this.hoverBoardPos.r)),
            c: Math.max(0, Math.min(GRID_SIZE - nextP.cols, this.hoverBoardPos.c)),
          };
          this.audio.playPop(this.selectedBlockStyle);
          return true;
        }
        if (action === 'up' || action === 'down' || action === 'left' || action === 'right') {
          if (action === 'up') this.hoverBoardPos.r = Math.max(0, this.hoverBoardPos.r - 1);
          if (action === 'down') this.hoverBoardPos.r = Math.min(maxR, this.hoverBoardPos.r + 1);
          if (action === 'left') this.hoverBoardPos.c = Math.max(0, this.hoverBoardPos.c - 1);
          if (action === 'right') this.hoverBoardPos.c = Math.min(maxC, this.hoverBoardPos.c + 1);
          return true;
        }
        if (action === 'confirm') {
          if (canPlacePiece(this.grid, piece, this.hoverBoardPos.r, this.hoverBoardPos.c)) {
            this.placePiece(this.selectedDockIndex, this.hoverBoardPos.r, this.hoverBoardPos.c);
            const nextAvail = this.dock.findIndex((p) => p !== null);
            this.selectedDockIndex = nextAvail === -1 ? null : nextAvail;
          } else {
            this.dockShake = { index: this.selectedDockIndex, timeLeft: 240 };
            this.audio.playSlideBack();
          }
          return true;
        }
        if (action === 'x') {
          this.onRerollClick();
          return true;
        }
        return false;
      }) ?? null;

    this.applyTheme();
    this.startFreshRun();
    this.setViewMode('home');
    this.handleResize();
    this.sdk.reportReady('Block Blast');
    this.ensureLoop();
  }

  private buildDom(): void {
    this.homeViewEl = this.buildHomeView();
    this.playViewEl = this.buildPlayView();
    this.overlayHostEl = document.createElement('div');
    this.modalHostEl = document.createElement('div');
    this.rootEl.append(
      this.homeViewEl,
      this.playViewEl,
      this.overlayHostEl,
      this.modalHostEl
    );
    this.syncSoundButtons();
  }

  private buildHomeView(): HTMLDivElement {
    const home = document.createElement('div');
    home.className = 'bb-home';

    const glow = document.createElement('div');
    glow.className = 'bb-home-glow';
    home.appendChild(glow);

    // Top bar
    const top = document.createElement('div');
    top.className = 'bb-home-top';

    const hubBtn = document.createElement('button');
    hubBtn.type = 'button';
    hubBtn.className = 'bb-hub-btn';
    hubBtn.innerHTML = `${BB_ICONS.back}<span>PocketGames Hub</span>`;
    hubBtn.addEventListener('click', () => {
      this.audio.playTap();
      this.sdk.exitToHub?.();
    });

    const right = document.createElement('div');
    right.className = 'bb-top-right';

    const bestBadge = document.createElement('div');
    bestBadge.className = 'bb-best-badge';
    bestBadge.innerHTML = BB_ICONS.crown;
    this.homeBestEl = document.createElement('span');
    this.homeBestEl.textContent = this.sdk.getBestScore().toLocaleString();
    bestBadge.appendChild(this.homeBestEl);

    this.homeSoundBtn = document.createElement('button');
    this.homeSoundBtn.type = 'button';
    this.homeSoundBtn.className = 'bb-icon-btn';
    this.homeSoundBtn.addEventListener('click', this.onToggleSound);

    right.append(bestBadge, this.homeSoundBtn);
    top.append(hubBtn, right);

    // Hero Center
    const hero = document.createElement('div');
    hero.className = 'bb-home-hero';

    const chip = document.createElement('div');
    chip.className = 'bb-mode-chip';
    chip.innerHTML = `${BB_ICONS.crown}<span>8×8 Arcade Puzzle</span>`;

    const title = document.createElement('h1');
    title.className = 'bb-logo-title';
    title.textContent = 'BLOCK BLAST';

    const sub = document.createElement('p');
    sub.className = 'bb-logo-sub';
    sub.textContent = 'Clear rows & columns together for massive combos';

    // Glossy 4x3 mini block mosaic hero
    const mosaic = document.createElement('div');
    mosaic.className = 'bb-hero-board';
    const colors = [
      '#38bdf8', '#38bdf8', null, '#f59e0b',
      '#ec4899', '#22c55e', '#22c55e', '#f59e0b',
      '#ec4899', '#a855f7', '#fbbf24', '#fbbf24',
    ];
    for (const col of colors) {
      const tile = document.createElement('div');
      tile.className = col ? 'bb-hero-tile' : 'bb-hero-tile is-empty';
      if (col) {
        const def = getBlockColorDef(col);
        tile.style.background = `linear-gradient(180deg, ${def.light} 0%, ${def.base} 35%, ${def.dark} 100%)`;
      }
      mosaic.appendChild(tile);
    }

    hero.append(chip, title, sub, mosaic);

    // Difficulty selector bar on Block Blast Home
    const diffBar = document.createElement('div');
    diffBar.className = 'bb-diff-bar';
    const diffDesc = document.createElement('div');
    diffDesc.className = 'bb-diff-note';
    const playBtn = document.createElement('button');
    playBtn.type = 'button';
    playBtn.className = 'bb-play-cta';

    const syncDiffUi = () => {
      const cur = BB_DIFFS.find((d) => d.id === this.difficulty) ?? BB_DIFFS[1];
      diffDesc.textContent = cur.desc;
      playBtn.innerHTML = `${BB_ICONS.play}<span>PLAY ${cur.label.toUpperCase()}</span>`;
      Array.from(diffBar.children).forEach((el) => {
        const b = el as HTMLButtonElement;
        b.classList.toggle('is-active', b.dataset.diff === this.difficulty);
      });
    };

    for (const d of BB_DIFFS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'bb-diff-pill';
      btn.dataset.diff = d.id;
      btn.textContent = d.label;
      btn.addEventListener('click', () => {
        this.audio.unlock();
        this.audio.playTap();
        this.difficulty = d.id;
        this.sdk.storage.set(STORAGE_DIFF_KEY, d.id);
        this.startFreshRun();
        syncDiffUi();
      });
      diffBar.appendChild(btn);
    }
    syncDiffUi();
    hero.append(diffBar, diffDesc);

    // Bottom Actions
    const actions = document.createElement('div');
    actions.className = 'bb-home-actions';

    playBtn.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playPop();
      if (this.gameOver) {
        this.startFreshRun();
      }
      this.setViewMode('play');
    });

    const row = document.createElement('div');
    row.className = 'bb-secondary-row';

    row.append(
      this.createLobbyTile(BB_ICONS.themes, 'Themes', () => {
        this.audio.playTap();
        this.openModal('themes');
      }),
      this.createLobbyTile(BB_ICONS.howto, 'How to Play', () => {
        this.audio.playTap();
        this.openModal('howto');
      }),
      this.createLobbyTile(BB_ICONS.settings, 'Settings', () => {
        this.audio.playTap();
        this.openModal('settings');
      })
    );

    actions.append(playBtn, row);
    home.append(top, hero, actions);
    return home;
  }

  private createLobbyTile(
    iconSvg: string,
    label: string,
    onClick: () => void
  ): HTMLButtonElement {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'bb-lobby-tile';
    btn.innerHTML = `<span class="bb-lobby-tile-icon">${iconSvg}</span><span class="bb-lobby-tile-label">${label}</span>`;
    btn.addEventListener('click', onClick);
    return btn;
  }

  private buildPlayView(): HTMLDivElement {
    const play = document.createElement('div');
    play.className = 'bb-play';

    // Top HUD
    const hud = document.createElement('header');
    hud.className = 'bb-hud';

    const left = document.createElement('div');
    left.className = 'bb-hud-left';

    const homeBtn = document.createElement('button');
    homeBtn.type = 'button';
    homeBtn.className = 'bb-icon-btn bb-btn-home';
    homeBtn.innerHTML = BB_ICONS.home;
    homeBtn.setAttribute('aria-label', 'Block Blast Home');
    homeBtn.title = 'Home';
    homeBtn.addEventListener('click', () => {
      this.audio.playTap();
      this.setViewMode('home');
    });

    this.rerollBtn = document.createElement('button');
    this.rerollBtn.type = 'button';
    this.rerollBtn.className = 'bb-icon-btn bb-reroll-btn bb-btn-reroll';
    this.rerollBtn.innerHTML = BB_ICONS.reroll;
    this.rerollBtn.setAttribute('aria-label', 'Reroll dock pieces');
    this.rerollBtn.title = 'Reroll dock pieces';
    this.rerollBadgeEl = document.createElement('span');
    this.rerollBadgeEl.className = 'bb-reroll-badge';
    this.rerollBtn.appendChild(this.rerollBadgeEl);
    this.rerollBtn.addEventListener('click', this.onRerollClick);

    this.bombBtn = document.createElement('button');
    this.bombBtn.type = 'button';
    this.bombBtn.className = 'bb-icon-btn bb-reroll-btn bb-btn-bomb';
    this.bombBtn.innerHTML = BB_ICONS.bomb;
    this.bombBtn.setAttribute('aria-label', '3×3 Bomb Booster');
    this.bombBtn.title = '3×3 Bomb: Tap board to blast a 3×3 crater';
    this.bombBadgeEl = document.createElement('span');
    this.bombBadgeEl.className = 'bb-reroll-badge bb-bomb-badge';
    this.bombBtn.appendChild(this.bombBadgeEl);
    this.bombBtn.addEventListener('click', this.onBombClick);

    left.append(homeBtn, this.bombBtn, this.rerollBtn);

    const center = document.createElement('div');
    center.className = 'bb-score-center';

    this.scoreValEl = document.createElement('div');
    this.scoreValEl.className = 'bb-score-main';
    this.scoreValEl.textContent = '0';

    const metaRow = document.createElement('div');
    metaRow.className = 'bb-meta-row';

    const bestPill = document.createElement('span');
    bestPill.className = 'bb-best-pill';
    bestPill.innerHTML = BB_ICONS.crown;
    this.bestValEl = document.createElement('span');
    this.bestValEl.textContent = this.sdk.getBestScore().toLocaleString();
    bestPill.appendChild(this.bestValEl);

    this.questPillEl = document.createElement('span');
    this.questPillEl.className = 'bb-quest-pill';
    this.questPillEl.style.display = 'none';

    this.streakPillEl = document.createElement('span');
    this.streakPillEl.className = 'bb-streak-pill';
    this.streakPillEl.style.display = 'none';

    metaRow.append(bestPill, this.questPillEl, this.streakPillEl);
    center.append(this.scoreValEl, metaRow);

    const right = document.createElement('div');
    right.className = 'bb-hud-right';

    this.soundBtn = document.createElement('button');
    this.soundBtn.type = 'button';
    this.soundBtn.className = 'bb-icon-btn bb-btn-sound';
    this.soundBtn.addEventListener('click', this.onToggleSound);

    const restartBtn = document.createElement('button');
    restartBtn.type = 'button';
    restartBtn.className = 'bb-icon-btn bb-btn-restart';
    restartBtn.innerHTML = BB_ICONS.restart;
    restartBtn.setAttribute('aria-label', 'Restart game');
    restartBtn.title = 'Restart';
    restartBtn.addEventListener('click', () => {
      this.audio.playTap();
      this.startFreshRun();
    });

    const playSettingsBtn = document.createElement('button');
    playSettingsBtn.type = 'button';
    playSettingsBtn.className = 'bb-icon-btn bb-btn-settings';
    playSettingsBtn.innerHTML = BB_ICONS.settings;
    playSettingsBtn.setAttribute('aria-label', 'Settings');
    playSettingsBtn.title = 'Settings & Themes';
    playSettingsBtn.addEventListener('click', () => {
      this.audio.playTap();
      this.openModal('settings');
    });

    right.append(this.soundBtn, playSettingsBtn, restartBtn);
    hud.append(left, center, right);

    // Canvas Stage
    this.stageEl = document.createElement('div');
    this.stageEl.className = 'bb-stage';

    this.canvas = document.createElement('canvas');
    this.canvas.className = 'bb-canvas';
    const ctx = this.canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize 2D canvas context for Block Blast.');
    }
    this.ctx = ctx;

    this.stageEl.appendChild(this.canvas);

    this.bannerSlotEl = document.createElement('div');
    this.bannerSlotEl.className = 'bb-banner-slot';

    play.append(hud, this.stageEl, this.bannerSlotEl);
    return play;
  }

  private setViewMode(mode: BbViewMode): void {
    this.viewMode = mode;
    this.homeViewEl.style.display = mode === 'home' ? 'flex' : 'none';
    this.playViewEl.style.display = mode === 'play' ? 'flex' : 'none';
    this.homeBestEl.textContent = Math.max(
      this.sdk.getBestScore(),
      this.score
    ).toLocaleString();
    if (mode === 'play') {
      this.handleResize();
    }
  }

  private applyTheme(): void {
    const theme = getBbTheme(this.selectedTheme);
    this.rootEl.style.background = theme.cssGradient;
    this.rootEl.style.setProperty(
      '--bb-bg-img',
      theme.bgImage ? `url('${publicAssetUrl(theme.bgImage)}')` : 'none'
    );
    this.rootEl.classList.toggle('bb-theme-light', theme.isLight);
    this.boardBgCacheKey = '';
    this.audio.setTheme(theme.id);
  }

  private onUnlockAudio = (): void => {
    this.audio.unlock();
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    if (this.destroyed) return;
    if (e.key === 'Escape' && this.activeModal !== 'none') {
      this.closeModal();
    }
  };

  private onToggleSound = (): void => {
    if (this.sdk.isMuted()) {
      this.sdk.setMuted(false);
      this.localSfxEnabled = true;
    } else {
      this.localSfxEnabled = !this.localSfxEnabled;
    }
    this.sdk.storage.set(STORAGE_SFX_KEY, this.localSfxEnabled);
    this.audio.syncVolumes();
    this.syncSoundButtons();
    if (!this.sdk.isMuted() && this.localSfxEnabled) {
      this.audio.unlock();
      this.audio.playTap();
    }
  };

  private syncSoundButtons(): void {
    const soundOn =
      !this.sdk.isMuted() &&
      this.localSfxEnabled &&
      (this.sfxVolume > 0 || this.bgmVolume > 0);
    const icon = soundOn ? BB_ICONS.soundOn : BB_ICONS.soundOff;
    const label = soundOn ? 'Mute sound' : 'Unmute sound';
    if (this.homeSoundBtn) {
      this.homeSoundBtn.innerHTML = icon;
      this.homeSoundBtn.setAttribute('aria-label', label);
    }
    if (this.soundBtn) {
      this.soundBtn.innerHTML = icon;
      this.soundBtn.setAttribute('aria-label', label);
    }
  }

  // =========================
  // MODALS (THEMES, HOW TO PLAY, SETTINGS)
  // =========================
  private openModal(modal: BbModalType): void {
    this.activeModal = modal;
    this.renderModal();
  }

  private closeModal = (): void => {
    this.activeModal = 'none';
    this.modalHostEl.innerHTML = '';
  };

  private renderModal(): void {
    this.modalHostEl.innerHTML = '';
    if (this.activeModal === 'none') return;

    const backdrop = document.createElement('div');
    backdrop.className = 'bb-overlay';
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) {
        this.audio.playTap();
        this.closeModal();
      }
    });

    const card = document.createElement('div');
    card.className = 'bb-card';

    const header = document.createElement('div');
    header.className = 'bb-modal-header';

    const title = document.createElement('h3');
    title.className = 'bb-modal-title';

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'bb-modal-close';
    closeBtn.innerHTML = BB_ICONS.close;
    closeBtn.setAttribute('aria-label', 'Close');
    closeBtn.addEventListener('click', () => {
      this.audio.playTap();
      this.closeModal();
    });

    header.append(title, closeBtn);

    const body = document.createElement('div');
    body.className = 'bb-modal-body';

    if (this.activeModal === 'themes') {
      title.textContent = 'Themes & Blocks';
      this.populateThemesModal(body);
    } else if (this.activeModal === 'howto') {
      title.textContent = 'How to Play';
      this.populateHowToModal(body);
    } else if (this.activeModal === 'settings') {
      title.textContent = 'Settings';
      this.populateSettingsModal(body);
    }

    card.append(header, body);
    backdrop.appendChild(card);
    this.modalHostEl.appendChild(backdrop);
  }

  private populateThemesModal(body: HTMLDivElement): void {
    const best = Math.max(this.sdk.getBestScore(), this.score);

    // Tabs: Board | Blocks
    const tabs = document.createElement('div');
    tabs.className = 'bb-tabs';

    const boardTab = document.createElement('button');
    boardTab.type = 'button';
    boardTab.className = `bb-tab-btn${this.themeTab === 'board' ? ' is-active' : ''}`;
    boardTab.textContent = 'Board';
    boardTab.addEventListener('click', () => {
      this.audio.playTap();
      this.themeTab = 'board';
      this.renderModal();
    });

    const blocksTab = document.createElement('button');
    blocksTab.type = 'button';
    blocksTab.className = `bb-tab-btn${this.themeTab === 'blocks' ? ' is-active' : ''}`;
    blocksTab.textContent = 'Blocks';
    blocksTab.addEventListener('click', () => {
      this.audio.playTap();
      this.themeTab = 'blocks';
      this.renderModal();
    });

    tabs.append(boardTab, blocksTab);
    body.appendChild(tabs);

    const grid = document.createElement('div');
    grid.className = 'bb-theme-grid';

    if (this.themeTab === 'board') {
      const sampleDots = ['#38bdf8', '#fbbf24', '#ec4899', '#22c55e'];

      for (const t of BB_THEMES) {
        const unlocked = best >= t.unlockBest;
        const equipped = this.selectedTheme === t.id;

        const card = document.createElement('div');
        card.className = `bb-theme-card${equipped ? ' is-selected' : ''}`;

        const swatch = document.createElement('div');
        swatch.className = 'bb-theme-swatch';
        swatch.style.background = t.cssGradient;
        for (const c of sampleDots) {
          const dot = document.createElement('span');
          dot.className = 'bb-swatch-dot';
          dot.style.background = c;
          swatch.appendChild(dot);
        }

        const name = document.createElement('div');
        name.className = 'bb-theme-name';
        name.textContent = t.name;

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'bb-theme-btn';
        if (equipped) {
          btn.classList.add('is-equipped');
          btn.textContent = '✓ Equipped';
        } else if (unlocked) {
          btn.textContent = 'Equip';
          btn.addEventListener('click', () => {
            this.audio.playPop();
            this.selectedTheme = t.id;
            this.sdk.storage.set(STORAGE_THEME_KEY, t.id);
            this.applyTheme();
            this.renderModal();
          });
        } else {
          btn.classList.add('is-locked');
          btn.textContent = `Best ${t.unlockBest.toLocaleString()}`;
          btn.disabled = true;
        }

        card.append(swatch, name, btn);
        grid.appendChild(card);
      }
    } else {
      const curBoardTheme = getBbTheme(this.selectedTheme);
      for (const style of BB_BLOCK_STYLES) {
        const unlocked = best >= style.unlockBest;
        const equipped = this.selectedBlockStyle === style.id;

        const card = document.createElement('div');
        card.className = `bb-theme-card${equipped ? ' is-selected' : ''}`;

        const preview = document.createElement('canvas');
        preview.className = 'bb-block-preview-canvas';
        requestAnimationFrame(() => {
          if (!this.destroyed && preview.isConnected) {
            this.drawBlockStylePreview(preview, style.id, curBoardTheme);
          }
        });

        const name = document.createElement('div');
        name.className = 'bb-theme-name';
        name.textContent = style.name;

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'bb-theme-btn';
        if (equipped) {
          btn.classList.add('is-equipped');
          btn.textContent = '✓ Equipped';
        } else if (unlocked) {
          btn.textContent = 'Equip';
          btn.addEventListener('click', () => {
            this.selectedBlockStyle = style.id;
            this.sdk.storage.set(STORAGE_BLOCK_STYLE_KEY, style.id);
            this.audio.playClear(1, style.id);
            this.render();
            this.renderModal();
          });
        } else {
          btn.classList.add('is-locked');
          btn.textContent = `Best ${style.unlockBest.toLocaleString()}`;
          btn.disabled = true;
        }

        card.append(preview, name, btn);
        grid.appendChild(card);
      }
    }

    body.appendChild(grid);
  }

  private drawBlockStylePreview(
    canvas: HTMLCanvasElement,
    styleId: BbBlockStyleId,
    boardTheme: BbThemeDef
  ): void {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth || 120;
    const h = canvas.clientHeight || 62;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);

    ctx.save();
    ctx.scale(dpr, dpr);
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, boardTheme.topBg);
    bg.addColorStop(1, boardTheme.bottomBg);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const colors = ['#ec4899', '#38bdf8', '#fbbf24', '#22c55e'];
    const size = 24;
    const gap = 5;
    const totalW = colors.length * size + (colors.length - 1) * gap;
    const startX = (w - totalW) / 2;
    const startY = (h - size) / 2;

    colors.forEach((col, i) => {
      this.drawBlockToCtx(ctx, startX + i * (size + gap), startY, size, col, 1, 1, 0, styleId);
    });
    ctx.restore();
  }

  private populateHowToModal(body: HTMLDivElement): void {
    const list = document.createElement('div');
    list.className = 'bb-howto-list';
    const steps = [
      'Drag blocks from the dock (or tap a piece, then tap the board) to place them onto the 8×8 grid.',
      'Fill any complete row or column to blast it clear. Clearing multiple lines at once scores huge COMBO bonuses!',
      'Clear blocks sparkling with Golden Star Gems for +150 bonus! Collect 3 Star Gems to earn a FREE 3×3 Bomb, or play Gem Quest mode to advance through handcrafted stages!',
      'Tap the Bomb button in the top bar and click anywhere on the board to blast a 3×3 crater, or use Reroll for a fresh hand.',
    ];
    steps.forEach((txt, idx) => {
      const item = document.createElement('div');
      item.className = 'bb-howto-item';
      item.innerHTML = `<span class="bb-howto-num">${idx + 1}</span><p>${txt}</p>`;
      list.appendChild(item);
    });
    body.appendChild(list);
  }

  private populateSettingsModal(body: HTMLDivElement): void {
    const list = document.createElement('div');
    list.className = 'bb-setting-list';

    list.appendChild(
      this.createVolumeSliderRow(
        'Background Music',
        'Cozy upbeat arcade groove',
        this.bgmVolume,
        (val) => {
          if (this.sdk.isMuted() && val > 0) this.sdk.setMuted(false);
          if (!this.localSfxEnabled && val > 0) {
            this.localSfxEnabled = true;
            this.sdk.storage.set(STORAGE_SFX_KEY, true);
          }
          this.bgmVolume = val;
          this.sdk.storage.set(STORAGE_BGM_VOL_KEY, val);
          this.audio.unlock();
          this.audio.syncVolumes();
          this.syncSoundButtons();
        }
      )
    );

    list.appendChild(
      this.createVolumeSliderRow(
        'Sound Effects',
        'Block pops, chimes, and combo fanfares',
        this.sfxVolume,
        (val) => {
          if (this.sdk.isMuted() && val > 0) this.sdk.setMuted(false);
          if (!this.localSfxEnabled && val > 0) {
            this.localSfxEnabled = true;
            this.sdk.storage.set(STORAGE_SFX_KEY, true);
          }
          this.sfxVolume = val;
          this.sdk.storage.set(STORAGE_SFX_VOL_KEY, val);
          this.audio.unlock();
          this.audio.syncVolumes();
          this.syncSoundButtons();
        },
        () => {
          if (this.sfxVolume > 0) this.audio.playPop(this.selectedBlockStyle);
        }
      )
    );

    list.appendChild(
      this.createSettingRow(
        'Pattern Assist',
        'Subtle geometric dots & rings on blocks for clarity',
        this.patternAssist,
        () => {
          this.patternAssist = !this.patternAssist;
          this.sdk.storage.set(STORAGE_PATTERN_KEY, this.patternAssist);
          this.audio.playTap();
          this.renderModal();
        }
      )
    );

    body.appendChild(list);
  }

  private createVolumeSliderRow(
    title: string,
    desc: string,
    initialValue: number,
    onInput: (val: number) => void,
    onRelease?: () => void
  ): HTMLDivElement {
    const row = document.createElement('div');
    row.className = 'bb-setting-row bb-slider-row';

    const top = document.createElement('div');
    top.className = 'bb-slider-head';

    const info = document.createElement('div');
    info.className = 'bb-setting-info';
    info.innerHTML = `<strong>${title}</strong><span>${desc}</span>`;

    const pct = document.createElement('span');
    pct.className = 'bb-slider-pct';
    pct.textContent = `${Math.round(initialValue * 100)}%`;

    top.append(info, pct);

    const slider = document.createElement('input');
    slider.type = 'range';
    slider.min = '0';
    slider.max = '100';
    slider.step = '1';
    slider.value = String(Math.round(initialValue * 100));
    slider.className = 'bb-range';
    slider.setAttribute('aria-label', title);
    slider.addEventListener('input', () => {
      const val = Number(slider.value) / 100;
      pct.textContent = `${slider.value}%`;
      onInput(val);
    });
    if (onRelease) {
      slider.addEventListener('change', onRelease);
    }

    row.append(top, slider);
    return row;
  }

  private createSettingRow(
    title: string,
    desc: string,
    checked: boolean,
    onToggle: () => void
  ): HTMLDivElement {
    const row = document.createElement('div');
    row.className = 'bb-setting-row';

    const info = document.createElement('div');
    info.className = 'bb-setting-info';
    info.innerHTML = `<strong>${title}</strong><span>${desc}</span>`;

    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = `bb-toggle${checked ? ' is-on' : ''}`;
    toggle.setAttribute('role', 'switch');
    toggle.setAttribute('aria-checked', String(checked));
    toggle.setAttribute('aria-label', title);
    toggle.addEventListener('click', onToggle);

    row.append(info, toggle);
    return row;
  }

  // =========================
  // RUN LIFECYCLE & HELPERS
  // =========================
  private refreshDockFitCache(): void {
    for (let i = 0; i < 3; i++) {
      const p = this.dock[i];
      this.dockCanFit[i] = p ? canPieceFitAnywhere(this.grid, p) : false;
    }
  }

  private getPieceGenDiff(): 'chill' | 'classic' | 'master' {
    return this.difficulty === 'quest' ? 'classic' : this.difficulty;
  }

  private seedQuestStage(stage: number): void {
    this.grid = createEmptyGrid();
    this.gemCells.clear();
    const colors = ['#38bdf8', '#f59e0b', '#ec4899', '#a855f7', '#22c55e', '#fbbf24'];
    const patterns: [number, number][][] = [
      [[2, 2], [2, 3], [2, 4], [2, 5], [5, 2], [5, 3], [5, 4], [5, 5], [3, 2], [4, 2], [3, 5], [4, 5]],
      [[1, 3], [1, 4], [2, 2], [2, 5], [3, 1], [3, 6], [4, 1], [4, 6], [5, 2], [5, 5], [6, 3], [6, 4]],
      [[1, 1], [1, 6], [2, 2], [2, 5], [3, 3], [3, 4], [4, 3], [4, 4], [5, 2], [5, 5], [6, 1], [6, 6]],
      [[1, 2], [1, 5], [2, 1], [2, 2], [2, 5], [2, 6], [4, 2], [4, 3], [4, 4], [4, 5], [5, 3], [5, 4], [6, 2], [6, 5]],
    ];
    const pat = patterns[(stage - 1) % patterns.length];
    pat.forEach(([r, c], idx) => {
      this.grid[r][c] = colors[(idx + stage) % colors.length];
    });
    // Place sparkling Star Gems on 5..8 target cells
    const targetGems = Math.min(pat.length, 4 + Math.min(4, stage));
    for (let i = 0; i < targetGems; i++) {
      const idx = Math.floor((i * pat.length) / targetGems);
      const [r, c] = pat[idx];
      this.gemCells.add(`${r},${c}`);
    }
    this.questStageTotalGems = this.gemCells.size;
  }

  private maybeSpawnArcadeGem(): void {
    if (this.difficulty === 'quest' || this.gemCells.size >= 2) return;
    const filled: [number, number][] = [];
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        if (this.grid[r][c] !== null && !this.gemCells.has(`${r},${c}`)) {
          filled.push([r, c]);
        }
      }
    }
    if (filled.length >= 6) {
      const [gr, gc] = filled[Math.floor(Math.random() * filled.length)];
      this.gemCells.add(`${gr},${gc}`);
    }
  }

  private advanceQuestStage(): void {
    const bonus = 400 * this.questStage;
    this.score += bonus;
    this.questStage += 1;
    this.bombsLeft = Math.min(3, this.bombsLeft + 1);
    const centerX = this.boardRect.x + this.boardRect.w / 2;
    const centerY = this.boardRect.y + this.boardRect.h / 2;
    this.shockRings.push({
      x: centerX,
      y: centerY,
      radius: this.cellSize * 0.6,
      maxRadius: this.boardRect.w * 0.85,
      color: '#ffd400',
      life: 0,
      maxLife: 540,
    });
    this.floatingTexts.push({
      x: centerX,
      y: centerY - 12,
      text: `STAGE ${this.questStage - 1} CLEAR!`,
      subText: `+${bonus} • +1 💣 BOMB!`,
      color: '#fde047',
      life: 0,
      maxLife: 1350,
      scale: 1.24,
      banner: true,
    });
    this.audio.playCombo(6, this.selectedBlockStyle);
    this.triggerBoardShake(280, 8);
    this.seedQuestStage(this.questStage);
    this.dock = generateDockPieces(this.grid, this.getPieceGenDiff(), this.score);
    this.refreshDockFitCache();
  }

  private startFreshRun(): void {
    const diffSpec = BB_DIFFS.find((d) => d.id === this.difficulty) ?? BB_DIFFS[1];
    this.runToken++;
    this.grid = createEmptyGrid();
    this.gemCells.clear();
    this.gemsCollectedRun = 0;
    this.gemsTowardReward = 0;
    this.handsDealt = 0;
    this.questStage = 1;
    this.questStageTotalGems = 0;
    this.bombsLeft = diffSpec.bombs;
    this.bombMode = false;
    this.bombHoverCell = null;

    if (this.difficulty === 'quest') {
      this.seedQuestStage(1);
    } else if (this.difficulty === 'master') {
      const seedColors = ['#38bdf8', '#f59e0b', '#ec4899', '#a855f7'];
      const coords: [number, number][] = [
        [2, 2], [2, 5], [5, 2], [5, 5],
        [3, 3], [3, 4], [4, 3], [4, 4],
      ];
      coords.forEach(([r, c], idx) => {
        this.grid[r][c] = seedColors[idx % seedColors.length];
      });
      this.gemCells.add('3,3');
      this.gemCells.add('4,4');
    }
    this.dock = generateDockPieces(this.grid, this.getPieceGenDiff(), this.score);
    this.refreshDockFitCache();
    this.score = 0;
    this.bestAtRunStart = this.sdk.getBestScore();
    this.newBestCelebrated = false;
    this.streak = 0;
    this.clearedInCurrentHand = false;
    this.linesClearedRun = 0;
    this.bestComboRun = 0;
    this.bestStreakRun = 0;
    this.rerollsLeft = diffSpec.rerolls;
    this.gameOver = false;
    this.reviveUsedThisRun = false;
    this.revivePending = false;

    this.drag = null;
    this.snapBack = null;
    this.selectedDockIndex = null;
    this.hoverBoardPos = null;
    this.dockShake = null;
    this.clearFlashes = [];
    this.clearBeams = [];
    this.shockRings = [];
    this.particles = [];
    this.placePops = [];
    this.floatingTexts = [];
    this.boardShakeTime = 0;

    this.hideOverlay();
    this.syncHud(false);
    this.sdk.reportScore(0, { streak: 0 });
  }

  private onBombClick = (): void => {
    if (this.gameOver || this.bombsLeft <= 0 || this.drag) return;
    this.bombMode = !this.bombMode;
    this.bombHoverCell = null;
    this.selectedDockIndex = null;
    this.hoverBoardPos = null;
    this.audio.playTap();
    this.syncHud(false);
    if (this.bombMode) {
      this.floatingTexts.push({
        x: this.boardRect.x + this.boardRect.w / 2,
        y: this.boardRect.y + 32,
        text: 'TAP BOARD TO BLAST 3×3!',
        color: '#fb923c',
        life: 0,
        maxLife: 1050,
        scale: 0.9,
      });
    }
  };

  private detonateBombAt(cr: number, cc: number): void {
    if (!this.bombMode || this.bombsLeft <= 0) return;
    this.bombMode = false;
    this.bombHoverCell = null;
    this.bombsLeft -= 1;

    let cleared = 0;
    let gemsHit = 0;
    for (let r = Math.max(0, cr - 1); r <= Math.min(GRID_SIZE - 1, cr + 1); r++) {
      for (let c = Math.max(0, cc - 1); c <= Math.min(GRID_SIZE - 1, cc + 1); c++) {
        const col = this.grid[r][c];
        if (col !== null) {
          cleared++;
          const key = `${r},${c}`;
          if (this.gemCells.delete(key)) {
            gemsHit++;
            this.gemsCollectedRun++;
          }
          this.clearFlashes.push({ r, c, color: col, life: 0, maxLife: 380 });
          this.spawnCellParticles(r, c, col, 7);
          this.grid[r][c] = null;
        }
      }
    }

    const bx = this.boardRect.x + (cc + 0.5) * this.cellSize;
    const by = this.boardRect.y + (cr + 0.5) * this.cellSize;
    this.clashVfx.spawnBlast(bx, by, this.cellSize * 2.1, '#ff6d00', 'fire');
    this.shockRings.push({
      x: bx,
      y: by,
      radius: this.cellSize * 0.4,
      maxRadius: this.cellSize * 2.8,
      color: '#ff6d00',
      life: 0,
      maxLife: 440,
    });
    this.triggerBoardShake(260, 8.5);
    this.audio.playCombo(4, this.selectedBlockStyle);
    this.sdk.vibrate?.('heavy');

    const gained = cleared * 25 + gemsHit * 150;
    this.score += gained;
    this.sdk.reportScore(this.score, { streak: this.streak });
    this.floatingTexts.push({
      x: bx,
      y: by - 8,
      text: '3×3 BOMB!',
      subText: gained > 0 ? `+${gained}${gemsHit > 0 ? ` • 💎×${gemsHit}` : ''}` : 'CRATER CLEARED!',
      color: '#ff9500',
      life: 0,
      maxLife: 1050,
      scale: 1.15,
      banner: true,
    });

    if (this.difficulty === 'quest' && this.gemCells.size === 0) {
      this.advanceQuestStage();
    }
    this.refreshDockFitCache();
    this.syncHud(true);
  }

  private onRerollClick = (): void => {
    if (this.gameOver || this.rerollsLeft <= 0 || this.drag) return;
    this.rerollsLeft--;
    this.bombMode = false;
    this.dock = generateDockPieces(this.grid, this.getPieceGenDiff(), this.score);
    this.refreshDockFitCache();
    this.selectedDockIndex = null;
    this.hoverBoardPos = null;
    this.audio.playRevive();
    this.floatingTexts.push({
      x: this.boardRect.x + this.boardRect.w / 2,
      y: this.boardRect.y + this.boardRect.h * 0.72,
      text: 'FRESH HAND!',
      color: '#38bdf8',
      life: 0,
      maxLife: 800,
      scale: 0.95,
    });
    this.syncHud(false);
  };

  private syncHud(bumpScore: boolean): void {
    this.scoreValEl.textContent = this.score.toLocaleString();
    const best = Math.max(this.sdk.getBestScore(), this.score);
    this.bestValEl.textContent = best.toLocaleString();
    this.homeBestEl.textContent = best.toLocaleString();

    if (bumpScore) {
      this.scoreValEl.classList.remove('is-bump');
      void this.scoreValEl.offsetWidth;
      this.scoreValEl.classList.add('is-bump');
      const tid = window.setTimeout(() => {
        this.timers.delete(tid);
        if (!this.destroyed) {
          this.scoreValEl.classList.remove('is-bump');
        }
      }, 140);
      this.timers.add(tid);
    }

    if (this.difficulty === 'quest') {
      const done = Math.max(0, this.questStageTotalGems - this.gemCells.size);
      this.questPillEl.textContent = `STG ${this.questStage} • 💎${done}/${this.questStageTotalGems}`;
      this.questPillEl.style.display = 'inline-flex';
    } else if (this.gemsCollectedRun > 0) {
      this.questPillEl.textContent = `💎 ${this.gemsCollectedRun}`;
      this.questPillEl.style.display = 'inline-flex';
    } else {
      this.questPillEl.style.display = 'none';
    }

    if (this.streak >= 2) {
      this.streakPillEl.textContent = `x${this.streak} STREAK`;
      this.streakPillEl.style.display = 'inline-flex';
    } else {
      this.streakPillEl.style.display = 'none';
    }

    this.rerollBtn.disabled = this.rerollsLeft <= 0 || this.gameOver;
    this.rerollBadgeEl.textContent = String(this.rerollsLeft);
    this.rerollBadgeEl.style.display = this.rerollsLeft > 0 ? 'grid' : 'none';

    this.bombBtn.disabled = this.bombsLeft <= 0 || this.gameOver;
    this.bombBtn.classList.toggle('is-armed', this.bombMode);
    this.bombBadgeEl.textContent = String(this.bombsLeft);
    this.bombBadgeEl.style.display = this.bombsLeft > 0 ? 'grid' : 'none';
  }

  private showGameOverOverlay(): void {
    this.overlayHostEl.innerHTML = '';
    const overlay = document.createElement('div');
    overlay.className = 'bb-overlay';

    const card = document.createElement('div');
    card.className = 'bb-card bb-card-gameover';

    const best = this.sdk.getBestScore();
    const isNewBest =
      this.score > 0 && this.score >= best && this.score > this.bestAtRunStart;

    const banner = document.createElement('div');
    banner.className = `bb-go-banner${isNewBest ? ' is-best' : ''}`;
    banner.innerHTML = `
      ${isNewBest ? `<div class="bb-badge-new-best">${BB_ICONS.crown}<span>NEW BEST SCORE!</span></div>` : '<div class="bb-go-kicker">ROUND COMPLETE</div>'}
      <h2 class="bb-card-title">${isNewBest ? 'ROYAL RECORD!' : 'NO MOVES LEFT'}</h2>
    `;

    const bodyWrap = document.createElement('div');
    bodyWrap.className = 'bb-go-body';

    const scoreGrid = document.createElement('div');
    scoreGrid.className = 'bb-score-grid';
    scoreGrid.innerHTML = `
      <div class="bb-score-box">
        <span class="bb-score-box-label">Score</span>
        <span class="bb-score-box-val">${this.score.toLocaleString()}</span>
      </div>
      <div class="bb-score-box is-best">
        <span class="bb-score-box-label">Best</span>
        <span class="bb-score-box-val">${best.toLocaleString()}</span>
      </div>
    `;

    const statsRow = document.createElement('div');
    statsRow.className = 'bb-stats-row';
    statsRow.innerHTML = `
      <div class="bb-mini-stat"><span>Lines</span><strong>${this.linesClearedRun}</strong></div>
      <div class="bb-mini-stat"><span>${this.difficulty === 'quest' ? 'Stage' : 'Gems'}</span><strong>${this.difficulty === 'quest' ? `S${this.questStage}` : `💎 ${this.gemsCollectedRun}`}</strong></div>
      <div class="bb-mini-stat"><span>Best Streak</span><strong>${this.bestStreakRun > 1 ? `×${this.bestStreakRun}` : '—'}</strong></div>
    `;

    const actions = document.createElement('div');
    actions.className = 'bb-actions';

    if (!this.reviveUsedThisRun) {
      const reviveBtn = document.createElement('button');
      reviveBtn.type = 'button';
      reviveBtn.className = 'bb-btn-revive';
      reviveBtn.innerHTML = `${BB_ICONS.heart}<span>Continue — Clear 4×4 (1×)</span>`;
      reviveBtn.addEventListener('click', () => {
        void this.handleReviveRequest(reviveBtn);
      });
      actions.appendChild(reviveBtn);
    }

    const replayBtn = document.createElement('button');
    replayBtn.type = 'button';
    replayBtn.className = 'bb-btn-primary';
    replayBtn.innerHTML = `${BB_ICONS.restart}<span>Play Again</span>`;
    replayBtn.addEventListener('click', () => {
      this.audio.playTap();
      this.startFreshRun();
    });

    const homeBtn = document.createElement('button');
    homeBtn.type = 'button';
    homeBtn.className = 'bb-btn-secondary';
    homeBtn.innerHTML = `${BB_ICONS.home}<span>Block Blast Home</span>`;
    homeBtn.addEventListener('click', () => {
      this.audio.playTap();
      this.hideOverlay();
      this.setViewMode('home');
    });

    actions.append(replayBtn, homeBtn);
    bodyWrap.append(scoreGrid, statsRow, actions);
    card.append(banner, bodyWrap);
    overlay.appendChild(card);
    this.overlayHostEl.appendChild(overlay);
  }

  private hideOverlay(): void {
    this.overlayHostEl.innerHTML = '';
  }

  private async handleReviveRequest(btn: HTMLButtonElement): Promise<void> {
    if (this.reviveUsedThisRun || this.revivePending || this.destroyed) return;
    const token = this.runToken;
    this.revivePending = true;
    btn.disabled = true;

    let granted = false;
    try {
      const result = await this.sdk.requestRewarded('block_blast_revive');
      granted = result === 'granted' || result === 'unavailable';
    } catch {
      granted = true;
    }

    if (this.destroyed || token !== this.runToken) return;
    this.revivePending = false;

    if (!granted) {
      btn.disabled = false;
      return;
    }

    this.reviveUsedThisRun = true;
    this.gameOver = false;
    this.hideOverlay();

    const cleared = clearReviveZone(this.grid);
    for (const cell of cleared) {
      this.gemCells.delete(`${cell.r},${cell.c}`);
      this.spawnCellParticles(cell.r, cell.c, cell.color, 5);
      this.clearFlashes.push({
        r: cell.r,
        c: cell.c,
        color: cell.color,
        life: 0,
        maxLife: 340,
      });
    }

    if (!hasAnyValidMove(this.grid, this.dock)) {
      this.dock = generateDockPieces(this.grid, this.getPieceGenDiff(), this.score);
    }
    this.refreshDockFitCache();

    this.triggerBoardShake(220, 6);
    this.audio.playRevive();
    this.syncHud(false);
    this.floatingTexts.push({
      x: this.boardRect.x + this.boardRect.w / 2,
      y: this.boardRect.y + this.boardRect.h / 2,
      text: 'REVIVED!',
      subText: 'Center 4×4 cleared',
      color: '#4ade80',
      life: 0,
      maxLife: 1050,
      scale: 1.15,
    });
  }

  private maybeShowInterstitial(): void {
    this.gameOverCount++;
    const now = Date.now();
    if (
      this.gameOverCount % INTERSTITIAL_EVERY_N_GAME_OVERS !== 0 ||
      now - this.lastInterstitialAt < INTERSTITIAL_COOLDOWN_MS
    ) {
      return;
    }
    this.lastInterstitialAt = now;
    const token = this.runToken;
    void this.sdk.showInterstitial('block_blast_game_over').catch(() => {
      if (this.destroyed || token !== this.runToken) return;
    });
  }

  // =========================
  // LAYOUT & INPUT
  // =========================
  private handleResize(): void {
    const rect = this.stageEl.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    this.width = rect.width;
    this.height = rect.height;
    const nextDpr = Math.min(window.devicePixelRatio || 1, 2);
    if (nextDpr !== this.dpr) {
      this.blockSpriteCache.clear();
    }
    this.dpr = nextDpr;
    this.boardBgCacheKey = '';

    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);

    this.computeLayout();
    this.render();
  }

  private computeLayout(): void {
    const padX = Math.max(8, Math.min(22, this.width * 0.026));
    const padTop = Math.max(8, this.height * 0.018);
    const padBottom = Math.max(10, this.height * 0.018);
    const gapBetween = Math.max(16, Math.min(28, this.height * 0.036));

    const dockH = Math.max(104, Math.min(146, this.height * 0.24));
    const maxBoardW = this.width - padX * 2;
    const maxBoardH = this.height - padTop - padBottom - gapBetween - dockH;
    const boardSide = Math.max(160, Math.min(maxBoardW, maxBoardH, 600));

    const totalH = boardSide + gapBetween + dockH;
    const startY = Math.max(padTop, (this.height - totalH) / 2);

    this.boardRect = {
      x: (this.width - boardSide) / 2,
      y: startY,
      w: boardSide,
      h: boardSide,
    };
    this.cellSize = boardSide / GRID_SIZE;

    const dockY = startY + boardSide + gapBetween;
    const dockTotalW = Math.min(this.width - padX * 2, Math.max(boardSide, 316));
    const dockGap = 10;
    const slotW = (dockTotalW - dockGap * 2) / 3;
    const dockStartX = (this.width - dockTotalW) / 2;

    this.dockRects = [0, 1, 2].map((i) => ({
      x: dockStartX + i * (slotW + dockGap),
      y: dockY,
      w: slotW,
      h: dockH,
    }));
  }

  private getCanvasPoint(e: PointerEvent): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  }

  private hitTestDock(x: number, y: number): number {
    for (let i = 0; i < this.dockRects.length; i++) {
      const r = this.dockRects[i];
      if (x >= r.x - 4 && x <= r.x + r.w + 4 && y >= r.y - 6 && y <= r.y + r.h + 8) {
        return i;
      }
    }
    return -1;
  }

  private getTouchLiftY(isTouch: boolean): number {
    return isTouch ? Math.min(78, this.cellSize * 1.65) : 0;
  }

  private getBoardOriginForPiece(
    px: number,
    py: number,
    piece: DockPiece,
    applyTouchLift: boolean
  ): { r: number; c: number } | null {
    const targetX = px;
    const targetY = py - this.getTouchLiftY(applyTouchLift);

    const piecePxW = piece.cols * this.cellSize;
    const piecePxH = piece.rows * this.cellSize;
    const topLeftX = targetX - piecePxW / 2;
    const topLeftY = targetY - piecePxH / 2;

    const col = Math.round((topLeftX - this.boardRect.x) / this.cellSize);
    const row = Math.round((topLeftY - this.boardRect.y) / this.cellSize);

    if (
      col < -piece.cols ||
      col > GRID_SIZE ||
      row < -piece.rows ||
      row > GRID_SIZE
    ) {
      return null;
    }
    return { r: row, c: col };
  }

  private findNearestValidOrigin(
    piece: DockPiece,
    baseR: number,
    baseC: number
  ): { r: number; c: number } | null {
    if (canPlacePiece(this.grid, piece, baseR, baseC)) {
      return { r: baseR, c: baseC };
    }
    const offsets: Array<[number, number]> = [
      [0, -1],
      [0, 1],
      [-1, 0],
      [1, 0],
      [-1, -1],
      [-1, 1],
      [1, -1],
      [1, 1],
    ];
    for (const [dr, dc] of offsets) {
      const nr = baseR + dr;
      const nc = baseC + dc;
      if (canPlacePiece(this.grid, piece, nr, nc)) {
        return { r: nr, c: nc };
      }
    }
    return null;
  }

  private onPointerDown = (e: PointerEvent): void => {
    if (
      this.paused ||
      this.gameOver ||
      this.viewMode !== 'play' ||
      this.activeModal !== 'none'
    ) {
      return;
    }
    const { x, y } = this.getCanvasPoint(e);
    this.snapBack = null;

    // 3×3 Bomb Booster tap-to-detonate on the board!
    if (this.bombMode) {
      const col = Math.floor((x - this.boardRect.x) / this.cellSize);
      const row = Math.floor((y - this.boardRect.y) / this.cellSize);
      if (row >= 0 && row < GRID_SIZE && col >= 0 && col < GRID_SIZE) {
        this.detonateBombAt(row, col);
        return;
      }
      this.bombMode = false;
      this.bombHoverCell = null;
      this.syncHud(false);
      return;
    }

    const dockIdx = this.hitTestDock(x, y);
    if (dockIdx !== -1 && this.dock[dockIdx]) {
      const piece = this.dock[dockIdx]!;
      // Lock unplaceable (dimmed) pieces with a clear shake + slide feedback
      if (!this.dockCanFit[dockIdx]) {
        this.dockShake = { index: dockIdx, timeLeft: 260 };
        this.audio.playSlideBack();
        return;
      }

      this.drag = {
        pointerId: e.pointerId,
        dockIndex: dockIdx,
        piece,
        startX: x,
        startY: y,
        curX: x,
        curY: y,
        isTouch: e.pointerType === 'touch',
        moved: false,
        liftProgress: 0,
      };
      try {
        this.canvas.setPointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      this.audio.playPop(this.selectedBlockStyle);
      return;
    }

    // Tap-to-place fallback
    if (this.selectedDockIndex !== null) {
      const selectedPiece = this.dock[this.selectedDockIndex];
      if (
        selectedPiece &&
        x >= this.boardRect.x - 16 &&
        x <= this.boardRect.x + this.boardRect.w + 16 &&
        y >= this.boardRect.y - 16 &&
        y <= this.boardRect.y + this.boardRect.h + 16
      ) {
        const rawOrigin = this.getBoardOriginForPiece(x, y, selectedPiece, false);
        if (rawOrigin) {
          const valid = this.findNearestValidOrigin(
            selectedPiece,
            rawOrigin.r,
            rawOrigin.c
          );
          if (valid) {
            this.placePiece(this.selectedDockIndex, valid.r, valid.c);
            this.selectedDockIndex = null;
            this.hoverBoardPos = null;
            return;
          }
        }
        this.dockShake = { index: this.selectedDockIndex, timeLeft: 240 };
        this.audio.playSlideBack();
      } else {
        this.selectedDockIndex = null;
        this.hoverBoardPos = null;
      }
    }
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (
      this.paused ||
      this.gameOver ||
      this.viewMode !== 'play' ||
      this.activeModal !== 'none'
    ) {
      return;
    }
    const { x, y } = this.getCanvasPoint(e);

    if (this.bombMode) {
      const col = Math.floor((x - this.boardRect.x) / this.cellSize);
      const row = Math.floor((y - this.boardRect.y) / this.cellSize);
      if (row >= 0 && row < GRID_SIZE && col >= 0 && col < GRID_SIZE) {
        this.bombHoverCell = { r: row, c: col };
      } else {
        this.bombHoverCell = null;
      }
      return;
    }

    if (this.drag && this.drag.pointerId === e.pointerId) {
      const dist = Math.hypot(x - this.drag.startX, y - this.drag.startY);
      if (dist > 7) {
        this.drag.moved = true;
      }
      this.drag.curX = x;
      this.drag.curY = y;
      return;
    }

    if (this.selectedDockIndex !== null && this.dock[this.selectedDockIndex]) {
      const piece = this.dock[this.selectedDockIndex]!;
      const origin = this.getBoardOriginForPiece(x, y, piece, false);
      if (origin) {
        this.hoverBoardPos =
          this.findNearestValidOrigin(piece, origin.r, origin.c) ?? origin;
      } else {
        this.hoverBoardPos = null;
      }
    }
  };

  private onPointerUp = (e: PointerEvent): void => {
    if (!this.drag || this.drag.pointerId !== e.pointerId) return;

    const drag = this.drag;
    this.drag = null;
    try {
      if (this.canvas.hasPointerCapture(e.pointerId)) {
        this.canvas.releasePointerCapture(e.pointerId);
      }
    } catch {
      // ignore
    }

    if (!drag.moved) {
      this.selectedDockIndex =
        this.selectedDockIndex === drag.dockIndex ? null : drag.dockIndex;
      this.hoverBoardPos = null;
      return;
    }

    const rawOrigin = this.getBoardOriginForPiece(
      drag.curX,
      drag.curY,
      drag.piece,
      drag.isTouch
    );
    if (rawOrigin && canPlacePiece(this.grid, drag.piece, rawOrigin.r, rawOrigin.c)) {
      this.placePiece(drag.dockIndex, rawOrigin.r, rawOrigin.c);
      this.selectedDockIndex = null;
      this.hoverBoardPos = null;
      return;
    }

    const slot = this.dockRects[drag.dockIndex];
    if (slot) {
      this.snapBack = {
        dockIndex: drag.dockIndex,
        piece: drag.piece,
        fromX: drag.curX,
        fromY: drag.curY - this.getTouchLiftY(drag.isTouch),
        toX: slot.x + slot.w / 2,
        toY: slot.y + slot.h / 2,
        progress: 0,
      };
    }
    this.dockShake = { index: drag.dockIndex, timeLeft: 240 };
    this.audio.playSlideBack();
  };

  private onPointerCancel = (e: PointerEvent): void => {
    if (this.drag && this.drag.pointerId === e.pointerId) {
      this.drag = null;
    }
  };

  // =========================
  // PLACEMENT, 3-PIECE STREAKS & JUICE
  // =========================
  private placePiece(dockIndex: number, originR: number, originC: number): void {
    const piece = this.dock[dockIndex];
    if (!piece) return;

    for (const cell of piece.cells) {
      const r = originR + cell.r;
      const c = originC + cell.c;
      this.grid[r][c] = piece.color;
      this.placePops.push({ r, c, progress: 0 });
    }
    this.dock[dockIndex] = null;

    const fullRows: number[] = [];
    for (let r = 0; r < GRID_SIZE; r++) {
      if (this.grid[r].every((cell) => cell !== null)) {
        fullRows.push(r);
      }
    }

    const fullCols: number[] = [];
    for (let c = 0; c < GRID_SIZE; c++) {
      let full = true;
      for (let r = 0; r < GRID_SIZE; r++) {
        if (this.grid[r][c] === null) {
          full = false;
          break;
        }
      }
      if (full) fullCols.push(c);
    }

    const totalLines = fullRows.length + fullCols.length;
    this.sdk.vibrate?.(totalLines >= 2 ? 'heavy' : totalLines === 1 ? 'medium' : 'light');
    const placePoints = piece.cells.length * 10;
    let gained = placePoints;

    if (totalLines > 0) {
      this.streak += 1;
      this.clearedInCurrentHand = true;
      this.linesClearedRun += totalLines;
      if (totalLines > this.bestComboRun) this.bestComboRun = totalLines;
      if (this.streak > this.bestStreakRun) this.bestStreakRun = this.streak;

      const toClear = new Set<string>();
      for (const r of fullRows) {
        this.clearBeams.push({ axis: 'row', index: r, color: getBlockColorDef(piece.color).light, life: 0, maxLife: 380 });
        for (let c = 0; c < GRID_SIZE; c++) toClear.add(`${r},${c}`);
      }
      for (const c of fullCols) {
        this.clearBeams.push({ axis: 'col', index: c, color: getBlockColorDef(piece.color).light, life: 0, maxLife: 380 });
        for (let r = 0; r < GRID_SIZE; r++) toClear.add(`${r},${c}`);
      }

      let gemsCleared = 0;
      for (const key of toClear) {
        const [rStr, cStr] = key.split(',');
        const r = Number(rStr);
        const c = Number(cStr);
        const color = this.grid[r][c] ?? piece.color;
        if (this.gemCells.delete(key)) {
          gemsCleared++;
          this.gemsCollectedRun++;
          this.gemsTowardReward++;
        }
        this.clearFlashes.push({ r, c, color, life: 0, maxLife: 380 });
        this.spawnCellParticles(r, c, color, totalLines > 1 ? 8 : 5);
        this.grid[r][c] = null;
      }

      const diffMult = (BB_DIFFS.find((d) => d.id === this.difficulty) ?? BB_DIFFS[1]).mult;
      const linePoints = totalLines * 100 * totalLines;
      const streakBonus = this.streak > 1 ? (this.streak - 1) * 50 : 0;
      const gemBonus = gemsCleared * 150;
      gained = Math.round((gained + linePoints + streakBonus + gemBonus) * diffMult);

      if (gemsCleared > 0 && this.difficulty !== 'quest' && this.gemsTowardReward >= 3) {
        this.gemsTowardReward -= 3;
        this.bombsLeft = Math.min(3, this.bombsLeft + 1);
        this.floatingTexts.push({
          x: this.boardRect.x + this.boardRect.w / 2,
          y: this.boardRect.y + 42,
          text: '+1 FREE BOMB!',
          subText: '3 Star Gems Collected!',
          color: '#ff9500',
          life: 0,
          maxLife: 1180,
          scale: 1.06,
        });
      }

      const boardEmpty = this.grid.every((row) => row.every((cell) => cell === null));
      if (boardEmpty) {
        gained += 500;
      }

      const centerX = this.boardRect.x + this.boardRect.w / 2;
      const centerY = this.boardRect.y + this.boardRect.h / 2;

      this.shockRings.push({
        x: centerX,
        y: centerY,
        radius: this.cellSize * 0.6,
        maxRadius: this.boardRect.w * (totalLines > 1 || boardEmpty ? 0.78 : 0.56),
        color: totalLines > 1 ? '#ffd400' : getBlockColorDef(piece.color).base,
        life: 0,
        maxLife: 460,
      });

      if (boardEmpty) {
        this.floatingTexts.push({
          x: centerX,
          y: centerY - 12,
          text: 'ALL CLEAR!',
          subText: `+${gained}`,
          color: '#ffd400',
          life: 0,
          maxLife: 1250,
          scale: 1.32,
          banner: true,
        });
        this.triggerBoardShake(300, 9);
        this.audio.playCombo(6, this.selectedBlockStyle);
      } else if (totalLines > 1) {
        const callout =
          totalLines >= 4
            ? 'UNBELIEVABLE!'
            : totalLines === 3
              ? 'AMAZING!'
              : 'COMBO ×2!';
        this.floatingTexts.push({
          x: centerX,
          y: centerY - 14,
          text: callout,
          subText: `+${gained}${this.streak > 1 ? ` • STREAK ×${this.streak}` : ''}`,
          color: '#ffd400',
          life: 0,
          maxLife: 1120,
          scale: 1.22,
          banner: true,
        });
        this.triggerBoardShake(240, Math.min(9, 4 + totalLines * 1.5));
        this.audio.playCombo(totalLines + this.streak, this.selectedBlockStyle);
      } else {
        this.floatingTexts.push({
          x: centerX,
          y: centerY - 10,
          text: this.streak > 1 ? `STREAK ×${this.streak}!` : `LINE CLEAR!`,
          subText: `+${gained}`,
          color: '#00f0ff',
          life: 0,
          maxLife: 960,
          scale: 1.1,
          banner: this.streak > 1,
        });
        this.triggerBoardShake(160, 4);
        this.audio.playClear(this.streak, this.selectedBlockStyle);
      }
    } else {
      this.audio.playPlace(this.selectedBlockStyle);
      const px = this.boardRect.x + (originC + piece.cols / 2) * this.cellSize;
      const py = this.boardRect.y + (originR + piece.rows / 2) * this.cellSize;
      this.floatingTexts.push({
        x: px,
        y: py,
        text: `+${placePoints}`,
        color: '#ffffff',
        life: 0,
        maxLife: 540,
        scale: 0.78,
      });
    }

    this.score += gained;
    this.sdk.reportScore(this.score, {
      streak: this.streak,
      linesCleared: totalLines,
    });

    // Mid-run New Best Score celebration!
    if (
      !this.newBestCelebrated &&
      this.bestAtRunStart > 0 &&
      this.score > this.bestAtRunStart
    ) {
      this.newBestCelebrated = true;
      this.audio.playRevive();
      this.floatingTexts.push({
        x: this.boardRect.x + this.boardRect.w / 2,
        y: this.boardRect.y + 36,
        text: 'NEW BEST!',
        color: '#fde047',
        life: 0,
        maxLife: 1150,
        scale: 1.12,
      });
    }

    // Check Quest Stage Clear!
    if (this.difficulty === 'quest' && this.gemCells.size === 0) {
      this.advanceQuestStage();
      this.syncHud(true);
      return;
    }

    // Refill dock when all 3 pieces are placed; reset turn-based streak only if 0 lines cleared in the 3-piece hand
    if (this.dock.every((p) => p === null)) {
      if (!this.clearedInCurrentHand) {
        this.streak = 0;
      }
      this.clearedInCurrentHand = false;
      this.handsDealt++;
      if (this.handsDealt % 2 === 0) {
        this.maybeSpawnArcadeGem();
      }
      this.dock = generateDockPieces(this.grid, this.getPieceGenDiff(), this.score);
    }
    this.refreshDockFitCache();

    this.syncHud(true);

    if (!this.dockCanFit[0] && !this.dockCanFit[1] && !this.dockCanFit[2]) {
      this.handleGameOver();
    }
  }

  private handleGameOver(): void {
    this.gameOver = true;
    this.drag = null;
    this.selectedDockIndex = null;
    this.hoverBoardPos = null;
    this.audio.playGameOver();
    this.sdk.reportGameOver(this.score, 'No valid placements left');
    this.syncHud(false);
    this.maybeShowInterstitial();

    const tid = window.setTimeout(() => {
      this.timers.delete(tid);
      if (!this.destroyed && this.gameOver) {
        this.showGameOverOverlay();
      }
    }, 360);
    this.timers.add(tid);
  }

  private triggerBoardShake(durationMs: number, strength: number): void {
    this.boardShakeTime = Math.max(this.boardShakeTime, durationMs);
    this.boardShakeStrength = Math.max(this.boardShakeStrength, strength);
  }

  private spawnCellParticles(r: number, c: number, color: string, count: number): void {
    const cx = this.boardRect.x + (c + 0.5) * this.cellSize;
    const cy = this.boardRect.y + (r + 0.5) * this.cellSize;
    const def = getBlockColorDef(color);
    const style = this.selectedBlockStyle;
    if ((r + c) % 2 === 0) {
      this.clashVfx.spawnBlast(cx, cy, this.cellSize * 0.85, def.base, style === 'neon' ? 'elixir' : 'fire');
    } else {
      this.clashVfx.spawnHit(cx, cy, def.light, 1.0);
    }

    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.6;
      let shape: ParticleShape = 'diamond';
      let speed = 85 + Math.random() * 170;
      let upBoost = 60;
      let gravity = 360;
      let size = 4 + Math.random() * 4.5;
      let maxLife = 440 + Math.random() * 280;
      let pColor = i % 3 === 0 ? def.light : def.base;

      if (style === 'candy') {
        shape = 'bubble';
        speed = 65 + Math.random() * 135;
        upBoost = 95;
        gravity = 240;
        size = 4.5 + Math.random() * 5;
        maxLife = 520 + Math.random() * 320;
      } else if (style === 'neon') {
        shape = 'spark';
        speed = 135 + Math.random() * 210;
        upBoost = 25;
        gravity = 90;
        size = 6 + Math.random() * 6;
        maxLife = 360 + Math.random() * 220;
        pColor = i % 2 === 0 ? def.base : def.light;
      } else if (style === 'wood') {
        shape = 'chip';
        speed = 70 + Math.random() * 145;
        upBoost = 80;
        gravity = 480;
        size = 4.5 + Math.random() * 5;
        pColor = i % 3 === 0 ? '#f3d5a5' : i % 3 === 1 ? def.base : '#b47337';
      } else if (style === 'kawaii') {
        shape = i % 2 === 0 ? 'heart' : 'star';
        speed = 55 + Math.random() * 115;
        upBoost = 110;
        gravity = 150;
        size = 5 + Math.random() * 4.5;
        maxLife = 620 + Math.random() * 340;
        pColor = i % 3 === 0 ? '#fde047' : i % 2 === 0 ? def.base : def.light;
      }

      this.particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - upBoost,
        size,
        color: pColor,
        life: 0,
        maxLife,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 12,
        shape,
        gravity,
      });
    }
  }

  // =========================
  // RENDER LOOP & CANVAS 2D
  // =========================
  private ensureLoop(): void {
    if (this.rafId !== null || this.destroyed) return;
    this.lastTimestamp = performance.now();
    this.rafId = requestAnimationFrame(this.tick);
  }

  private tick = (now: number): void => {
    this.rafId = null;
    if (this.destroyed || this.paused || this.adPaused) return;

    const dt = Math.min(50, Math.max(0, now - this.lastTimestamp));
    this.lastTimestamp = now;
    const sec = dt / 1000;
    this.timeSec += sec;

    if (this.viewMode === 'play') {
      if (this.drag && this.drag.moved && this.drag.liftProgress < 1) {
        this.drag.liftProgress = Math.min(1, this.drag.liftProgress + dt / 110);
      }

      if (this.snapBack) {
        this.snapBack.progress += dt / 170;
        if (this.snapBack.progress >= 1) {
          this.snapBack = null;
        }
      }

      if (this.dockShake) {
        this.dockShake.timeLeft -= dt;
        if (this.dockShake.timeLeft <= 0) {
          this.dockShake = null;
        }
      }

      if (this.boardShakeTime > 0) {
        this.boardShakeTime = Math.max(0, this.boardShakeTime - dt);
      }
      this.clashVfx.update(sec);

      for (let i = this.placePops.length - 1; i >= 0; i--) {
        this.placePops[i].progress += dt / 160;
        if (this.placePops[i].progress >= 1) {
          this.placePops.splice(i, 1);
        }
      }

      for (let i = this.clearFlashes.length - 1; i >= 0; i--) {
        this.clearFlashes[i].life += dt;
        if (this.clearFlashes[i].life >= this.clearFlashes[i].maxLife) {
          this.clearFlashes.splice(i, 1);
        }
      }

      for (let i = this.clearBeams.length - 1; i >= 0; i--) {
        this.clearBeams[i].life += dt;
        if (this.clearBeams[i].life >= this.clearBeams[i].maxLife) {
          this.clearBeams.splice(i, 1);
        }
      }

      for (let i = this.shockRings.length - 1; i >= 0; i--) {
        const sr = this.shockRings[i];
        sr.life += dt;
        sr.radius = sr.maxRadius * (1 - Math.pow(1 - Math.min(1, sr.life / sr.maxLife), 3));
        if (sr.life >= sr.maxLife) {
          this.shockRings.splice(i, 1);
        }
      }

      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life += dt;
        p.x += p.vx * sec;
        p.y += p.vy * sec;
        p.vy += p.gravity * sec;
        p.rot += p.vRot * sec;
        if (p.life >= p.maxLife) {
          this.particles.splice(i, 1);
        }
      }

      for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
        const ft = this.floatingTexts[i];
        ft.life += dt;
        ft.y -= sec * 44;
        if (ft.life >= ft.maxLife) {
          this.floatingTexts.splice(i, 1);
        }
      }

      if (this.activeModal === 'none') {
        this.render();
      }
    }

    this.rafId = requestAnimationFrame(this.tick);
  };

  private render(): void {
    if (this.width <= 0 || this.height <= 0) return;
    const ctx = this.ctx;
    const theme = getBbTheme(this.selectedTheme);

    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // Transparent canvas so our full-bleed scenic illustrated backdrop shines!
    ctx.clearRect(0, 0, this.width, this.height);

    // Subtle radial jewel spotlight behind board
    const spot = ctx.createRadialGradient(
      this.width / 2,
      this.boardRect.y + this.boardRect.h * 0.45,
      10,
      this.width / 2,
      this.boardRect.y + this.boardRect.h * 0.45,
      Math.max(this.width, this.height) * 0.56
    );
    spot.addColorStop(0, theme.glow);
    spot.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = spot;
    ctx.fillRect(0, 0, this.width, this.height);

    // Ghost preview calculation
    let ghostPiece: DockPiece | null = null;
    let ghostOrigin: { r: number; c: number } | null = null;
    let ghostValid = false;

    if (this.drag && this.drag.moved) {
      ghostPiece = this.drag.piece;
      ghostOrigin = this.getBoardOriginForPiece(
        this.drag.curX,
        this.drag.curY,
        ghostPiece,
        this.drag.isTouch
      );
      if (ghostOrigin) {
        ghostValid = canPlacePiece(this.grid, ghostPiece, ghostOrigin.r, ghostOrigin.c);
      }
    } else if (
      this.selectedDockIndex !== null &&
      this.dock[this.selectedDockIndex] &&
      this.hoverBoardPos
    ) {
      ghostPiece = this.dock[this.selectedDockIndex];
      ghostOrigin = this.hoverBoardPos;
      if (ghostPiece && ghostOrigin) {
        ghostValid = canPlacePiece(this.grid, ghostPiece, ghostOrigin.r, ghostOrigin.c);
      }
    }

    const previewClear =
      ghostPiece && ghostOrigin && ghostValid
        ? getPreviewClearedLines(this.grid, ghostPiece, ghostOrigin.r, ghostOrigin.c)
        : { rows: [] as number[], cols: [] as number[] };

    let shakeX = 0;
    let shakeY = 0;
    if (this.boardShakeTime > 0) {
      const mag = (this.boardShakeTime / 240) * this.boardShakeStrength;
      shakeX = (Math.random() - 0.5) * mag * 2;
      shakeY = (Math.random() - 0.5) * mag * 2;
    }

    ctx.save();
    ctx.translate(shakeX, shakeY);
    this.drawBoard(theme, ghostPiece, ghostOrigin, ghostValid, previewClear);
    ctx.restore();

    this.drawDock(theme);

    if (this.snapBack) {
      const t = 1 - Math.pow(1 - Math.min(1, this.snapBack.progress), 3);
      const sx = this.snapBack.fromX + (this.snapBack.toX - this.snapBack.fromX) * t;
      const sy = this.snapBack.fromY + (this.snapBack.toY - this.snapBack.fromY) * t;
      const cs = this.cellSize * (0.94 - t * 0.38);
      this.drawFloatingPiece(this.snapBack.piece, sx, sy, cs);
    }

    if (this.drag && this.drag.moved) {
      const liftY = this.getTouchLiftY(this.drag.isTouch);
      const scale = 0.65 + 0.31 * this.drag.liftProgress;
      this.drawFloatingPiece(
        this.drag.piece,
        this.drag.curX,
        this.drag.curY - liftY,
        this.cellSize * scale
      );
    }

    this.clashVfx.draw(ctx);

    for (const p of this.particles) {
      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(p.x, p.y);
      ctx.fillStyle = p.color;

      if (p.shape === 'bubble') {
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.65, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
        ctx.beginPath();
        ctx.arc(-p.size * 0.2, -p.size * 0.2, p.size * 0.2, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.shape === 'spark') {
        const moveAngle = Math.atan2(p.vy, p.vx);
        ctx.rotate(moveAngle);
        ctx.beginPath();
        ctx.roundRect(-p.size, -1.6, p.size * 2, 3.2, 2);
        ctx.fill();
      } else if (p.shape === 'chip') {
        ctx.rotate(p.rot);
        ctx.beginPath();
        ctx.roundRect(-p.size * 0.7, -p.size * 0.4, p.size * 1.4, p.size * 0.8, 1.5);
        ctx.fill();
      } else if (p.shape === 'heart') {
        ctx.rotate(Math.sin(p.rot) * 0.3);
        const s = p.size * 0.75;
        ctx.beginPath();
        ctx.moveTo(0, s * 0.4);
        ctx.bezierCurveTo(-s, -s * 0.35, -s * 0.55, -s * 1.05, 0, -s * 0.42);
        ctx.bezierCurveTo(s * 0.55, -s * 1.05, s, -s * 0.35, 0, s * 0.4);
        ctx.fill();
      } else if (p.shape === 'star') {
        ctx.rotate(p.rot);
        const r = p.size * 0.9;
        ctx.beginPath();
        for (let k = 0; k < 4; k++) {
          const a = (k * Math.PI) / 2;
          ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
          ctx.lineTo(
            Math.cos(a + Math.PI / 4) * (r * 0.32),
            Math.sin(a + Math.PI / 4) * (r * 0.32)
          );
        }
        ctx.closePath();
        ctx.fill();
      } else {
        // Faceted diamond shard (Glossy Gem)
        ctx.rotate(p.rot);
        const r = p.size * 0.72;
        ctx.beginPath();
        ctx.moveTo(0, -r);
        ctx.lineTo(r * 0.75, 0);
        ctx.lineTo(0, r);
        ctx.lineTo(-r * 0.75, 0);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    // Expanding shockwave blast rings (fast dual-stroke glow — ZERO shadowBlur!)
    for (const sr of this.shockRings) {
      const t = sr.life / sr.maxLife;
      ctx.save();
      ctx.globalAlpha = Math.max(0, (1 - t) * 0.32);
      ctx.strokeStyle = sr.color;
      ctx.lineWidth = Math.max(4, 18 * (1 - t));
      ctx.beginPath();
      ctx.arc(sr.x, sr.y, sr.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = Math.max(0, (1 - t) * 0.9);
      ctx.lineWidth = Math.max(2, 8 * (1 - t));
      ctx.stroke();
      ctx.restore();
    }

    // Crisp outlined floating callouts & spinning comic starburst hype banners
    for (const ft of this.floatingTexts) {
      const ratio = ft.life / ft.maxLife;
      const alpha = ratio < 0.72 ? 1 : Math.max(0, (1 - ratio) / 0.28);
      const pop = ratio < 0.16 ? 0.55 + (ratio / 0.16) * 0.62 : 1.04;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(ft.x, ft.y);
      ctx.scale(ft.scale * pop, ft.scale * pop);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';

      if (ft.banner) {
        // Spinning radiant comic starburst behind big combo callouts
        ctx.save();
        ctx.rotate(this.timeSec * 1.4);
        const spikes = 12;
        ctx.beginPath();
        for (let k = 0; k < spikes * 2; k++) {
          const ang = (k * Math.PI) / spikes;
          const rr = k % 2 === 0 ? 74 : 44;
          const sx = Math.cos(ang) * rr;
          const sy = Math.sin(ang) * rr * 0.52;
          if (k === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.closePath();
        const sg = ctx.createRadialGradient(0, 0, 6, 0, 0, 74);
        sg.addColorStop(0, '#fff7aa');
        sg.addColorStop(0.55, '#ff8a00');
        sg.addColorStop(1, '#ff1e8a');
        ctx.fillStyle = sg;
        ctx.fill();
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = '#ffffff';
        ctx.stroke();
        ctx.restore();
      }

      ctx.font = `700 ${ft.banner ? 26 : 24}px 'Fredoka', 'Nunito', ui-rounded, sans-serif`;
      ctx.lineWidth = 6.5;
      ctx.strokeStyle = '#21094e';
      ctx.strokeText(ft.text, 0, 0);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, 0, 0);

      if (ft.subText) {
        ctx.font = `800 14px 'Nunito', ui-rounded, sans-serif`;
        ctx.lineWidth = 4.5;
        ctx.strokeStyle = '#1b073d';
        ctx.strokeText(ft.subText, 0, 23);
        ctx.fillStyle = '#ffffff';
        ctx.fillText(ft.subText, 0, 23);
      }
      ctx.restore();
    }

    ctx.restore();
  }

  private ensureBoardBgCache(theme: BbThemeDef): HTMLCanvasElement {
    const { w, h } = this.boardRect;
    const cs = this.cellSize;
    const pad = 12;
    const key = `${theme.id}|${Math.round(w)}|${Math.round(h)}|${this.dpr}`;
    if (this.boardBgCache && this.boardBgCacheKey === key) {
      return this.boardBgCache;
    }
    const cw = Math.ceil((w + pad * 2) * this.dpr);
    const ch = Math.ceil((h + pad * 2 + 6) * this.dpr);
    const off = this.boardBgCache ?? document.createElement('canvas');
    off.width = Math.max(1, cw);
    off.height = Math.max(1, ch);
    const bctx = off.getContext('2d');
    if (bctx) {
      bctx.save();
      bctx.scale(this.dpr, this.dpr);
      const bx = pad;
      const by = pad;

      bctx.fillStyle = 'rgba(6, 3, 24, 0.34)';
      bctx.beginPath();
      bctx.roundRect(bx - 8, by - 2, w + 16, h + 18, 24);
      bctx.fill();

      bctx.beginPath();
      bctx.roundRect(bx - 9, by - 9, w + 18, h + 18, 22);
      const rimGrad = bctx.createLinearGradient(bx - 9, by - 9, bx - 9, by + h + 9);
      rimGrad.addColorStop(0, theme.isLight ? '#fffdf8' : '#2e386d');
      rimGrad.addColorStop(1, theme.isLight ? '#d8c9ae' : '#14193a');
      bctx.fillStyle = rimGrad;
      bctx.fill();

      bctx.beginPath();
      bctx.roundRect(bx - 6, by - 6, w + 12, h + 12, 17);
      bctx.fillStyle = theme.boardOuter;
      bctx.fill();

      bctx.beginPath();
      bctx.roundRect(bx - 2, by - 2, w + 4, h + 4, 14);
      bctx.fillStyle = theme.boardInner;
      bctx.fill();

      const gap = Math.max(2.5, cs * 0.085);
      for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
          const cx = bx + c * cs + gap / 2;
          const cy = by + r * cs + gap / 2;
          const size = cs - gap;
          const rCell = Math.max(5, size * 0.2);
          bctx.beginPath();
          bctx.roundRect(cx, cy, size, size, rCell);
          bctx.fillStyle = theme.cellEmpty;
          bctx.fill();

          const sockGrad = bctx.createLinearGradient(cx, cy, cx, cy + size);
          sockGrad.addColorStop(0, 'rgba(4, 6, 22, 0.36)');
          sockGrad.addColorStop(0.28, 'rgba(4, 6, 22, 0)');
          sockGrad.addColorStop(0.82, 'rgba(255, 255, 255, 0)');
          sockGrad.addColorStop(1, 'rgba(255, 255, 255, 0.08)');
          bctx.fillStyle = sockGrad;
          bctx.beginPath();
          bctx.roundRect(cx, cy, size, size, rCell);
          bctx.fill();
        }
      }
      bctx.restore();
    }
    this.boardBgCache = off;
    this.boardBgCacheKey = key;
    return off;
  }

  private drawBoard(
    theme: BbThemeDef,
    ghostPiece: DockPiece | null,
    ghostOrigin: { r: number; c: number } | null,
    ghostValid: boolean,
    previewClear: { rows: number[]; cols: number[] }
  ): void {
    const ctx = this.ctx;
    const { x, y, w, h } = this.boardRect;
    const cs = this.cellSize;

    // Cached fit count — O(3) instead of O(3 * 64) every frame!
    let activeCount = 0;
    let fittingCount = 0;
    for (let i = 0; i < 3; i++) {
      if (this.dock[i] !== null) {
        activeCount++;
        if (this.dockCanFit[i]) fittingCount++;
      }
    }
    const inDanger = activeCount > 1 && fittingCount === 1 && !this.gameOver;

    ctx.save();
    // 1 single drawImage() for the entire 3D frame + all 64 recessed sockets!
    const bgCanvas = this.ensureBoardBgCache(theme);
    ctx.drawImage(bgCanvas, x - 12, y - 12, bgCanvas.width / this.dpr, bgCanvas.height / this.dpr);

    if (inDanger) {
      ctx.beginPath();
      ctx.roundRect(x - 9, y - 9, w + 18, h + 18, 22);
      ctx.lineWidth = 3;
      ctx.strokeStyle = `rgba(255, 56, 56, ${0.55 + 0.45 * Math.sin(this.timeSec * 8)})`;
      ctx.stroke();
    }

    const gap = Math.max(2.5, cs * 0.085);
    const popMap = new Map<string, number>();
    for (const pop of this.placePops) {
      popMap.set(`${pop.r},${pop.c}`, pop.progress);
    }

    const previewRowSet = new Set(previewClear.rows);
    const previewColSet = new Set(previewClear.cols);
    const clearPulse = 0.55 + 0.45 * Math.sin(this.timeSec * 9);

    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        const color = this.grid[r][c];
        if (!color) continue;
        const cx = x + c * cs + gap / 2;
        const cy = y + r * cs + gap / 2;
        const size = cs - gap;

        const popP = popMap.get(`${r},${c}`);
        const baseScale =
          popP !== undefined ? 0.85 + Math.sin(popP * Math.PI) * 0.2 + popP * 0.15 : 1;
        const willClear = previewRowSet.has(r) || previewColSet.has(c);
        const scale = willClear ? baseScale * (1 + 0.07 * clearPulse) : baseScale;
        this.drawGlossyBlock(
          cx,
          cy,
          size,
          willClear && ghostPiece ? ghostPiece.color : color,
          1,
          scale,
          willClear ? 0.6 + clearPulse * 0.4 : 0
        );

        // Sparkling Golden Star Gem overlay!
        if (this.gemCells.has(`${r},${c}`)) {
          const gcx = cx + size / 2;
          const gcy = cy + size / 2;
          const spin = Math.sin(this.timeSec * 4.5 + r + c) * 0.14;
          const gr = size * (0.28 + 0.04 * Math.sin(this.timeSec * 6.5 + r * 2));
          ctx.save();
          ctx.translate(gcx, gcy);
          ctx.rotate(spin);
          ctx.fillStyle = '#fef08a';
          ctx.strokeStyle = '#92400e';
          ctx.lineWidth = 2;
          ctx.beginPath();
          for (let k = 0; k < 8; k++) {
            const ang = (k * Math.PI) / 4 - Math.PI / 2;
            const rad = k % 2 === 0 ? gr : gr * 0.42;
            if (k === 0) ctx.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
            else ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(-gr * 0.15, -gr * 0.18, gr * 0.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
    }

    // 3×3 Bomb Booster armed pulsing blast reticle preview!
    if (this.bombMode) {
      const pulse = 0.55 + 0.45 * Math.sin(this.timeSec * 10);
      ctx.save();
      ctx.strokeStyle = `rgba(255, 136, 0, ${0.55 + 0.4 * pulse})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(x - 5, y - 5, w + 10, h + 10, 18);
      ctx.stroke();
      if (this.bombHoverCell) {
        const minR = Math.max(0, this.bombHoverCell.r - 1);
        const maxR = Math.min(GRID_SIZE - 1, this.bombHoverCell.r + 1);
        const minC = Math.max(0, this.bombHoverCell.c - 1);
        const maxC = Math.min(GRID_SIZE - 1, this.bombHoverCell.c + 1);
        const rx = x + minC * cs + 2;
        const ry = y + minR * cs + 2;
        const rw = (maxC - minC + 1) * cs - 4;
        const rh = (maxR - minR + 1) * cs - 4;
        ctx.fillStyle = `rgba(255, 92, 0, ${0.22 + 0.16 * pulse})`;
        ctx.beginPath();
        ctx.roundRect(rx, ry, rw, rh, 12);
        ctx.fill();
        ctx.strokeStyle = '#ffd400';
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      ctx.restore();
    }

    if (previewClear.rows.length > 0 || previewClear.cols.length > 0) {
      const glowColor = ghostPiece
        ? getBlockColorDef(ghostPiece.color).light
        : '#fde047';
      ctx.save();
      for (const r of previewClear.rows) {
        ctx.globalAlpha = 0.24 + clearPulse * 0.24;
        ctx.fillStyle = glowColor;
        ctx.beginPath();
        ctx.roundRect(x + 1, y + r * cs + 1, w - 2, cs - 2, 10);
        ctx.fill();
        ctx.globalAlpha = 0.72 + clearPulse * 0.28;
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2.6;
        ctx.stroke();
      }
      for (const c of previewClear.cols) {
        ctx.globalAlpha = 0.24 + clearPulse * 0.24;
        ctx.fillStyle = glowColor;
        ctx.beginPath();
        ctx.roundRect(x + c * cs + 1, y + 1, cs - 2, h - 2, 10);
        ctx.fill();
        ctx.globalAlpha = 0.72 + clearPulse * 0.28;
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2.6;
        ctx.stroke();
      }
      ctx.restore();
    }

    if (ghostPiece && ghostOrigin) {
      for (const cell of ghostPiece.cells) {
        const r = ghostOrigin.r + cell.r;
        const c = ghostOrigin.c + cell.c;
        if (r < 0 || r >= GRID_SIZE || c < 0 || c >= GRID_SIZE) continue;
        const cx = x + c * cs + gap / 2;
        const cy = y + r * cs + gap / 2;
        const size = cs - gap;

        if (ghostValid) {
          this.drawGlossyBlock(cx, cy, size, ghostPiece.color, 0.46, 1, 0.3);
        } else {
          ctx.beginPath();
          ctx.roundRect(cx, cy, size, size, Math.max(5, size * 0.18));
          ctx.fillStyle = 'rgba(244, 63, 94, 0.25)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(244, 63, 94, 0.65)';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
      }
    }

    // Blazing row/column clear beams (fast layered bloom — ZERO shadowBlur!)
    for (const bm of this.clearBeams) {
      const t = bm.life / bm.maxLife;
      const alpha = Math.max(0, 1 - t);
      const shrink = Math.max(0.15, 1 - t * 0.72);
      ctx.save();
      ctx.globalAlpha = alpha * 0.92;
      if (bm.axis === 'row') {
        const bh = cs * shrink;
        const by = y + (bm.index + 0.5) * cs - bh / 2;
        ctx.fillStyle = 'rgba(255, 212, 0, 0.28)';
        ctx.beginPath();
        ctx.roundRect(x - 8, by - 5, w + 16, bh + 10, (bh + 10) / 2);
        ctx.fill();
        const g = ctx.createLinearGradient(x, by, x, by + bh);
        g.addColorStop(0, bm.color);
        g.addColorStop(0.5, '#ffffff');
        g.addColorStop(1, bm.color);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.roundRect(x - 4, by, w + 8, bh, bh / 2);
        ctx.fill();
      } else {
        const bw = cs * shrink;
        const bx = x + (bm.index + 0.5) * cs - bw / 2;
        ctx.fillStyle = 'rgba(255, 212, 0, 0.28)';
        ctx.beginPath();
        ctx.roundRect(bx - 5, y - 8, bw + 10, h + 16, (bw + 10) / 2);
        ctx.fill();
        const g = ctx.createLinearGradient(bx, y, bx + bw, y);
        g.addColorStop(0, bm.color);
        g.addColorStop(0.5, '#ffffff');
        g.addColorStop(1, bm.color);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.roundRect(bx, y - 4, bw, h + 8, bw / 2);
        ctx.fill();
      }
      ctx.restore();
    }

    for (const fl of this.clearFlashes) {
      const t = fl.life / fl.maxLife;
      const cx = x + fl.c * cs + gap / 2;
      const cy = y + fl.r * cs + gap / 2;
      const size = cs - gap;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - t);
      this.drawGlossyBlock(cx, cy, size, '#ffffff', 1 - t, 1 + t * 0.34, 1);
      ctx.restore();
    }

    ctx.restore();
  }

  private drawDock(theme: BbThemeDef): void {
    const ctx = this.ctx;

    for (let i = 0; i < 3; i++) {
      const slot = this.dockRects[i];
      if (!slot) continue;

      const piece = this.dock[i];
      const isDragged = this.drag !== null && this.drag.moved && this.drag.dockIndex === i;
      const isSnapping = this.snapBack !== null && this.snapBack.dockIndex === i;
      const isSelected = this.selectedDockIndex === i;

      let shakeX = 0;
      if (this.dockShake && this.dockShake.index === i) {
        shakeX = Math.sin((this.dockShake.timeLeft / 240) * Math.PI * 5) * 5;
      }

      ctx.save();
      ctx.fillStyle = 'rgba(6, 3, 24, 0.24)';
      ctx.beginPath();
      ctx.roundRect(slot.x + shakeX + 1, slot.y + 4, slot.w, slot.h, 16);
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect(slot.x + shakeX, slot.y, slot.w, slot.h, 16);
      ctx.fillStyle = isSelected
        ? theme.isLight
          ? 'rgba(224, 242, 254, 0.94)'
          : 'rgba(56, 189, 248, 0.22)'
        : theme.isLight
          ? 'rgba(255, 252, 244, 0.92)'
          : 'rgba(18, 22, 54, 0.84)';
      ctx.fill();
      if (isSelected) {
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = '#38bdf8';
        ctx.stroke();
      }

      if (piece && !isDragged && !isSnapping) {
        const fits = this.dockCanFit[i];
        const maxTile = Math.min(
          (slot.w - 18) / Math.max(piece.cols, 3),
          (slot.h - 18) / Math.max(piece.rows, 3),
          this.cellSize * 0.64
        );
        const pieceW = piece.cols * maxTile;
        const pieceH = piece.rows * maxTile;
        const startX = slot.x + shakeX + (slot.w - pieceW) / 2;
        const startY = slot.y + (slot.h - pieceH) / 2;
        const gap = Math.max(1.5, maxTile * 0.1);

        for (const cell of piece.cells) {
          this.drawGlossyBlock(
            startX + cell.c * maxTile + gap / 2,
            startY + cell.r * maxTile + gap / 2,
            maxTile - gap,
            piece.color,
            fits ? 1 : 0.3,
            1,
            0
          );
        }
      }
      ctx.restore();
    }
  }

  private drawFloatingPiece(
    piece: DockPiece,
    centerX: number,
    centerY: number,
    tileSize: number
  ): void {
    const pieceW = piece.cols * tileSize;
    const pieceH = piece.rows * tileSize;
    const startX = centerX - pieceW / 2;
    const startY = centerY - pieceH / 2;
    const gap = Math.max(2, tileSize * 0.08);

    const ctx = this.ctx;
    ctx.save();
    // Fast grounded drop-shadow beneath floating dragged piece (ZERO shadowBlur!)
    ctx.fillStyle = 'rgba(6, 8, 24, 0.26)';
    for (const cell of piece.cells) {
      ctx.beginPath();
      ctx.roundRect(startX + cell.c * tileSize + gap / 2, startY + cell.r * tileSize + gap / 2 + 8, tileSize - gap, tileSize - gap, Math.max(4, (tileSize - gap) * 0.2));
      ctx.fill();
    }

    for (const cell of piece.cells) {
      this.drawGlossyBlock(
        startX + cell.c * tileSize + gap / 2,
        startY + cell.r * tileSize + gap / 2,
        tileSize - gap,
        piece.color,
        0.96,
        1,
        0.15
      );
    }
    ctx.restore();
  }

  private getOrBakeBlockSprite(
    size: number,
    colorHex: string,
    style: BbBlockStyleId
  ): HTMLCanvasElement | null {
    const qSize = Math.max(10, Math.round(size));
    const key = `${style}|${colorHex}|${qSize}|${this.patternAssist ? 1 : 0}`;
    const existing = this.blockSpriteCache.get(key);
    if (existing) return existing;
    if (this.blockSpriteCache.size >= 110) {
      this.blockSpriteCache.clear();
    }
    const pad = 2;
    const off = document.createElement('canvas');
    off.width = Math.ceil((qSize + pad * 2) * this.dpr);
    off.height = Math.ceil((qSize + pad * 2) * this.dpr);
    const octx = off.getContext('2d');
    if (!octx) return null;
    octx.save();
    octx.scale(this.dpr, this.dpr);
    this.drawBlockToCtxRaw(octx, pad, pad, qSize, colorHex, 1, 1, 0, style);
    octx.restore();
    this.blockSpriteCache.set(key, off);
    return off;
  }

  private drawGlossyBlock(
    x: number,
    y: number,
    size: number,
    colorHex: string,
    alpha: number,
    scale = 1,
    glowAmount = 0
  ): void {
    // Fast pre-baked sprite path (0 gradients per frame!)
    if (glowAmount <= 0.01 && colorHex !== '#ffffff' && size >= 12) {
      const sprite = this.getOrBakeBlockSprite(size, colorHex, this.selectedBlockStyle);
      if (sprite) {
        const ctx = this.ctx;
        const pad = 2;
        const drawW = size + pad * 2;
        ctx.save();
        ctx.globalAlpha = alpha;
        if (scale !== 1) {
          const cx = x + size / 2;
          const cy = y + size / 2;
          ctx.translate(cx, cy);
          ctx.scale(scale, scale);
          ctx.translate(-cx, -cy);
        }
        ctx.drawImage(sprite, x - pad, y - pad, drawW, drawW);
        ctx.restore();
        return;
      }
    }
    this.drawBlockToCtxRaw(
      this.ctx,
      x,
      y,
      size,
      colorHex,
      alpha,
      scale,
      glowAmount,
      this.selectedBlockStyle
    );
  }

  private drawBlockToCtx(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    size: number,
    colorHex: string,
    alpha: number,
    scale: number,
    glowAmount: number,
    style: BbBlockStyleId
  ): void {
    this.drawBlockToCtxRaw(ctx, x, y, size, colorHex, alpha, scale, glowAmount, style);
  }

  private drawBlockToCtxRaw(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    size: number,
    colorHex: string,
    alpha: number,
    scale: number,
    glowAmount: number,
    style: BbBlockStyleId
  ): void {
    const def = getBlockColorDef(colorHex);
    const radius =
      style === 'candy' || style === 'kawaii'
        ? Math.max(6, size * 0.32)
        : style === 'wood'
          ? Math.max(3, size * 0.14)
          : Math.max(4, size * 0.2);

    ctx.save();
    ctx.globalAlpha = alpha;

    if (scale !== 1) {
      const cx = x + size / 2;
      const cy = y + size / 2;
      ctx.translate(cx, cy);
      ctx.scale(scale, scale);
      ctx.translate(-cx, -cy);
    }

    if (glowAmount > 0.01) {
      ctx.fillStyle = def.glow;
      ctx.globalAlpha = alpha * Math.min(0.45, glowAmount * 0.35);
      ctx.beginPath();
      ctx.roundRect(x - 3, y - 3, size + 6, size + 6, radius + 2);
      ctx.fill();
      ctx.globalAlpha = alpha;
    }

    if (style === 'neon' && colorHex !== '#ffffff') {
      // Electric cyber-neon block (fast double stroke — ZERO shadowBlur!)
      ctx.beginPath();
      ctx.roundRect(x, y, size, size, radius);
      ctx.fillStyle = 'rgba(10, 17, 36, 0.88)';
      ctx.fill();

      ctx.lineWidth = Math.max(3.5, size * 0.14);
      ctx.strokeStyle = def.glow;
      ctx.stroke();
      ctx.lineWidth = Math.max(2, size * 0.085);
      ctx.strokeStyle = def.base;
      ctx.stroke();

      const inset = Math.max(4, size * 0.22);
      ctx.beginPath();
      ctx.roundRect(
        x + inset,
        y + inset,
        Math.max(2, size - inset * 2),
        Math.max(2, size - inset * 2),
        Math.max(2, radius * 0.45)
      );
      ctx.fillStyle = def.base;
      ctx.globalAlpha = alpha * 0.35;
      ctx.fill();
      ctx.globalAlpha = alpha;

      ctx.strokeStyle = def.light;
      ctx.lineWidth = 1.2;
      ctx.stroke();
    } else if (style === 'wood' && colorHex !== '#ffffff') {
      // Warm carved wooden craft block with subtle wood grain
      const grad = ctx.createLinearGradient(x, y, x, y + size);
      grad.addColorStop(0, '#f3d5a5');
      grad.addColorStop(0.2, def.light);
      grad.addColorStop(0.85, def.base);
      grad.addColorStop(1, def.dark);

      ctx.beginPath();
      ctx.roundRect(x, y, size, size, radius);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.shadowBlur = 0;

      // Warm wooden tint overlay + grain lines
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(x, y, size, size, radius);
      ctx.clip();
      ctx.fillStyle = 'rgba(180, 115, 55, 0.24)';
      ctx.fillRect(x, y, size, size);

      ctx.strokeStyle = 'rgba(92, 45, 12, 0.16)';
      ctx.lineWidth = 1.1;
      for (let g = 1; g <= 3; g++) {
        const gy = y + (size * g) / 4;
        ctx.beginPath();
        ctx.moveTo(x, gy);
        ctx.quadraticCurveTo(x + size * 0.5, gy + (g % 2 === 0 ? 2 : -2), x + size, gy);
        ctx.stroke();
      }
      ctx.restore();

      ctx.strokeStyle = 'rgba(255, 245, 225, 0.4)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(x + 1.5, y + 1.5, size - 3, size - 3, Math.max(2, radius - 1));
      ctx.stroke();
    } else if (style === 'candy' || style === 'kawaii') {
      // Squishy rounded gummy candy / kawaii toy block
      const grad = ctx.createLinearGradient(x, y, x, y + size);
      grad.addColorStop(0, def.light);
      grad.addColorStop(0.35, def.base);
      grad.addColorStop(1, def.dark);

      ctx.beginPath();
      ctx.roundRect(x, y, size, size, radius);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.shadowBlur = 0;

      // Glossy top-left jelly bubble highlight
      ctx.fillStyle = 'rgba(255, 255, 255, 0.52)';
      ctx.beginPath();
      ctx.ellipse(
        x + size * 0.34,
        y + size * 0.24,
        size * 0.2,
        size * 0.1,
        -0.35,
        0,
        Math.PI * 2
      );
      ctx.fill();

      // Cute kawaii smile face!
      if (style === 'kawaii' && size >= 18 && colorHex !== '#ffffff') {
        const cx = x + size / 2;
        const cy = y + size * 0.54;
        const eyeOffset = size * 0.17;
        const eyeR = Math.max(1.3, size * 0.06);

        ctx.fillStyle = 'rgba(30, 27, 75, 0.78)';
        ctx.beginPath();
        ctx.arc(cx - eyeOffset, cy - size * 0.04, eyeR, 0, Math.PI * 2);
        ctx.arc(cx + eyeOffset, cy - size * 0.04, eyeR, 0, Math.PI * 2);
        ctx.fill();

        // Tiny rosy cheeks
        ctx.fillStyle = 'rgba(255, 255, 255, 0.38)';
        ctx.beginPath();
        ctx.ellipse(cx - eyeOffset * 1.25, cy + size * 0.05, size * 0.07, size * 0.045, 0, 0, Math.PI * 2);
        ctx.ellipse(cx + eyeOffset * 1.25, cy + size * 0.05, size * 0.07, size * 0.045, 0, 0, Math.PI * 2);
        ctx.fill();

        // Happy smile arc
        ctx.strokeStyle = 'rgba(30, 27, 75, 0.75)';
        ctx.lineWidth = Math.max(1.3, size * 0.055);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(cx, cy + size * 0.02, size * 0.1, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      }
    } else {
      // Sculpted 4-Facet 3D Beveled Crystal Gem Cube (borderless Clash/Royal Match depth!)
      const lip = Math.max(2.5, size * 0.09);
      const grad = ctx.createLinearGradient(x, y, x, y + size);
      grad.addColorStop(0, def.light);
      grad.addColorStop(0.22, def.base);
      grad.addColorStop(0.74, def.base);
      grad.addColorStop(1, def.dark);

      // 3D solid dark extruded bottom cushion
      ctx.fillStyle = def.dark;
      ctx.beginPath();
      ctx.roundRect(x, y + lip * 0.55, size, size - lip * 0.2, radius);
      ctx.fill();

      // Main vibrant body face
      ctx.beginPath();
      ctx.roundRect(x, y, size, size - lip * 0.45, radius);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.shadowBlur = 0;

      // Angled 4-side 3D bevel facets (top bright, left mid-light, right/bottom rich shade)
      const inset = Math.max(3.5, size * 0.165);
      const faceH = size - lip * 0.45;
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(x, y, size, faceH, radius);
      ctx.clip();

      // Top bright bevel trapezoid
      ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + size, y);
      ctx.lineTo(x + size - inset, y + inset);
      ctx.lineTo(x + inset, y + inset);
      ctx.closePath();
      ctx.fill();

      // Left catchlight bevel
      ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + inset, y + inset);
      ctx.lineTo(x + inset, y + faceH - inset);
      ctx.lineTo(x, y + faceH);
      ctx.closePath();
      ctx.fill();

      // Bottom deep shadow bevel
      ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
      ctx.beginPath();
      ctx.moveTo(x, y + faceH);
      ctx.lineTo(x + inset, y + faceH - inset);
      ctx.lineTo(x + size - inset, y + faceH - inset);
      ctx.lineTo(x + size, y + faceH);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Raised center crystal plateau with soft specular shine
      const plateauGrad = ctx.createLinearGradient(x + inset, y + inset, x + size - inset, y + faceH - inset);
      plateauGrad.addColorStop(0, 'rgba(255, 255, 255, 0.34)');
      plateauGrad.addColorStop(0.55, 'rgba(255, 255, 255, 0.06)');
      plateauGrad.addColorStop(1, 'rgba(0, 0, 0, 0.12)');
      ctx.fillStyle = plateauGrad;
      ctx.beginPath();
      ctx.roundRect(
        x + inset,
        y + inset,
        Math.max(2, size - inset * 2),
        Math.max(2, faceH - inset * 2),
        Math.max(2.5, radius * 0.48)
      );
      ctx.fill();

      // Crisp glossy top-left diamond gleam
      ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
      ctx.beginPath();
      ctx.ellipse(x + size * 0.3, y + size * 0.21, size * 0.14, size * 0.065, -0.35, 0, Math.PI * 2);
      ctx.fill();
    }

    // Optional Pattern Assist (when not kawaii face)
    if (this.patternAssist && style !== 'kawaii' && size >= 18 && colorHex !== '#ffffff') {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.beginPath();
      ctx.arc(x + size / 2, y + size / 2 + 1, Math.max(2, size * 0.1), 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  public destroy(): void {
    this.destroyed = true;
    this.runToken++;

    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }

    for (const id of this.timers) {
      window.clearTimeout(id);
    }
    this.timers.clear();

    this.rootEl.removeEventListener('pointerdown', this.onUnlockAudio);
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    this.canvas.removeEventListener('pointermove', this.onPointerMove);
    this.canvas.removeEventListener('pointerup', this.onPointerUp);
    this.canvas.removeEventListener('pointercancel', this.onPointerCancel);
    window.removeEventListener('keydown', this.onKeyDown);

    this.resizeObserver?.disconnect();
    this.resizeObserver = null;

    this.unsubRestart?.();
    this.unsubRestart = null;
    this.unsubPause?.();
    this.unsubPause = null;
    this.unsubMute?.();
    this.unsubMute = null;
    this.unsubBack?.();
    this.unsubBack = null;
    this.unsubAdLifecycle?.();
    this.unsubAdLifecycle = null;
    this.unsubGamepad?.();
    this.unsubGamepad = null;

    this.blockSpriteCache.clear();
    this.boardBgCache = null;
    this.sdk.setBanner?.(false);
    this.audio.dispose();

    if (this.rootEl.parentNode === this.container) {
      this.container.removeChild(this.rootEl);
    }
  }
}
