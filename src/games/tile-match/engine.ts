import type { GameSdk } from '../../sdk/gameSdk';
import { publicAssetUrl } from '../../sdk/assetUrl';
import { ClashVfxSystem } from '../../sdk/clashVfx';
import { TileMatchAudio } from './audio';
import { generateTileMatchLevel, TOTAL_TILE_MATCH_LEVELS } from './levels';
import './tile-match.css';

const TILE_ICON_SPRITES: (HTMLImageElement | null)[] = new Array(16).fill(null);
let tileSpritesRequested = false;

function preloadTileIcons(onLoad?: () => void): void {
  if (tileSpritesRequested) return;
  tileSpritesRequested = true;
  for (let i = 0; i < 16; i++) {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      TILE_ICON_SPRITES[i] = img;
      onLoad?.();
    };
    img.src = publicAssetUrl(`models/tile-match/icons/${i}.png`);
  }
}

type TmThemeId = 'zen-garden' | 'bakery-pastel' | 'sky-meadow' | 'midnight-zen';

interface TmTheme {
  id: TmThemeId;
  name: string;
  isDark: boolean;
  bgImage: string;
  cssBg: string;
  topBg: string;
  bottomBg: string;
  trayBg: string;
  trayBorder: string;
}

const TM_THEMES: readonly TmTheme[] = [
  {
    id: 'zen-garden',
    name: 'Emerald Shrine',
    isDark: true,
    bgImage: 'models/critter-crush/bg_farm.jpg',
    cssBg: 'linear-gradient(165deg, #0082d9 0%, #0e7a48 56%, #083b26 100%)',
    topBg: '#0082d9',
    bottomBg: '#083b26',
    trayBg: 'rgba(18, 16, 62, 0.88)',
    trayBorder: '#ffd43b',
  },
  {
    id: 'bakery-pastel',
    name: 'Candy Sakura',
    isDark: true,
    bgImage: 'models/critter-crush/bg_candy.jpg',
    cssBg: 'linear-gradient(165deg, #ff2ba6 0%, #7c1880 54%, #2b0947 100%)',
    topBg: '#ff2ba6',
    bottomBg: '#2b0947',
    trayBg: 'rgba(44, 10, 62, 0.88)',
    trayBorder: '#ff85d0',
  },
  {
    id: 'sky-meadow',
    name: 'Coral Lagoon',
    isDark: true,
    bgImage: 'models/critter-crush/bg_ocean.jpg',
    cssBg: 'linear-gradient(165deg, #0088cc 0%, #034e78 54%, #031d36 100%)',
    topBg: '#0088cc',
    bottomBg: '#031d36',
    trayBg: 'rgba(6, 32, 62, 0.88)',
    trayBorder: '#00f5d4',
  },
  {
    id: 'midnight-zen',
    name: 'Starlight Pagoda',
    isDark: true,
    bgImage: 'models/critter-crush/bg_cosmic.jpg',
    cssBg: 'linear-gradient(165deg, #3b0764 0%, #190940 55%, #09051f 100%)',
    topBg: '#3b0764',
    bottomBg: '#09051f',
    trayBg: 'rgba(22, 12, 58, 0.90)',
    trayBorder: '#ffd43b',
  },
];

const TILE_TYPES: readonly { icon: string; tint: string; rim: string; base: string }[] = [
  { icon: '🍓', tint: '#ffe0e8', rim: '#ff2454', base: '#9e0028' },
  { icon: '🍊', tint: '#ffebd6', rim: '#ff7300', base: '#a83400' },
  { icon: '🍋', tint: '#fff9cc', rim: '#ffd400', base: '#996000' },
  { icon: '🥝', tint: '#d9ffe6', rim: '#00e064', base: '#007a34' },
  { icon: '🫐', tint: '#d6f2ff', rim: '#00b8ff', base: '#0056a8' },
  { icon: '🍇', tint: '#f0dcff', rim: '#a33bff', base: '#5500a8' },
  { icon: '🍑', tint: '#ffe0f2', rim: '#ff2ba6', base: '#9e005e' },
  { icon: '🍒', tint: '#ffd6de', rim: '#ff1744', base: '#8c0020' },
  { icon: '🌸', tint: '#ffe3f6', rim: '#ff47b6', base: '#9e0064' },
  { icon: '⭐', tint: '#fff5c2', rim: '#ffb800', base: '#995200' },
  { icon: '🍩', tint: '#f9d9ff', rim: '#e024ff', base: '#780099' },
  { icon: '🧁', tint: '#d6fbff', rim: '#00d8ff', base: '#006d8c' },
  { icon: '🍉', tint: '#d6ffe6', rim: '#00c853', base: '#00662a' },
  { icon: '🍍', tint: '#fff7c2', rim: '#ffc400', base: '#8f5900' },
  { icon: '💎', tint: '#ccfaff', rim: '#00e6c3', base: '#007368' },
  { icon: '🍬', tint: '#ffd9e8', rim: '#ff2474', base: '#94003a' },
];

interface BoardTile {
  id: number;
  typeId: number;
  gx: number; // grid half-units (e.g., 0, 1, 2... where 2 = 1 tile width)
  gy: number;
  layer: number;
  removed: boolean;
}

interface TrayTile {
  id: number;
  typeId: number;
  fromBoardId: number;
  startX: number;
  startY: number;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  flightT: number; // 0..1 arced flight progress
  bounceScale: number;
}

interface ClearingTile {
  x: number;
  y: number;
  w: number;
  h: number;
  typeId: number;
  progress: number; // 0..1 match-3 elastic pop
}

interface PopParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  star?: boolean;
  rot?: number;
}

interface MatchRing {
  x: number;
  y: number;
  maxR: number;
  color: string;
  life: number;
  maxLife: number;
}

interface MatchPopup {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

const TRAY_CAPACITY = 7;

export class TileMatchEngine {
  private readonly container: HTMLElement;
  private readonly sdk: GameSdk;
  private readonly audio: TileMatchAudio;

  private currentLevel = 1;
  private currentLevelName = 'Zen Pyramid';
  private levelPage = 0;
  private unlockedLevel = 1;
  private selectedTheme: TmThemeId = 'zen-garden';
  private sfxVolume = 0.85;
  private bgmVolume = 0.45;
  private localMuted = false;

  private viewMode: 'home' | 'play' = 'home';
  private activeModal: 'none' | 'levels' | 'themes' | 'settings' | 'howto' = 'none';
  private playState: 'playing' | 'won' | 'failed' = 'playing';

  private tiles: BoardTile[] = [];
  private tray: TrayTile[] = [];
  private clearingTiles: ClearingTile[] = [];
  private undoStack: Array<{ boardId: number; trayId: number }> = [];
  private particles: PopParticle[] = [];
  private rings: MatchRing[] = [];
  private popups: MatchPopup[] = [];
  private clashVfx = new ClashVfxSystem();
  private combo = 0;
  private reviveUsed = false;

  // Layout
  private width = 0;
  private height = 0;
  private dpr = 1;
  private tileW = 54;
  private tileH = 62;
  private boardOriginX = 0;
  private boardOriginY = 0;
  private trayRect = { x: 0, y: 0, w: 0, h: 0 };

