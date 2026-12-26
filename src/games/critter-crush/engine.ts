import type { GameSdk } from '../../sdk/gameSdk';
import { ClashVfxSystem } from '../../sdk/clashVfx';
import { publicAssetUrl } from '../../sdk/assetUrl';
import { CritterCrushAudio } from './audio';
import { generateCrushLevel, TOTAL_CRUSH_LEVELS } from './levels';
import { SignatureFxSystem } from './specialFx';
import {
  CRUSH_THEMES,
  drawCrownExitArrow,
  drawCrushPiece,
  drawGoldenCrown,
  drawGoldenLock,
  drawPropellerVisual,
  drawWoodCrate,
  getCrushTheme,
  preloadCritterSprites,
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
  isCrown?: boolean;
  yOffset: number; // smooth gravity drop offset in cells
  yVel: number; // accelerating iOS gravity velocity (cells/sec)
  scale: number;
  squashT: number; // jelly landing squash-and-stretch decay (1 -> 0)
  phase: number;
}

interface PropellerFlight {
  sx: number;
  sy: number;
  cx: number;
  cy: number;
  tx: number;
  ty: number;
  targetR: number;
  targetC: number;
  carryPower: 'none' | 'row' | 'col' | 'bomb';
  color: string;
  accent: string;
  elapsed: number;
  duration: number;
}

interface PendingStrikeTarget {
  r: number;
  c: number;
  hitTime: number;
  popped: boolean;
  isPowerOrigin?: boolean;
}

interface ActiveStrikeWave {
  elapsed: number;
  gravityAt: number;
  triggeredSignature: boolean;
  targets: PendingStrikeTarget[];
  targetKeys: Set<string>;
  spawnPower: { r: number; c: number; type: number; power: PowerUpType } | null;
  sumX: number;
  sumY: number;
  clearedCount: number;
  scoreAwarded: boolean;
}

interface PoppingPiece {
  x: number;
  y: number;
  type: number;
  power: PowerUpType;
  color: string;
  phase: number;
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

interface LevelGoal {
  kind: 'collect' | 'jelly' | 'crate' | 'lock' | 'crown';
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
  isShard?: boolean;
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
const SVG_HAMMER = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 12l-8.5 8.5a2.12 2.12 0 1 1-3-3L12 9"/><path d="M17.64 15L22 10.64"/><path d="M20.91 11.7l-1.25-1.25c-.6-.6-.93-1.4-.93-2.25v-.86L16.01 4.6a5.56 5.56 0 0 0-3.94-1.64H9l.92.82A6.18 6.18 0 0 1 12 8.4v1.56l2 2h2.47l2.26 1.91"/></svg>`;
const SVG_ZAP = `<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>`;
const SVG_SHUFFLE = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M16 3h5v5"/><path d="M4 20L21 3"/><path d="M21 16v5h-5"/><path d="M15 15l6 6"/><path d="M4 4l5 5"/></svg>`;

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
  private mask: boolean[][] = Array.from({ length: GRID }, () => Array<boolean>(GRID).fill(true));
  private board: (CellPiece | null)[][] = [];
  private jelly: number[][] = [];
  private crates: number[][] = [];
  private locks: boolean[][] = [];
  private goals: LevelGoal[] = [];
  private movesLeft = 22;
  private score = 0;
  private combo = 0;
  private nextPieceId = 1;
  private freeHammers = 1;
  private hammerArmed = false;
  private freeZaps = 1;
  private zapArmed = false;
  private extraMovesUsed = false;
  private waveDamagedCrates = new Set<string>();
  private crateVoicePlayedInWave = false;

  // Interaction & animation state
  private selected: { r: number; c: number } | null = null;
  private dragStart: { r: number; c: number; x: number; y: number } | null = null;
  private swapAnim: SwapAnim | null = null;
  private activeWave: ActiveStrikeWave | null = null;
  private propellerFlights: PropellerFlight[] = [];
  private resolveTimer = 0;
  private idleSec = 0;
  private hintPair: [{ r: number; c: number }, { r: number; c: number }] | null = null;
  private gpCursor: { r: number; c: number } | null = null;
  private particles: Particle[] = [];
  private poppingPieces: PoppingPiece[] = [];
  private beams: BeamEffect[] = [];
  private shockwaves: ShockwaveEffect[] = [];
  private rockets: RocketWave[] = [];
  private clashVfx = new ClashVfxSystem();
  private sigFx = new SignatureFxSystem();
  private banner: ComboBanner | null = null;
  private flashAlpha = 0;
  private flashColor = '#ffffff';
  private boardShakeAmt = 0;
  private texts: FloatText[] = [];

  // DOM & canvas
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private boardCache: HTMLCanvasElement | null = null;
  private boardCacheKey = '';
  private previewCanvas: HTMLCanvasElement | null = null;
  private movesEl: HTMLElement | null = null;
  private movesPillEl: HTMLElement | null = null;
  private goalsEl: HTMLElement | null = null;
  private scoreEl: HTMLElement | null = null;
  private comboBadgeEl: HTMLElement | null = null;
  private hammerBtnEl: HTMLButtonElement | null = null;
  private zapBtnEl: HTMLButtonElement | null = null;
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
    preloadCritterSprites(() => {
      if (!this.destroyed && this.view === 'play') this.syncHud();
    });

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
          } else if (this.zapArmed) {
            this.applyColorZapAt(this.gpCursor.r, this.gpCursor.c);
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
    this.rootEl.style.setProperty(
      '--cc-bg-img',
      theme.bgImage ? `url("${publicAssetUrl(theme.bgImage)}")` : 'none',
    );
    this.rootEl.style.setProperty('--cc-accent', theme.accent);
    this.rootEl.style.setProperty('--cc-accent-2', theme.accent2);
    this.rootEl.style.setProperty('--cc-board-frame', theme.boardFrame);
    this.rootEl.style.setProperty('--cc-board-frame-light', theme.boardFrameLight);
    this.audio.setTheme(this.save.theme);
  }

  private clearToast(): void {
    const old = this.rootEl.querySelector('.cc-toast');
    if (old) old.remove();
    if (this.toastTimer !== null) {
      window.clearTimeout(this.toastTimer);
      this.toastTimer = null;
    }
  }

  private showToast(msg: string): void {
    this.clearToast();
    const el = document.createElement('div');
    el.className = 'cc-toast';
    el.textContent = msg;
    this.rootEl.appendChild(el);
    this.toastTimer = window.setTimeout(() => {
      el.remove();
      this.toastTimer = null;
    }, 1800);
  }

