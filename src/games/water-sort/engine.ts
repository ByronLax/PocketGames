import type { GameSdk } from '../../sdk/gameSdk';
import { ClashVfxSystem } from '../../sdk/clashVfx';
import { publicAssetUrl } from '../../sdk/assetUrl';
import { WaterSortAudio } from './audio';
import { WS_ICONS } from './icons';
import {
  CHALLENGE_CAPACITY,
  DEFAULT_CAPACITY,
  calculateStars,
  cloneTubes,
  computeInitialRevealedIndex,
  findHintMove,
  getLevelConfig,
  getLevelDifficulty,
  getLevelTubes,
  getPourCount,
  hasProductiveMove,
  isLevelSolved,
  isMysteryLevel,
  isTubeFullSolved,
  type HintMove,
} from './levels';
import { drawBottlePreview, renderWaterSortScene } from './renderer';
import {
  BG_THEMES,
  BOTTLE_THEMES,
  LIQUID_PALETTE,
  getBgTheme,
  getBottleTheme,
} from './themes';
import type {
  BgThemeId,
  BottleShapeId,
  CorkAnim,
  LevelDifficulty,
  ModalType,
  Particle,
  PlayState,
  PourAnimation,
  ShakeState,
  SplashRipple,
  Tube,
  TubeRect,
  ViewMode,
  WaterSortSettings,
} from './types';
import './water-sort.css';

const STORAGE_CURRENT_LEVEL = 'currentLevel';
const STORAGE_UNLOCKED_LEVEL = 'unlockedLevel';
const STORAGE_COINS = 'coins';
const STORAGE_STARS = 'stars';
const STORAGE_SELECTED_BOTTLE = 'selectedBottle';
const STORAGE_SELECTED_BG = 'selectedBg';
const STORAGE_UNLOCKED_BOTTLES = 'unlockedBottles';
const STORAGE_UNLOCKED_BGS = 'unlockedBgs';
const STORAGE_SETTINGS = 'settings';

const MAX_EXTRA_TUBES = 2;

export class WaterSortEngine {
  private readonly container: HTMLElement;
  private readonly sdk: GameSdk;
  private readonly audio: WaterSortAudio;

  // Persistent state
  private currentLevel = 1;
  private unlockedLevel = 1;
  private coins = 50;
  private starsByLevel: Record<string, number> = {};
  private selectedBottle: BottleShapeId = 'classic';
  private selectedBg: BgThemeId = 'twilight';
  private unlockedBottles = new Set<BottleShapeId>(['classic']);
  private unlockedBgs = new Set<BgThemeId>(['twilight']);
  private settings: WaterSortSettings = {
    sfxEnabled: true,
    sfxVolume: 0.85,
    bgmVolume: 0.45,
    colorblind: false,
    challengeMode: false,
  };

  // UI & Navigation state
  private viewMode: ViewMode = 'home';
  private activeModal: ModalType = 'none';
  private themeTab: 'bottles' | 'backgrounds' = 'bottles';

  // Active level state
  private tubes: Tube[] = [];
  private levelDifficulty: LevelDifficulty = 'normal';
  private levelIsMystery = false;
  private levelBonusCoins = 0;
  private isDailyChallenge = false;
  private lockedTubeIndex: number | null = null;
  private revealedFrom: number[] | null = null;
  private history: Array<{ tubes: Tube[]; revealedFrom: number[] | null }> = [];
  private moves = 0;
  private extraTubesAdded = 0;
  private rewardedSolvedTubes = new Set<number>();
  private selectedIndex: number | null = null;
  private selectAnimProgress = 0;
  private hintMove: HintMove | null = null;
  private pourAnim: PourAnimation | null = null;
  private shake: ShakeState | null = null;
  private particles: Particle[] = [];
  private ripples: SplashRipple[] = [];
  private corkAnims = new Map<number, CorkAnim>();
  private clashVfx = new ClashVfxSystem();
  private playState: PlayState = 'playing';
  private levelPage = 0;
  private addTubePending = false;

  // Canvas & layout
  private tubeRects: TubeRect[] = [];
  private width = 0;
  private height = 0;
  private dpr = 1;
  private timeSec = 0;

  // DOM Elements
  private rootEl: HTMLDivElement;
  private homeViewEl: HTMLDivElement;
  private playViewEl: HTMLDivElement;
  private canvasWrapEl: HTMLDivElement;
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private modalHostEl: HTMLDivElement;
  private resultHostEl: HTMLDivElement;
  private toastEl: HTMLDivElement | null = null;

  // Dynamic HUD / Home references
  private homeCoinsEl!: HTMLSpanElement;
  private homeStarsEl!: HTMLSpanElement;
  private homeSoundBtn!: HTMLButtonElement;
  private homeModeChipEl!: HTMLDivElement;
  private homePlayLvlEl!: HTMLSpanElement;
  private heroCanvases: HTMLCanvasElement[] = [];

  private hudLevelTextEl!: HTMLSpanElement;
  private hudLevelTagEl!: HTMLSpanElement;
  private hudMovesEl!: HTMLDivElement;
  private hudCoinsEl!: HTMLSpanElement;
  private hudStarsEl!: HTMLSpanElement;
  private hudSoundBtn!: HTMLButtonElement;

  private undoBtn!: HTMLButtonElement;
  private undoBadgeEl!: HTMLSpanElement;
  private hintBtn!: HTMLButtonElement;
  private restartBtn!: HTMLButtonElement;
  private addTubeBtn!: HTMLButtonElement;
  private addTubeBadgeEl!: HTMLSpanElement;

  // Lifecycle & timers
  private rafId: number | null = null;
  private lastTimestamp = 0;
  private paused = false;
  private destroyed = false;
  private timers = new Set<number>();
  private toastTimerId: number | null = null;

  private resizeObserver: ResizeObserver | null = null;
  private unsubRestart: (() => void) | null = null;
  private unsubPause: (() => void) | null = null;
  private unsubMute: (() => void) | null = null;
  private unsubBack: (() => void) | null = null;
  private unsubAdLifecycle: (() => void) | null = null;
  private unsubGamepad: (() => void) | null = null;
  private gpCursorIndex: number | null = null;
  private adPaused = false;

  constructor(container: HTMLElement, sdk: GameSdk) {
    this.container = container;
    this.sdk = sdk;

    this.loadPersistence();

    this.audio = new WaterSortAudio(
      () => this.sdk.isMuted(),
      () => (this.settings.sfxEnabled ? this.settings.sfxVolume : 0),
      () => (this.settings.sfxEnabled ? this.settings.bgmVolume : 0)
    );

    // Build root container
    this.rootEl = document.createElement('div');
    this.rootEl.className = 'ws-root';

    this.homeViewEl = this.buildHomeView();
    this.playViewEl = this.buildPlayView();
    this.modalHostEl = document.createElement('div');
    this.resultHostEl = document.createElement('div');

    this.canvasWrapEl = this.playViewEl.querySelector('.ws-canvas-wrap') as HTMLDivElement;
    this.canvas = this.playViewEl.querySelector('.ws-canvas') as HTMLCanvasElement;
    const ctx = this.canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize 2D canvas context for Water Sort.');
    }
    this.ctx = ctx;

    this.rootEl.append(
      this.homeViewEl,
      this.playViewEl,
      this.resultHostEl,
      this.modalHostEl
    );
    this.container.appendChild(this.rootEl);