  // DOM
  private rootEl: HTMLDivElement;
  private homeEl!: HTMLDivElement;
  private playEl!: HTMLDivElement;
  private stageEl!: HTMLDivElement;
  private canvas!: HTMLCanvasElement;
  private ctx!: CanvasRenderingContext2D;
  private modalHost!: HTMLDivElement;
  private resultHost!: HTMLDivElement;
  private homeLvlEl!: HTMLSpanElement;
  private hudLvlEl!: HTMLButtonElement;
  private undoBtn!: HTMLButtonElement;
  private soundBtns: HTMLButtonElement[] = [];
  private toastEl: HTMLDivElement | null = null;

  private rafId: number | null = null;
  private lastTs = 0;
  private paused = false;
  private adPaused = false;
  private destroyed = false;
  private timers = new Set<number>();

  private resizeObserver: ResizeObserver | null = null;
  private unsubRestart: (() => void) | null = null;
  private unsubPause: (() => void) | null = null;
  private unsubMute: (() => void) | null = null;
  private unsubBack: (() => void) | null = null;
  private unsubAd: (() => void) | null = null;
  private unsubGamepad: (() => void) | null = null;
  private gpCursorTileId: number | null = null;

  constructor(container: HTMLElement, sdk: GameSdk) {
    this.container = container;
    this.sdk = sdk;

    this.unlockedLevel = Math.max(
      1,
      this.sdk.storage.get<number>('unlockedLevel', 1),
      this.sdk.getBestScore()
    );
    this.currentLevel = Math.min(
      this.unlockedLevel,
      Math.max(1, this.sdk.storage.get<number>('currentLevel', 1))
    );
    const savedTheme = this.sdk.storage.get<TmThemeId>('theme', 'zen-garden');
    this.selectedTheme = TM_THEMES.some((t) => t.id === savedTheme)
      ? savedTheme
      : 'zen-garden';
    this.sfxVolume = this.sdk.storage.get<number>('sfxVolume', 0.85);
    this.bgmVolume = this.sdk.storage.get<number>('bgmVolume', 0.45);
    this.localMuted = this.sdk.storage.get<boolean>('muted', false);

    this.audio = new TileMatchAudio(
      () => this.sdk.isMuted() || this.localMuted,
      () => this.sfxVolume,
      () => this.bgmVolume
    );

    this.rootEl = document.createElement('div');
    this.rootEl.className = 'tm-root';
    this.buildDom();
    this.container.appendChild(this.rootEl);

    this.rootEl.addEventListener('pointerdown', this.onUnlockAudio, { passive: true });
    this.canvas.addEventListener('pointerdown', this.onCanvasPointerDown);
    window.addEventListener('keydown', this.onKeyDown);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.stageEl);