  private makePiece(type: number, power: PowerUpType = 'none', yOffset = 0, isCrown = false): CellPiece {
    return {
      id: this.nextPieceId++,
      type,
      power,
      isCrown,
      yOffset,
      yVel: 0,
      scale: 1,
      squashT: 0,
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
    this.freeZaps = 1;
    this.zapArmed = false;
    this.extraMovesUsed = false;
    this.waveDamagedCrates.clear();
    this.crateVoicePlayedInWave = false;
    this.selected = null;
    this.dragStart = null;
    this.swapAnim = null;
    this.activeWave = null;
    this.propellerFlights = [];
    this.boardCacheKey = '';
    this.resolveTimer = 0;
    this.idleSec = 0;
    this.hintPair = null;
    this.particles = [];
    this.poppingPieces = [];
    this.beams = [];
    this.shockwaves = [];
    this.rockets = [];
    this.clashVfx.clear();
    this.sigFx.clear();
    this.banner = null;
    this.flashAlpha = 0;
    this.boardShakeAmt = 0;
    this.texts = [];

    this.mask = def.mask.map((row) => [...row]);
    this.jelly = def.jelly.map((row) => [...row]);
    this.crates = def.crates.map((row) => [...row]);
    this.locks = def.locks.map((row) => [...row]);
    preloadCritterSprites(() => {
      if (!this.destroyed && this.view === 'play') this.syncHud();
    }, this.save.theme);
    this.goals = def.goals.map((g) => ({
      kind: g.kind,
      typeId: g.typeId,
      target: g.target,
      current: 0,
    }));

    this.generateInitialBoard(def.crowns);
    this.view = 'play';
    this.modal = 'none';
    this.render();
  }

  private generateInitialBoard(initialCrowns: { r: number; c: number }[] = []): void {
    this.board = Array.from({ length: GRID }, () => Array<CellPiece | null>(GRID).fill(null));
    const crownSet = new Set(initialCrowns.map((cr) => `${cr.r},${cr.c}`));

    for (let r = 0; r < GRID; r++) {
      for (let c = 0; c < GRID; c++) {
        if (!this.mask[r][c] || this.crates[r][c] > 0) continue;
        if (crownSet.has(`${r},${c}`) && !this.locks[r][c]) {
          this.board[r][c] = this.makePiece(-1, 'none', -0.4 - r * 0.12, true);
          continue;
        }
        let type = Math.floor(Math.random() * this.typeCount);
        let guard = 0;
        while (
          guard < 24 &&
          ((c >= 2 && this.board[r][c - 1]?.type === type && this.board[r][c - 2]?.type === type) ||
            (r >= 2 && this.board[r - 1][c]?.type === type && this.board[r - 2][c]?.type === type) ||
            (r >= 1 &&
              c >= 1 &&
              this.board[r - 1][c]?.type === type &&
              this.board[r][c - 1]?.type === type &&
              this.board[r - 1][c - 1]?.type === type))
        ) {
          type = (type + 1) % this.typeCount;
          guard++;
        }
        this.board[r][c] = this.makePiece(type, 'none', -0.4 - r * 0.12);
      }
    }

    // Place 1 opening Hero Power-Up near board center (Propeller on Level 3, Rocket/Bomb elsewhere!)
    const preferredType =
      this.save.theme === 'farm'
        ? 3 // Frog Tongue Chomp!
        : this.save.theme === 'space'
          ? 1 // Saturn Ring Saw!
          : this.save.theme === 'ocean'
            ? 0 // Crab Mega Pincer!
            : (this.currentLevel + 2) % this.typeCount;
    const heroType = preferredType % this.typeCount;
    const spots: [number, number][] = [
      [3, 3],
      [3, 4],
      [4, 3],
      [4, 4],
      [2, 3],
      [5, 4],
    ];
    for (const [hr, hc] of spots) {
      const cellPiece = this.board[hr]?.[hc];
      if (!this.mask[hr]?.[hc] || !cellPiece || cellPiece.isCrown || this.crates[hr][hc] > 0 || this.locks[hr][hc]) {
        continue;
      }
      cellPiece.type = heroType;
      for (const [dr, dc] of [
        [0, -1],
        [0, 1],
        [-1, 0],
        [1, 0],
      ]) {
        const nr = hr + dr;
        const nc = hc + dc;
        const nb = this.board[nr]?.[nc];
        if (nb && !nb.isCrown && nb.type === heroType) {
          nb.type = (heroType + 1 + Math.abs(dr)) % this.typeCount;
        }
      }
      for (let pass = 0; pass < 6; pass++) {
        const ms = this.findMatchGroups();
        if (ms.length === 0) break;
        for (const g of ms) {
          for (const cell of g.cells) {
            if (cell.r === hr && cell.c === hc) continue;
            const piece = this.board[cell.r][cell.c];
            if (piece && !piece.isCrown) {
              piece.type = (piece.type + 1) % this.typeCount;
              if (piece.type === heroType) piece.type = (piece.type + 1) % this.typeCount;
              break;
            }
          }
        }
      }
      cellPiece.power =
        this.currentLevel === 3 || this.currentLevel === 4
          ? 'propeller'
          : this.currentLevel % 2 === 1
            ? 'row'
            : 'bomb';
      break;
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
        <canvas class="cc-preview-canvas" width="840" height="256" data-ref="preview"></canvas>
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
        <button class="cc-dock-btn cc-dock-zap" data-act="zap" data-ref="zap">${SVG_ZAP}<span>Zap</span><span class="cc-corner-badge is-free">${this.freeZaps > 0 ? 'FREE' : 'AD'}</span></button>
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
    this.zapBtnEl = play.querySelector<HTMLButtonElement>('[data-ref="zap"]');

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
      } else if (act === 'zap') {
        void this.onZapClick();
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
          preloadCritterSprites(() => {
            if (!this.destroyed && this.view === 'play') this.syncHud();
          }, this.save.theme);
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
          <li>Swipe or tap two neighboring pieces to match <strong>3 or more</strong>!</li>
          <li><strong>2×2 Square</strong> creates a homing <strong>Magic Propeller</strong> that flies straight to your toughest goal!</li>
          <li><strong>Match 4</strong> creates a Striped Rocket, <strong>L/T Match 5</strong> makes a 3×3 Bomb, and <strong>5 in a line</strong> makes a Rainbow Star!</li>
          <li>Smash <strong>Wooden Crates</strong> with adjacent matches, snap open <strong>Golden Cage Locks</strong>, and guide <strong>Golden Crowns</strong> down to the bottom exits!</li>
          <li>Use free <strong>Hammer</strong> &amp; <strong>Color Zap</strong> boosters or combine two Power-Ups for mega chain blasts!</li>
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
            return `<span class="cc-goal-pill ${done ? 'is-done' : ''}"><span class="cc-goal-dot" style="width:18px;height:18px;border-radius:5px;background:linear-gradient(145deg,#e0f9ff 0%,#38bdf8 55%,#0369a1 100%);border:1.8px solid #0c4a6e;box-shadow:inset 0 1.5px 0 #ffffff;display:inline-flex;align-items:center;justify-content:center;font-size:10px;line-height:1;color:#082f49;">❄</span>${done ? '✓' : `Ice ${rem}`}</span>`;
          }
          if (g.kind === 'crate') {
            return `<span class="cc-goal-pill ${done ? 'is-done' : ''}"><canvas class="cc-goal-icon" width="64" height="64" data-goal-idx="${idx}"></canvas>${done ? '✓' : `Crate ${rem}`}</span>`;
          }
          if (g.kind === 'lock') {
            return `<span class="cc-goal-pill ${done ? 'is-done' : ''}"><canvas class="cc-goal-icon" width="64" height="64" data-goal-idx="${idx}"></canvas>${done ? '✓' : `Lock ${rem}`}</span>`;
          }
          if (g.kind === 'crown') {
            return `<span class="cc-goal-pill ${done ? 'is-done' : ''}"><canvas class="cc-goal-icon" width="64" height="64" data-goal-idx="${idx}"></canvas>${done ? '✓' : `Crown ${rem}`}</span>`;
          }
          const spec = theme.pieces[(g.typeId ?? 0) % theme.pieces.length];
          return `<span class="cc-goal-pill ${done ? 'is-done' : ''}"><canvas class="cc-goal-icon" width="64" height="64" data-goal-idx="${idx}"></canvas>${done ? '✓' : `${spec.name} ${rem}`}</span>`;
        })
        .join('');
      // Render crisp 2x Retina mini 3D icons into the goal chips!
      this.goals.forEach((g, idx) => {
        if (g.kind === 'jelly') return;
        const c = this.goalsEl?.querySelector<HTMLCanvasElement>(`[data-goal-idx="${idx}"]`);
        const gctx = c?.getContext('2d');
        if (!gctx) return;
        gctx.setTransform(2, 0, 0, 2, 0, 0);
        gctx.clearRect(0, 0, 32, 32);
        if (g.kind === 'crate') {
          drawWoodCrate(gctx, 3, 3, 26, 2, theme.isDark);
        } else if (g.kind === 'lock') {
          drawGoldenLock(gctx, 3, 3, 26);
        } else if (g.kind === 'crown') {
          drawGoldenCrown(gctx, 16, 17, 13.5, 0);
        } else {
          drawCrushPiece(gctx, this.save.theme, g.typeId ?? 0, 'none', 16, 16.5, 13.5, 0, 0, 1, false);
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
    if (this.zapBtnEl) {
      this.zapBtnEl.classList.toggle('is-armed', this.zapArmed);
      const tag = this.zapBtnEl.querySelector('.cc-corner-badge');
      if (tag) {
        tag.textContent = this.zapArmed ? 'TAP' : this.freeZaps > 0 ? 'FREE' : 'AD';
        tag.className = `cc-corner-badge ${this.zapArmed || this.freeZaps > 0 ? 'is-free' : 'is-ad'}`;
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
    if (r < 0 || r >= GRID || c < 0 || c >= GRID || !this.mask[r]?.[c]) return null;
    return { r, c };
  }

  private onPointerDown = (e: PointerEvent): void => {
    if (
      this.modal !== 'none' ||
      this.swapAnim ||
      this.activeWave ||
      this.propellerFlights.length > 0 ||
      this.resolveTimer > 0
    ) {
      return;
    }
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
    if (this.zapArmed) {
      this.applyColorZapAt(cell.r, cell.c);
      return;
    }
    if (this.crates[cell.r]?.[cell.c] > 0) {
      this.audio.invalid();
      this.showToast('Match next to crates or blast them!');
      return;
    }
    if (this.locks[cell.r]?.[cell.c]) {
      this.audio.invalid();
      this.showToast('Match or blast locked cages to free them!');
      return;
    }

    this.dragStart = { r: cell.r, c: cell.c, x: e.clientX, y: e.clientY };
    this.canvas?.setPointerCapture?.(e.pointerId);
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (!this.dragStart || this.swapAnim || this.activeWave || this.propellerFlights.length > 0 || this.resolveTimer > 0) {
      return;
    }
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
      const piece = this.board[r]?.[c];
      this.selected = null;
      // Royal Match signature mechanic: tap an already-selected Power-Up to unleash its special attack immediately!
      if (
        piece &&
        !this.locks[r]?.[c] &&
        piece.power !== 'none' &&
        piece.power !== 'rainbow' &&
        this.movesLeft > 0
      ) {
        this.movesLeft = Math.max(0, this.movesLeft - 1);
        this.combo = 1;
        this.clearCellsAndCascade(new Set<string>([`${r},${c}`]), null);
      }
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
    if (
      this.swapAnim ||
      this.activeWave ||
      this.propellerFlights.length > 0 ||
      this.resolveTimer > 0 ||
      this.movesLeft <= 0
    ) {
      return;
    }
    if (Math.abs(r1 - r2) + Math.abs(c1 - c2) !== 1) return;
    if (!this.board[r1][c1] || !this.board[r2][c2]) return;
    if (this.locks[r1]?.[c1] || this.locks[r2]?.[c2]) {
      this.audio.invalid();
      this.showToast('Locked! Match or blast to open cage.');
      return;
    }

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

    // Check special Power-Up + Power-Up, Rainbow, or Magic Propeller swaps!
    const isRainbowSwap = a.power === 'rainbow' || b.power === 'rainbow';
    const isDoublePower = a.power !== 'none' && b.power !== 'none';
    const isPropellerSwap = a.power === 'propeller' || b.power === 'propeller';

    if (isRainbowSwap || isDoublePower || isPropellerSwap) {
      this.movesLeft = Math.max(0, this.movesLeft - 1);
      this.combo = 1;
      const toClear = new Set<string>();
      const customTimings = new Map<string, number>();

      if (isRainbowSwap) {
        toClear.add(`${r1},${c1}`);
        toClear.add(`${r2},${c2}`);
        customTimings.set(`${r1},${c1}`, 0.08);
        customTimings.set(`${r2},${c2}`, 0.08);
        const other = a.power === 'rainbow' ? b : a;
        const targetType = other.isCrown ? 0 : other.type;
        const originR = a.power === 'rainbow' ? r2 : r1;
        const originC = a.power === 'rainbow' ? c2 : c1;
        const ox = (originC + 0.5) * this.cellPx;
        const oy = (originR + 0.5) * this.cellPx;
        const rainbowCols = ['#ff2442', '#ffd400', '#00e064', '#00aeff', '#ff2ba6', '#a33bff'];
        this.boardShakeAmt = Math.max(this.boardShakeAmt, 12);
        this.flashAlpha = 0.52;
        this.flashColor = '#fef08a';
        this.shockwaves.push({ x: ox, y: oy, maxR: this.cellPx * 4.2, color: '#ffd400', life: 0, maxLife: 0.5 });
        this.shockwaves.push({ x: ox, y: oy, maxR: this.cellPx * 2.6, color: '#ff2ba6', life: 0, maxLife: 0.36 });
        this.clashVfx.spawnBlast(ox, oy, this.cellPx * 1.9, '#ffd400', 'elixir');
        this.spawnBurst(ox, oy, '#ffd400', 22, true);
        let bi = 0;
        for (let r = 0; r < GRID; r++) {
          for (let c = 0; c < GRID; c++) {
            const p = this.board[r][c];
            if (p && !p.isCrown && p.type === targetType) {
              const key = `${r},${c}`;
              toClear.add(key);
              const tx = (c + 0.5) * this.cellPx;
              const ty = (r + 0.5) * this.cellPx;
              const bc = rainbowCols[bi % rainbowCols.length];
              customTimings.set(key, 0.24 + Math.min(0.56, bi * 0.044));
              bi++;
              this.beams.push({
                x1: ox,
                y1: oy,
                x2: tx,
                y2: ty,
                color: bc,
                life: 0,
                maxLife: 0.78,
                jagged: true,
              });
              this.shockwaves.push({ x: tx, y: ty, maxR: this.cellPx * 1.15, color: bc, life: 0, maxLife: 0.56 });
            }
          }
        }
        // Rainbow + Propeller bonus: also launches 2 homing propellers!
        if (other.power === 'propeller') {
          const reserved = new Set<string>([`${r1},${c1}`, `${r2},${c2}`]);
          this.launchPropellerFrom(originR, originC, targetType, 'none', reserved, false);
          this.launchPropellerFrom(originR, originC, targetType, 'none', reserved, false);
        }
        this.triggerBanner('SUGAR CRUSH!', '#fff799', '#ff2ba6');
        this.audio.rainbowZap();
        this.audio.playVoice('sugar_crush', 0.04);
      } else if (isPropellerSwap) {
        // Magic Propeller solo swap OR Propeller + Propeller (x3!) OR Propeller + Rocket/Bomb carrier!
        const propR = a.power === 'propeller' ? r2 : r1;
        const propC = a.power === 'propeller' ? c2 : c1;
        const propPiece = a.power === 'propeller' ? a : b;
        const partner = a.power === 'propeller' ? b : a;
        const reserved = new Set<string>([`${r1},${c1}`, `${r2},${c2}`]);

        // Clear propeller + orthogonal neighbors in '+' pattern!
        toClear.add(`${propR},${propC}`);
        for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
          const nr = propR + dr;
          const nc = propC + dc;
          if (nr >= 0 && nr < GRID && nc >= 0 && nc < GRID && this.mask[nr][nc]) {
            toClear.add(`${nr},${nc}`);
          }
        }

        if (partner.power === 'propeller') {
          // Double Propeller = 3 homing Magic Propellers!
          toClear.add(`${r1},${c1}`);
          toClear.add(`${r2},${c2}`);
          this.board[r1][c1]!.power = 'none';
          this.board[r2][c2]!.power = 'none';
          this.launchPropellerFrom(propR, propC, propPiece.type, 'none', reserved, true);
          this.launchPropellerFrom(propR, propC, propPiece.type, 'none', reserved, false);
          this.launchPropellerFrom(propR, propC, propPiece.type, 'none', reserved, false);
          this.triggerBanner('TRIPLE PROPELLER!', '#fff7aa', '#00aeff');
        } else if (partner.power === 'row' || partner.power === 'col' || partner.power === 'bomb') {
          // Propeller carries Rocket or Bomb straight onto the top priority goal!
          const carry = partner.power;
          toClear.add(`${r1},${c1}`);
          toClear.add(`${r2},${c2}`);
          this.board[r1][c1]!.power = 'none';
          this.board[r2][c2]!.power = 'none';
          this.launchPropellerFrom(propR, propC, propPiece.type, carry, reserved, true);
          this.triggerBanner('SUPER PROPELLER!', '#fff7aa', '#ff9100');
        } else {
          // Single Propeller swapped with any unlocked piece (plus any match created by partner!)
          const bonusGroups = this.findMatchGroups();
          for (const g of bonusGroups) {
            for (const cell of g.cells) toClear.add(`${cell.r},${cell.c}`);
          }
          propPiece.power = 'none';
          this.launchPropellerFrom(propR, propC, propPiece.type, 'none', reserved, true);
          this.triggerBanner('MAGIC PROPELLER!', '#fff7aa', '#00c4ff');
        }
      } else {
        // Double power-up mega combo (Rocket/Bomb)!
        toClear.add(`${r1},${c1}`);
        toClear.add(`${r2},${c2}`);
        customTimings.set(`${r1},${c1}`, 0.08);
        customTimings.set(`${r2},${c2}`, 0.08);
        const cx = (c2 + 0.5) * this.cellPx;
        const cy = (r2 + 0.5) * this.cellPx;
        const rad = a.power === 'bomb' && b.power === 'bomb' ? 2 : 1;
        this.boardShakeAmt = Math.max(this.boardShakeAmt, rad === 2 ? 13 : 10);
        this.flashAlpha = 0.46;
        this.flashColor = '#fde047';
        if (a.power === 'bomb' || b.power === 'bomb') {
          this.shockwaves.push({ x: cx, y: cy, maxR: this.cellPx * (rad + 2.0), color: '#ff6d00', life: 0, maxLife: 0.72 });
          this.shockwaves.push({ x: cx, y: cy, maxR: this.cellPx * (rad + 1.1), color: '#ffd400', life: 0, maxLife: 0.52 });
          this.clashVfx.spawnBlast(cx, cy, this.cellPx * (rad + 0.9), '#ff7b00', 'fire');
          this.spawnBurst(cx, cy, '#ffd400', 26, true);
          for (let dr = -rad; dr <= rad; dr++) {
            for (let dc = -rad; dc <= rad; dc++) {
              const rr = r2 + dr;
              const cc = c2 + dc;
              if (rr >= 0 && rr < GRID && cc >= 0 && cc < GRID && this.mask[rr][cc]) {
                const key = `${rr},${cc}`;
                toClear.add(key);
                const dist = Math.hypot(dr, dc);
                customTimings.set(key, 0.12 + dist * 0.072);
              }
            }
          }
          this.audio.bombBlast();
        }
        if (a.power === 'row' || a.power === 'col' || b.power === 'row' || b.power === 'col') {
          this.rockets.push({ cx, cy, dir: 'h', color: '#ffd400', life: 0, maxLife: 0.72 });
          this.rockets.push({ cx, cy, dir: 'v', color: '#00e5ff', life: 0, maxLife: 0.72 });
          for (let i = 0; i < GRID; i++) {
            if (this.mask[r2][i]) {
              const k = `${r2},${i}`;
              toClear.add(k);
              const tHit = 0.1 + Math.abs(i - c2) * 0.062;
              customTimings.set(k, Math.min(customTimings.get(k) ?? 99, tHit));
            }
            if (this.mask[i][c2]) {
              const k = `${i},${c2}`;
              toClear.add(k);
              const tHit = 0.1 + Math.abs(i - r2) * 0.062;
              customTimings.set(k, Math.min(customTimings.get(k) ?? 99, tHit));
            }
          }
          this.audio.rocketBlast();
        }
        this.triggerBanner('MEGA BLAST!', '#fff799', '#ff5722');
        this.audio.playVoice('mega_blast', 0.04);
      }

      this.sdk.vibrate?.('heavy');
      this.clearCellsAndCascade(toClear, null, customTimings.size > 0 ? customTimings : undefined);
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

  private findMatchGroups(): { cells: { r: number; c: number }[]; dir: 'h' | 'v' | 'sq'; type: number }[] {
    const groups: { cells: { r: number; c: number }[]; dir: 'h' | 'v' | 'sq'; type: number }[] = [];

    // Horizontal runs
    for (let r = 0; r < GRID; r++) {
      let c = 0;
      while (c < GRID) {
        const p = this.board[r][c];
        if (!p || p.isCrown || p.power === 'rainbow') {
          c++;
          continue;
        }
        let end = c + 1;
        while (
          end < GRID &&
          this.board[r][end] &&
          !this.board[r][end]!.isCrown &&
          this.board[r][end]!.type === p.type &&
          this.board[r][end]!.power !== 'rainbow'
        ) {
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
        if (!p || p.isCrown || p.power === 'rainbow') {
          r++;
          continue;
        }
        let end = r + 1;
        while (
          end < GRID &&
          this.board[end][c] &&
          !this.board[end][c]!.isCrown &&
          this.board[end][c]!.type === p.type &&
          this.board[end][c]!.power !== 'rainbow'
        ) {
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

    // 2x2 Square Matches -> Homing Magic Propeller!
    for (let r = 0; r < GRID - 1; r++) {
      for (let c = 0; c < GRID - 1; c++) {
        const p0 = this.board[r][c];
        const p1 = this.board[r][c + 1];
        const p2 = this.board[r + 1][c];
        const p3 = this.board[r + 1][c + 1];
        if (
          p0 &&
          p1 &&
          p2 &&
          p3 &&
          !p0.isCrown &&
          !p1.isCrown &&
          !p2.isCrown &&
          !p3.isCrown &&
          p0.power !== 'rainbow' &&
          p1.power !== 'rainbow' &&
          p2.power !== 'rainbow' &&
          p3.power !== 'rainbow' &&
          p1.type === p0.type &&
          p2.type === p0.type &&
          p3.type === p0.type
        ) {
          groups.push({
            cells: [
              { r, c },
              { r, c: c + 1 },
              { r: r + 1, c },
              { r: r + 1, c: c + 1 },
            ],
            dir: 'sq',
            type: p0.type,
          });
        }
      }
    }

    return groups;
  }

  private processMatches(
    groups: { cells: { r: number; c: number }[]; dir: 'h' | 'v' | 'sq'; type: number }[],
    pivot: { r: number; c: number } | null,
  ): void {
    this.combo += 1;
    const toClear = new Set<string>();
    const lineHitCount = new Map<string, number>();
    let spawnPower: { r: number; c: number; type: number; power: PowerUpType } | null = null;
    const mainType = groups[0]?.type ?? 0;

    for (const g of groups) {
      for (const cell of g.cells) {
        const key = `${cell.r},${cell.c}`;
        toClear.add(key);
        if (g.dir === 'h' || g.dir === 'v') {
          lineHitCount.set(key, (lineHitCount.get(key) ?? 0) + 1);
        }
      }
      if (g.dir !== 'sq' && g.cells.length >= 5) {
        const pos = g.cells[Math.floor(g.cells.length / 2)];
        if (!this.locks[pos.r]?.[pos.c]) {
          spawnPower = { r: pos.r, c: pos.c, type: g.type, power: 'rainbow' };
        }
      } else if (g.dir !== 'sq' && g.cells.length === 4 && (!spawnPower || spawnPower.power !== 'rainbow')) {
        const cand =
          pivot && g.cells.some((x) => x.r === pivot.r && x.c === pivot.c) ? pivot : g.cells[1];
        if (!this.locks[cand.r]?.[cand.c]) {
          spawnPower = {
            r: cand.r,
            c: cand.c,
            type: g.type,
            power: g.dir === 'h' ? 'col' : 'row',
          };
        }
      } else if (g.dir === 'sq' && !spawnPower) {
        const cand =
          pivot && g.cells.some((x) => x.r === pivot.r && x.c === pivot.c) ? pivot : g.cells[3];
        if (!this.locks[cand.r]?.[cand.c]) {
          spawnPower = {
            r: cand.r,
            c: cand.c,
            type: g.type,
            power: 'propeller',
          };
        }
      }
    }

    // True L/T horizontal + vertical intersection -> Wrapped Bomb!
    if (!spawnPower || (spawnPower.power !== 'rainbow' && spawnPower.power !== 'bomb')) {
      for (const [key, count] of lineHitCount.entries()) {
        if (count >= 2) {
          const [rs, cs] = key.split(',').map(Number);
          const p = this.board[rs][cs];
          if (p && !this.locks[rs]?.[cs]) {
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
            : spawnPower.power === 'propeller'
              ? 'PROPELLER!'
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
    customTimings?: Map<string, number>,
  ): void {
    this.waveDamagedCrates.clear();
    this.crateVoicePlayedInWave = false;

    // Wave-Synchronized Candy Crush Destruction!
    // Keeps every target piece LIVE on the board until the EXACT millisecond its signature strike
    // (Frog Tongue / Fox Dash / Rocket / Bomb Shockwave / Magic Propeller / Rainbow Lightning) hits that cell!
    const hitTimes = new Map<string, number>();
    const originKeys = new Set<string>();
    const queue: string[] = [];
    for (const key of initialClear) {
      hitTimes.set(key, customTimings?.get(key) ?? 0);
      queue.push(key);
    }

    const expanded = new Set<string>();
    let triggeredSignature = Boolean(customTimings && customTimings.size > 0);
    const activeTheme = getCrushTheme(this.save.theme);
    const reservedPropTargets = new Set<string>();
    let propellerSpoke = false;

    while (queue.length > 0) {
      const key = queue.shift()!;
      if (expanded.has(key)) continue;
      expanded.add(key);
      const [r, c] = key.split(',').map(Number);
      const p = this.board[r]?.[c];
      if (!p || p.power === 'none' || this.locks[r]?.[c]) continue;

      this.sdk.vibrate?.('heavy');
      const ox = (c + 0.5) * this.cellPx;
      const oy = (r + 0.5) * this.cellPx;
      const pSpec = activeTheme.pieces[Math.max(0, p.type) % activeTheme.pieces.length];
      const baseT = hitTimes.get(key) ?? 0;

      if (p.power === 'propeller') {
        // Homing Magic Propeller: pops '+' orthogonal neighbors AND flies to highest-priority goal!
        triggeredSignature = true;
        originKeys.add(key);
        for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
          const rr = r + dr;
          const cc = c + dc;
          if (rr >= 0 && rr < GRID && cc >= 0 && cc < GRID && this.mask[rr][cc]) {
            const nk = `${rr},${cc}`;
            if (!hitTimes.has(nk)) {
              hitTimes.set(nk, baseT + 0.04);
              queue.push(nk);
            }
          }
        }
        reservedPropTargets.add(key);
        this.launchPropellerFrom(r, c, p.type, 'none', reservedPropTargets, !propellerSpoke);
        propellerSpoke = true;
        this.triggerBanner('MAGIC PROPELLER!', '#fff7aa', '#00c4ff');
        continue;
      }

      const strikeStart = baseT + 0.34; // Matches sigFx Act 1 anticipation wind-up (0.34s)!
      originKeys.add(key);
      // Keep the activating hero piece visible until its Act 1 wind-up triggers the blast!
      hitTimes.set(key, Math.max(baseT, strikeStart));

      if (p.power === 'row') {
        triggeredSignature = true;
        const targets: { x: number; y: number; color: string }[] = [];
        for (let k = 0; k < GRID; k++) {
          if (!this.mask[r][k]) continue;
          const nk = `${r},${k}`;
          const tp = this.board[r][k];
          targets.push({
            x: (k + 0.5) * this.cellPx,
            y: (r + 0.5) * this.cellPx,
            color: tp && !tp.isCrown ? activeTheme.pieces[tp.type % activeTheme.pieces.length].color : pSpec.color,
          });
          const cellHit = strikeStart + Math.abs(k - c) * 0.064;
          if (!hitTimes.has(nk)) {
            hitTimes.set(nk, cellHit);
            queue.push(nk);
          } else if (nk !== key) {
            hitTimes.set(nk, Math.min(hitTimes.get(nk)!, cellHit));
          }
        }
        const sig = this.sigFx.spawn(this.save.theme, p.type, ox, oy, pSpec.color, pSpec.accent, targets, 'h');
        this.audio.playSignature(sig.soundKind, sig.voiceKey);
        this.triggerBanner(sig.label, '#fff7aa', pSpec.color);
        this.boardShakeAmt = Math.max(this.boardShakeAmt, 7.5);
        this.flashAlpha = Math.max(this.flashAlpha, 0.18);
        this.flashColor = pSpec.accent;
      } else if (p.power === 'col') {
        triggeredSignature = true;
        const targets: { x: number; y: number; color: string }[] = [];
        for (let k = 0; k < GRID; k++) {
          if (!this.mask[k][c]) continue;
          const nk = `${k},${c}`;
          const tp = this.board[k][c];
          targets.push({
            x: (c + 0.5) * this.cellPx,
            y: (k + 0.5) * this.cellPx,
            color: tp && !tp.isCrown ? activeTheme.pieces[tp.type % activeTheme.pieces.length].color : pSpec.color,
          });
          const cellHit = strikeStart + Math.abs(k - r) * 0.064;
          if (!hitTimes.has(nk)) {
            hitTimes.set(nk, cellHit);
            queue.push(nk);
          } else if (nk !== key) {
            hitTimes.set(nk, Math.min(hitTimes.get(nk)!, cellHit));
          }
        }
        const sig = this.sigFx.spawn(this.save.theme, p.type, ox, oy, pSpec.color, pSpec.accent, targets, 'v');
        this.audio.playSignature(sig.soundKind, sig.voiceKey);
        this.triggerBanner(sig.label, '#fff7aa', pSpec.color);
        this.boardShakeAmt = Math.max(this.boardShakeAmt, 7.5);
        this.flashAlpha = Math.max(this.flashAlpha, 0.18);
        this.flashColor = pSpec.accent;
      } else if (p.power === 'bomb') {
        triggeredSignature = true;
        const targets: { x: number; y: number; color: string }[] = [];
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            const rr = r + dr;
            const cc = c + dc;
            if (rr >= 0 && rr < GRID && cc >= 0 && cc < GRID && this.mask[rr][cc]) {
              const nk = `${rr},${cc}`;
              const tp = this.board[rr][cc];
              targets.push({
                x: (cc + 0.5) * this.cellPx,
                y: (rr + 0.5) * this.cellPx,
                color: tp && !tp.isCrown ? activeTheme.pieces[tp.type % activeTheme.pieces.length].color : pSpec.color,
              });
              const cellHit = strikeStart + Math.hypot(dr, dc) * 0.072;
              if (!hitTimes.has(nk)) {
                hitTimes.set(nk, cellHit);
                queue.push(nk);
              } else if (nk !== key) {
                hitTimes.set(nk, Math.min(hitTimes.get(nk)!, cellHit));
              }
            }
          }
        }
        const sig = this.sigFx.spawn(this.save.theme, p.type, ox, oy, pSpec.color, pSpec.accent, targets, 'area');
        this.audio.playSignature(sig.soundKind, sig.voiceKey);
        this.audio.bombBlast();
        this.triggerBanner(sig.label, '#fff7aa', pSpec.color);
        this.boardShakeAmt = Math.max(this.boardShakeAmt, 9.5);
        this.flashAlpha = Math.max(this.flashAlpha, 0.24);
        this.flashColor = '#fde047';
        this.shockwaves.push({ x: ox, y: oy, maxR: this.cellPx * 2.5, color: pSpec.color, life: 0, maxLife: 0.68 });
      }
    }

    const targets: PendingStrikeTarget[] = [];
    const targetKeys = new Set<string>();
    let maxHit = 0;
    for (const [key, hitTime] of hitTimes.entries()) {
      const [r, c] = key.split(',').map(Number);
      // Include BOTH cells with pieces AND cells with Wooden Crates (so Rockets/Bombs/Hammer smash crates directly!)
      if (!this.board[r]?.[c] && !(this.crates[r]?.[c] > 0)) continue;
      targets.push({ r, c, hitTime, popped: false, isPowerOrigin: originKeys.has(key) });
      targetKeys.add(key);
      if (hitTime > maxHit) maxHit = hitTime;
    }

    if (targets.length === 0) {
      this.applyGravityAndRefill();
      return;
    }

    this.activeWave = {
      elapsed: 0,
      gravityAt: maxHit + (triggeredSignature ? 0.36 : 0.24),
      triggeredSignature,
      targets,
      targetKeys,
      spawnPower,
      sumX: 0,
      sumY: 0,
      clearedCount: 0,
      scoreAwarded: false,
    };

    // Pop any immediate t=0 targets right on this frame so normal 3-matches respond with 0ms latency!
    this.advanceActiveWave(0);
  }

  private spawnWoodSplinters(x: number, y: number, destroyed: boolean): void {
    const cnt = destroyed ? 13 : 7;
    for (let i = 0; i < cnt; i++) {
      const a = (Math.PI * 2 * i) / cnt + Math.random() * 0.45;
      const spd = (destroyed ? 110 : 75) + Math.random() * 145;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 65,
        r: 4.5 + Math.random() * 4.5,
        color: i % 3 === 0 ? '#fde68a' : i % 2 === 0 ? '#d97706' : '#78350f',
        life: 0,
        maxLife: 0.52 + Math.random() * 0.2,
        isShard: true,
        rot: Math.random() * Math.PI * 2,
      });
    }
  }

  private hitCrateAt(r: number, c: number, direct: boolean, playVoiceIfClear = true): boolean {
    if (!(this.crates[r]?.[c] > 0)) return false;
    const key = `${r},${c}`;
    if (!direct) {
      if (this.waveDamagedCrates.has(key)) return false;
      this.waveDamagedCrates.add(key);
    }
    this.crates[r][c] -= 1;
    const destroyed = this.crates[r][c] <= 0;
    const cx = (c + 0.5) * this.cellPx;
    const cy = (r + 0.5) * this.cellPx;
    this.audio.woodCrack(destroyed);
    this.spawnWoodSplinters(cx, cy, destroyed);
    this.clashVfx.spawnHit(cx, cy, destroyed ? '#f59e0b' : '#b45309', destroyed ? 1.25 : 0.9);
    if (destroyed) {
      this.shockwaves.push({ x: cx, y: cy, maxR: this.cellPx * 1.15, color: '#fde047', life: 0, maxLife: 0.3 });
      this.score += 120;
      for (const g of this.goals) {
        if (g.kind === 'crate') g.current = Math.min(g.target, g.current + 1);
      }
      this.texts.push({ x: cx, y: cy, text: '+120', color: '#fde68a', life: 0, maxLife: 0.75 });
      if (playVoiceIfClear && !this.crateVoicePlayedInWave && !this.activeWave?.triggeredSignature) {
        this.crateVoicePlayedInWave = true;
        this.audio.playVoice('crate_smash', 0.03);
      }
    }
    return true;
  }

  private unlockCellAt(r: number, c: number): boolean {
    if (!this.locks[r]?.[c]) return false;
    this.locks[r][c] = false;
    const cx = (c + 0.5) * this.cellPx;
    const cy = (r + 0.5) * this.cellPx;
    this.audio.lockSnap();
    this.spawnBurst(cx, cy, '#fde047', 12, true);
    this.shockwaves.push({ x: cx, y: cy, maxR: this.cellPx * 1.25, color: '#facc15', life: 0, maxLife: 0.34 });
    this.score += 100;
    for (const g of this.goals) {
      if (g.kind === 'lock') g.current = Math.min(g.target, g.current + 1);
    }
    if (this.jelly[r][c] > 0) {
      this.jelly[r][c] -= 1;
      this.audio.iceCrack();
      this.spawnIceShards(cx, cy);
      for (const g of this.goals) {
        if (g.kind === 'jelly') g.current = Math.min(g.target, g.current + 1);
      }
    }
    this.texts.push({ x: cx, y: cy - 6, text: 'UNLOCKED!', color: '#fef08a', life: 0, maxLife: 0.85 });
    return true;
  }

  private pickBestPropellerTarget(exclude: Set<string>): { r: number; c: number } | null {
    const scored: { r: number; c: number; prio: number }[] = [];
    const needCollect = new Set<number>();
    for (const g of this.goals) {
      if (g.kind === 'collect' && g.current < g.target && g.typeId !== undefined) {
        needCollect.add(g.typeId);
      }
    }

    for (let r = 0; r < GRID; r++) {
      for (let c = 0; c < GRID; c++) {
        if (!this.mask[r]?.[c]) continue;
        const key = `${r},${c}`;
        if (exclude.has(key)) continue;
        const p = this.board[r][c];
        if (p?.isCrown) continue; // Never destroy an indestructible crown!

        let prio = 0;
        // Priority 1: Directly clear the cell right underneath a Golden Crown!
        if (r > 0 && this.board[r - 1][c]?.isCrown) {
          prio = 1000 + r * 10;
        } else if (this.crates[r][c] > 0) {
          prio = 860 + (this.crates[r][c] === 1 ? 25 : 0);
        } else if (this.locks[r][c]) {
          prio = 820;
        } else if (this.jelly[r][c] > 0) {
          prio = 700 + this.jelly[r][c] * 40;
        } else if (p && needCollect.has(p.type)) {
          prio = 520;
        } else if (p) {
          prio = 100;
        }
        if (prio > 0) {
          scored.push({ r, c, prio: prio + Math.random() * 18 });
        }
      }
    }
    if (scored.length === 0) return null;
    scored.sort((a, b) => b.prio - a.prio);
    return { r: scored[0].r, c: scored[0].c };
  }

  private launchPropellerFrom(
    originR: number,
    originC: number,
    typeId: number,
    carryPower: 'none' | 'row' | 'col' | 'bomb',
    reserved: Set<string>,
    playVoice: boolean,
  ): void {
    const target = this.pickBestPropellerTarget(reserved);
    if (!target) return;
    reserved.add(`${target.r},${target.c}`);

    const theme = getCrushTheme(this.save.theme);
    const spec = theme.pieces[Math.max(0, typeId) % theme.pieces.length];
    const sx = (originC + 0.5) * this.cellPx;
    const sy = (originR + 0.5) * this.cellPx;
    const tx = (target.c + 0.5) * this.cellPx;
    const ty = (target.r + 0.5) * this.cellPx;
    const midX = (sx + tx) * 0.5 + (target.c >= originC ? -this.cellPx * 1.4 : this.cellPx * 1.4);
    const midY = Math.min(sy, ty) - this.cellPx * 1.5;

    this.propellerFlights.push({
      sx,
      sy,
      cx: midX,
      cy: midY,
      tx,
      ty,
      targetR: target.r,
      targetC: target.c,
      carryPower,
      color: spec.color,
      accent: spec.accent,
      elapsed: 0,
      duration: 0.80,
    });
    this.audio.propellerFly();
    if (playVoice) this.audio.playVoice('propeller', 0.02);
  }

  private resolvePropellerHit(f: PropellerFlight): void {
    const { targetR: r, targetC: c, carryPower } = f;
    const tx = (c + 0.5) * this.cellPx;
    const ty = (r + 0.5) * this.cellPx;
    this.boardShakeAmt = Math.max(this.boardShakeAmt, carryPower !== 'none' ? 9 : 5.5);
    this.shockwaves.push({ x: tx, y: ty, maxR: this.cellPx * (carryPower !== 'none' ? 2.1 : 1.35), color: '#fde047', life: 0, maxLife: 0.56 });
    this.clashVfx.spawnBlast(tx, ty, this.cellPx * 1.1, f.color, carryPower === 'bomb' ? 'fire' : 'elixir');
    this.spawnBurst(tx, ty, f.color, 14, true);

    const toHit = new Set<string>([`${r},${c}`]);
    if (carryPower === 'row') {
      this.rockets.push({ cx: tx, cy: ty, dir: 'h', color: '#ffd400', life: 0, maxLife: 0.68 });
      this.audio.rocketBlast();
      for (let k = 0; k < GRID; k++) if (this.mask[r][k]) toHit.add(`${r},${k}`);
    } else if (carryPower === 'col') {
      this.rockets.push({ cx: tx, cy: ty, dir: 'v', color: '#00e5ff', life: 0, maxLife: 0.68 });
      this.audio.rocketBlast();
      for (let k = 0; k < GRID; k++) if (this.mask[k][c]) toHit.add(`${k},${c}`);
    } else if (carryPower === 'bomb') {
      this.audio.bombBlast();
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const rr = r + dr;
          const cc = c + dc;
          if (rr >= 0 && rr < GRID && cc >= 0 && cc < GRID && this.mask[rr][cc]) {
            toHit.add(`${rr},${cc}`);
          }
        }
      }
    } else {
      this.audio.match(Math.max(2, this.combo + 1), 0);
    }

    for (const key of toHit) {
      const [hr, hc] = key.split(',').map(Number);
      if (this.crates[hr]?.[hc] > 0) {
        this.hitCrateAt(hr, hc, true, false);
        continue;
      }
      if (this.locks[hr]?.[hc]) {
        this.unlockCellAt(hr, hc);
        continue;
      }
      const tp = this.board[hr]?.[hc];
      if (!tp || tp.isCrown) continue;
      const hx = (hc + 0.5) * this.cellPx;
      const hy = (hr + 0.5) * this.cellPx;
      const theme = getCrushTheme(this.save.theme);
      const spec = theme.pieces[tp.type % theme.pieces.length];
      this.poppingPieces.push({
        x: hx,
        y: hy,
        type: tp.type,
        power: tp.power,
        color: spec.color,
        phase: tp.phase,
        life: 0,
        maxLife: 0.38,
      });
      for (const g of this.goals) {
        if (g.kind === 'collect' && g.typeId === tp.type) {
          g.current = Math.min(g.target, g.current + 1);
        }
      }
      if (this.jelly[hr][hc] > 0) {
        this.jelly[hr][hc] -= 1;
        this.audio.iceCrack();
        this.spawnIceShards(hx, hy);
        for (const g of this.goals) {
          if (g.kind === 'jelly') g.current = Math.min(g.target, g.current + 1);
        }
      }
      this.score += 60;
      this.board[hr][hc] = null;
    }
    this.syncHud();
  }

  private popSingleCell(r: number, c: number, wave: ActiveStrikeWave): void {
    // 1. Direct power-up / hammer hit on a Wooden Crate!
    if (this.crates[r]?.[c] > 0) {
      this.hitCrateAt(r, c, true, true);
      wave.clearedCount++;
      wave.sumX += (c + 0.5) * this.cellPx;
      wave.sumY += (r + 0.5) * this.cellPx;
      return;
    }

    // 2. Locked piece: snap the golden cage open and free the critter underneath!
    if (this.locks[r]?.[c]) {
      this.unlockCellAt(r, c);
      wave.clearedCount++;
      wave.sumX += (c + 0.5) * this.cellPx;
      wave.sumY += (r + 0.5) * this.cellPx;
      return;
    }

    const p = this.board[r]?.[c];
    if (!p || p.isCrown) return; // Crowns are indestructible!

    const theme = getCrushTheme(this.save.theme);
    const cx = (c + 0.5) * this.cellPx;
    const cy = (r + 0.5) * this.cellPx;
    const spec = theme.pieces[Math.max(0, p.type) % theme.pieces.length];

    wave.clearedCount++;
    wave.sumX += cx;
    wave.sumY += cy;

    // Simultaneous Candy-Crush bloat-pop, shockwave & burst right as the animation strikes!
    this.poppingPieces.push({
      x: cx,
      y: cy,
      type: p.type,
      power: p.power,
      color: spec.color,
      phase: p.phase,
      life: 0,
      maxLife: 0.38,
    });
    this.shockwaves.push({
      x: cx,
      y: cy,
      maxR: this.cellPx * (wave.triggeredSignature ? 0.72 : 0.84),
      color: spec.color,
      life: 0,
      maxLife: 0.40,
    });
    this.spawnBurst(cx, cy, spec.color, wave.triggeredSignature ? 7 : 10, this.combo >= 2 || wave.targets.length >= 4);
    if (!wave.triggeredSignature && (this.combo >= 2 || wave.targets.length >= 4)) {
      this.clashVfx.spawnBlast(cx, cy, this.cellPx * 0.82, spec.color, this.combo >= 3 ? 'elixir' : 'fire');
    } else {
      this.clashVfx.spawnHit(cx, cy, spec.color, wave.triggeredSignature ? 0.9 : 1.05);
    }

    for (const g of this.goals) {
      if (g.kind === 'collect' && g.typeId === p.type) {
        g.current = Math.min(g.target, g.current + 1);
      }
    }
    if (this.jelly[r][c] > 0) {
      this.jelly[r][c] -= 1;
      this.audio.iceCrack();
      this.spawnIceShards(cx, cy);
      for (const g of this.goals) {
        if (g.kind === 'jelly') g.current = Math.min(g.target, g.current + 1);
      }
    }

    // Orthogonal match adjacent splash hits Wooden Crates!
    for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < GRID && nc >= 0 && nc < GRID && this.crates[nr][nc] > 0) {
        this.hitCrateAt(nr, nc, false, true);
      }
    }

    this.board[r][c] = null;
  }

  private advanceActiveWave(dt: number): void {
    const wave = this.activeWave;
    if (!wave) return;
    wave.elapsed += dt;

    let poppedNow = 0;
    for (const tar of wave.targets) {
      if (!tar.popped && wave.elapsed >= tar.hitTime) {
        tar.popped = true;
        this.popSingleCell(tar.r, tar.c, wave);
        poppedNow++;
      }
    }
    if (poppedNow > 0) {
      this.syncHud();
    }

    const allPopped = wave.targets.every((t) => t.popped);
    if (allPopped && !wave.scoreAwarded) {
      wave.scoreAwarded = true;
      if (wave.spawnPower) {
        const sp = this.makePiece(wave.spawnPower.type, wave.spawnPower.power, 0);
        sp.scale = 1.5;
        sp.squashT = 1.0;
        this.board[wave.spawnPower.r][wave.spawnPower.c] = sp;
        this.shockwaves.push({
          x: (wave.spawnPower.c + 0.5) * this.cellPx,
          y: (wave.spawnPower.r + 0.5) * this.cellPx,
          maxR: this.cellPx * 1.75,
          color: '#ffd400',
          life: 0,
          maxLife: 0.38,
        });
      }

      const gained = wave.clearedCount * 30 * Math.max(1, this.combo);
      this.score += gained;
      if (wave.clearedCount > 0) {
        const avgX = wave.sumX / wave.clearedCount;
        const avgY = wave.sumY / wave.clearedCount;
        if (this.combo >= 2 || wave.clearedCount >= 4) {
          this.boardShakeAmt = Math.max(this.boardShakeAmt, this.combo >= 3 ? 6.2 : 3.2);
          this.shockwaves.push({
            x: avgX,
            y: avgY,
            maxR: this.cellPx * (1.4 + Math.min(1.5, this.combo * 0.3)),
            color: this.combo >= 3 ? '#ff2ba6' : '#ffd400',
            life: 0,
            maxLife: 0.4,
          });
        }
        if (!wave.triggeredSignature) {
          if (this.combo >= 4) {
            this.triggerBanner('DIVINE!', '#fff799', '#a33bff');
            this.audio.comboStinger(4, 'divine');
          } else if (this.combo === 3) {
            this.triggerBanner('DELICIOUS!', '#fff799', '#ff2ba6');
            this.audio.comboStinger(3, 'delicious');
          } else if (this.combo === 2 || wave.clearedCount >= 5) {
            const isTasty = wave.clearedCount >= 5;
            this.triggerBanner(isTasty ? 'TASTY!' : 'SWEET!', '#fff799', '#ff9500');
            this.audio.comboStinger(2, isTasty ? 'tasty' : 'sweet');
          }
        }
        const callout = wave.clearedCount >= 4 || this.combo >= 2 ? `+${gained}!` : `+${gained}`;
        const col = this.combo >= 2 || wave.clearedCount >= 4 ? '#fde047' : '#ffffff';
        this.texts.push({ x: avgX, y: avgY, text: callout, color: col, life: 0, maxLife: 1.25 });
      }
      this.syncHud();
    }

    if (allPopped && wave.elapsed >= wave.gravityAt) {
      this.activeWave = null;
      if (this.propellerFlights.length === 0) {
        this.applyGravityAndRefill();
      }
    }
  }

  private getBottomActiveRow(c: number): number {
    for (let r = GRID - 1; r >= 0; r--) {
      if (this.mask[r]?.[c]) return r;
    }
    return -1;
  }

  private collectBottomCrowns(): boolean {
    let collected = false;
    for (let c = 0; c < GRID; c++) {
      const botR = this.getBottomActiveRow(c);
      if (botR < 0) continue;
      const p = this.board[botR][c];
      if (!p || !p.isCrown || p.yOffset < -0.08) continue;

      this.board[botR][c] = null;
      collected = true;
      const cx = (c + 0.5) * this.cellPx;
      const cy = (botR + 0.5) * this.cellPx;
      this.score += 500;
      for (const g of this.goals) {
        if (g.kind === 'crown') g.current = Math.min(g.target, g.current + 1);
      }
      this.shockwaves.push({ x: cx, y: cy, maxR: this.cellPx * 2.2, color: '#fde047', life: 0, maxLife: 0.45 });
      this.spawnBurst(cx, cy, '#ffd400', 22, true);
      this.clashVfx.spawnBlast(cx, cy, this.cellPx * 1.35, '#ffd400', 'elixir');
      this.texts.push({ x: cx, y: cy - 8, text: '👑 +500!', color: '#fef08a', life: 0, maxLife: 1.0 });
      this.triggerBanner('CROWN COLLECTED!', '#fff9c4', '#f59e0b');
      this.audio.crownDrop();
      this.audio.playVoice('crown_drop', 0.03);
      this.sdk.vibrate?.('success');
    }
    if (collected) {
      this.syncHud();
      this.applyGravityAndRefill();
    }
    return collected;
  }

  private applyGravityAndRefill(): void {
    // Shaped-board Candy Crush gravity: Crates & Locked pieces stay pinned in place while
    // unlocked critters & Golden Crowns flow smoothly around them so zero dead holes ever occur!
    for (let c = 0; c < GRID; c++) {
      const activeRows: number[] = [];
      for (let r = GRID - 1; r >= 0; r--) {
        if (this.mask[r][c] && this.crates[r][c] === 0 && !this.locks[r][c]) {
          activeRows.push(r);
        }
      }
      let writeIdx = 0;
      for (let idx = 0; idx < activeRows.length; idx++) {
        const r = activeRows[idx];
        const p = this.board[r][c];
        if (p) {
          const targetR = activeRows[writeIdx];
          if (targetR !== r) {
            p.yOffset -= targetR - r;
            p.yVel = Math.max(p.yVel, 2.2);
            this.board[targetR][c] = p;
            this.board[r][c] = null;
          }
          writeIdx++;
        }
      }
      let spawnIdx = 1;
      for (let idx = writeIdx; idx < activeRows.length; idx++) {
        const targetR = activeRows[idx];
        const t = Math.floor(Math.random() * this.typeCount);
        const np = this.makePiece(t, 'none', -(targetR + 1.15 + spawnIdx * 0.42));
        np.yVel = 2.6;
        this.board[targetR][c] = np;
        spawnIdx++;
      }
    }

    this.syncHud();
    this.resolveTimer = 0.36;
  }

  private findAnyValidMove(): [{ r: number; c: number }, { r: number; c: number }] | null {
    for (let r = 0; r < GRID; r++) {
      for (let c = 0; c < GRID; c++) {
        const p = this.board[r][c];
        if (!p || this.locks[r]?.[c]) continue;
        const dirs = [
          { r: r, c: c + 1 },
          { r: r + 1, c: c },
        ];
        for (const d of dirs) {
          if (d.r >= GRID || d.c >= GRID) continue;
          const q = this.board[d.r][d.c];
          if (!q || this.locks[d.r]?.[d.c]) continue;
          if (
            p.power === 'rainbow' ||
            q.power === 'rainbow' ||
            p.power === 'propeller' ||
            q.power === 'propeller' ||
            (p.power !== 'none' && q.power !== 'none')
          ) {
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
        if (p && !p.isCrown && p.power === 'none' && !this.locks[r]?.[c]) types.push(p.type);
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
          if (p && !p.isCrown && p.power === 'none' && !this.locks[r]?.[c]) {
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
        if (!p || p.isCrown || p.power !== 'none' || this.locks[r]?.[c]) continue;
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
    this.zapArmed = false;
    if (this.freeHammers <= 0) {
      const res = await this.sdk.requestRewarded('critter_crush_hammer');
      if (res === 'dismissed') {
        this.showToast('Hammer cancelled');
        return;
      }
    }
    this.hammerArmed = true;
    this.audio.click();
    this.showToast('Tap any piece, crate, or lock to smash it!');
    this.syncHud();
  }

  private applyHammerAt(r: number, c: number): void {
    const p = this.board[r]?.[c];
    if (p?.isCrown) {
      this.audio.invalid();
      this.showToast('Crowns cannot be smashed — drop them down!');
      return;
    }
    if (!p && !(this.crates[r]?.[c] > 0) && !this.locks[r]?.[c]) return;
    this.clearToast();
    this.hammerArmed = false;
    if (this.freeHammers > 0) this.freeHammers -= 1;
    this.combo = 1;
    const ox = (c + 0.5) * this.cellPx;
    const oy = (r + 0.5) * this.cellPx;
    this.boardShakeAmt = Math.max(this.boardShakeAmt, 5.5);
    this.shockwaves.push({ x: ox, y: oy, maxR: this.cellPx * 1.4, color: '#fde047', life: 0, maxLife: 0.34 });
    this.clashVfx.spawnBlast(ox, oy, this.cellPx * 1.15, '#ff9500', 'fire');
    this.spawnBurst(ox, oy, '#fde047', 12, true);
    this.audio.powerBlast();
    this.clearCellsAndCascade(new Set([`${r},${c}`]), null);
  }

  private async onZapClick(): Promise<void> {
    if (this.modal !== 'none') return;
    if (this.zapArmed) {
      this.zapArmed = false;
      this.syncHud();
      return;
    }
    this.hammerArmed = false;
    if (this.freeZaps <= 0) {
      const res = await this.sdk.requestRewarded('critter_crush_color_zap');
      if (res === 'dismissed') {
        this.showToast('Color Zap cancelled');
        return;
      }
    }
    this.zapArmed = true;
    this.audio.click();
    this.showToast('Tap any piece to zap its whole color!');
    this.syncHud();
  }

  private applyColorZapAt(r: number, c: number): void {
    const p = this.board[r]?.[c];
    if (!p || p.isCrown || p.power === 'rainbow') {
      this.audio.invalid();
      this.showToast('Tap a colored critter piece!');
      return;
    }
    this.clearToast();
    this.zapArmed = false;
    if (this.freeZaps > 0) this.freeZaps -= 1;
    this.combo = 1;

    const targetType = p.type;
    const ox = (c + 0.5) * this.cellPx;
    const oy = (r + 0.5) * this.cellPx;
    const toClear = new Set<string>();
    const customTimings = new Map<string, number>();
    const rainbowCols = ['#ff2442', '#ffd400', '#00e064', '#00aeff', '#ff2ba6', '#a33bff'];

    this.boardShakeAmt = Math.max(this.boardShakeAmt, 10.5);
    this.flashAlpha = 0.42;
    this.flashColor = '#f472b6';
    this.shockwaves.push({ x: ox, y: oy, maxR: this.cellPx * 3.6, color: '#ff2ba6', life: 0, maxLife: 0.48 });
    this.clashVfx.spawnBlast(ox, oy, this.cellPx * 1.6, '#ff2ba6', 'elixir');

    let bi = 0;
    for (let rr = 0; rr < GRID; rr++) {
      for (let cc = 0; cc < GRID; cc++) {
        const tp = this.board[rr][cc];
        if (tp && !tp.isCrown && tp.type === targetType) {
          const key = `${rr},${cc}`;
          toClear.add(key);
          const tx = (cc + 0.5) * this.cellPx;
          const ty = (rr + 0.5) * this.cellPx;
          const bc = rainbowCols[bi % rainbowCols.length];
          customTimings.set(key, 0.22 + Math.min(0.52, bi * 0.042));
          bi++;
          this.beams.push({ x1: ox, y1: oy, x2: tx, y2: ty, color: bc, life: 0, maxLife: 0.78, jagged: true });
          this.shockwaves.push({ x: tx, y: ty, maxR: this.cellPx * 1.1, color: bc, life: 0, maxLife: 0.54 });
        }
      }
    }

    this.triggerBanner('COLOR ZAP!', '#fff7aa', '#ff2ba6');
    this.audio.rainbowZap();
    this.audio.playVoice('color_zap', 0.03);
    this.sdk.vibrate?.('heavy');
    this.syncHud();
    this.clearCellsAndCascade(toClear, null, customTimings);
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

  private triggerBanner(text: string, colorTop: string, colorBot: string): void {
    this.banner = { text, colorTop, colorBot, life: 0, maxLife: 1.52 };
  }

  private spawnIceShards(x: number, y: number): void {
    for (let i = 0; i < 9; i++) {
      const a = (Math.PI * 2 * i) / 9 + Math.random() * 0.4;
      const spd = 70 + Math.random() * 125;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 48,
        r: 4.5 + Math.random() * 4.5,
        color: i % 2 === 0 ? '#e0f7ff' : '#38bdf8',
        life: 0,
        maxLife: 0.72 + Math.random() * 0.25,
        isShard: true,
        rot: Math.random() * Math.PI * 2,
      });
    }
  }

  private spawnBurst(x: number, y: number, color: string, count: number, stars = false): void {
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + Math.random() * 0.45;
      const spd = (stars ? 88 : 65) + Math.random() * (stars ? 155 : 120);
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 42,
        r: (stars ? 5.6 : 3.8) + Math.random() * 4.2,
        color: stars && i % 2 === 0 ? '#ffffff' : i % 4 === 0 ? '#fef08a' : color,
        life: 0,
        maxLife: (stars ? 0.78 : 0.66) + Math.random() * 0.24,
        isStar: stars || i % 2 === 0,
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

    // Smooth, weighty Candy Crush gravity fall with lush elastic jelly squash-and-stretch on landing!
    let anyFalling = false;
    for (let r = 0; r < GRID; r++) {
      for (let c = 0; c < GRID; c++) {
        const p = this.board[r][c];
        if (!p) continue;
        if (p.yOffset < 0) {
          anyFalling = true;
          p.yVel = Math.min(14.5, p.yVel + dt * 26);
          p.yOffset = Math.min(0, p.yOffset + p.yVel * dt);
          if (p.yOffset === 0) {
            p.yVel = 0;
            p.squashT = 1.0;
          }
        } else {
          if (p.squashT > 0) p.squashT = Math.max(0, p.squashT - dt * 2.6);
          if (p.scale > 1) p.scale = Math.max(1, p.scale - dt * 1.9);
        }
      }
    }

    // Advance wave-synchronized destruction (tiles pop AT THE EXACT MILLISECOND the animation hits them!)
    if (this.activeWave) {
      this.advanceActiveWave(dt);
    }

    // Swap animation (silky ~222ms iOS elastic arc so every swap is crystal-clear!)
    if (this.swapAnim) {
      this.swapAnim.progress += dt * 4.5;
      if (this.swapAnim.progress >= 1) {
        const done = this.swapAnim;
        this.swapAnim = null;
        if (!done.reverting) {
          this.finishSwap(done);
        }
      }
    }

    // Advance flying Homing Magic Propellers with twinkling trail!
    if (this.propellerFlights.length > 0) {
      let anyLanded = false;
      for (let i = this.propellerFlights.length - 1; i >= 0; i--) {
        const f = this.propellerFlights[i];
        f.elapsed += dt;
        const u = Math.min(1, f.elapsed / f.duration);
        const inv = 1 - u;
        const px = inv * inv * f.sx + 2 * inv * u * f.cx + u * u * f.tx;
        const py = inv * inv * f.sy + 2 * inv * u * f.cy + u * u * f.ty;
        if (Math.random() < 0.72) {
          this.particles.push({
            x: px + (Math.random() - 0.5) * 6,
            y: py + (Math.random() - 0.5) * 6,
            vx: (Math.random() - 0.5) * 35,
            vy: (Math.random() - 0.5) * 35,
            r: 4 + Math.random() * 2.5,
            color: Math.random() < 0.5 ? '#fef08a' : f.accent,
            life: 0,
            maxLife: 0.28,
            isStar: true,
            rot: Math.random() * Math.PI,
          });
        }
        if (f.elapsed >= f.duration) {
          this.propellerFlights.splice(i, 1);
          this.resolvePropellerHit(f);
          anyLanded = true;
        }
      }
      if (anyLanded && this.propellerFlights.length === 0 && !this.activeWave) {
        this.applyGravityAndRefill();
      }
    }

    // Cascade match resolution (waits cleanly until activeWave, flying Propellers, AND all falling pieces land!)
    if (!this.activeWave && this.propellerFlights.length === 0 && !anyFalling && this.resolveTimer > 0) {
      this.resolveTimer -= dt;
      if (this.resolveTimer <= 0) {
        // First collect any Golden Crowns that reached the bottom exit of their column!
        if (this.collectBottomCrowns()) {
          return;
        }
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
    } else if (!this.activeWave && this.propellerFlights.length === 0 && this.modal === 'none' && !this.swapAnim) {
      if (this.collectBottomCrowns()) return;
      this.idleSec += dt;
      if (this.idleSec > 4.5 && !this.hintPair) {
        this.hintPair = this.findAnyValidMove();
      }
    }

    // Particles, popping destruction pieces, beams, shockwaves, rockets, banner & flash
    if (this.boardShakeAmt > 0) {
      this.boardShakeAmt = Math.max(0, this.boardShakeAmt - dt * 34);
    }
    if (this.flashAlpha > 0) {
      this.flashAlpha = Math.max(0, this.flashAlpha - dt * 2.2);
    }
    if (this.banner) {
      this.banner.life += dt;
      if (this.banner.life >= this.banner.maxLife) this.banner = null;
    }
    for (let i = this.poppingPieces.length - 1; i >= 0; i--) {
      this.poppingPieces[i].life += dt;
      if (this.poppingPieces[i].life >= this.poppingPieces[i].maxLife) this.poppingPieces.splice(i, 1);
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      p.vy += 240 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.rot !== undefined) p.rot += dt * 5.2;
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
      this.texts[i].y -= 24 * dt;
      if (this.texts[i].life >= this.texts[i].maxLife) this.texts.splice(i, 1);
    }
    this.clashVfx.update(dt);
    this.sigFx.update(dt);
  }

  private draw(): void {
    // Animate Home live character showcase (with crisp jewel contact pads so items pop on white OR dark cards!)
    if (this.view === 'home' && this.previewCanvas) {
      const pctx = this.previewCanvas.getContext('2d');
      if (pctx) {
        const homeTheme = getCrushTheme(this.save.theme);
        pctx.save();
        pctx.setTransform(2, 0, 0, 2, 0, 0);
        pctx.clearRect(0, 0, 420, 128);
        for (let i = 0; i < 6; i++) {
          const px = 42 + i * 67;
          const bounce = Math.sin(this.timeSec * 3.2 + i * 0.95) * 4.5;
          // Crisp soft ground contact oval under each floating showcase toy
          pctx.fillStyle = homeTheme.isDark ? 'rgba(0, 0, 0, 0.36)' : 'rgba(15, 38, 66, 0.16)';
          pctx.beginPath();
          pctx.ellipse(px, 104, 22 - bounce * 0.4, 6.5, 0, 0, Math.PI * 2);
          pctx.fill();
          drawCrushPiece(pctx, this.save.theme, i, 'none', px, 64 + bounce, 28, this.timeSec, i * 1.4, 1, false);
        }
        pctx.restore();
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

    // Pre-baked static shaped board + wells + outer crystal rim (1 single GPU drawImage() blit per frame!)
    const cacheKey = `${this.save.theme}|${this.currentLevel}|${this.boardPx}`;
    if (!this.boardCache || this.boardCacheKey !== cacheKey) {
      this.boardCacheKey = cacheKey;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const off = document.createElement('canvas');
      off.width = Math.floor(this.boardPx * dpr);
      off.height = Math.floor(this.boardPx * dpr);
      const bctx = off.getContext('2d');
      if (bctx) {
        bctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        // Pass 1: Chunky 3D extruded tray depth lip + ambient drop shadow under active shaped island
        bctx.fillStyle = 'rgba(6, 14, 30, 0.56)';
        for (let r = 0; r < GRID; r++) {
          for (let c = 0; c < GRID; c++) {
            if (!this.mask[r]?.[c]) continue;
            bctx.beginPath();
            bctx.roundRect(c * cs - 1, r * cs + 4, cs + 2, cs + 4, 14);
            bctx.fill();
          }
        }
        // Pass 2: Seamless deep jewel-glass shaped board body merging active cells
        bctx.fillStyle = theme.boardBg;
        for (let r = 0; r < GRID; r++) {
          for (let c = 0; c < GRID; c++) {
            if (!this.mask[r]?.[c]) continue;
            bctx.beginPath();
            bctx.roundRect(c * cs - 1, r * cs - 1, cs + 2, cs + 2, 13);
            bctx.fill();
          }
        }
        // Pass 2b: Sculpted Royal Outer Rim tracing ONLY the exposed outer edges (fast double stroke, ZERO shadowBlur!)
        bctx.lineCap = 'round';
        bctx.beginPath();
        for (let r = 0; r < GRID; r++) {
          for (let c = 0; c < GRID; c++) {
            if (!this.mask[r]?.[c]) continue;
            const x0 = c * cs;
            const y0 = r * cs;
            const x1 = x0 + cs;
            const y1 = y0 + cs;
            if (!this.mask[r - 1]?.[c]) { bctx.moveTo(x0 + 3, y0); bctx.lineTo(x1 - 3, y0); }
            if (!this.mask[r + 1]?.[c]) { bctx.moveTo(x0 + 3, y1); bctx.lineTo(x1 - 3, y1); }
            if (!this.mask[r]?.[c - 1]) { bctx.moveTo(x0, y0 + 3); bctx.lineTo(x0, y1 - 3); }
            if (!this.mask[r]?.[c + 1]) { bctx.moveTo(x1, y0 + 3); bctx.lineTo(x1, y1 - 3); }
          }
        }
        bctx.strokeStyle = `${theme.boardFrame}99`;
        bctx.lineWidth = 6.5;
        bctx.stroke();
        bctx.strokeStyle = theme.boardFrameLight;
        bctx.lineWidth = 2.6;
        bctx.stroke();

        // Pass 3: Rich Translucent Jewel Alternating Wells (high figure-ground contrast for colorful 3D critters!)
        for (let r = 0; r < GRID; r++) {
          for (let c = 0; c < GRID; c++) {
            if (!this.mask[r]?.[c]) continue;
            const x = c * cs + 2;
            const y = r * cs + 2;
            const s = cs - 4;
            bctx.fillStyle = (r + c) % 2 === 0 ? theme.cellA : theme.cellB;
            bctx.beginPath();
            bctx.roundRect(x, y, s, s, 11);
            bctx.fill();

            bctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
            bctx.beginPath();
            bctx.roundRect(x + 3, y + 2, s - 6, s * 0.22, 6);
            bctx.fill();
          }
        }
      }
      this.boardCache = off;
    }

    if (this.boardCache) {
      ctx.drawImage(this.boardCache, 0, 0, this.boardPx, this.boardPx);
    }

    // Pass 1 (Behind pieces): High-contrast Arctic Ice backplate — pops cleanly on BOTH bright & dark boards!
    for (let r = 0; r < GRID; r++) {
      for (let c = 0; c < GRID; c++) {
        const jLvl = this.jelly[r][c];
        if (!this.mask[r]?.[c] || jLvl <= 0) continue;
        const x = c * cs + 2;
        const y = r * cs + 2;
        const s = cs - 4;
        const jGrad = ctx.createLinearGradient(x, y, x + s, y + s);
        if (jLvl >= 2) {
          jGrad.addColorStop(0, '#ecfeff');
          jGrad.addColorStop(0.45, '#67e8f9');
          jGrad.addColorStop(1, '#0284c7');
        } else {
          jGrad.addColorStop(0, 'rgba(207, 250, 254, 0.88)');
          jGrad.addColorStop(0.5, 'rgba(56, 189, 248, 0.72)');
          jGrad.addColorStop(1, 'rgba(3, 105, 161, 0.80)');
        }
        ctx.fillStyle = jGrad;
        ctx.beginPath();
        ctx.roundRect(x + 1, y + 1, s - 2, s - 2, 10);
        ctx.fill();

        // Dark-sapphire outer contrast border so ice reads sharply even on bright white/pastel canvases!
        ctx.strokeStyle = theme.isDark ? 'rgba(186, 244, 255, 0.92)' : 'rgba(7, 46, 84, 0.85)';
        ctx.lineWidth = jLvl >= 2 ? 2.8 : 2.0;
        ctx.stroke();
      }
    }

    // Idle hint soft golden sun-glow aura (borderless Royal Match style!)
    if (this.hintPair) {
      const pulse = 0.5 + 0.5 * Math.sin(this.timeSec * 6.5);
      ctx.save();
      for (const h of this.hintPair) {
        const hx = (h.c + 0.5) * cs;
        const hy = (h.r + 0.5) * cs;
        const hg = ctx.createRadialGradient(hx, hy, cs * 0.08, hx, hy, cs * (0.48 + pulse * 0.14));
        hg.addColorStop(0, `rgba(255, 245, 160, ${0.42 + pulse * 0.36})`);
        hg.addColorStop(0.6, `rgba(255, 196, 0, ${0.22 + pulse * 0.25})`);
        hg.addColorStop(1, 'rgba(255, 196, 0, 0)');
        ctx.fillStyle = hg;
        ctx.beginPath();
        ctx.arc(hx, hy, cs * (0.48 + pulse * 0.14), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Pieces strictly clipped to active shaped-board mask (falling pieces slide cleanly into Octagon / Heart / Butterfly without floating in empty sky!)
    ctx.save();
    ctx.beginPath();
    for (let r = 0; r < GRID; r++) {
      for (let c = 0; c < GRID; c++) {
        if (!this.mask[r]?.[c]) continue;
        ctx.rect(c * cs - 3, r * cs - 3, cs + 6, cs + 6);
      }
    }
    ctx.clip();

    for (let r = 0; r < GRID; r++) {
      for (let c = 0; c < GRID; c++) {
        const p = this.board[r][c];
        if (!p) continue;
        let cx = (c + 0.5) * cs;
        let cy = (r + 0.5 + p.yOffset) * cs;

        let sx = p.scale;
        let sy = p.scale;
        if (p.squashT > 0) {
          const prog = 1 - p.squashT;
          const wave = Math.sin(prog * Math.PI * 2.2) * (1 - prog) * 0.22;
          sx *= 1 + wave;
          sy *= 1 - wave;
        }
        if (this.swapAnim) {
          const raw = Math.min(1, this.swapAnim.progress);
          const smooth = 1 - Math.pow(1 - raw, 3); // Silky iOS cubic-out spring feel!
          const t = this.swapAnim.reverting ? Math.sin(raw * Math.PI) * 0.5 : smooth;
          const hop = Math.sin(raw * Math.PI) * 0.18;
          if (r === this.swapAnim.r1 && c === this.swapAnim.c1) {
            cx += (this.swapAnim.c2 - this.swapAnim.c1) * cs * t;
            cy += (this.swapAnim.r2 - this.swapAnim.r1) * cs * t;
            sx *= 1 + hop;
            sy *= 1 + hop;
          } else if (r === this.swapAnim.r2 && c === this.swapAnim.c2) {
            cx += (this.swapAnim.c1 - this.swapAnim.c2) * cs * t;
            cy += (this.swapAnim.r1 - this.swapAnim.r2) * cs * t;
            sx *= 1 - hop * 0.35;
            sy *= 1 - hop * 0.35;
          }
        }

        // Incoming-strike energized glow & micro-tremble right before synced blast impacts!
        if (this.activeWave && this.activeWave.targetKeys.has(`${r},${c}`)) {
          const vib = Math.sin(this.timeSec * 52 + r * 3 + c * 5) * 2.2;
          cx += vib;
          sx *= 1.08;
          sy *= 1.08;
          const lockGlow = ctx.createRadialGradient(cx, cy, cs * 0.1, cx, cy, cs * 0.58);
          lockGlow.addColorStop(0, 'rgba(255, 255, 230, 0.72)');
          lockGlow.addColorStop(1, 'rgba(255, 212, 59, 0)');
          ctx.fillStyle = lockGlow;
          ctx.beginPath();
          ctx.arc(cx, cy, cs * 0.58, 0, Math.PI * 2);
          ctx.fill();
        }

        const isSel = Boolean(this.selected && this.selected.r === r && this.selected.c === c);
        if (isSel) {
          const selGlow = ctx.createRadialGradient(cx, cy, cs * 0.12, cx, cy, cs * 0.62);
          selGlow.addColorStop(0, 'rgba(255, 255, 255, 0.85)');
          selGlow.addColorStop(0.6, 'rgba(250, 204, 21, 0.55)');
          selGlow.addColorStop(1, 'rgba(250, 204, 21, 0)');
          ctx.fillStyle = selGlow;
          ctx.beginPath();
          ctx.arc(cx, cy, cs * 0.62, 0, Math.PI * 2);
          ctx.fill();
        }
        if (p.isCrown) {
          drawGoldenCrown(ctx, cx, cy, cs * 0.45, this.timeSec, sx, sy);
        } else {
          drawCrushPiece(ctx, this.save.theme, p.type, p.power, cx, cy, cs * 0.475, this.timeSec, p.phase, sx, isSel, sy);
        }
      }
    }
    ctx.restore();

    // Wooden Treasure Crates (immovable 1-2 HP 3D wood/iron blockers!)
    for (let r = 0; r < GRID; r++) {
      for (let c = 0; c < GRID; c++) {
        const hp = this.crates[r]?.[c] ?? 0;
        if (!this.mask[r]?.[c] || hp <= 0) continue;
        drawWoodCrate(ctx, c * cs + 2, r * cs + 2, cs - 4, hp, theme.isDark);
      }
    }

    // Golden Cage Locks wrapped OVER locked critters!
    for (let r = 0; r < GRID; r++) {
      for (let c = 0; c < GRID; c++) {
        if (!this.mask[r]?.[c] || !this.locks[r]?.[c]) continue;
        drawGoldenLock(ctx, c * cs + 2, r * cs + 2, cs - 4);
      }
    }

    // Glowing Golden Exit Arrows at bottom of columns when Crown Goals are active!
    const hasCrownGoal = this.goals.some((g) => g.kind === 'crown' && g.current < g.target);
    if (hasCrownGoal) {
      for (let c = 0; c < GRID; c++) {
        const botR = this.getBottomActiveRow(c);
        if (botR < 0) continue;
        drawCrownExitArrow(ctx, (c + 0.5) * cs, (botR + 1) * cs, cs * 0.42, this.timeSec);
      }
    }

    // Pass 2 (OVER pieces): Translucent 3D Frosted Ice Casing, Corner Icicles & Double-Glacier ×2 Crystal Badge!
    // Keeps the critter/item in the center 100% visible while making 1-layer vs 2-layer Ice unmistakable on BOTH bright & dark canvases!
    for (let r = 0; r < GRID; r++) {
      for (let c = 0; c < GRID; c++) {
        const jLvl = this.jelly[r][c];
        if (!this.mask[r]?.[c] || jLvl <= 0) continue;
        const x = c * cs + 2;
        const y = r * cs + 2;
        const s = cs - 4;

        ctx.save();
        // 1. Translucent frosty ice-glass glaze (very light on Layer 1, rich frosted glacier on Layer 2)
        if (jLvl >= 2) {
          ctx.fillStyle = 'rgba(186, 244, 255, 0.24)';
          ctx.beginPath();
          ctx.roundRect(x + 1.5, y + 1.5, s - 3, s - 3, 10);
          ctx.fill();
        }

        // 2. Crisp dual-tone 3D Ice Rim (dark sapphire contrast edge + luminous snow-white crystal bevel!)
        ctx.strokeStyle = 'rgba(7, 46, 84, 0.85)';
        ctx.lineWidth = jLvl >= 2 ? 4.4 : 2.8;
        ctx.beginPath();
        ctx.roundRect(x + 2, y + 2, s - 4, s - 4, 10);
        ctx.stroke();

        ctx.strokeStyle = jLvl >= 2 ? '#ffffff' : '#cffafe';
        ctx.lineWidth = jLvl >= 2 ? 2.4 : 1.6;
        ctx.beginPath();
        ctx.roundRect(x + 2.5, y + 2.5, s - 5, s - 5, 9.5);
        ctx.stroke();

        // 3. Sculpted Frosted Ice Corner Brackets hugging the 4 edges OVER the piece
        const brk = s * (jLvl >= 2 ? 0.30 : 0.22);
        ctx.fillStyle = jLvl >= 2 ? 'rgba(240, 253, 255, 0.84)' : 'rgba(224, 249, 255, 0.62)';
        // Top-left crystal corner facet
        ctx.beginPath();
        ctx.moveTo(x + 3, y + 3 + brk);
        ctx.lineTo(x + 3, y + 8);
        ctx.quadraticCurveTo(x + 3, y + 3, x + 8, y + 3);
        ctx.lineTo(x + 3 + brk, y + 3);
        ctx.closePath();
        ctx.fill();
        // Bottom-right crystal corner facet
        ctx.beginPath();
        ctx.moveTo(x + s - 3, y + s - 3 - brk);
        ctx.lineTo(x + s - 3, y + s - 8);
        ctx.quadraticCurveTo(x + s - 3, y + s - 3, x + s - 8, y + s - 3);
        ctx.lineTo(x + s - 3 - brk, y + s - 3);
        ctx.closePath();
        ctx.fill();

        // 4. Diagonal glossy glass ice-glare streak across upper-left corner
        ctx.fillStyle = jLvl >= 2 ? 'rgba(255, 255, 255, 0.56)' : 'rgba(255, 255, 255, 0.36)';
        ctx.beginPath();
        ctx.moveTo(x + s * 0.16, y + 3.5);
        ctx.lineTo(x + s * 0.44, y + 3.5);
        ctx.lineTo(x + 3.5, y + s * 0.44);
        ctx.lineTo(x + 3.5, y + s * 0.16);
        ctx.closePath();
        ctx.fill();

        if (jLvl >= 2) {
          // Crystalline double-ice fracture lines + second lower-right sheen!
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.86)';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(x + s * 0.72, y + 4);
          ctx.lineTo(x + s * 0.82, y + s * 0.18);
          ctx.lineTo(x + s - 4, y + s * 0.26);
          ctx.moveTo(x + 4, y + s * 0.74);
          ctx.lineTo(x + s * 0.18, y + s * 0.82);
          ctx.lineTo(x + s * 0.28, y + s - 4);
          ctx.stroke();

          // Unmistakable sapphire-white "2" thick-glacier pip in bottom-right corner!
          const pr = Math.max(6.5, s * 0.16);
          const px = x + s - pr - 2.5;
          const py = y + s - pr - 2.5;
          ctx.fillStyle = '#082f49';
          ctx.beginPath();
          ctx.arc(px, py, pr + 1.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.6;
          ctx.stroke();
          ctx.fillStyle = '#e0f9ff';
          ctx.font = `900 ${Math.round(pr * 1.45)}px Fredoka, Nunito, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('2', px, py + 0.5);
        } else {
          // Tiny sparkling 4-point frost glint in top-right corner for 1-layer Ice!
          const gx = x + s - s * 0.18;
          const gy = y + s * 0.18;
          const gr = s * 0.11;
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          for (let k = 0; k < 8; k++) {
            const a = (k * Math.PI) / 4;
            const rad = k % 2 === 0 ? gr : gr * 0.34;
            if (k === 0) ctx.moveTo(gx + Math.cos(a) * rad, gy + Math.sin(a) * rad);
            else ctx.lineTo(gx + Math.cos(a) * rad, gy + Math.sin(a) * rad);
          }
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }
    }

    // Bloat-Pop & White-Flash Piece Destruction Layer (Candy Crush Pop!)
    for (const pp of this.poppingPieces) {
      const t = pp.life / pp.maxLife;
      let sc: number;
      let alpha: number;
      if (t < 0.42) {
        sc = 1 + (t / 0.42) * 0.42;
        alpha = 1;
      } else {
        const f = (t - 0.42) / 0.58;
        sc = 1.42 * (1 - f * 0.9);
        alpha = Math.max(0, 1 - f);
      }
      ctx.save();
      ctx.globalAlpha = alpha;
      drawCrushPiece(ctx, this.save.theme, pp.type, pp.power, pp.x, pp.y, cs * 0.475, this.timeSec, pp.phase, sc, false, sc);
      // Incandescent white-gold pop flash sphere right over the exploding piece!
      const fg = ctx.createRadialGradient(pp.x, pp.y, 2, pp.x, pp.y, cs * 0.58 * sc);
      fg.addColorStop(0, `rgba(255, 255, 255, ${0.95 * (1 - t * 0.5)})`);
      fg.addColorStop(0.55, pp.color);
      fg.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(pp.x, pp.y, cs * 0.58 * sc, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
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

    // Twin Blazing Plasma Rocket Warheads + Rainbow Fire Corridor!
    for (const rk of this.rockets) {
      const t = rk.life / rk.maxLife;
      const alpha = Math.max(0, 1 - t);
      const dist = this.boardPx * t * 1.18;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.lineCap = 'round';
      // Wide outer neon plasma flare (fast layered alpha pass — ZERO slow ctx.shadowBlur!)
      ctx.strokeStyle = `${rk.color}66`;
      ctx.lineWidth = Math.max(12, this.cellPx * 0.96 * (1 - t * 0.5));
      ctx.beginPath();
      if (rk.dir === 'h') {
        ctx.moveTo(Math.max(0, rk.cx - dist), rk.cy);
        ctx.lineTo(Math.min(this.boardPx, rk.cx + dist), rk.cy);
      } else {
        ctx.moveTo(rk.cx, Math.max(0, rk.cy - dist));
        ctx.lineTo(rk.cx, Math.min(this.boardPx, rk.cy + dist));
      }
      ctx.stroke();

      ctx.strokeStyle = rk.color;
      ctx.lineWidth = Math.max(7, this.cellPx * 0.56 * (1 - t * 0.52));
      ctx.stroke();

      // White-hot inner laser core
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(3.5, this.cellPx * 0.26 * (1 - t * 0.45));
      ctx.stroke();

      // Twin flying fiery rocket cones shooting in both directions!
      for (const sign of [-1, 1]) {
        const tx = rk.dir === 'h' ? rk.cx + sign * dist : rk.cx;
        const ty = rk.dir === 'v' ? rk.cy + sign * dist : rk.cy;
        if (tx >= -20 && tx <= this.boardPx + 20 && ty >= -20 && ty <= this.boardPx + 20) {
          ctx.save();
          ctx.translate(tx, ty);
          ctx.rotate(rk.dir === 'h' ? (sign > 0 ? 0 : Math.PI) : sign > 0 ? Math.PI / 2 : -Math.PI / 2);
          const sz = Math.max(8, this.cellPx * 0.38);
          // Blazing exhaust cone
          ctx.fillStyle = '#ff6d00';
          ctx.beginPath();
          ctx.moveTo(-sz * 1.5, 0);
          ctx.lineTo(-sz * 0.3, -sz * 0.48);
          ctx.lineTo(-sz * 0.3, sz * 0.48);
          ctx.closePath();
          ctx.fill();
          // Glossy rocket nose cone
          ctx.fillStyle = '#ffffff';
          ctx.strokeStyle = rk.color;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(sz * 0.9, 0);
          ctx.lineTo(-sz * 0.45, -sz * 0.52);
          ctx.lineTo(-sz * 0.2, 0);
          ctx.lineTo(-sz * 0.45, sz * 0.52);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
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

    // Clash of Clans Billowing Fireball & Smoke Cloud Destruction Layer!
    this.clashVfx.draw(ctx);

    // Spinning Star Confetti, Glacier Ice Shards & Juice Droplets
    for (const p of this.particles) {
      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      if (p.isShard) {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot ?? 0);
        const rr = p.r * (0.55 + 0.55 * alpha);
        ctx.beginPath();
        ctx.moveTo(0, -rr * 1.2);
        ctx.lineTo(rr * 0.78, 0);
        ctx.lineTo(0, rr * 0.95);
        ctx.lineTo(-rr * 0.72, 0);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.1;
        ctx.stroke();
      } else if (p.isStar) {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot ?? 0);
        const rr = p.r * (0.6 + 0.6 * alpha);
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
          const a = (i * Math.PI) / 5;
          const rad = i % 2 === 0 ? rr : rr * 0.42;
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

    // Shaped-Board Radial Flash Glow (strictly clipped to active mask — NEVER a rectangular box!)
    if (this.flashAlpha > 0.01) {
      ctx.save();
      ctx.globalAlpha = this.flashAlpha * 0.65;
      ctx.fillStyle = this.flashColor;
      for (let r = 0; r < GRID; r++) {
        for (let c = 0; c < GRID; c++) {
          if (!this.mask[r]?.[c]) continue;
          ctx.beginPath();
          ctx.roundRect(c * cs, r * cs, cs, cs, 10);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    // Heroic Signature Character Power-Up Attacks drawn cleanly IN FOREGROUND (Frog Tongue Whip, Crab Giant Claws, Saturn Ring-Saw, Whale Wave, Octopus Tentacles!)
    this.sigFx.draw(ctx, cs, this.timeSec);

    // Flying Homing Magic Propellers swooping cleanly OVER the board to their priority goal!
    for (const f of this.propellerFlights) {
      const u = Math.min(1, f.elapsed / f.duration);
      const ease = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
      const inv = 1 - ease;
      const px = inv * inv * f.sx + 2 * inv * ease * f.cx + ease * ease * f.tx;
      const py = inv * inv * f.sy + 2 * inv * ease * f.cy + ease * ease * f.ty;
      const liftScale = 1.08 + Math.sin(u * Math.PI) * 0.52;
      drawPropellerVisual(ctx, px, py, cs * 0.48 * liftScale, this.timeSec, f.color, f.accent, 18);
    }

    // Floating score popups
    for (const t of this.texts) {
      const alpha = Math.max(0, 1 - t.life / t.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = '900 22px Fredoka, Nunito, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 5;
      ctx.strokeStyle = 'rgba(20, 8, 42, 0.85)';
      ctx.strokeText(t.text, t.x, t.y);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
      ctx.restore();
    }

    // Iconic Candy-Crush Comic Combo / Signature Banner (positioned neatly above center action so Frog Tongue / Crab Claws / Saturn Saw stay 100% unobstructed!)
    if (this.banner) {
      const b = this.banner;
      const t = b.life / b.maxLife;
      const popIn = t < 0.18 ? 0.35 + (t / 0.18) * 0.85 : t < 0.3 ? 1.2 - ((t - 0.18) / 0.12) * 0.18 : 1.02;
      const alpha = t > 0.74 ? Math.max(0, 1 - (t - 0.74) / 0.26) : 1;
      const bx = this.boardPx / 2;
      const by = this.boardPx * 0.2 - t * 14;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(bx, by);
      ctx.scale(popIn, popIn);
      // Rotating golden starburst rays behind banner!
      ctx.save();
      ctx.rotate(this.timeSec * 1.8);
      for (let i = 0; i < 12; i++) {
        ctx.rotate(Math.PI / 6);
        const rayG = ctx.createLinearGradient(0, 0, this.boardPx * 0.28, 0);
        rayG.addColorStop(0, 'rgba(255, 240, 120, 0.72)');
        rayG.addColorStop(1, 'rgba(255, 240, 120, 0)');
        ctx.fillStyle = rayG;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(this.boardPx * 0.28, -12);
        ctx.lineTo(this.boardPx * 0.28, 12);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      const maxTextW = this.boardPx * 0.88;
      const fSize = Math.round(Math.max(24, Math.min(38, this.boardPx * (b.text.length > 14 ? 0.078 : 0.105))));
      ctx.font = `900 ${fSize}px Fredoka, Nunito, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 9;
      ctx.strokeStyle = '#3b0764';
      ctx.strokeText(b.text, 0, 4, maxTextW);
      ctx.lineWidth = 4.5;
      ctx.strokeStyle = '#ffffff';
      ctx.strokeText(b.text, 0, 0, maxTextW);
      const tg = ctx.createLinearGradient(0, -fSize * 0.5, 0, fSize * 0.5);
      tg.addColorStop(0, b.colorTop);
      tg.addColorStop(1, b.colorBot);
      ctx.fillStyle = tg;
      ctx.fillText(b.text, 0, 0, maxTextW);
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