    // Event listeners
    this.rootEl.addEventListener('pointerdown', this.onUserGestureUnlock, {
      passive: true,
    });
    this.canvas.addEventListener('pointerdown', this.onCanvasPointerDown);
    window.addEventListener('keydown', this.onKeyDown);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.canvasWrapEl);

    this.unsubRestart = this.sdk.on('restart', () => {
      if (this.viewMode === 'play') {
        this.loadLevel(this.currentLevel);
      }
    });
    this.unsubPause = this.sdk.on('pause', ({ paused }) => {
      this.paused = paused;
      if (paused) {
        this.audio.suspend();
      } else if (!this.destroyed) {
        this.audio.resume();
        this.lastTimestamp = performance.now();
        this.ensureLoop();
      }
    });
    this.unsubMute = this.sdk.on('mute', () => {
      this.audio.syncVolumes();
      this.syncAudioButtons();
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
          this.playState !== 'playing'
        ) {
          return false;
        }
        this.audio.unlock();
        const total = this.tubes.length;
        if (total === 0) return false;
        if (this.gpCursorIndex === null || this.gpCursorIndex >= total) {
          this.gpCursorIndex = 0;
        }
        if (action === 'left') {
          this.gpCursorIndex = (this.gpCursorIndex - 1 + total) % total;
          this.audio.playTap();
          return true;
        }
        if (action === 'right') {
          this.gpCursorIndex = (this.gpCursorIndex + 1) % total;
          this.audio.playTap();
          return true;
        }
        if (action === 'up' || action === 'down') {
          const curRect = this.tubeRects[this.gpCursorIndex];
          if (curRect) {
            const cx = curRect.x + curRect.w / 2;
            const cy = curRect.y + curRect.h / 2;
            let best = -1;
            let bestDist = Infinity;
            for (let i = 0; i < this.tubeRects.length; i++) {
              if (i === this.gpCursorIndex) continue;
              const r = this.tubeRects[i];
              const dy = r.y + r.h / 2 - cy;
              if (action === 'down' && dy <= 24) continue;
              if (action === 'up' && dy >= -24) continue;
              const d = Math.abs(r.x + r.w / 2 - cx) * 2 + Math.abs(dy);
              if (d < bestDist) {
                bestDist = d;
                best = i;
              }
            }
            if (best !== -1) {
              this.gpCursorIndex = best;
              this.audio.playTap();
            }
          }
          return true;
        }
        if (action === 'confirm') {
          if (!this.pourAnim) this.handleTubeInteraction(this.gpCursorIndex);
          return true;
        }
        if (action === 'x') {
          this.onUndoClick();
          return true;
        }
        if (action === 'y') {
          this.onHintClick();
          return true;
        }
        if (action === 'rb') {
          void this.onAddTubeClick();
          return true;
        }
        if (action === 'lb') {
          this.onRestartClick();
          return true;
        }
        return false;
      }) ?? null;

    this.applyThemeBackground();
    this.loadLevel(this.currentLevel, false);
    this.setViewMode('home');
    this.handleResize();
    this.sdk.reportReady('Water Sort');
    this.ensureLoop();
  }

  private get capacity(): number {
    return this.settings.challengeMode ? CHALLENGE_CAPACITY : DEFAULT_CAPACITY;
  }

  private levelStarKey(level: number): string {
    return this.settings.challengeMode ? `c-${level}` : String(level);
  }

  private getTotalStars(): number {
    let total = 0;
    for (const val of Object.values(this.starsByLevel)) {
      if (typeof val === 'number' && Number.isFinite(val)) {
        total += val;
      }
    }
    return total;
  }

  private loadPersistence(): void {
    this.unlockedLevel = Math.max(
      1,
      this.sdk.storage.get<number>(STORAGE_UNLOCKED_LEVEL, 1),
      this.sdk.getBestScore()
    );
    this.currentLevel = Math.min(
      this.unlockedLevel,
      Math.max(1, this.sdk.storage.get<number>(STORAGE_CURRENT_LEVEL, 1))
    );
    const savedCoins = this.sdk.storage.get<number>(STORAGE_COINS, 50);
    this.coins = Number.isFinite(savedCoins) ? Math.max(0, Math.floor(savedCoins)) : 50;

    const savedStars = this.sdk.storage.get<Record<string, number>>(STORAGE_STARS, {});
    this.starsByLevel = savedStars && typeof savedStars === 'object' ? { ...savedStars } : {};

    const savedSettings = this.sdk.storage.get<Partial<WaterSortSettings>>(
      STORAGE_SETTINGS,
      {}
    );
    this.settings = {
      sfxEnabled: savedSettings.sfxEnabled ?? true,
      sfxVolume:
        typeof savedSettings.sfxVolume === 'number'
          ? Math.max(0, Math.min(1, savedSettings.sfxVolume))
          : 0.85,
      bgmVolume:
        typeof savedSettings.bgmVolume === 'number'
          ? Math.max(0, Math.min(1, savedSettings.bgmVolume))
          : 0.45,
      colorblind: savedSettings.colorblind ?? false,
      challengeMode: savedSettings.challengeMode ?? false,
    };

    const savedUnlockedBottles = this.sdk.storage.get<BottleShapeId[]>(
      STORAGE_UNLOCKED_BOTTLES,
      ['classic']
    );
    this.unlockedBottles = new Set<BottleShapeId>(['classic', ...savedUnlockedBottles]);

    const savedUnlockedBgs = this.sdk.storage.get<BgThemeId[]>(
      STORAGE_UNLOCKED_BGS,
      ['twilight']
    );
    this.unlockedBgs = new Set<BgThemeId>(['twilight', ...savedUnlockedBgs]);

    const savedBottle = this.sdk.storage.get<BottleShapeId>(
      STORAGE_SELECTED_BOTTLE,
      'classic'
    );
    this.selectedBottle = BOTTLE_THEMES.some((b) => b.id === savedBottle)
      ? savedBottle
      : 'classic';

    const savedBg = this.sdk.storage.get<BgThemeId>(STORAGE_SELECTED_BG, 'twilight');
    this.selectedBg = BG_THEMES.some((b) => b.id === savedBg) ? savedBg : 'twilight';

    this.syncLevelUnlocks();
  }

  private syncLevelUnlocks(): void {
    let changed = false;
    for (const b of BOTTLE_THEMES) {
      if (this.unlockedLevel >= b.unlockLevel && !this.unlockedBottles.has(b.id)) {
        this.unlockedBottles.add(b.id);
        changed = true;
      }
    }
    for (const bg of BG_THEMES) {
      if (this.unlockedLevel >= bg.unlockLevel && !this.unlockedBgs.has(bg.id)) {
        this.unlockedBgs.add(bg.id);
        changed = true;
      }
    }
    if (changed) {
      this.sdk.storage.set(STORAGE_UNLOCKED_BOTTLES, Array.from(this.unlockedBottles));
      this.sdk.storage.set(STORAGE_UNLOCKED_BGS, Array.from(this.unlockedBgs));
    }
  }

  private saveCoins(): void {
    this.sdk.storage.set(STORAGE_COINS, this.coins);
  }

  private saveSettings(): void {
    this.sdk.storage.set(STORAGE_SETTINGS, this.settings);
  }

  private isSoundOn(): boolean {
    return (
      !this.sdk.isMuted() &&
      this.settings.sfxEnabled &&
      (this.settings.sfxVolume > 0 || this.settings.bgmVolume > 0)
    );
  }

  private toggleSound = (): void => {
    if (this.sdk.isMuted()) {
      this.sdk.setMuted(false);
      this.settings.sfxEnabled = true;
    } else if (!this.settings.sfxEnabled) {
      this.settings.sfxEnabled = true;
    } else {
      this.settings.sfxEnabled = false;
    }
    this.saveSettings();
    this.audio.syncVolumes();
    this.syncAudioButtons();
    if (this.isSoundOn()) {
      this.audio.unlock();
      this.audio.playTap();
    }
  };

  private syncAudioButtons(): void {
    const on = this.isSoundOn();
    const icon = on ? WS_ICONS.soundOn : WS_ICONS.soundOff;
    const label = on ? 'Mute sound' : 'Unmute sound';
    if (this.homeSoundBtn) {
      this.homeSoundBtn.innerHTML = icon;
      this.homeSoundBtn.setAttribute('aria-label', label);
    }
    if (this.hudSoundBtn) {
      this.hudSoundBtn.innerHTML = icon;
      this.hudSoundBtn.setAttribute('aria-label', label);
    }
  }

  private applyThemeBackground(): void {
    const bg = getBgTheme(this.selectedBg);
    this.rootEl.style.background = bg.cssGradient;
    this.rootEl.style.setProperty('--ws-bg-img', bg.bgImage ? `url('${publicAssetUrl(bg.bgImage)}')` : 'none');
    this.rootEl.classList.toggle('ws-theme-light', Boolean(bg.isLight));
    this.audio.setTheme(bg.id);
    this.refreshHeroBottles();
  }

  // =========================
  // DOM CONSTRUCTION
  // =========================
  private buildHomeView(): HTMLDivElement {
    const home = document.createElement('div');
    home.className = 'ws-home';

    const glow = document.createElement('div');
    glow.className = 'ws-home-bg-glow';
    home.appendChild(glow);

    // Top bar
    const top = document.createElement('div');
    top.className = 'ws-home-top';

    const hubBtn = document.createElement('button');
    hubBtn.type = 'button';
    hubBtn.className = 'ws-hub-btn';
    hubBtn.innerHTML = `${WS_ICONS.back}<span>PocketGames Hub</span>`;
    hubBtn.addEventListener('click', () => {
      this.audio.playTap();
      this.sdk.exitToHub?.();
    });

    const pills = document.createElement('div');
    pills.className = 'ws-top-pills';

    const coinPill = document.createElement('div');
    coinPill.className = 'ws-currency-pill';
    coinPill.innerHTML = WS_ICONS.coin;
    this.homeCoinsEl = document.createElement('span');
    coinPill.appendChild(this.homeCoinsEl);

    const starPill = document.createElement('div');
    starPill.className = 'ws-currency-pill';
    starPill.innerHTML = WS_ICONS.star;
    this.homeStarsEl = document.createElement('span');
    starPill.appendChild(this.homeStarsEl);

    this.homeSoundBtn = document.createElement('button');
    this.homeSoundBtn.type = 'button';
    this.homeSoundBtn.className = 'ws-icon-circle';
    this.homeSoundBtn.addEventListener('click', this.toggleSound);

    const settingsBtn = document.createElement('button');
    settingsBtn.type = 'button';
    settingsBtn.className = 'ws-icon-circle';
    settingsBtn.innerHTML = WS_ICONS.settings;
    settingsBtn.setAttribute('aria-label', 'Settings');
    settingsBtn.addEventListener('click', () => {
      this.audio.playTap();
      this.openModal('settings');
    });

    pills.append(coinPill, starPill, this.homeSoundBtn, settingsBtn);
    top.append(hubBtn, pills);

    // Center hero
    const hero = document.createElement('div');
    hero.className = 'ws-home-hero';

    this.homeModeChipEl = document.createElement('div');
    this.homeModeChipEl.className = 'ws-mode-chip';

    const title = document.createElement('h1');
    title.className = 'ws-logo-title';
    title.textContent = 'WATER SORT';

    const sub = document.createElement('p');
    sub.className = 'ws-logo-sub';
    sub.textContent = 'Pour, match & relax — no timer, pure puzzle';

    const showcase = document.createElement('div');
    showcase.className = 'ws-hero-showcase';
    this.heroCanvases = [];
    for (let i = 0; i < 3; i++) {
      const c = document.createElement('canvas');
      c.className = 'ws-hero-bottle-canvas';
      showcase.appendChild(c);
      this.heroCanvases.push(c);
    }

    hero.append(this.homeModeChipEl, title, sub, showcase);

    // Bottom CTAs
    const actions = document.createElement('div');
    actions.className = 'ws-home-actions';

    const playCta = document.createElement('button');
    playCta.type = 'button';
    playCta.className = 'ws-play-cta';
    const playMain = document.createElement('span');
    playMain.className = 'ws-play-cta-main';
    playMain.innerHTML = `${WS_ICONS.play}<span>PLAY</span>`;
    this.homePlayLvlEl = document.createElement('span');
    this.homePlayLvlEl.className = 'ws-play-cta-lvl';
    playCta.append(playMain, this.homePlayLvlEl);
    playCta.addEventListener('click', () => {
      this.audio.playSelect();
      this.setViewMode('play');
    });

    const secondaryRow = document.createElement('div');
    secondaryRow.className = 'ws-secondary-row';

    const levelsTile = this.createLobbyTile(WS_ICONS.levels, 'Levels', () => {
      this.audio.playTap();
      this.openModal('levels');
    });
    const dailyTile = this.createLobbyTile(WS_ICONS.sparkles, 'Daily +50', () => {
      this.audio.playSelect();
      this.startDailyAlchemist();
    });
    const themesTile = this.createLobbyTile(WS_ICONS.themes, 'Themes', () => {
      this.audio.playTap();
      this.openModal('themes');
    });

    secondaryRow.append(dailyTile, levelsTile, themesTile);
    actions.append(playCta, secondaryRow);

    home.append(top, hero, actions);
    return home;
  }

  private createLobbyTile(
    icon: string,
    label: string,
    onClick: () => void
  ): HTMLButtonElement {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'ws-lobby-tile';
    btn.innerHTML = `<span class="ws-lobby-tile-icon">${icon}</span><span class="ws-lobby-tile-label">${label}</span>`;
    btn.addEventListener('click', onClick);
    return btn;
  }

  private buildPlayView(): HTMLDivElement {
    const play = document.createElement('div');
    play.className = 'ws-play';

    // Minimal top HUD
    const hud = document.createElement('header');
    hud.className = 'ws-hud';

    const left = document.createElement('div');
    left.className = 'ws-hud-left';

    const backHomeBtn = document.createElement('button');
    backHomeBtn.type = 'button';
    backHomeBtn.className = 'ws-icon-circle';
    backHomeBtn.innerHTML = WS_ICONS.home;
    backHomeBtn.setAttribute('aria-label', 'Back to Water Sort Home');
    backHomeBtn.title = 'Home';
    backHomeBtn.addEventListener('click', () => {
      this.audio.playTap();
      this.setViewMode('home');
    });

    left.appendChild(backHomeBtn);

    const centerWrap = document.createElement('div');
    centerWrap.className = 'ws-hud-center';

    const levelPill = document.createElement('button');
    levelPill.type = 'button';
    levelPill.className = 'ws-level-pill';
    levelPill.setAttribute('aria-label', 'Choose level');
    this.hudLevelTextEl = document.createElement('span');
    this.hudLevelTagEl = document.createElement('span');
    this.hudLevelTagEl.className = 'ws-level-tag';
    levelPill.append(this.hudLevelTextEl, this.hudLevelTagEl);
    levelPill.addEventListener('click', () => {
      this.audio.playTap();
      this.openModal('levels');
    });

    this.hudMovesEl = document.createElement('div');
    this.hudMovesEl.className = 'ws-moves-sub';

    centerWrap.append(levelPill, this.hudMovesEl);

    const right = document.createElement('div');
    right.className = 'ws-hud-right';

    const coinPill = document.createElement('div');
    coinPill.className = 'ws-currency-pill';
    coinPill.innerHTML = WS_ICONS.coin;
    this.hudCoinsEl = document.createElement('span');
    coinPill.appendChild(this.hudCoinsEl);

    const starPill = document.createElement('div');
    starPill.className = 'ws-currency-pill';
    starPill.innerHTML = WS_ICONS.star;
    this.hudStarsEl = document.createElement('span');
    starPill.appendChild(this.hudStarsEl);

    this.hudSoundBtn = document.createElement('button');
    this.hudSoundBtn.type = 'button';
    this.hudSoundBtn.className = 'ws-icon-circle';
    this.hudSoundBtn.addEventListener('click', this.toggleSound);

    const settingsBtn = document.createElement('button');
    settingsBtn.type = 'button';
    settingsBtn.className = 'ws-icon-circle';
    settingsBtn.innerHTML = WS_ICONS.settings;
    settingsBtn.setAttribute('aria-label', 'Settings');
    settingsBtn.addEventListener('click', () => {
      this.audio.playTap();
      this.openModal('settings');
    });

    right.append(coinPill, starPill, this.hudSoundBtn, settingsBtn);
    hud.append(left, centerWrap, right);

    // Canvas stage
    const canvasWrap = document.createElement('div');
    canvasWrap.className = 'ws-canvas-wrap';
    const canvas = document.createElement('canvas');
    canvas.className = 'ws-canvas';
    canvas.setAttribute('role', 'application');
    canvas.setAttribute('aria-label', 'Water Sort puzzle board — tap or use arrow keys to select and pour tubes');
    canvasWrap.appendChild(canvas);

    // Bottom helper dock
    const dock = document.createElement('div');
    dock.className = 'ws-dock';

    this.undoBtn = document.createElement('button');
    this.undoBtn.type = 'button';
    this.undoBtn.className = 'ws-dock-btn ws-dock-undo';
    this.undoBtn.innerHTML = `<span class="ws-dock-icon">${WS_ICONS.undo}</span><span class="ws-dock-label">Undo</span>`;
    this.undoBadgeEl = document.createElement('span');
    this.undoBadgeEl.className = 'ws-dock-badge';
    this.undoBtn.appendChild(this.undoBadgeEl);
    this.undoBtn.addEventListener('click', this.onUndoClick);

    this.hintBtn = document.createElement('button');
    this.hintBtn.type = 'button';
    this.hintBtn.className = 'ws-dock-btn ws-dock-hint';
    this.hintBtn.innerHTML = `<span class="ws-dock-icon">${WS_ICONS.hint}</span><span class="ws-dock-label">Hint</span>`;
    this.hintBtn.addEventListener('click', this.onHintClick);

    this.restartBtn = document.createElement('button');
    this.restartBtn.type = 'button';
    this.restartBtn.className = 'ws-dock-btn ws-dock-restart';
    this.restartBtn.innerHTML = `<span class="ws-dock-icon">${WS_ICONS.restart}</span><span class="ws-dock-label">Restart</span>`;
    this.restartBtn.addEventListener('click', this.onRestartClick);

    this.addTubeBtn = document.createElement('button');
    this.addTubeBtn.type = 'button';
    this.addTubeBtn.className = 'ws-dock-btn is-highlight ws-dock-tube';
    this.addTubeBtn.innerHTML = `<span class="ws-dock-icon">${WS_ICONS.addTube}</span><span class="ws-dock-label">+ Tube</span>`;
    this.addTubeBadgeEl = document.createElement('span');
    this.addTubeBadgeEl.className = 'ws-dock-badge';
    this.addTubeBtn.appendChild(this.addTubeBadgeEl);
    this.addTubeBtn.addEventListener('click', () => {
      void this.onAddTubeClick();
    });

    const themesBtn = document.createElement('button');
    themesBtn.type = 'button';
    themesBtn.className = 'ws-dock-btn ws-dock-themes';
    themesBtn.innerHTML = `<span class="ws-dock-icon">${WS_ICONS.themes}</span><span class="ws-dock-label">Themes</span>`;
    themesBtn.addEventListener('click', () => {
      this.audio.playTap();
      this.openModal('themes');
    });

    dock.append(this.undoBtn, this.hintBtn, this.addTubeBtn, this.restartBtn, themesBtn);

    play.append(hud, canvasWrap, dock);
    return play;
  }

  private refreshHeroBottles(): void {
    const samples: readonly number[][] = [
      [0, 0, 1, 1],
      [2, 3, 4, 2],
      [5, 6, 7, 5],
    ];
    this.heroCanvases.forEach((canvas, idx) => {
      drawBottlePreview(
        canvas,
        this.selectedBottle,
        this.selectedBg,
        samples[idx],
        4,
        true
      );
    });
  }

  private setViewMode(mode: ViewMode): void {
    this.viewMode = mode;
    this.homeViewEl.style.display = mode === 'home' ? 'flex' : 'none';
    this.playViewEl.style.display = mode === 'play' ? 'flex' : 'none';
    this.syncUI();

    if (mode === 'home') {
      this.refreshHeroBottles();
    } else {
      this.handleResize();
    }
  }

  private syncUI(): void {
    const totalStars = this.getTotalStars();

    this.homeCoinsEl.textContent = String(this.coins);
    this.homeStarsEl.textContent = String(totalStars);
    this.homePlayLvlEl.textContent = `Level ${this.currentLevel}`;

    if (this.settings.challengeMode) {
      this.homeModeChipEl.innerHTML = `${WS_ICONS.star}<span>5-Segment Challenge</span>`;
      this.homeModeChipEl.classList.add('is-challenge');
    } else {
      this.homeModeChipEl.innerHTML = `${WS_ICONS.drop}<span>4-Segment Classic</span>`;
      this.homeModeChipEl.classList.remove('is-challenge');
    }

    this.hudLevelTextEl.textContent = this.isDailyChallenge ? 'Daily Alchemist' : `Level ${this.currentLevel}`;
    this.hudLevelTagEl.className = 'ws-level-tag';
    if (this.levelDifficulty === 'super-hard') {
      this.hudLevelTagEl.textContent = 'SUPER';
      this.hudLevelTagEl.classList.add('is-super');
      this.hudLevelTagEl.style.display = 'inline-block';
    } else if (this.levelDifficulty === 'hard') {
      this.hudLevelTagEl.textContent = 'HARD';
      this.hudLevelTagEl.classList.add('is-hard');
      this.hudLevelTagEl.style.display = 'inline-block';
    } else if (this.levelIsMystery) {
      this.hudLevelTagEl.textContent = '?';
      this.hudLevelTagEl.classList.add('is-mystery');
      this.hudLevelTagEl.style.display = 'inline-block';
    } else if (this.settings.challengeMode) {
      this.hudLevelTagEl.textContent = '5-SEG';
      this.hudLevelTagEl.style.display = 'inline-block';
    } else {
      this.hudLevelTagEl.style.display = 'none';
    }

    this.hudCoinsEl.textContent = String(this.coins);
    this.hudStarsEl.textContent = String(totalStars);

    const colorCount = Math.max(1, this.tubes.filter((t) => t.length > 0).length);
    const liveStars = calculateStars(this.moves, colorCount, this.capacity);
    this.hudMovesEl.textContent = `${this.moves} ${this.moves === 1 ? 'move' : 'moves'} • ${'★'.repeat(liveStars)}`;

    this.undoBtn.disabled = this.history.length === 0 || this.pourAnim !== null;
    this.hintBtn.disabled = this.pourAnim !== null || this.playState !== 'playing';
    if (this.history.length > 0) {
      this.undoBadgeEl.textContent = String(this.history.length);
      this.undoBadgeEl.style.display = 'grid';
    } else {
      this.undoBadgeEl.style.display = 'none';
    }

    const remainingExtra = Math.max(0, MAX_EXTRA_TUBES - this.extraTubesAdded);
    this.addTubeBtn.disabled =
      remainingExtra <= 0 ||
      this.pourAnim !== null ||
      this.playState === 'won' ||
      this.addTubePending;
    this.addTubeBadgeEl.textContent = this.coins >= 30 ? '30🪙' : `+${remainingExtra}`;
    this.addTubeBadgeEl.style.display = remainingExtra > 0 ? 'grid' : 'none';

    this.syncAudioButtons();
  }

  // =========================
  // MODALS
  // =========================
  private openModal(modal: ModalType): void {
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
    backdrop.className = 'ws-modal-backdrop';
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) {
        this.audio.playTap();
        this.closeModal();
      }
    });

    const modal = document.createElement('div');
    modal.className = 'ws-modal';
    modal.setAttribute('role', 'dialog');

    const header = document.createElement('div');
    header.className = 'ws-modal-header';

    const title = document.createElement('h3');
    title.className = 'ws-modal-title';

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'ws-modal-close';
    closeBtn.innerHTML = WS_ICONS.close;
    closeBtn.setAttribute('aria-label', 'Close');
    closeBtn.addEventListener('click', () => {
      this.audio.playTap();
      this.closeModal();
    });

    header.append(title, closeBtn);

    const body = document.createElement('div');
    body.className = 'ws-modal-body';

    if (this.activeModal === 'levels') {
      title.textContent = this.settings.challengeMode
        ? 'Select Level (5-Segment)'
        : 'Select Level';
      this.populateLevelsModal(body);
    } else if (this.activeModal === 'themes') {
      title.innerHTML = `<span class="ws-inline-btn-content"><span>Themes</span><span>•</span>${WS_ICONS.coin}<span>${this.coins}</span></span>`;
      this.populateThemesModal(body);
    } else if (this.activeModal === 'howto') {
      title.textContent = 'How to Play';
      this.populateHowToModal(body);
    } else if (this.activeModal === 'settings') {
      title.textContent = 'Settings';
      this.populateSettingsModal(body);
    }

    modal.append(header, body);
    backdrop.appendChild(modal);
    this.modalHostEl.appendChild(backdrop);
  }

  private populateLevelsModal(body: HTMLDivElement): void {
    const totalLevels = Math.max(120, this.unlockedLevel + 10);
    const pageSize = 30;
    const totalPages = Math.ceil(totalLevels / pageSize);
    const activePage = Math.min(totalPages - 1, Math.max(0, this.levelPage));

    const tabs = document.createElement('div');
    tabs.className = 'ws-page-tabs';
    for (let p = 0; p < totalPages; p++) {
      const s = p * pageSize + 1;
      const e = Math.min(totalLevels, s + pageSize - 1);
      const tb = document.createElement('button');
      tb.type = 'button';
      tb.className = `ws-page-tab${p === activePage ? ' is-active' : ''}`;
      tb.textContent = `${s}–${e}`;
      tb.addEventListener('click', () => {
        this.audio.playTap();
        this.levelPage = p;
        this.renderModal();
      });
      tabs.appendChild(tb);
    }
    body.appendChild(tabs);

    const grid = document.createElement('div');
    grid.className = 'ws-level-grid';

    const startLvl = activePage * pageSize + 1;
    const endLvl = Math.min(totalLevels, startLvl + pageSize - 1);
    for (let lvl = startLvl; lvl <= endLvl; lvl++) {
      const locked = lvl > this.unlockedLevel;
      const stars = this.starsByLevel[this.levelStarKey(lvl)] ?? 0;
      const isCurrent = lvl === this.currentLevel;

      const cell = document.createElement('button');
      cell.type = 'button';
      cell.className = 'ws-level-cell';
      if (locked) cell.classList.add('is-locked');
      else if (isCurrent) cell.classList.add('is-current');
      else if (stars > 0) cell.classList.add('is-cleared');
      cell.disabled = locked;

      const num = document.createElement('span');
      num.className = 'ws-level-num';
      num.textContent = String(lvl);

      const starEl = document.createElement('span');
      starEl.className = 'ws-level-stars';
      if (locked) {
        starEl.innerHTML = WS_ICONS.lock;
      } else {
        starEl.textContent =
          stars > 0 ? '★'.repeat(stars) + '☆'.repeat(3 - stars) : '• • •';
        if (stars === 0) starEl.style.color = 'rgba(148, 163, 184, 0.55)';
      }

      cell.append(num, starEl);

      const diff = getLevelDifficulty(lvl);
      const mystery = isMysteryLevel(lvl);
      if (diff === 'super-hard' || diff === 'hard' || mystery) {
        const badge = document.createElement('span');
        badge.className = 'ws-cell-badge';
        if (diff === 'super-hard') {
          badge.classList.add('is-super');
          badge.textContent = 'S';
        } else if (diff === 'hard') {
          badge.classList.add('is-hard');
          badge.textContent = 'H';
        } else {
          badge.classList.add('is-mystery');
          badge.textContent = '?';
        }
        cell.appendChild(badge);
      }
      if (!locked) {
        cell.addEventListener('click', () => {
          this.audio.playSelect();
          this.closeModal();
          this.loadLevel(lvl);
          this.setViewMode('play');
        });
      }
      grid.appendChild(cell);
    }

    body.appendChild(grid);
  }

  private populateThemesModal(body: HTMLDivElement): void {
    // Live preview box
    const previewBox = document.createElement('div');
    previewBox.className = 'ws-theme-preview-box';

    const previewCanvas = document.createElement('canvas');
    previewCanvas.className = 'ws-theme-preview-canvas';

    const info = document.createElement('div');
    info.className = 'ws-theme-preview-info';
    const curBottle = getBottleTheme(this.selectedBottle);
    const curBg = getBgTheme(this.selectedBg);
    info.innerHTML = `
      <h4>${curBottle.name} + ${curBg.name}</h4>
      <p>Unlock themes automatically as you level up, or unlock early using coins earned from clearing puzzles.</p>
    `;

    previewBox.append(previewCanvas, info);
    body.appendChild(previewBox);

    // Defer preview draw until attached to DOM
    requestAnimationFrame(() => {
      if (!this.destroyed && previewCanvas.isConnected) {
        drawBottlePreview(
          previewCanvas,
          this.selectedBottle,
          this.selectedBg,
          [0, 1, 2, 3],
          4
        );
      }
    });

    // Tabs
    const tabs = document.createElement('div');
    tabs.className = 'ws-tabs';

    const bottleTabBtn = document.createElement('button');
    bottleTabBtn.type = 'button';
    bottleTabBtn.className = `ws-tab-btn${this.themeTab === 'bottles' ? ' is-active' : ''}`;
    bottleTabBtn.innerHTML = `${WS_ICONS.bottle}<span>Bottles</span>`;
    bottleTabBtn.addEventListener('click', () => {
      this.audio.playTap();
      this.themeTab = 'bottles';
      this.renderModal();
    });

    const bgTabBtn = document.createElement('button');
    bgTabBtn.type = 'button';
    bgTabBtn.className = `ws-tab-btn${this.themeTab === 'backgrounds' ? ' is-active' : ''}`;
    bgTabBtn.innerHTML = `${WS_ICONS.sparkles}<span>Backgrounds</span>`;
    bgTabBtn.addEventListener('click', () => {
      this.audio.playTap();
      this.themeTab = 'backgrounds';
      this.renderModal();
    });

    tabs.append(bottleTabBtn, bgTabBtn);
    body.appendChild(tabs);

    // Cards grid
    const grid = document.createElement('div');
    grid.className = 'ws-theme-grid';

    if (this.themeTab === 'bottles') {
      for (const b of BOTTLE_THEMES) {
        const unlocked =
          this.unlockedBottles.has(b.id) || this.unlockedLevel >= b.unlockLevel;
        const equipped = this.selectedBottle === b.id;

        const card = document.createElement('div');
        card.className = `ws-theme-card${equipped ? ' is-selected' : ''}`;

        const thumb = document.createElement('canvas');
        thumb.className = 'ws-theme-thumb';
        requestAnimationFrame(() => {
          if (!this.destroyed && thumb.isConnected) {
            drawBottlePreview(thumb, b.id, this.selectedBg, [1, 2, 0, 4], 4);
          }
        });

        const name = document.createElement('div');
        name.className = 'ws-theme-name';
        name.textContent = b.name;

        const actionBtn = document.createElement('button');
        actionBtn.type = 'button';
        actionBtn.className = 'ws-theme-action';

        if (equipped) {
          actionBtn.classList.add('is-equipped');
          actionBtn.textContent = '✓ Equipped';
        } else if (unlocked) {
          actionBtn.textContent = 'Equip';
          actionBtn.addEventListener('click', () => {
            this.audio.playSelect();
            this.selectedBottle = b.id;
            this.sdk.storage.set(STORAGE_SELECTED_BOTTLE, b.id);
            this.applyThemeBackground();
            this.renderModal();
          });
        } else if (this.coins >= b.coinCost) {
          actionBtn.classList.add('is-buy');
          actionBtn.innerHTML = `<span class="ws-inline-btn-content">${WS_ICONS.coin}<span>${b.coinCost} Unlock</span></span>`;
          actionBtn.addEventListener('click', () => {
            this.coins -= b.coinCost;
            this.unlockedBottles.add(b.id);
            this.selectedBottle = b.id;
            this.saveCoins();
            this.sdk.storage.set(
              STORAGE_UNLOCKED_BOTTLES,
              Array.from(this.unlockedBottles)
            );
            this.sdk.storage.set(STORAGE_SELECTED_BOTTLE, b.id);
            this.audio.playCoin();
            this.applyThemeBackground();
            this.syncUI();
            this.renderModal();
            this.showToast(`Unlocked ${b.name}!`);
          });
        } else {
          actionBtn.classList.add('is-locked');
          actionBtn.textContent = `Lvl ${b.unlockLevel} • ${b.coinCost} coins`;
          actionBtn.disabled = true;
        }

        card.append(thumb, name, actionBtn);
        grid.appendChild(card);
      }
    } else {
      for (const bg of BG_THEMES) {
        const unlocked =
          this.unlockedBgs.has(bg.id) || this.unlockedLevel >= bg.unlockLevel;
        const equipped = this.selectedBg === bg.id;

        const card = document.createElement('div');
        card.className = `ws-theme-card${equipped ? ' is-selected' : ''}`;

        const thumb = document.createElement('canvas');
        thumb.className = 'ws-theme-thumb';
        requestAnimationFrame(() => {
          if (!this.destroyed && thumb.isConnected) {
            drawBottlePreview(thumb, this.selectedBottle, bg.id, [3, 1, 5, 3], 4);
          }
        });

        const name = document.createElement('div');
        name.className = 'ws-theme-name';
        name.textContent = bg.name;

        const actionBtn = document.createElement('button');
        actionBtn.type = 'button';
        actionBtn.className = 'ws-theme-action';

        if (equipped) {
          actionBtn.classList.add('is-equipped');
          actionBtn.textContent = '✓ Equipped';
        } else if (unlocked) {
          actionBtn.textContent = 'Equip';
          actionBtn.addEventListener('click', () => {
            this.audio.playSelect();
            this.selectedBg = bg.id;
            this.sdk.storage.set(STORAGE_SELECTED_BG, bg.id);
            this.applyThemeBackground();
            this.renderModal();
          });
        } else if (this.coins >= bg.coinCost) {
          actionBtn.classList.add('is-buy');
          actionBtn.innerHTML = `<span class="ws-inline-btn-content">${WS_ICONS.coin}<span>${bg.coinCost} Unlock</span></span>`;
          actionBtn.addEventListener('click', () => {
            this.coins -= bg.coinCost;
            this.unlockedBgs.add(bg.id);
            this.selectedBg = bg.id;
            this.saveCoins();
            this.sdk.storage.set(
              STORAGE_UNLOCKED_BGS,
              Array.from(this.unlockedBgs)
            );
            this.sdk.storage.set(STORAGE_SELECTED_BG, bg.id);
            this.audio.playCoin();
            this.applyThemeBackground();
            this.syncUI();
            this.renderModal();
            this.showToast(`Unlocked ${bg.name}!`);
          });
        } else {
          actionBtn.classList.add('is-locked');
          actionBtn.textContent = `Lvl ${bg.unlockLevel} • ${bg.coinCost} coins`;
          actionBtn.disabled = true;
        }

        card.append(thumb, name, actionBtn);
        grid.appendChild(card);
      }
    }

    body.appendChild(grid);
  }

  private populateHowToModal(body: HTMLDivElement): void {
    const list = document.createElement('div');
    list.className = 'ws-howto-list';

    const steps = [
      'Tap any bottle to lift it, then tap another bottle to pour its top liquid layer.',
      'You can only pour onto the same top color or into an empty bottle with space.',
      'Fill each bottle with a single color to seal it with a golden cork and earn coins.',
      'Stuck? Use Undo, Restart, or + Tube anytime — there is no timer and no penalty.',
    ];

    steps.forEach((text, idx) => {
      const item = document.createElement('div');
      item.className = 'ws-howto-item';
      item.innerHTML = `<span class="ws-howto-num">${idx + 1}</span><p>${text}</p>`;
      list.appendChild(item);
    });

    body.appendChild(list);
  }

  private populateSettingsModal(body: HTMLDivElement): void {
    const list = document.createElement('div');
    list.className = 'ws-setting-list';

    // Background Music Volume Slider
    list.appendChild(
      this.createVolumeSliderRow(
        'Background Music',
        'Calm ambient spa melody',
        this.settings.bgmVolume,
        (val) => {
          if (this.sdk.isMuted() && val > 0) this.sdk.setMuted(false);
          if (!this.settings.sfxEnabled && val > 0) this.settings.sfxEnabled = true;
          this.settings.bgmVolume = val;
          this.saveSettings();
          this.audio.unlock();
          this.audio.syncVolumes();
          this.syncAudioButtons();
        }
      )
    );

    // Sound Effects Volume Slider
    list.appendChild(
      this.createVolumeSliderRow(
        'Sound Effects',
        'Water pours, pops, and chimes',
        this.settings.sfxVolume,
        (val) => {
          if (this.sdk.isMuted() && val > 0) this.sdk.setMuted(false);
          if (!this.settings.sfxEnabled && val > 0) this.settings.sfxEnabled = true;
          this.settings.sfxVolume = val;
          this.saveSettings();
          this.audio.unlock();
          this.audio.syncVolumes();
          this.syncAudioButtons();
        },
        () => {
          if (this.settings.sfxVolume > 0) this.audio.playSelect();
        }
      )
    );

    // Colorblind / Symbol Assist
    list.appendChild(
      this.createSettingRow(
        'Colorblind Symbols',
        'Show distinct shapes (● ▲ ■ ◆) on each liquid',
        this.settings.colorblind,
        () => {
          this.settings.colorblind = !this.settings.colorblind;
          this.saveSettings();
          this.audio.playTap();
          this.renderModal();
        }
      )
    );

    // 5-Segment Challenge Mode
    list.appendChild(
      this.createSettingRow(
        '5-Segment Challenge',
        'Deeper 5-layer bottles for extra puzzle challenge',
        this.settings.challengeMode,
        () => {
          this.settings.challengeMode = !this.settings.challengeMode;
          this.saveSettings();
          this.audio.playTap();
          this.loadLevel(this.currentLevel);
          this.syncUI();
          this.renderModal();
          this.showToast(
            this.settings.challengeMode
              ? '5-Segment Challenge Mode ON'
              : '4-Segment Classic Mode ON'
          );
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
    row.className = 'ws-setting-row ws-slider-row';

    const top = document.createElement('div');
    top.className = 'ws-slider-head';

    const info = document.createElement('div');
    info.className = 'ws-setting-info';
    info.innerHTML = `<strong>${title}</strong><span>${desc}</span>`;

    const pct = document.createElement('span');
    pct.className = 'ws-slider-pct';
    pct.textContent = `${Math.round(initialValue * 100)}%`;

    top.append(info, pct);

    const slider = document.createElement('input');
    slider.type = 'range';
    slider.min = '0';
    slider.max = '100';
    slider.step = '1';
    slider.value = String(Math.round(initialValue * 100));
    slider.className = 'ws-range';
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
    row.className = 'ws-setting-row';

    const info = document.createElement('div');
    info.className = 'ws-setting-info';
    info.innerHTML = `<strong>${title}</strong><span>${desc}</span>`;

    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = `ws-toggle${checked ? ' is-on' : ''}`;
    toggle.setAttribute('role', 'switch');
    toggle.setAttribute('aria-checked', String(checked));
    toggle.setAttribute('aria-label', title);
    toggle.addEventListener('click', onToggle);

    row.append(info, toggle);
    return row;
  }

  // =========================
  // LEVEL & GAMEPLAY LOGIC
  // =========================
  private startDailyAlchemist(): void {
    const d = new Date();
    const daySeed = d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
    const dailyLvl = 25 + (daySeed % 90);
    this.isDailyChallenge = true;
    this.loadLevel(dailyLvl, false);
    this.levelBonusCoins = 50;
    this.setViewMode('play');
    this.showToast('Daily Alchemist Challenge — Clear for +50 Coins!');
  }

  private loadLevel(level: number, report = true): void {
    if (report) this.isDailyChallenge = false;
    const config = getLevelConfig(level, this.capacity);
    this.currentLevel = config.level;
    this.tubes = config.tubes;
    this.levelDifficulty = config.difficulty;
    this.levelIsMystery = config.isMystery;
    this.levelBonusCoins = config.bonusCoins;
    // Padlocked Bonus Tube on Hard / Super-Hard levels (lvl >= 5) — unlocks automatically on your 1st sealed bottle!
    this.lockedTubeIndex = null;
    if (this.currentLevel >= 5 && (this.levelDifficulty === 'hard' || this.levelDifficulty === 'super-hard')) {
      this.tubes.push([]);
      this.lockedTubeIndex = this.tubes.length - 1;
    }
    this.revealedFrom = config.isMystery
      ? this.tubes.map((t) => computeInitialRevealedIndex(t))
      : null;
    this.history = [];
    this.moves = 0;
    this.extraTubesAdded = 0;
    this.rewardedSolvedTubes.clear();
    this.selectedIndex = null;
    this.selectAnimProgress = 0;
    this.hintMove = null;
    this.pourAnim = null;
    this.shake = null;
    this.particles = [];
    this.ripples = [];
    this.corkAnims.clear();
    this.playState = 'playing';

    this.sdk.storage.set(STORAGE_CURRENT_LEVEL, this.currentLevel);
    this.sdk.setBestScore(this.unlockedLevel);
    if (report) {
      this.sdk.reportScore(this.currentLevel, {
        unlockedLevel: this.unlockedLevel,
        moves: this.moves,
        challengeMode: this.settings.challengeMode,
        difficulty: this.levelDifficulty,
        isMystery: this.levelIsMystery,
      });
    }

    this.hideResultOverlay();
    this.computeLayout();
    this.syncUI();

    if (report && this.viewMode === 'play') {
      if (this.levelDifficulty === 'super-hard') {
        this.showToast(
          this.levelIsMystery
            ? 'Super Hard Mystery Level! (+30 bonus coins)'
            : 'Super Hard Level! (+20 bonus coins)'
        );
      } else if (this.levelDifficulty === 'hard') {
        this.showToast('Hard Milestone Level! (+10 bonus coins)');
      } else if (this.levelIsMystery) {
        this.showToast('Mystery Level — pour to reveal ? layers!');
      }
    }
  }

  private handleResize(): void {
    const rect = this.canvasWrapEl.getBoundingClientRect();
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
    const count = this.tubes.length;
    if (count === 0 || this.width <= 0 || this.height <= 0) {
      this.tubeRects = [];
      return;
    }

    const rows = count <= 5 ? 1 : 2;
    const topCount = rows === 1 ? count : Math.ceil(count / 2);
    const bottomCount = rows === 1 ? 0 : count - topCount;
    const maxCols = Math.max(topCount, bottomCount);

    // Reserve safe top & bottom space for minimal HUD + move counter and bottom dock
    const topInset = 86;
    const bottomInset = 98;
    const padX = Math.max(16, this.width * 0.055);
    const availW = Math.max(120, this.width - padX * 2);
    const availH = Math.max(160, this.height - topInset - bottomInset);

    const gapX = Math.min(24, Math.max(10, availW * 0.038));
    const gapY = rows === 2 ? Math.min(46, Math.max(26, availH * 0.095)) : 0;

    let tubeW = (availW - gapX * (maxCols - 1)) / maxCols;
    tubeW = Math.min(92, Math.max(32, tubeW));

    let tubeH = rows === 1 ? Math.min(290, availH * 0.66) : (availH - gapY) / 2;
    tubeH = Math.min(tubeW * 3.2, Math.max(116, tubeH));
    tubeW = Math.min(tubeW, tubeH / 2.45);

    const totalH = rows === 1 ? tubeH : tubeH * 2 + gapY;
    const startY = topInset + (availH - totalH) / 2 + 8;

    const rects: TubeRect[] = [];
    for (let r = 0; r < rows; r++) {
      const rowCount = r === 0 ? topCount : bottomCount;
      const rowW = rowCount * tubeW + (rowCount - 1) * gapX;
      const startX = (this.width - rowW) / 2;
      const y = startY + r * (tubeH + gapY);

      for (let c = 0; c < rowCount; c++) {
        rects.push({
          x: startX + c * (tubeW + gapX),
          y,
          w: tubeW,
          h: tubeH,
        });
      }
    }

    this.tubeRects = rects;
  }

  private onUserGestureUnlock = (): void => {
    this.audio.unlock();
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    if (this.destroyed) return;
    if (e.key === 'Escape' && this.activeModal !== 'none') {
      this.closeModal();
      return;
    }
    if (
      this.viewMode === 'play' &&
      this.activeModal === 'none' &&
      (e.key === 'z' || e.key === 'Z') &&
      (e.ctrlKey || e.metaKey || !e.altKey)
    ) {
      if (this.history.length > 0 && !this.pourAnim) {
        e.preventDefault();
        this.onUndoClick();
      }
    }
  };

  private onUndoClick = (): void => {
    if (this.pourAnim || this.history.length === 0) return;
    const prev = this.history.pop();
    if (!prev) return;

    this.tubes = prev.tubes;
    this.revealedFrom = prev.revealedFrom;
    this.moves = Math.max(0, this.moves - 1);
    this.selectedIndex = null;
    this.selectAnimProgress = 0;
    this.hintMove = null;
    this.playState = 'playing';

    // Remove cork animations for any tube that is no longer solved
    for (const idx of Array.from(this.corkAnims.keys())) {
      if (!this.tubes[idx] || !isTubeFullSolved(this.tubes[idx], this.capacity)) {
        this.corkAnims.delete(idx);
      }
    }

    this.hideResultOverlay();
    this.audio.playUndo();
    this.computeLayout();
    this.syncUI();
  };

  private onHintClick = (): void => {
    if (this.pourAnim || this.playState !== 'playing') return;
    const hint = findHintMove(this.tubes, this.capacity);
    if (!hint) {
      this.audio.playError();
      this.showToast('No productive move — try Undo or + Tube!');
      return;
    }
    this.hintMove = hint;
    this.selectedIndex = hint.from;
    this.selectAnimProgress = 0;
    this.audio.playSelect();
    this.showToast('Tap the highlighted bottle to pour!');
  };

  private onRestartClick = (): void => {
    if (this.pourAnim) return;
    this.audio.playTap();
    if (this.moves > 0) {
      // Save pre-restart snapshot so accidental Restart can be recovered via Undo
      const snapshot = {
        tubes: cloneTubes(this.tubes),
        revealedFrom: this.revealedFrom ? [...this.revealedFrom] : null,
      };
      const fresh = getLevelTubes(this.currentLevel, this.capacity);
      // Preserve extra tube slots if player added tubes
      while (fresh.length < this.tubes.length) {
        fresh.push([]);
      }
      this.history.push(snapshot);
      this.tubes = fresh;
      this.revealedFrom = this.levelIsMystery
        ? this.tubes.map((t) => computeInitialRevealedIndex(t))
        : null;
      this.moves = 0;
      this.selectedIndex = null;
      this.selectAnimProgress = 0;
      this.hintMove = null;
      this.corkAnims.clear();
      this.playState = 'playing';
      this.hideResultOverlay();
      this.computeLayout();
      this.syncUI();
      this.showToast('Level restarted — tap Undo to restore');
    } else {
      this.loadLevel(this.currentLevel);
    }
  };

  private async onAddTubeClick(): Promise<void> {
    if (
      this.addTubePending ||
      this.pourAnim ||
      this.playState === 'won' ||
      this.extraTubesAdded >= MAX_EXTRA_TUBES
    ) {
      return;
    }

    this.addTubePending = true;
    this.syncUI();

    let granted = false;
    let paidCoins = false;
    if (this.coins >= 30) {
      this.coins -= 30;
      this.saveCoins();
      granted = true;
      paidCoins = true;
    } else {
      try {
        const result = await this.sdk.requestRewarded('water_sort_add_tube');
        granted = result === 'granted' || result === 'unavailable';
      } catch {
        granted = true;
      }
    }

    if (this.destroyed) return;
    this.addTubePending = false;

    if (!granted) {
      this.showToast('Bonus tube cancelled');
      this.syncUI();
      return;
    }

    this.tubes.push([]);
    if (this.revealedFrom) {
      this.revealedFrom.push(0);
    }
    for (const snap of this.history) {
      snap.tubes.push([]);
      if (snap.revealedFrom) {
        snap.revealedFrom.push(0);
      }
    }
    this.extraTubesAdded++;
    this.playState = 'playing';
    this.hideResultOverlay();
    this.computeLayout();
    this.audio.playTubeSolved();
    this.showToast(paidCoins ? 'Unlocked +1 Tube for 30 Coins!' : 'Bonus empty tube added!');

    const newRect = this.tubeRects[this.tubes.length - 1];
    if (newRect) {
      this.spawnSparkles(newRect.x + newRect.w / 2, newRect.y + newRect.h * 0.4, '#38bdf8', 14);
    }

    this.syncUI();
  }

  private onCanvasPointerDown = (e: PointerEvent): void => {
    if (
      this.paused ||
      this.viewMode !== 'play' ||
      this.activeModal !== 'none' ||
      this.playState !== 'playing' ||
      this.pourAnim
    ) {
      return;
    }

    const rect = this.canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;

    let hitIndex = -1;
    const hitPad = 10;
    for (let i = 0; i < this.tubeRects.length; i++) {
      const r = this.tubeRects[i];
      if (
        px >= r.x - hitPad &&
        px <= r.x + r.w + hitPad &&
        py >= r.y - 24 &&
        py <= r.y + r.h + hitPad
      ) {
        hitIndex = i;
        break;
      }
    }

    if (hitIndex === -1) {
      if (this.selectedIndex !== null) {
        this.selectedIndex = null;
        this.audio.playDeselect();
      }
      return;
    }

    this.gpCursorIndex = null;
    this.handleTubeInteraction(hitIndex);
  };

  private handleTubeInteraction(hitIndex: number): void {
    if (this.lockedTubeIndex === hitIndex) {
      this.triggerShake(hitIndex);
      this.audio.playError();
      this.showToast('🔒 Seal any 1 bottle to unlock this bonus tube!');
      return;
    }
    // Nothing selected yet
    if (this.selectedIndex === null) {
      const targetTube = this.tubes[hitIndex];
      if (targetTube.length === 0 || isTubeFullSolved(targetTube, this.capacity)) {
        this.triggerShake(hitIndex);
        this.audio.playError();
        return;
      }
      this.selectedIndex = hitIndex;
      this.selectAnimProgress = 0;
      this.audio.playSelect();
      this.sdk.vibrate?.('light');
      return;
    }

    // Tapped same tube -> deselect
    if (this.selectedIndex === hitIndex) {
      this.selectedIndex = null;
      this.audio.playDeselect();
      return;
    }

    const srcIdx = this.selectedIndex;
    const dstIdx = hitIndex;
    const count = getPourCount(this.tubes[srcIdx], this.tubes[dstIdx], this.capacity);

    if (count <= 0) {
      const dstTube = this.tubes[dstIdx];
      this.hintMove = null;
      if (dstTube.length >= this.capacity) {
        this.triggerShake(dstIdx);
        this.audio.playError();
        this.showToast('Bottle is full!');
      } else {
        this.triggerShake(dstIdx);
        this.audio.playError();
        if (this.currentLevel <= 3) {
          this.showToast('Match the top color or pour into empty!');
        }
      }
      this.selectedIndex = null;
      return;
    }

    // Valid pour! Snapshot exact state for multi-step Undo
    this.history.push({
      tubes: cloneTubes(this.tubes),
      revealedFrom: this.revealedFrom ? [...this.revealedFrom] : null,
    });
    const color = this.tubes[srcIdx][this.tubes[srcIdx].length - 1];
    const duration = 360 + count * 65;

    this.selectedIndex = null;
    this.hintMove = null;
    this.sdk.vibrate?.('medium');
    this.pourAnim = {
      fromIndex: srcIdx,
      toIndex: dstIdx,
      color,
      count,
      progress: 0,
      duration,
      sourceStartLen: this.tubes[srcIdx].length,
      targetStartLen: this.tubes[dstIdx].length,
    };

    this.ripples.push({
      tubeIndex: dstIdx,
      progress: 0,
      color: LIQUID_PALETTE[color % LIQUID_PALETTE.length].light,
    });

    this.audio.playPour(duration, this.tubes[dstIdx].length, this.capacity);
    this.syncUI();
  };

  private triggerShake(tubeIndex: number): void {
    this.shake = { tubeIndex, timeLeft: 260 };
  }

  private completePour(anim: PourAnimation): void {
    const src = this.tubes[anim.fromIndex];
    const dst = this.tubes[anim.toIndex];
    for (let i = 0; i < anim.count; i++) {
      const unit = src.pop();
      if (unit !== undefined) dst.push(unit);
    }

    this.moves++;
    this.pourAnim = null;

    // On Mystery levels, reveal newly uncovered top contiguous color group in source tube
    if (this.revealedFrom) {
      const curRev = this.revealedFrom[anim.fromIndex] ?? 0;
      if (src.length === 0) {
        this.revealedFrom[anim.fromIndex] = 0;
      } else if (src.length <= curRev) {
        const nextRev = computeInitialRevealedIndex(src);
        if (nextRev < curRev) {
          this.revealedFrom[anim.fromIndex] = nextRev;
          const sr = this.tubeRects[anim.fromIndex];
          if (sr) {
            this.spawnSparkles(sr.x + sr.w / 2, sr.y + sr.h * 0.45, '#fde047', 10);
          }
        }
      }
    }

    // Check if destination bottle just became solved!
    if (isTubeFullSolved(dst, this.capacity)) {
      this.corkAnims.set(anim.toIndex, { tubeIndex: anim.toIndex, progress: 0 });
      const r = this.tubeRects[anim.toIndex];
      if (r) {
        const solvedCol = LIQUID_PALETTE[anim.color % LIQUID_PALETTE.length].light;
        this.spawnSparkles(r.x + r.w / 2, r.y + 8, solvedCol, 18);
        this.clashVfx.spawnBlast(r.x + r.w / 2, r.y + 12, Math.max(42, r.w * 0.95), solvedCol, 'crystal');
      }
      if (!this.rewardedSolvedTubes.has(anim.toIndex)) {
        this.rewardedSolvedTubes.add(anim.toIndex);
        this.coins += 5;
        this.saveCoins();
      }
      // Unlock Padlocked Bonus Tube on first sealed bottle!
      if (this.lockedTubeIndex !== null) {
        const lr = this.tubeRects[this.lockedTubeIndex];
        this.lockedTubeIndex = null;
        if (lr) {
          this.spawnSparkles(lr.x + lr.w / 2, lr.y + lr.h * 0.45, '#fde047', 18);
        }
        this.showToast('🔓 Padlocked Bonus Tube Unlocked!');
      }
      this.audio.playTubeSolved();
    }

    this.syncUI();

    if (isLevelSolved(this.tubes, this.capacity)) {
      this.handleLevelWin();
      return;
    }

    if (!hasProductiveMove(this.tubes, this.capacity)) {
      this.handleDeadlock();
    }
  }

  private handleLevelWin(): void {
    this.playState = 'won';

    const colorCount = this.tubes.filter((t) => t.length > 0).length;
    const earnedStars = calculateStars(this.moves, colorCount, this.capacity);
    const starKey = this.levelStarKey(this.currentLevel);
    const prevStars = this.starsByLevel[starKey] ?? 0;
    if (earnedStars > prevStars) {
      this.starsByLevel[starKey] = earnedStars;
      this.sdk.storage.set(STORAGE_STARS, this.starsByLevel);
    }

    const coinReward = 15 + earnedStars * 5 + this.levelBonusCoins;
    this.coins += coinReward;
    this.saveCoins();

    const nextLevel = this.currentLevel + 1;
    if (nextLevel > this.unlockedLevel) {
      this.unlockedLevel = nextLevel;
      this.sdk.storage.set(STORAGE_UNLOCKED_LEVEL, this.unlockedLevel);
      this.syncLevelUnlocks();
    }

    this.sdk.reportScore(this.unlockedLevel, {
      completedLevel: this.currentLevel,
      moves: this.moves,
      stars: earnedStars,
    });

    this.audio.playWin();
    this.spawnConfettiShower();
    this.syncUI();

    // Let player enjoy the cork pop + confetti for a brief beat before banner appears
    const tid = window.setTimeout(() => {
      this.timers.delete(tid);
      if (this.destroyed || this.playState !== 'won') return;
      this.showWinOverlay(earnedStars, coinReward, nextLevel);
    }, 520);
    this.timers.add(tid);
  }

  private handleDeadlock(): void {
    this.playState = 'deadlock';
    this.audio.playError();
    this.sdk.reportGameOver(this.currentLevel, 'No valid moves remaining');
    this.showDeadlockOverlay();
  }

  private showWinOverlay(stars: number, coinReward: number, nextLevel: number): void {
    this.resultHostEl.innerHTML = '';
    const backdrop = document.createElement('div');
    backdrop.className = 'ws-modal-backdrop';

    const card = document.createElement('div');
    card.className = 'ws-result-card ws-result-banner';

    const hero = document.createElement('div');
    hero.className = 'ws-res-hero is-win';

    const starRow = document.createElement('div');
    starRow.className = 'ws-result-stars';
    starRow.innerHTML = [0, 1, 2]
      .map((i) => `<span class="ws-res-star ${i < stars ? 'is-lit' : ''}" style="--d:${i * 110}ms">★</span>`)
      .join('');

    const h2 = document.createElement('h2');
    h2.textContent = `LEVEL ${this.currentLevel} CLEARED!`;

    const sub = document.createElement('p');
    sub.className = 'ws-result-sub';
    sub.textContent = `Solved cleanly in ${this.moves} moves!`;

    hero.append(starRow, h2, sub);

    const body = document.createElement('div');
    body.className = 'ws-res-body';

    const reward = document.createElement('div');
    reward.className = 'ws-reward-chip';
    reward.innerHTML = `${WS_ICONS.coin}<span>+${coinReward} Coins</span>`;

    const actions = document.createElement('div');
    actions.className = 'ws-result-actions';

    const nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    nextBtn.className = 'ws-btn-primary';
    nextBtn.textContent = `Next Level (${nextLevel}) →`;
    nextBtn.addEventListener('click', () => {
      nextBtn.disabled = true;
      this.audio.playSelect();
      void this.sdk
        .showInterstitial('water_sort_next_level')
        .catch(() => {})
        .finally(() => {
          if (!this.destroyed) {
            this.loadLevel(nextLevel);
          }
        });
    });

    const row = document.createElement('div');
    row.className = 'ws-result-row';

    const replayBtn = document.createElement('button');
    replayBtn.type = 'button';
    replayBtn.className = 'ws-btn-secondary';
    replayBtn.innerHTML = `<span class="ws-inline-btn-content">${WS_ICONS.restart}<span>Replay</span></span>`;
    replayBtn.addEventListener('click', () => {
      this.audio.playTap();
      this.loadLevel(this.currentLevel);
    });

    const homeBtn = document.createElement('button');
    homeBtn.type = 'button';
    homeBtn.className = 'ws-btn-secondary';
    homeBtn.innerHTML = `<span class="ws-inline-btn-content">${WS_ICONS.home}<span>Home</span></span>`;
    homeBtn.addEventListener('click', () => {
      this.audio.playTap();
      this.hideResultOverlay();
      this.loadLevel(nextLevel);
      this.setViewMode('home');
    });

    row.append(replayBtn, homeBtn);
    actions.append(nextBtn, row);
    body.append(reward, actions);
    card.append(hero, body);
    backdrop.appendChild(card);
    this.resultHostEl.appendChild(backdrop);
  }

  private showDeadlockOverlay(): void {
    this.resultHostEl.innerHTML = '';
    const backdrop = document.createElement('div');
    backdrop.className = 'ws-modal-backdrop';

    const card = document.createElement('div');
    card.className = 'ws-result-card';

    const h2 = document.createElement('h2');
    h2.textContent = 'No Moves Left';

    const sub = document.createElement('p');
    sub.className = 'ws-result-sub';
    sub.textContent =
      'No productive pours remain. Undo a step, add an extra tube, or restart!';

    const actions = document.createElement('div');
    actions.className = 'ws-result-actions';

    if (this.extraTubesAdded < MAX_EXTRA_TUBES) {
      const tubeBtn = document.createElement('button');
      tubeBtn.type = 'button';
      tubeBtn.className = 'ws-btn-primary';
      tubeBtn.textContent = '🧪 + Add Empty Tube';
      tubeBtn.addEventListener('click', () => {
        void this.onAddTubeClick();
      });
      actions.appendChild(tubeBtn);
    }

    const row = document.createElement('div');
    row.className = 'ws-result-row';

    if (this.history.length > 0) {
      const undoBtn = document.createElement('button');
      undoBtn.type = 'button';
      undoBtn.className = 'ws-btn-secondary';
      undoBtn.textContent = '↩ Undo';
      undoBtn.addEventListener('click', () => this.onUndoClick());
      row.appendChild(undoBtn);
    }

    const restartBtn = document.createElement('button');
    restartBtn.type = 'button';
    restartBtn.className = 'ws-btn-secondary';
    restartBtn.textContent = '↻ Restart';
    restartBtn.addEventListener('click', () => this.onRestartClick());
    row.appendChild(restartBtn);

    actions.appendChild(row);
    card.append(h2, sub, actions);
    backdrop.appendChild(card);
    this.resultHostEl.appendChild(backdrop);
  }

  private hideResultOverlay(): void {
    this.resultHostEl.innerHTML = '';
  }

  private showToast(message: string): void {
    if (this.toastTimerId !== null) {
      window.clearTimeout(this.toastTimerId);
      this.timers.delete(this.toastTimerId);
      this.toastTimerId = null;
    }
    if (this.toastEl) {
      this.toastEl.remove();
      this.toastEl = null;
    }

    const toast = document.createElement('div');
    toast.className = 'ws-toast';
    toast.textContent = message;
    this.rootEl.appendChild(toast);
    this.toastEl = toast;

    const id = window.setTimeout(() => {
      this.timers.delete(id);
      if (this.toastEl === toast) {
        toast.remove();
        this.toastEl = null;
      }
      this.toastTimerId = null;
    }, 2000);
    this.toastTimerId = id;
    this.timers.add(id);
  }

  // =========================
  // PARTICLES & LOOP
  // =========================
  private spawnSparkles(x: number, y: number, color: string, count: number): void {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const speed = 65 + Math.random() * 145;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 65,
        size: 3 + Math.random() * 4.5,
        color: i % 3 === 0 ? '#fef08a' : color,
        life: 0,
        maxLife: 520 + Math.random() * 340,
        shape: i % 2 === 0 ? 'star' : 'circle',
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 8,
      });
    }
  }

  private spawnConfettiShower(): void {
    const count = 64;
    for (let i = 0; i < count; i++) {
      const color = LIQUID_PALETTE[i % LIQUID_PALETTE.length].base;
      this.particles.push({
        x: Math.random() * this.width,
        y: -15 - Math.random() * 140,
        vx: (Math.random() - 0.5) * 140,
        vy: 90 + Math.random() * 180,
        size: 4 + Math.random() * 4,
        color,
        life: 0,
        maxLife: 1600 + Math.random() * 900,
        shape: 'confetti',
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 10,
      });
    }
  }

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
      if (this.selectedIndex !== null && this.selectAnimProgress < 1) {
        this.selectAnimProgress = Math.min(1, this.selectAnimProgress + dt / 180);
      }

      if (this.pourAnim) {
        this.pourAnim.progress += dt / this.pourAnim.duration;
        if (this.pourAnim.progress >= 1) {
          this.completePour(this.pourAnim);
        }
      }

      if (this.shake) {
        this.shake.timeLeft -= dt;
        if (this.shake.timeLeft <= 0) {
          this.shake = null;
        }
      }

      for (const cork of this.corkAnims.values()) {
        if (cork.progress < 1) {
          cork.progress = Math.min(1, cork.progress + dt / 260);
        }
      }

      for (let i = this.ripples.length - 1; i >= 0; i--) {
        this.ripples[i].progress += dt / 460;
        if (this.ripples[i].progress >= 1) {
          this.ripples.splice(i, 1);
        }
      }

      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life += dt;
        p.x += p.vx * sec;
        p.y += p.vy * sec;
        p.vy += (p.shape === 'confetti' ? 140 : 280) * sec;
        p.rotation += p.vRot * sec;
        if (p.life >= p.maxLife) {
          this.particles.splice(i, 1);
        }
      }

      this.clashVfx.update(sec);
      if (this.activeModal === 'none') {
        this.render();
      }
    }

    this.rafId = requestAnimationFrame(this.tick);
  };

  private render(): void {
    if (this.width <= 0 || this.height <= 0) return;
    renderWaterSortScene(this.ctx, {
      width: this.width,
      height: this.height,
      dpr: this.dpr,
      timeSec: this.timeSec,
      tubes: this.tubes,
      tubeRects: this.tubeRects,
      capacity: this.capacity,
      selectedIndex: this.selectedIndex,
      selectAnimProgress: this.selectAnimProgress,
      hintMove: this.hintMove,
      pourAnim: this.pourAnim,
      shake: this.shake,
      particles: this.particles,
      ripples: this.ripples,
      corkAnims: this.corkAnims,
      bottleShape: this.selectedBottle,
      bgTheme: this.selectedBg,
      colorblind: this.settings.colorblind,
      revealedFrom: this.revealedFrom,
      lockedTubeIndex: this.lockedTubeIndex,
    });

    if (this.clashVfx.hasActive()) {
      this.ctx.save();
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      this.clashVfx.draw(this.ctx);
      this.ctx.restore();
    }

    if (
      this.gpCursorIndex !== null &&
      this.viewMode === 'play' &&
      this.activeModal === 'none' &&
      this.playState === 'playing' &&
      this.tubeRects[this.gpCursorIndex]
    ) {
      const r = this.tubeRects[this.gpCursorIndex];
      const ctx = this.ctx;
      ctx.save();
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.roundRect(r.x - 6, r.y - 10, r.w + 12, r.h + 18, 18);
      ctx.stroke();
      ctx.restore();
    }
  }

  public destroy(): void {
    this.destroyed = true;

    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }

    for (const id of this.timers) {
      window.clearTimeout(id);
    }
    this.timers.clear();
    this.toastTimerId = null;

    this.rootEl.removeEventListener('pointerdown', this.onUserGestureUnlock);
    this.canvas.removeEventListener('pointerdown', this.onCanvasPointerDown);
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

    this.audio.dispose();

    if (this.rootEl.parentNode === this.container) {
      this.container.removeChild(this.rootEl);
    }
  }
}