    this.unsubRestart = this.sdk.on('restart', () => this.loadLevel(this.currentLevel));
    this.unsubPause = this.sdk.on('pause', ({ paused }) => {
      this.paused = paused;
      if (paused) this.audio.suspend();
      else if (!this.destroyed) {
        this.audio.resume();
        this.lastTs = performance.now();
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
    this.unsubAd = this.sdk.onAdLifecycle({
      onPause: () => {
        this.adPaused = true;
        this.audio.suspend();
      },
      onResume: () => {
        this.adPaused = false;
        if (!this.destroyed && !this.paused) {
          this.audio.resume();
          this.lastTs = performance.now();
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
          this.playState !== 'playing'
        ) {
          return false;
        }
        this.audio.unlock();
        const unlocked = this.tiles.filter((t) => !t.removed && !this.isTileBlocked(t));
        if (unlocked.length === 0) return false;

        let cur = unlocked.find((t) => t.id === this.gpCursorTileId) ?? null;
        if (!cur) {
          cur = unlocked[0];
          this.gpCursorTileId = cur.id;
        }

        if (action === 'up' || action === 'down' || action === 'left' || action === 'right') {
          const cp = this.getTilePos(cur);
          let best: BoardTile | null = null;
          let bestScore = Infinity;
          for (const t of unlocked) {
            if (t.id === cur.id) continue;
            const tp = this.getTilePos(t);
            const dx = tp.x - cp.x;
            const dy = tp.y - cp.y;
            let primary = 0;
            let secondary = 0;
            if (action === 'right') {
              if (dx <= 6) continue;
              primary = dx;
              secondary = Math.abs(dy);
            } else if (action === 'left') {
              if (dx >= -6) continue;
              primary = -dx;
              secondary = Math.abs(dy);
            } else if (action === 'down') {
              if (dy <= 6) continue;
              primary = dy;
              secondary = Math.abs(dx);
            } else {
              if (dy >= -6) continue;
              primary = -dy;
              secondary = Math.abs(dx);
            }
            const score = primary + secondary * 2.2;
            if (score < bestScore) {
              bestScore = score;
              best = t;
            }
          }
          if (best) {
            this.gpCursorTileId = best.id;
            this.audio.playTap();
          }
          return true;
        }
        if (action === 'confirm') {
          const pos = this.getTilePos(cur);
          this.pickTile(cur, pos.x, pos.y);
          const next = this.tiles.find((t) => !t.removed && !this.isTileBlocked(t));
          this.gpCursorTileId = next ? next.id : null;
          return true;
        }
        if (action === 'x') {
          this.onUndo();
          return true;
        }
        if (action === 'y') {
          void this.onAutoMatchHint();
          return true;
        }
        if (action === 'rb') {
          void this.onShuffle();
          return true;
        }
        return false;
      }) ?? null;

    this.applyTheme();
    this.loadLevel(this.currentLevel);
    this.setViewMode('home');
    this.handleResize();
    this.sdk.reportReady('Tile Match');
    this.ensureLoop();
  }

  private getTheme(): TmTheme {
    return TM_THEMES.find((t) => t.id === this.selectedTheme) ?? TM_THEMES[0];
  }

  private applyTheme(): void {
    const t = this.getTheme();
    this.rootEl.style.background = t.cssBg;
    this.rootEl.style.setProperty('--tm-bg-img', `url('${publicAssetUrl(t.bgImage)}')`);
    this.rootEl.classList.toggle('tm-dark', t.isDark);
    this.audio.setTheme(t.id);
  }

  private buildDom(): void {
    this.soundBtns = [];

    // HOME VIEW
    this.homeEl = document.createElement('div');
    this.homeEl.className = 'tm-home';

    const top = document.createElement('div');
    top.className = 'tm-top-bar';

    const hubBtn = document.createElement('button');
    hubBtn.type = 'button';
    hubBtn.className = 'tm-pill-btn';
    hubBtn.textContent = '← PocketGames Hub';
    hubBtn.addEventListener('click', () => {
      this.audio.playTap();
      this.sdk.exitToHub?.();
    });

    const right = document.createElement('div');
    right.className = 'tm-top-right';

    const homeSound = document.createElement('button');
    homeSound.type = 'button';
    homeSound.className = 'tm-icon-btn';
    homeSound.addEventListener('click', this.toggleSound);
    this.soundBtns.push(homeSound);

    const homeSettings = document.createElement('button');
    homeSettings.type = 'button';
    homeSettings.className = 'tm-icon-btn';
    homeSettings.textContent = '⚙';
    homeSettings.setAttribute('aria-label', 'Settings');
    homeSettings.addEventListener('click', () => {
      this.audio.playTap();
      this.openModal('settings');
    });

    right.append(homeSound, homeSettings);
    top.append(hubBtn, right);

    const hero = document.createElement('div');
    hero.className = 'tm-hero';
    hero.innerHTML = `
      <span class="tm-chip">Triple Tile 3D Puzzle</span>
      <h1 class="tm-title">TILE MATCH</h1>
      <p class="tm-sub">Match 3 glossy 3D porcelain tiles in your tray to clear layered stacks</p>
      <div class="tm-hero-tiles">
        <div class="tm-hero-tile"><img src="${publicAssetUrl('models/tile-match/icons/0.png')}" alt="" style="width:44px;height:44px;object-fit:contain;filter:drop-shadow(0 3px 4px rgba(0,0,0,0.22));"/></div>
        <div class="tm-hero-tile"><img src="${publicAssetUrl('models/tile-match/icons/8.png')}" alt="" style="width:44px;height:44px;object-fit:contain;filter:drop-shadow(0 3px 4px rgba(0,0,0,0.22));"/></div>
        <div class="tm-hero-tile"><img src="${publicAssetUrl('models/tile-match/icons/11.png')}" alt="" style="width:44px;height:44px;object-fit:contain;filter:drop-shadow(0 3px 4px rgba(0,0,0,0.22));"/></div>
      </div>
    `;
    preloadTileIcons(() => {
      if (!this.destroyed && this.viewMode === 'play') this.render();
    });

    const actions = document.createElement('div');
    actions.className = 'tm-home-actions';

    const playBtn = document.createElement('button');
    playBtn.type = 'button';
    playBtn.className = 'tm-play-cta';
    const playLabel = document.createElement('span');
    playLabel.textContent = '▶ PLAY';
    this.homeLvlEl = document.createElement('span');
    this.homeLvlEl.className = 'tm-play-lvl';
    playBtn.append(playLabel, this.homeLvlEl);
    playBtn.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playTilePick();
      this.setViewMode('play');
    });

    const row = document.createElement('div');
    row.className = 'tm-secondary-row';
    const makeTile = (label: string, onClick: () => void) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'tm-lobby-tile';
      b.textContent = label;
      b.addEventListener('click', onClick);
      return b;
    };
    row.append(
      makeTile('Levels', () => {
        this.audio.playTap();
        this.openModal('levels');
      }),
      makeTile('Themes', () => {
        this.audio.playTap();
        this.openModal('themes');
      }),
      makeTile('How to Play', () => {
        this.audio.playTap();
        this.openModal('howto');
      })
    );

    actions.append(playBtn, row);
    this.homeEl.append(top, hero, actions);

    // PLAY VIEW
    this.playEl = document.createElement('div');
    this.playEl.className = 'tm-play';

    const hud = document.createElement('header');
    hud.className = 'tm-hud';

    const hudLeft = document.createElement('div');
    hudLeft.className = 'tm-hud-left';
    const backHome = document.createElement('button');
    backHome.type = 'button';
    backHome.className = 'tm-icon-btn';
    backHome.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5L12 3l9 7.5"/><path d="M5 10v10h14V10"/></svg>`;
    backHome.setAttribute('aria-label', 'Tile Match Home');
    backHome.addEventListener('click', () => {
      this.audio.playTap();
      this.setViewMode('home');
    });
    hudLeft.appendChild(backHome);

    this.hudLvlEl = document.createElement('button');
    this.hudLvlEl.type = 'button';
    this.hudLvlEl.className = 'tm-level-pill';
    this.hudLvlEl.addEventListener('click', () => {
      this.audio.playTap();
      this.openModal('levels');
    });

    const hudRight = document.createElement('div');
    hudRight.className = 'tm-hud-right';
    const playSound = document.createElement('button');
    playSound.type = 'button';
    playSound.className = 'tm-icon-btn';
    playSound.addEventListener('click', this.toggleSound);
    this.soundBtns.push(playSound);

    const playSettings = document.createElement('button');
    playSettings.type = 'button';
    playSettings.className = 'tm-icon-btn';
    playSettings.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`;
    playSettings.setAttribute('aria-label', 'Settings');
    playSettings.addEventListener('click', () => {
      this.audio.playTap();
      this.openModal('settings');
    });

    hudRight.append(playSound, playSettings);
    hud.append(hudLeft, this.hudLvlEl, hudRight);

    this.stageEl = document.createElement('div');
    this.stageEl.className = 'tm-stage';
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'tm-canvas';
    this.canvas.setAttribute('role', 'application');
    this.canvas.setAttribute('aria-label', 'Tile Match layered puzzle board');
    const ctx = this.canvas.getContext('2d');
    if (!ctx) throw new Error('Could not init 2D context for Tile Match');
    this.ctx = ctx;
    this.stageEl.appendChild(this.canvas);

    // Bottom helper dock
    const dock = document.createElement('div');
    dock.className = 'tm-dock';

    this.undoBtn = document.createElement('button');
    this.undoBtn.type = 'button';
    this.undoBtn.className = 'tm-dock-btn tm-dock-undo';
    this.undoBtn.innerHTML = '<span>↩</span><span>Undo</span>';
    this.undoBtn.addEventListener('click', this.onUndo);

    const hintBtn = document.createElement('button');
    hintBtn.type = 'button';
    hintBtn.className = 'tm-dock-btn tm-dock-hint';
    hintBtn.innerHTML = '<span>💡</span><span>Match 3</span>';
    hintBtn.addEventListener('click', () => {
      void this.onAutoMatchHint();
    });

    const shuffleBtn = document.createElement('button');
    shuffleBtn.type = 'button';
    shuffleBtn.className = 'tm-dock-btn tm-dock-shuffle';
    shuffleBtn.innerHTML = '<span>🔀</span><span>Shuffle</span>';
    shuffleBtn.addEventListener('click', () => {
      void this.onShuffle();
    });

    const restartBtn = document.createElement('button');
    restartBtn.type = 'button';
    restartBtn.className = 'tm-dock-btn tm-dock-restart';
    restartBtn.innerHTML = '<span>↻</span><span>Restart</span>';
    restartBtn.addEventListener('click', () => {
      this.audio.playTap();
      this.loadLevel(this.currentLevel);
    });

    dock.append(this.undoBtn, hintBtn, shuffleBtn, restartBtn);
    this.playEl.append(hud, this.stageEl, dock);

    this.resultHost = document.createElement('div');
    this.modalHost = document.createElement('div');

    this.rootEl.append(this.homeEl, this.playEl, this.resultHost, this.modalHost);
    this.syncSoundButtons();
  }

  private onUnlockAudio = (): void => {
    this.audio.unlock();
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    if (e.key === 'Escape' && this.activeModal !== 'none') {
      this.closeModal();
    }
  };

  private toggleSound = (): void => {
    if (this.sdk.isMuted()) {
      this.sdk.setMuted(false);
      this.localMuted = false;
    } else {
      this.localMuted = !this.localMuted;
    }
    this.sdk.storage.set('muted', this.localMuted);
    this.audio.syncVolumes();
    this.syncSoundButtons();
    if (!this.sdk.isMuted() && !this.localMuted) {
      this.audio.unlock();
      this.audio.playTap();
    }
  };

  private syncSoundButtons(): void {
    const on =
      !this.sdk.isMuted() &&
      !this.localMuted &&
      (this.sfxVolume > 0 || this.bgmVolume > 0);
    for (const btn of this.soundBtns) {
      btn.textContent = on ? '🔊' : '🔇';
      btn.setAttribute('aria-label', on ? 'Mute sound' : 'Unmute sound');
    }
  }

  private setViewMode(mode: 'home' | 'play'): void {
    this.viewMode = mode;
    this.homeEl.style.display = mode === 'home' ? 'flex' : 'none';
    this.playEl.style.display = mode === 'play' ? 'flex' : 'none';
    this.homeLvlEl.textContent = `Level ${this.currentLevel}`;
    if (mode === 'play') this.handleResize();
  }

  // =========================
  // LEVEL GENERATION & RULES
  // =========================
  private loadLevel(level: number): void {
    this.currentLevel = Math.max(1, level);
    this.playState = 'playing';
    this.tray = [];
    this.clearingTiles = [];
    this.undoStack = [];
    this.particles = [];
    this.rings = [];
    this.popups = [];
    this.combo = 0;
    this.reviveUsed = false;
    this.resultHost.innerHTML = '';

    this.sdk.storage.set('currentLevel', this.currentLevel);
    this.sdk.setBestScore(this.unlockedLevel);
    this.sdk.reportScore(this.currentLevel, { unlockedLevel: this.unlockedLevel });

    // Generate one of 120 unique shaped 3D boards (strictly totalTiles % 3 === 0 & constructively solvable!)
    const def = generateTileMatchLevel(this.currentLevel);
    this.currentLevelName = def.name;
    this.tiles = def.tiles.map((t) => ({
      id: t.id,
      typeId: t.typeId,
      gx: t.gx,
      gy: t.gy,
      layer: t.layer,
      removed: false,
    }));

    this.hudLvlEl.textContent = `Lv ${this.currentLevel} • ${this.currentLevelName}`;
    this.homeLvlEl.textContent = `Level ${this.currentLevel} / ${TOTAL_TILE_MATCH_LEVELS}`;
    this.syncControls();
    this.computeLayout();
  }

  private isTileBlocked(tile: BoardTile): boolean {
    if (tile.removed) return true;
    for (const other of this.tiles) {
      if (other.removed || other.layer <= tile.layer) continue;
      if (Math.abs(other.gx - tile.gx) < 2 && Math.abs(other.gy - tile.gy) < 2) {
        return true;
      }
    }
    return false;
  }

  private syncControls(): void {
    this.undoBtn.disabled = this.undoStack.length === 0 || this.playState !== 'playing';
  }

  private handleResize(): void {
    const rect = this.stageEl.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    this.width = rect.width;
    this.height = rect.height;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.computeLayout();
    this.render();
  }

  private computeLayout(): void {
    const padX = 12;
    const trayH = 72;
    const trayW = Math.min(this.width - padX * 2, 416);
    const totalContentMaxH = 520;
    const extraVert = Math.max(0, this.height - totalContentMaxH);
    this.trayRect = {
      x: (this.width - trayW) / 2,
      y: this.height - trayH - Math.max(12, extraVert * 0.28),
      w: trayW,
      h: trayH,
    };

    const availW = Math.min(this.width - padX * 2, 396);
    const availH = Math.max(180, this.trayRect.y - 26);
    const maxGx = this.tiles.reduce((m, t) => Math.max(m, t.gx), 8);
    const maxGy = this.tiles.reduce((m, t) => Math.max(m, t.gy), 6);
    const colsSpan = maxGx / 2 + 1;
    const rowsSpan = maxGy / 2 + 1;

    this.tileW = Math.max(40, Math.min(66, availW / (colsSpan + 0.25), availH / (rowsSpan * 1.18 + 0.35)));
    this.tileH = Math.round(this.tileW * 1.14);

    const boardW = colsSpan * this.tileW;
    const boardH = rowsSpan * this.tileH;
    this.boardOriginX = (this.width - boardW) / 2;
    this.boardOriginY = Math.max(22, (this.trayRect.y - boardH) / 2 + 10);
    this.recomputeTrayTargets();
  }

  private getTilePos(tile: BoardTile): { x: number; y: number } {
    return {
      x: this.boardOriginX + (tile.gx / 2) * this.tileW,
      y: this.boardOriginY + (tile.gy / 2) * this.tileH - tile.layer * 5,
    };
  }

  private recomputeTrayTargets(): void {
    const slotW = (this.trayRect.w - 16) / TRAY_CAPACITY;
    const tileDrawW = Math.min(slotW - 4, this.tileW * 0.84);
    const tileDrawH = tileDrawW * 1.12;
    const y = this.trayRect.y + (this.trayRect.h - tileDrawH) / 2;
    this.tray.forEach((t, idx) => {
      t.targetX = this.trayRect.x + 8 + idx * slotW + (slotW - tileDrawW) / 2;
      t.targetY = y;
    });
  }

  private onCanvasPointerDown = (e: PointerEvent): void => {
    if (
      this.paused ||
      this.adPaused ||
      this.viewMode !== 'play' ||
      this.activeModal !== 'none' ||
      this.playState !== 'playing'
    ) {
      return;
    }

    const rect = this.canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;

    // Hit-test from highest layer down
    const candidates = this.tiles
      .filter((t) => !t.removed && !this.isTileBlocked(t))
      .sort((a, b) => b.layer - a.layer);

    for (const tile of candidates) {
      const pos = this.getTilePos(tile);
      if (
        px >= pos.x &&
        px <= pos.x + this.tileW &&
        py >= pos.y &&
        py <= pos.y + this.tileH
      ) {
        this.pickTile(tile, pos.x, pos.y);
        return;
      }
    }
  };

  private pickTile(tile: BoardTile, startX: number, startY: number): void {
    if (this.tray.length >= TRAY_CAPACITY) return;
    tile.removed = true;
    this.audio.playTilePick();
    this.sdk.vibrate?.('light');

    const trayItem: TrayTile = {
      id: Date.now() + Math.random(),
      typeId: tile.typeId,
      fromBoardId: tile.id,
      startX,
      startY,
      x: startX,
      y: startY,
      targetX: startX,
      targetY: startY,
      flightT: 0,
      bounceScale: 1,
    };

    // Group next to matching tile in tray (classic Tile Master UX!)
    let insertIdx = this.tray.length;
    for (let i = this.tray.length - 1; i >= 0; i--) {
      if (this.tray[i].typeId === tile.typeId) {
        insertIdx = i + 1;
        break;
      }
    }
    this.tray.splice(insertIdx, 0, trayItem);
    this.undoStack.push({ boardId: tile.id, trayId: trayItem.id });
    this.recomputeTrayTargets();
    this.syncControls();

    // Check for triple match
    this.resolveTrayMatches();
  }

  private resolveTrayMatches(): void {
    const counts = new Map<number, number[]>();
    this.tray.forEach((t, idx) => {
      const arr = counts.get(t.typeId) ?? [];
      arr.push(idx);
      counts.set(t.typeId, arr);
    });

    for (const [, indices] of counts) {
      if (indices.length >= 3) {
        const removeSet = new Set(indices.slice(0, 3));
        const removedItems = this.tray.filter((_, i) => removeSet.has(i));
        this.tray = this.tray.filter((_, i) => !removeSet.has(i));
        // Clear matched items from undoStack
        const removedTrayIds = new Set(removedItems.map((r) => r.id));
        this.undoStack = this.undoStack.filter((u) => !removedTrayIds.has(u.trayId));

        this.combo++;
        this.audio.playMatch(this.combo);
        this.sdk.vibrate?.('medium');
        const slotW = (this.trayRect.w - 16) / TRAY_CAPACITY;
        const drawW = Math.min(slotW - 4, this.tileW * 0.84);
        const drawH = drawW * 1.12;
        const midItem = removedItems[1] ?? removedItems[0];
        const midDef = TILE_TYPES[midItem.typeId % TILE_TYPES.length];
        this.clashVfx.spawnBlast(
          midItem.targetX + drawW / 2,
          midItem.targetY + drawH / 2,
          Math.max(44, drawW * 1.15),
          midDef.rim,
          this.combo >= 3 ? 'elixir' : 'fire',
        );
        this.rings.push({
          x: midItem.targetX + drawW / 2,
          y: midItem.targetY + drawH / 2,
          maxR: drawW * 2.2,
          color: midDef.rim,
          life: 0,
          maxLife: 420,
        });
        this.popups.push({
          x: midItem.targetX + drawW / 2,
          y: midItem.targetY - 10,
          text: this.combo >= 3 ? `ZEN STREAK ×${this.combo}!` : 'TRIPLE MATCH!',
          color: '#ffd400',
          life: 0,
          maxLife: 920,
        });
        for (const item of removedItems) {
          this.clearingTiles.push({
            x: item.targetX,
            y: item.targetY,
            w: drawW,
            h: drawH,
            typeId: item.typeId,
            progress: 0,
          });
          this.spawnBurst(item.targetX + drawW / 2, item.targetY + drawH / 2, midDef.rim, 10);
          this.spawnBurst(item.targetX + drawW / 2, item.targetY + drawH / 2, '#ffd400', 8);
        }
        this.recomputeTrayTargets();
        this.syncControls();

        // Check win
        if (this.tiles.every((t) => t.removed) && this.tray.length === 0) {
          this.handleWin();
        }
        return;
      }
    }

    // No match -> check tray full (Game Over)
    if (this.tray.length >= TRAY_CAPACITY) {
      this.handleFail();
    }
  }

  private onUndo = (): void => {
    if (this.playState !== 'playing' || this.undoStack.length === 0) return;
    const last = this.undoStack.pop()!;
    const trayIdx = this.tray.findIndex((t) => t.id === last.trayId);
    if (trayIdx !== -1) this.tray.splice(trayIdx, 1);
    const boardTile = this.tiles.find((t) => t.id === last.boardId);
    if (boardTile) boardTile.removed = false;
    this.audio.playUndo();
    this.recomputeTrayTargets();
    this.syncControls();
  };

  private async onAutoMatchHint(): Promise<void> {
    if (this.playState !== 'playing') return;
    const res = await this.sdk.requestRewarded('tile_match_hint');
    if (this.destroyed || res === 'dismissed') return;

    // Pick a type that exists in tray (or any remaining type) and clear a full triple
    const remaining = this.tiles.filter((t) => !t.removed);
    if (remaining.length === 0) return;
    const targetType =
      this.tray.length > 0 ? this.tray[0].typeId : remaining[0].typeId;

    const fromTray = this.tray.filter((t) => t.typeId === targetType);
    const need = Math.max(0, 3 - fromTray.length);
    const fromBoard = remaining.filter((t) => t.typeId === targetType).slice(0, need);

    let removedFromTray = 0;
    this.tray = this.tray.filter((t) => {
      if (t.typeId === targetType && removedFromTray < 3) {
        removedFromTray++;
        return false;
      }
      return true;
    });
    for (const bt of fromBoard) {
      bt.removed = true;
      const p = this.getTilePos(bt);
      this.spawnBurst(p.x + this.tileW / 2, p.y + this.tileH / 2, '#fbbf24', 10);
    }

    this.undoStack = [];
    this.audio.playMatch(2);
    this.recomputeTrayTargets();
    this.syncControls();
    this.showToast('Matched 3 tiles!');

    if (this.tiles.every((t) => t.removed) && this.tray.length === 0) {
      this.handleWin();
    }
  }

  private async onShuffle(): Promise<void> {
    if (this.playState !== 'playing') return;
    const res = await this.sdk.requestRewarded('tile_match_shuffle');
    if (this.destroyed || res === 'dismissed') return;

    const remaining = this.tiles.filter((t) => !t.removed);
    const types = remaining.map((t) => t.typeId);
    for (let i = types.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = types[i];
      types[i] = types[j];
      types[j] = tmp;
    }
    remaining.forEach((t, idx) => {
      t.typeId = types[idx];
    });
    this.audio.playShuffle();
    this.showToast('Board shuffled!');
  }

  private handleWin(): void {
    this.playState = 'won';
    const nextLevel = this.currentLevel + 1;
    if (nextLevel > this.unlockedLevel) {
      this.unlockedLevel = nextLevel;
      this.sdk.storage.set('unlockedLevel', this.unlockedLevel);
    }
    this.sdk.reportScore(this.unlockedLevel, { completedLevel: this.currentLevel });
    this.audio.playWin();

    this.resultHost.innerHTML = '';
    const overlay = document.createElement('div');
    overlay.className = 'tm-overlay';
    const card = document.createElement('div');
    card.className = 'tm-card tm-card-banner';
    card.innerHTML = `
      <div class="tm-res-hero is-win">
        <div class="tm-res-stars">${[0, 1, 2].map((i) => `<span class="tm-res-star" style="--d:${i * 110}ms">★</span>`).join('')}</div>
        <h2 class="tm-res-title">LEVEL ${this.currentLevel} CLEARED!</h2>
        <p class="tm-res-sub">${this.currentLevelName} Mastered</p>
      </div>
    `;
    const body = document.createElement('div');
    body.className = 'tm-res-body';
    const actions = document.createElement('div');
    actions.className = 'tm-result-actions';

    const nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    nextBtn.className = 'tm-btn-primary';
    nextBtn.textContent = `Next Level (${nextLevel}) →`;
    nextBtn.addEventListener('click', () => {
      nextBtn.disabled = true;
      this.audio.playTap();
      void this.sdk
        .showInterstitial('tile_match_next_level')
        .catch(() => {})
        .finally(() => {
          if (!this.destroyed) this.loadLevel(nextLevel);
        });
    });

    const homeBtn = document.createElement('button');
    homeBtn.type = 'button';
    homeBtn.className = 'tm-btn-secondary';
    homeBtn.textContent = 'Tile Match Home';
    homeBtn.addEventListener('click', () => {
      this.audio.playTap();
      this.loadLevel(nextLevel);
      this.setViewMode('home');
    });

    actions.append(nextBtn, homeBtn);
    body.appendChild(actions);
    card.appendChild(body);
    overlay.appendChild(card);
    this.resultHost.appendChild(overlay);
  }

  private handleFail(): void {
    this.playState = 'failed';
    this.audio.playFail();
    this.sdk.reportGameOver(this.currentLevel, 'Tray full');

    this.resultHost.innerHTML = '';
    const overlay = document.createElement('div');
    overlay.className = 'tm-overlay';
    const card = document.createElement('div');
    card.className = 'tm-card tm-card-banner';
    card.innerHTML = `
      <div class="tm-res-hero is-fail">
        <div class="tm-res-kicker">SO CLOSE!</div>
        <h2 class="tm-res-title">TRAY FULL!</h2>
        <p class="tm-res-sub">Free 3 tray slots to keep matching</p>
      </div>
    `;
    const body = document.createElement('div');
    body.className = 'tm-res-body';
    const actions = document.createElement('div');
    actions.className = 'tm-result-actions';

    if (!this.reviveUsed) {
      const reviveBtn = document.createElement('button');
      reviveBtn.type = 'button';
      reviveBtn.className = 'tm-btn-revive';
      reviveBtn.textContent = '✨ Continue — Free 3 Slots (1×)';
      reviveBtn.addEventListener('click', () => {
        void this.handleRevive(reviveBtn);
      });
      actions.appendChild(reviveBtn);
    }

    const retryBtn = document.createElement('button');
    retryBtn.type = 'button';
    retryBtn.className = 'tm-btn-primary';
    retryBtn.textContent = '↻ Try Again';
    retryBtn.addEventListener('click', () => {
      this.audio.playTap();
      this.loadLevel(this.currentLevel);
    });

    actions.appendChild(retryBtn);
    body.appendChild(actions);
    card.appendChild(body);
    overlay.appendChild(card);
    this.resultHost.appendChild(overlay);
  }

  private async handleRevive(btn: HTMLButtonElement): Promise<void> {
    btn.disabled = true;
    const res = await this.sdk.requestRewarded('tile_match_revive');
    if (this.destroyed) return;
    if (res === 'dismissed') {
      btn.disabled = false;
      return;
    }

    this.reviveUsed = true;
    this.playState = 'playing';
    this.resultHost.innerHTML = '';

    // Return last 3 tray tiles back to their board positions
    const returned = this.tray.splice(Math.max(0, this.tray.length - 3), 3);
    for (const item of returned) {
      const bt = this.tiles.find((t) => t.id === item.fromBoardId);
      if (bt) bt.removed = false;
    }
    this.recomputeTrayTargets();
    this.syncControls();
    this.audio.playShuffle();
    this.showToast('3 tray slots freed!');
  }

  // =========================
  // MODALS
  // =========================
  private openModal(m: 'levels' | 'themes' | 'settings' | 'howto'): void {
    this.activeModal = m;
    this.renderModal();
  }

  private closeModal = (): void => {
    this.activeModal = 'none';
    this.modalHost.innerHTML = '';
  };

  private renderModal(): void {
    this.modalHost.innerHTML = '';
    if (this.activeModal === 'none') return;

    const overlay = document.createElement('div');
    overlay.className = 'tm-overlay';
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) this.closeModal();
    });

    const card = document.createElement('div');
    card.className = 'tm-card';

    const head = document.createElement('div');
    head.className = 'tm-modal-head';
    const title = document.createElement('h3');
    title.className = 'tm-modal-title';
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.textContent = '✕';
    closeBtn.style.fontWeight = '900';
    closeBtn.style.padding = '4px 8px';
    closeBtn.addEventListener('click', this.closeModal);
    head.append(title, closeBtn);

    const body = document.createElement('div');
    body.className = 'tm-modal-body';

    if (this.activeModal === 'settings') {
      title.textContent = 'Settings';
      body.append(
        this.makeSlider('Background Music', this.bgmVolume, (v) => {
          this.bgmVolume = v;
          this.localMuted = false;
          this.sdk.storage.set('bgmVolume', v);
          this.audio.unlock();
          this.audio.syncVolumes();
          this.syncSoundButtons();
        }),
        this.makeSlider(
          'Sound Effects',
          this.sfxVolume,
          (v) => {
            this.sfxVolume = v;
            this.localMuted = false;
            this.sdk.storage.set('sfxVolume', v);
            this.audio.unlock();
            this.audio.syncVolumes();
            this.syncSoundButtons();
          },
          () => {
            if (this.sfxVolume > 0) this.audio.playTilePick();
          }
        )
      );
    } else if (this.activeModal === 'themes') {
      title.textContent = 'Themes';
      const grid = document.createElement('div');
      grid.className = 'tm-theme-grid';
      for (const t of TM_THEMES) {
        const c = document.createElement('button');
        c.type = 'button';
        c.className = `tm-theme-card${t.id === this.selectedTheme ? ' is-active' : ''}`;
        c.innerHTML = `<div class="tm-theme-swatch" style="background:${t.cssBg}"></div><strong>${t.name}</strong>`;
        c.addEventListener('click', () => {
          this.selectedTheme = t.id;
          this.sdk.storage.set('theme', t.id);
          this.applyTheme();
          this.audio.playTilePick();
          this.renderModal();
        });
        grid.appendChild(c);
      }
      body.appendChild(grid);
    } else if (this.activeModal === 'levels') {
      title.textContent = `Select Level (${TOTAL_TILE_MATCH_LEVELS})`;
      const pageSize = 30;
      const totalPages = Math.ceil(TOTAL_TILE_MATCH_LEVELS / pageSize);
      const tabs = document.createElement('div');
      tabs.className = 'tm-page-tabs';
      for (let p = 0; p < totalPages; p++) {
        const s = p * pageSize + 1;
        const e = Math.min(TOTAL_TILE_MATCH_LEVELS, s + pageSize - 1);
        const tab = document.createElement('button');
        tab.type = 'button';
        tab.className = `tm-page-tab${p === this.levelPage ? ' is-active' : ''}`;
        tab.textContent = `${s}–${e}`;
        tab.addEventListener('click', () => {
          this.audio.playTap();
          this.levelPage = p;
          this.renderModal();
        });
        tabs.appendChild(tab);
      }
      body.appendChild(tabs);

      const grid = document.createElement('div');
      grid.className = 'tm-level-grid';
      const start = this.levelPage * pageSize + 1;
      const end = Math.min(TOTAL_TILE_MATCH_LEVELS, start + pageSize - 1);
      for (let i = start; i <= end; i++) {
        const cell = document.createElement('button');
        cell.type = 'button';
        cell.className = `tm-level-cell${i === this.currentLevel ? ' is-current' : ''}`;
        cell.disabled = i > this.unlockedLevel;
        cell.textContent = i > this.unlockedLevel ? '🔒' : String(i);
        cell.addEventListener('click', () => {
          this.closeModal();
          this.loadLevel(i);
          this.setViewMode('play');
        });
        grid.appendChild(cell);
      }
      body.appendChild(grid);
    } else if (this.activeModal === 'howto') {
      title.textContent = 'How to Play';
      body.innerHTML = `
        <p style="margin:0;font-size:0.9rem;line-height:1.5">1. Tap any bright, uncovered tile to move it into your 7-slot tray.</p>
        <p style="margin:0;font-size:0.9rem;line-height:1.5">2. Collect 3 identical tiles in the tray to pop them and free up space.</p>
        <p style="margin:0;font-size:0.9rem;line-height:1.5">3. Clear every layer to win! Use Undo, Match 3, or Shuffle anytime.</p>
      `;
    }

    card.append(head, body);
    overlay.appendChild(card);
    this.modalHost.appendChild(overlay);
  }

  private makeSlider(
    label: string,
    val: number,
    onInput: (v: number) => void,
    onChange?: () => void
  ): HTMLDivElement {
    const row = document.createElement('div');
    row.className = 'tm-setting-row';
    const head = document.createElement('div');
    head.className = 'tm-slider-head';
    const pct = document.createElement('span');
    pct.textContent = `${Math.round(val * 100)}%`;
    head.innerHTML = `<span>${label}</span>`;
    head.appendChild(pct);

    const input = document.createElement('input');
    input.type = 'range';
    input.min = '0';
    input.max = '100';
    input.value = String(Math.round(val * 100));
    input.className = 'tm-range';
    input.addEventListener('input', () => {
      pct.textContent = `${input.value}%`;
      onInput(Number(input.value) / 100);
    });
    if (onChange) input.addEventListener('change', onChange);
    row.append(head, input);
    return row;
  }

  private showToast(msg: string): void {
    if (this.toastEl) this.toastEl.remove();
    const t = document.createElement('div');
    t.className = 'tm-toast';
    t.textContent = msg;
    this.rootEl.appendChild(t);
    this.toastEl = t;
    const id = window.setTimeout(() => {
      this.timers.delete(id);
      if (this.toastEl === t) {
        t.remove();
        this.toastEl = null;
      }
    }, 1800);
    this.timers.add(id);
  }

  private spawnBurst(x: number, y: number, color: string, count: number): void {
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 75 + Math.random() * 145;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 65,
        size: 4.5 + Math.random() * 4.5,
        color,
        life: 0,
        maxLife: 520 + Math.random() * 260,
        star: i % 2 === 0,
        rot: Math.random() * Math.PI * 2,
      });
    }
  }

  // =========================
  // RENDER LOOP
  // =========================
  private ensureLoop(): void {
    if (this.rafId !== null || this.destroyed) return;
    this.lastTs = performance.now();
    this.rafId = requestAnimationFrame(this.tick);
  }

  private tick = (now: number): void => {
    this.rafId = null;
    if (this.destroyed || this.paused || this.adPaused) return;
    const dt = Math.min(50, Math.max(0, now - this.lastTs));
    this.lastTs = now;
    const sec = dt / 1000;

    if (this.viewMode === 'play') {
      for (const item of this.tray) {
        if (item.flightT < 1) {
          item.flightT = Math.min(1, item.flightT + dt / 210);
          const t = item.flightT;
          const ease = 1 - Math.pow(1 - t, 3);
          const arcLift = Math.sin(t * Math.PI) * 32;
          item.x = item.startX + (item.targetX - item.startX) * ease;
          item.y = item.startY + (item.targetY - item.startY) * ease - arcLift;
          item.bounceScale = t > 0.78 ? 1 + Math.sin(((t - 0.78) / 0.22) * Math.PI) * 0.16 : 1 + Math.sin(t * Math.PI) * 0.08;
        } else {
          item.x += (item.targetX - item.x) * Math.min(1, dt / 65);
          item.y += (item.targetY - item.y) * Math.min(1, dt / 65);
          item.bounceScale += (1 - item.bounceScale) * Math.min(1, dt / 80);
        }
      }
      for (let i = this.clearingTiles.length - 1; i >= 0; i--) {
        this.clearingTiles[i].progress += dt / 240;
        if (this.clearingTiles[i].progress >= 1) {
          this.clearingTiles.splice(i, 1);
        }
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life += dt;
        p.x += p.vx * sec;
        p.y += p.vy * sec;
        p.vy += 260 * sec;
        if (p.rot !== undefined) p.rot += sec * 7;
        if (p.life >= p.maxLife) this.particles.splice(i, 1);
      }
      for (let i = this.rings.length - 1; i >= 0; i--) {
        this.rings[i].life += dt;
        if (this.rings[i].life >= this.rings[i].maxLife) this.rings.splice(i, 1);
      }
      for (let i = this.popups.length - 1; i >= 0; i--) {
        this.popups[i].life += dt;
        this.popups[i].y -= 42 * sec;
        if (this.popups[i].life >= this.popups[i].maxLife) this.popups.splice(i, 1);
      }
      this.clashVfx.update(sec);
      this.render();
    }

    this.rafId = requestAnimationFrame(this.tick);
  };

  private render(): void {
    if (this.width <= 0 || this.height <= 0) return;
    const ctx = this.ctx;

    ctx.save();
    ctx.scale(this.dpr, this.dpr);
    ctx.clearRect(0, 0, this.width, this.height);

    // Draw board tiles sorted by layer ascending
    const sorted = this.tiles
      .filter((t) => !t.removed)
      .sort((a, b) => a.layer - b.layer || a.gy - b.gy);

    for (const tile of sorted) {
      const pos = this.getTilePos(tile);
      const blocked = this.isTileBlocked(tile);
      this.drawTile(ctx, pos.x, pos.y, this.tileW, this.tileH, tile.typeId, blocked);
    }

    // Draw 7-slot Borderless Sculpted Clash Wood/Ivory Tray!
    const tr = this.trayRect;
    ctx.save();
    // 3D extruded base lip
    ctx.fillStyle = '#9e8868';
    ctx.beginPath();
    ctx.roundRect(tr.x, tr.y + 5, tr.w, tr.h, 20);
    ctx.fill();

    // Carved warm parchment/ivory deck
    ctx.shadowColor = 'rgba(15, 23, 42, 0.28)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 6;
    const trayGrad = ctx.createLinearGradient(tr.x, tr.y, tr.x, tr.y + tr.h);
    trayGrad.addColorStop(0, '#fffdf7');
    trayGrad.addColorStop(1, '#ede1c9');
    ctx.beginPath();
    ctx.roundRect(tr.x, tr.y, tr.w, tr.h, 20);
    ctx.fillStyle = trayGrad;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;

    if (this.tray.length >= TRAY_CAPACITY - 1) {
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#f43f5e';
      ctx.stroke();
    }

    // Recessed warm tan slots + soft danger glow on slots 6-7 when tray >= 5
    const slotW = (tr.w - 16) / TRAY_CAPACITY;
    const inDanger = this.tray.length >= TRAY_CAPACITY - 2;
    const pulse = 0.5 + 0.5 * Math.sin(performance.now() * 0.009);
    for (let i = 0; i < TRAY_CAPACITY; i++) {
      ctx.beginPath();
      const sx = tr.x + 8 + i * slotW + 3;
      const sy = tr.y + 8;
      const sw = slotW - 6;
      const sh = tr.h - 16;
      ctx.roundRect(sx, sy, sw, sh, 10);
      if (inDanger && i >= TRAY_CAPACITY - 2) {
        ctx.fillStyle = `rgba(244, 63, 94, ${0.18 + pulse * 0.22})`;
        ctx.fill();
      } else {
        ctx.fillStyle = '#ddd0b6';
        ctx.fill();
      }
    }
    ctx.restore();

    // Draw tray tiles with elastic flight/landing bounce
    const drawW = Math.min(slotW - 4, this.tileW * 0.84);
    const drawH = drawW * 1.12;
    for (const item of this.tray) {
      ctx.save();
      const cx = item.x + drawW / 2;
      const cy = item.y + drawH / 2;
      ctx.translate(cx, cy);
      ctx.scale(item.bounceScale, item.bounceScale);
      this.drawTile(ctx, -drawW / 2, -drawH / 2, drawW, drawH, item.typeId, false);
      ctx.restore();
    }

    // Draw celebratory match-3 scale-pop clearing tiles
    for (const ct of this.clearingTiles) {
      const p = ct.progress;
      const scale = p < 0.45 ? 1 + (p / 0.45) * 0.28 : Math.max(0, 1.28 * (1 - (p - 0.45) / 0.55));
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - p * 0.85);
      ctx.translate(ct.x + ct.w / 2, ct.y + ct.h / 2);
      ctx.scale(scale, scale);
      ctx.shadowColor = '#fde047';
      ctx.shadowBlur = 16;
      this.drawTile(ctx, -ct.w / 2, -ct.h / 2, ct.w, ct.h, ct.typeId, false);
      ctx.restore();
    }

    // Expanding Match-3 Shockwave Rings
    for (const rg of this.rings) {
      const t = rg.life / rg.maxLife;
      const rad = rg.maxR * (0.2 + 0.8 * (1 - Math.pow(1 - t, 3)));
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

    // Spinning Star Confetti & Sparks
    for (const p of this.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - p.life / p.maxLife);
      ctx.translate(p.x, p.y);
      ctx.fillStyle = p.color;
      if (p.star) {
        ctx.rotate(p.rot ?? 0);
        const rr = p.size * 1.4;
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
        ctx.arc(0, 0, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    this.clashVfx.draw(ctx);

    // Floating Comic Match Callouts
    for (const pop of this.popups) {
      const t = pop.life / pop.maxLife;
      ctx.save();
      ctx.globalAlpha = t < 0.7 ? 1 : Math.max(0, (1 - t) / 0.3);
      ctx.font = '800 20px Fredoka, Nunito, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#240844';
      ctx.strokeText(pop.text, pop.x, pop.y);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    }

    // Controller cursor highlight on focused unlocked tile
    if (this.gpCursorTileId !== null && this.playState === 'playing') {
      const focused = this.tiles.find(
        (t) => t.id === this.gpCursorTileId && !t.removed && !this.isTileBlocked(t)
      );
      if (focused) {
        const pos = this.getTilePos(focused);
        ctx.save();
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 3.5;
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.roundRect(pos.x - 3, pos.y - 3, this.tileW + 6, this.tileH + 9, Math.max(10, this.tileW * 0.24));
        ctx.stroke();
        ctx.restore();
      }
    }

    ctx.restore();
  }

  private drawTile(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    typeId: number,
    blocked: boolean
  ): void {
    const idx = typeId % TILE_TYPES.length;
    const def = TILE_TYPES[idx];
    const r = Math.max(10, w * 0.25);
    const depth = Math.max(7, Math.round(h * 0.125));

    ctx.save();
    // 1. Soft 3D Ambient Occlusion Drop Shadow
    ctx.fillStyle = blocked ? 'rgba(12, 16, 36, 0.2)' : 'rgba(12, 16, 36, 0.34)';
    ctx.beginPath();
    ctx.roundRect(x + 1.5, y + depth + 3, w, h, r);
    ctx.fill();

    // 2. Thick 3D Extruded Warm Porcelain / Tinted Mahjong Clay Base
    const wallGrad = ctx.createLinearGradient(x, y + h - 4, x, y + h + depth);
    wallGrad.addColorStop(0, blocked ? '#9890a6' : '#dfd2b8');
    wallGrad.addColorStop(0.55, blocked ? '#736c82' : '#c2ae8b');
    wallGrad.addColorStop(1, blocked ? '#544e63' : '#967f5c');
    ctx.fillStyle = wallGrad;
    ctx.beginPath();
    ctx.roundRect(x, y + depth, w, h, r);
    ctx.fill();

    // 3. Sculpted Borderless Glossy Ivory Porcelain Cushion Face (zero harsh neon border!)
    const faceGrad = ctx.createLinearGradient(x, y, x, y + h);
    faceGrad.addColorStop(0, blocked ? '#dcd8e2' : '#ffffff');
    faceGrad.addColorStop(0.65, blocked ? '#c7c1d1' : '#fcf8ee');
    faceGrad.addColorStop(1, blocked ? '#b0a9bd' : '#ede2cb');
    ctx.fillStyle = faceGrad;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();

    // 4. Soft Color-Coded Inner Radial Cushion Glow (helps instant eye-scan without harsh rim!)
    const wellGrad = ctx.createRadialGradient(
      x + w * 0.5,
      y + h * 0.5,
      w * 0.04,
      x + w * 0.5,
      y + h * 0.52,
      w * 0.48
    );
    wellGrad.addColorStop(0, '#ffffff');
    wellGrad.addColorStop(0.68, def.tint);
    wellGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = wellGrad;
    ctx.globalAlpha = blocked ? 0.38 : 0.78;
    ctx.beginPath();
    ctx.roundRect(x + 3, y + 3, w - 6, h - 7, Math.max(7, r - 3));
    ctx.fill();
    ctx.globalAlpha = 1;

    // 5. Crisp Top Specular Ceramic Glaze Catchlight
    if (!blocked) {
      const glaze = ctx.createLinearGradient(x, y + 1.5, x, y + h * 0.38);
      glaze.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
      glaze.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = glaze;
      ctx.beginPath();
      ctx.roundRect(x + 4, y + 2, w - 8, h * 0.34, [r - 3, r - 3, r, r]);
      ctx.fill();
    }

    // 6. Genuine Blender 5.3 Cycles 3D Model Icon (graceful fallback if still loading)
    const sprite = TILE_ICON_SPRITES[idx];
    ctx.globalAlpha = blocked ? 0.42 : 1;
    if (sprite && sprite.complete && sprite.naturalWidth > 0) {
      const iconSize = Math.min(w, h) * 0.84;
      const ix = x + (w - iconSize) / 2;
      const iy = y + (h - iconSize) / 2;
      if (!blocked) {
        ctx.shadowColor = 'rgba(32, 20, 8, 0.24)';
        ctx.shadowBlur = 5;
        ctx.shadowOffsetY = 3;
      }
      ctx.drawImage(sprite, ix, iy, iconSize, iconSize);
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;
    } else {
      ctx.font = `${Math.round(w * 0.54)}px "Segoe UI Emoji", "Apple Color Emoji", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(def.icon, x + w / 2, y + h / 2 + 1.5);
    }

    // 7. Rich 3D Covered-Layer Dim Shade
    if (blocked) {
      ctx.globalAlpha = 1;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h + depth, r);
      ctx.fillStyle = 'rgba(18, 16, 40, 0.34)';
      ctx.fill();
    }
    ctx.restore();
  }

  public destroy(): void {
    this.destroyed = true;
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    for (const id of this.timers) window.clearTimeout(id);
    this.timers.clear();
    this.rootEl.removeEventListener('pointerdown', this.onUnlockAudio);
    this.canvas.removeEventListener('pointerdown', this.onCanvasPointerDown);
    window.removeEventListener('keydown', this.onKeyDown);
    this.resizeObserver?.disconnect();
    this.unsubRestart?.();
    this.unsubPause?.();
    this.unsubMute?.();
    this.unsubBack?.();
    this.unsubAd?.();
    this.unsubGamepad?.();
    this.sdk.setBanner?.(false);
    this.audio.dispose();
    if (this.rootEl.parentNode === this.container) {
      this.container.removeChild(this.rootEl);
    }
  }
}
