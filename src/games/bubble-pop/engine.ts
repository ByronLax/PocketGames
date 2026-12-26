import { ArcadeAudio } from '../../sdk/arcadeAudio';
import { ClashVfxSystem } from '../../sdk/clashVfx';
import type { GameSdk } from '../../sdk/gameSdk';
import { publicAssetUrl } from '../../sdk/assetUrl';
import {
  BUBBLE_COLS,
  BUBBLE_ROWS,
  generateBubbleLevel,
  RAINBOW_COLOR,
  TOTAL_BUBBLE_LEVELS,
} from './levels';
import './bubble-pop.css';

type ThemeId = 'sky-pop' | 'ocean-bubble' | 'star-night';
type ViewMode = 'home' | 'play';
type ModalMode = 'none' | 'levels' | 'themes' | 'settings' | 'how' | 'win' | 'fail';

const COLS = BUBBLE_COLS;
const ROWS = BUBBLE_ROWS;
const STORAGE_KEY = 'pocketgames.bubble-pop.v1';

interface BubbleColorSpec {
  hi: string;
  fill: string;
  mid: string;
  shade: string;
  rimBounce: string;
}

const COLORS: BubbleColorSpec[] = [
  // Blazing Ruby Berry
  { hi: '#fff0f3', fill: '#ff2454', mid: '#e6003a', shade: '#7a0024', rimBounce: '#ff99b0' },
  // Electric Sapphire Aqua
  { hi: '#ecfbff', fill: '#00c6ff', mid: '#0084ff', shade: '#003b8c', rimBounce: '#8ceeff' },
  // Neon Emerald Jelly
  { hi: '#ebfff2', fill: '#00ed64', mid: '#00b844', shade: '#005922', rimBounce: '#9effbe' },
  // Liquid Gold Honey
  { hi: '#fffee6', fill: '#ffd900', mid: '#ff9d00', shade: '#8a4000', rimBounce: '#fff58a' },
  // Royal Amethyst Grape
  { hi: '#fbf0ff', fill: '#bd3bff', mid: '#8800e8', shade: '#3c0075', rimBounce: '#e8b3ff' },
  // Blazing Tangerine Candy
  { hi: '#fff4e6', fill: '#ff7300', mid: '#e83e00', shade: '#7a1900', rimBounce: '#ffc48a' },
];

const THEMES: { id: ThemeId; name: string; palette: string; bgImage: string; swatches: string[] }[] = [
  { id: 'sky-pop', name: 'Fairy Lagoon', palette: 'pastel', bgImage: 'models/bubble-pop/bg.jpg', swatches: ['#8b5cf6', '#38bdf8', '#f0abfc'] },
  { id: 'ocean-bubble', name: 'Pearl Reef', palette: 'ocean', bgImage: '', swatches: ['#0ea5e9', '#2dd4bf', '#bae6fd'] },
  { id: 'star-night', name: 'Nebula Pearl', palette: 'neon', bgImage: '', swatches: ['#7c3aed', '#ec4899', '#38bdf8'] },
];

interface Shot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: number;
  fireball: boolean;
  trail: { x: number; y: number }[];
}

interface DropBubble {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: number;
}

interface PopSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  r: number;
  life: number;
  star?: boolean;
  rot?: number;
}

interface PopFlash {
  x: number;
  y: number;
  r: number;
  color: string;
  life: number;
  maxLife: number;
}

interface PopRing {
  x: number;
  y: number;
  maxR: number;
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
  banner?: boolean;
}

interface SaveData {
  level: number;
  unlockedLevel: number;
  bestScore: number;
  theme: ThemeId;
  muted: boolean;
  sfxVolume: number;
  bgmVolume: number;
}

const SVG_BACK = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>`;
const SVG_HOME = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5L12 3l9 7.5"/><path d="M5 10v10h14V10"/></svg>`;
const SVG_SETTINGS = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`;
const SVG_PLAY = `<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"/></svg>`;

export class BubblePopEngine {
  private container: HTMLElement;
  private sdk: GameSdk;
  private rootEl: HTMLDivElement;
  private audio: ArcadeAudio;
  private save: SaveData;

  private view: ViewMode = 'home';
  private modal: ModalMode = 'none';
  private levelPage = 0;
  private levelName = 'Candy Meadow';
  private grid: number[][] = [];
  private score = 0;
  private shotsLeft = 28;
  private currentColor = 0;
  private nextColor = 1;
  private aimAngle = -Math.PI / 2;
  private aiming = false;
  private shot: Shot | null = null;
  private drops: DropBubble[] = [];
  private sparks: PopSpark[] = [];
  private flashes: PopFlash[] = [];
  private rings: PopRing[] = [];
  private popups: FloatText[] = [];
  private clashVfx = new ClashVfxSystem();
  private wobble: number[][] = [];
  private cannonRecoil = 0;
  private shakeTime = 0;
  private shakeAmp = 0;
  private animTime = 0;
  private freeFireball = 1;
  private fireballArmed = false;

  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private scoreEl: HTMLElement | null = null;
  private shotsEl: HTMLElement | null = null;
  private resizeObs: ResizeObserver | null = null;
  private w = 320;
  private h = 420;
  private bubbleR = 16;
  private wallLeft = 0;
  private wallRight = 320;

  private rafId: number | null = null;
  private lastTs = 0;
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
    const pal = THEMES.find((t) => t.id === this.save.theme)?.palette ?? 'pastel';
    this.audio = new ArcadeAudio(this.save.muted, this.save.sfxVolume, this.save.bgmVolume, pal, 'lagoon');

    this.rootEl = document.createElement('div');
    this.rootEl.className = 'bp-root';
    this.rootEl.dataset.theme = this.save.theme;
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
          this.goHome();
          return true;
        }
        return false;
      }) ?? null;

    this.unsubGamepad =
      this.sdk.onGamepad?.((action) => {
        if (this.view !== 'play' || this.modal !== 'none') return false;
        this.audio.unlock();
        if (action === 'left') {
          this.aimAngle = Math.max(-Math.PI + 0.22, this.aimAngle - 0.12);
          return true;
        }
        if (action === 'right') {
          this.aimAngle = Math.min(-0.22, this.aimAngle + 0.12);
          return true;
        }
        if (action === 'confirm') {
          this.fireShot();
          return true;
        }
        if (action === 'x') {
          this.swapShooter();
          return true;
        }
        if (action === 'y') {
          void this.useFireball();
          return true;
        }
        return false;
      }) ?? null;

    this.render();
  }

  private onUnlock = (): void => {
    this.audio.unlock();
  };

  private loadSave(): SaveData {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const p = JSON.parse(raw) as Partial<SaveData>;
        const lvl = typeof p.level === 'number' && p.level >= 1 ? p.level : 1;
        const unlocked =
          typeof p.unlockedLevel === 'number' && p.unlockedLevel >= lvl ? p.unlockedLevel : lvl;
        return {
          level: lvl,
          unlockedLevel: unlocked,
          bestScore: typeof p.bestScore === 'number' ? p.bestScore : 0,
          theme: p.theme && THEMES.some((t) => t.id === p.theme) ? p.theme : 'sky-pop',
          muted: Boolean(p.muted),
          sfxVolume: typeof p.sfxVolume === 'number' ? p.sfxVolume : 0.85,
          bgmVolume: typeof p.bgmVolume === 'number' ? p.bgmVolume : 0.4,
        };
      }
    } catch {
      // ignore
    }
    return { level: 1, unlockedLevel: 1, bestScore: 0, theme: 'sky-pop', muted: false, sfxVolume: 0.85, bgmVolume: 0.4 };
  }

  private persist(): void {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.save));
    } catch {
      // ignore
    }
  }

  private toast(msg: string): void {
    this.rootEl.querySelector('.bp-toast')?.remove();
    if (this.toastTimer !== null) window.clearTimeout(this.toastTimer);
    const el = document.createElement('div');
    el.className = 'bp-toast';
    el.textContent = msg;
    this.rootEl.appendChild(el);
    this.toastTimer = window.setTimeout(() => {
      el.remove();
      this.toastTimer = null;
    }, 1700);
  }

  private startLevel(): void {
    const def = generateBubbleLevel(this.save.level);
    this.levelName = def.name;
    this.view = 'play';
    this.modal = 'none';
    this.score = 0;
    this.shotsLeft = def.shots;
    this.shot = null;
    this.drops = [];
    this.sparks = [];
    this.flashes = [];
    this.rings = [];
    this.popups = [];
    this.cannonRecoil = 0;
    this.shakeTime = 0;
    this.shakeAmp = 0;
    this.wobble = Array.from({ length: ROWS }, () => Array<number>(COLS).fill(0));
    this.freeFireball = 1;
    this.fireballArmed = false;
    this.aimAngle = -Math.PI / 2;

    this.grid = def.grid.map((row) => [...row]);
    this.currentColor = this.pickBoardColor();
    this.nextColor = this.pickBoardColor();
    this.render();
    this.startLoop();
  }

  private getPresentColors(): number[] {
    const present = new Set<number>();
    for (const row of this.grid) {
      for (const c of row) {
        if (c >= 0 && c !== RAINBOW_COLOR) present.add(c);
      }
    }
    return Array.from(present);
  }

  private pickBoardColor(): number {
    const list = this.getPresentColors();
    if (list.length === 0) return 0;
    return list[Math.floor(Math.random() * list.length)];
  }

  /** Guarantees the shooter NEVER gets stuck with a dead color that no longer exists on the board! */
  private ensureValidShooterColors(): void {
    const list = this.getPresentColors();
    if (list.length === 0) return;
    if (!list.includes(this.currentColor)) {
      this.currentColor = list[Math.floor(Math.random() * list.length)];
    }
    if (!list.includes(this.nextColor)) {
      this.nextColor = list[Math.floor(Math.random() * list.length)];
    }
  }

  private goHome(): void {
    this.stopLoop();
    this.view = 'home';
    this.modal = 'none';
    this.render();
  }

  private render(): void {
    this.stopLoop();
    this.resizeObs?.disconnect();
    this.resizeObs = null;
    this.rootEl.innerHTML = '';
    this.rootEl.dataset.theme = this.save.theme;
    const activeTheme = THEMES.find((t) => t.id === this.save.theme) ?? THEMES[0];
    this.rootEl.style.setProperty('--bp-bg-img', `url('${publicAssetUrl(activeTheme.bgImage)}')`);

    if (this.view === 'home') {
      const home = document.createElement('div');
      home.className = 'bp-home';
      home.innerHTML = `
        <div class="bp-top">
          <button class="bp-hub-btn" data-act="hub">${SVG_BACK}<span>PocketGames</span></button>
          <button class="bp-icon-btn bp-btn-settings" data-act="settings" aria-label="Settings">${SVG_SETTINGS}</button>
        </div>
        <div class="bp-hero">
          <div class="bp-kicker">✨ ENCHANTED BUBBLE ARCADE</div>
          <div class="bp-logo">
            <svg width="88" height="88" viewBox="0 0 88 88">
              <defs>
                <radialGradient id="bp-r" cx="30%" cy="26%" r="70%">
                  <stop offset="0%" stop-color="#fff0f3"/>
                  <stop offset="35%" stop-color="#ff2454"/>
                  <stop offset="80%" stop-color="#9e002d"/>
                  <stop offset="100%" stop-color="#ff8fa8"/>
                </radialGradient>
                <radialGradient id="bp-b" cx="30%" cy="26%" r="70%">
                  <stop offset="0%" stop-color="#ecfbff"/>
                  <stop offset="35%" stop-color="#00c6ff"/>
                  <stop offset="80%" stop-color="#004eb8"/>
                  <stop offset="100%" stop-color="#8ceeff"/>
                </radialGradient>
                <radialGradient id="bp-y" cx="30%" cy="26%" r="70%">
                  <stop offset="0%" stop-color="#fffee6"/>
                  <stop offset="35%" stop-color="#ffd900"/>
                  <stop offset="80%" stop-color="#b85400"/>
                  <stop offset="100%" stop-color="#fff58a"/>
                </radialGradient>
              </defs>
              <circle cx="27" cy="31" r="18" fill="url(#bp-r)" stroke="#4a0018" stroke-width="2.2"/>
              <ellipse cx="21" cy="23" rx="6" ry="3.2" transform="rotate(-28 21 23)" fill="#fff" opacity="0.92"/>
              <circle cx="61" cy="31" r="18" fill="url(#bp-b)" stroke="#00255c" stroke-width="2.2"/>
              <ellipse cx="55" cy="23" rx="6" ry="3.2" transform="rotate(-28 55 23)" fill="#fff" opacity="0.92"/>
              <circle cx="44" cy="58" r="19" fill="url(#bp-y)" stroke="#5c2800" stroke-width="2.2"/>
              <ellipse cx="38" cy="49" rx="6.5" ry="3.4" transform="rotate(-28 38 49)" fill="#fff" opacity="0.95"/>
            </svg>
          </div>
          <h1 class="bp-title">BUBBLE POP</h1>
          <p class="bp-sub">Bank jewel bubbles off the walls, pop glowing clusters, and trigger dazzling avalanches!</p>
          <div class="bp-pill">🏆 Level ${this.save.level} / ${TOTAL_BUBBLE_LEVELS} • Best ${this.save.bestScore.toLocaleString()}</div>
        </div>
        <div class="bp-actions">
          <button class="bp-play-cta" data-act="play">${SVG_PLAY}<span>PLAY LEVEL ${this.save.level}</span></button>
          <div class="bp-home-grid">
            <button class="bp-sec-btn bp-tile-levels" data-act="levels">🗺️ Levels</button>
            <button class="bp-sec-btn bp-tile-themes" data-act="themes">🎨 Themes</button>
            <button class="bp-sec-btn bp-tile-sound" data-act="settings">🎵 Sound</button>
            <button class="bp-sec-btn bp-tile-how" data-act="how">❓ How to Play</button>
          </div>
        </div>
      `;
      home.addEventListener('click', (e) => {
        const act = (e.target as HTMLElement).closest<HTMLElement>('[data-act]')?.dataset.act;
        if (!act) return;
        this.audio.unlock();
        this.audio.click();
        if (act === 'hub') this.sdk.exitToHub?.();
        else if (act === 'play') this.startLevel();
        else if (act === 'levels') {
          this.levelPage = Math.floor((this.save.level - 1) / 30);
          this.modal = 'levels';
          this.renderModal();
        } else if (act === 'themes' || act === 'settings' || act === 'how') {
          this.modal = act;
          this.renderModal();
        }
      });
      this.rootEl.appendChild(home);
    } else {
      const play = document.createElement('div');
      play.className = 'bp-play';
      play.innerHTML = `
        <div class="bp-top">
          <button class="bp-icon-btn bp-btn-home" data-act="home" aria-label="Home">${SVG_HOME}</button>
          <div class="bp-hud-mid">
            <button class="bp-stat-box bp-stat-lv" data-act="levels" title="${this.levelName}"><span class="bp-stat-lbl">LEVEL ▾</span><span class="bp-stat-val">${this.save.level}</span></button>
            <div class="bp-stat-box bp-stat-shots"><span class="bp-stat-lbl">BUBBLES</span><span class="bp-stat-val" data-ref="shots">${this.shotsLeft}</span></div>
            <div class="bp-stat-box bp-stat-score"><span class="bp-stat-lbl">SCORE</span><span class="bp-stat-val" data-ref="score">0</span></div>
          </div>
          <div style="display:flex;gap:6px;">
            <button class="bp-icon-btn bp-btn-themes" data-act="themes" aria-label="Themes" title="Themes">🎨</button>
            <button class="bp-icon-btn bp-btn-settings" data-act="settings" aria-label="Settings">${SVG_SETTINGS}</button>
          </div>
        </div>
        <div class="bp-stage"><canvas class="bp-canvas" data-ref="canvas"></canvas></div>
        <div class="bp-dock">
          <button class="bp-dock-btn bp-dock-swap" data-act="swap">⇄ Swap</button>
          <button class="bp-dock-btn bp-dock-fire" data-act="fireball" data-ref="fb">🔥 Fireball<span class="bp-badge ${this.freeFireball > 0 ? 'is-free' : 'is-ad'}">${this.freeFireball > 0 ? 'FREE' : 'AD'}</span></button>
          <button class="bp-dock-btn bp-dock-restart" data-act="restart">↻ Restart</button>
        </div>
      `;
      this.rootEl.appendChild(play);
      this.canvas = play.querySelector<HTMLCanvasElement>('[data-ref="canvas"]');
      this.ctx = this.canvas?.getContext('2d') ?? null;
      this.scoreEl = play.querySelector('[data-ref="score"]');
      this.shotsEl = play.querySelector('[data-ref="shots"]');

      play.addEventListener('click', (e) => {
        const act = (e.target as HTMLElement).closest<HTMLElement>('[data-act]')?.dataset.act;
        if (!act) return;
        this.audio.unlock();
        if (act === 'home') {
          this.audio.click();
          this.goHome();
        } else if (act === 'levels') {
          this.audio.click();
          this.levelPage = Math.floor((this.save.level - 1) / 30);
          this.modal = 'levels';
          this.renderModal();
        } else if (act === 'themes') {
          this.audio.click();
          this.modal = 'themes';
          this.renderModal();
        } else if (act === 'settings') {
          this.audio.click();
          this.modal = 'settings';
          this.renderModal();
        } else if (act === 'swap') this.swapShooter();
        else if (act === 'fireball') void this.useFireball();
        else if (act === 'restart') {
          this.audio.click();
          this.startLevel();
        }
      });

      if (this.canvas) {
        this.canvas.addEventListener('pointerdown', this.onDown);
        this.canvas.addEventListener('pointermove', this.onMove);
        this.canvas.addEventListener('pointerup', this.onUp);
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
    }
    this.renderModal();
  }

  private renderModal(): void {
    this.rootEl.querySelector('.bp-modal-backdrop')?.remove();
    if (this.modal === 'none') return;
    const bg = document.createElement('div');
    bg.className = 'bp-modal-backdrop';
    bg.setAttribute('role', 'dialog');
    bg.setAttribute('aria-modal', 'true');
    const card = document.createElement('div');
    card.className = 'bp-modal';

    if (this.modal === 'levels') {
      const pageSize = 30;
      const totalPages = Math.ceil(TOTAL_BUBBLE_LEVELS / pageSize);
      const start = this.levelPage * pageSize + 1;
      const end = Math.min(TOTAL_BUBBLE_LEVELS, start + pageSize - 1);
      const tabs = Array.from({ length: totalPages }, (_, p) => {
        const s = p * pageSize + 1;
        const e = Math.min(TOTAL_BUBBLE_LEVELS, s + pageSize - 1);
        return `<button class="bp-page-tab ${p === this.levelPage ? 'is-active' : ''}" data-page="${p}">${s}–${e}</button>`;
      }).join('');
      const cells = Array.from({ length: end - start + 1 }, (_, idx) => {
        const lv = start + idx;
        const unlocked = lv <= this.save.unlockedLevel;
        const active = lv === this.save.level;
        return `<button class="bp-lvl-cell ${active ? 'is-active' : ''}" ${unlocked ? `data-lv="${lv}"` : 'disabled'}>${unlocked ? lv : '🔒'}</button>`;
      }).join('');
      card.innerHTML = `
        <div class="bp-modal-head"><h2 class="bp-modal-title">Select Level (${TOTAL_BUBBLE_LEVELS})</h2><button class="bp-close" data-close="1">✕</button></div>
        <div class="bp-page-tabs">${tabs}</div>
        <div class="bp-level-grid">${cells}</div>
      `;
      card.addEventListener('click', (e) => {
        const pg = (e.target as HTMLElement).closest<HTMLElement>('[data-page]')?.dataset.page;
        if (pg !== undefined) {
          this.audio.click();
          this.levelPage = Number(pg);
          this.renderModal();
          return;
        }
        const lvStr = (e.target as HTMLElement).closest<HTMLElement>('[data-lv]')?.dataset.lv;
        if (lvStr) {
          this.audio.click();
          this.save.level = Number(lvStr);
          this.persist();
          this.startLevel();
        }
      });
    } else if (this.modal === 'themes') {
      card.innerHTML = `
        <div class="bp-modal-head"><h2 class="bp-modal-title">Themes</h2><button class="bp-close" data-close="1">✕</button></div>
        ${THEMES.map((t) => `<button class="bp-theme-opt ${this.save.theme === t.id ? 'active' : ''}" data-tid="${t.id}"><span>${t.name}</span><span style="display:inline-flex;align-items:center;gap:6px;">${t.swatches.map((s) => `<span style="width:16px;height:16px;border-radius:50%;background:${s};border:1.5px solid rgba(255,255,255,0.7);"></span>`).join('')}${this.save.theme === t.id ? ' ✓' : ''}</span></button>`).join('')}
      `;
      card.addEventListener('click', (e) => {
        const tid = (e.target as HTMLElement).closest<HTMLElement>('[data-tid]')?.dataset.tid as ThemeId | undefined;
        if (!tid) return;
        this.audio.click();
        this.save.theme = tid;
        this.rootEl.dataset.theme = tid;
        const chosen = THEMES.find((t) => t.id === tid) ?? THEMES[0];
        this.rootEl.style.setProperty('--bp-bg-img', `url('${publicAssetUrl(chosen.bgImage)}')`);
        this.audio.setPalette(chosen.palette);
        this.persist();
        this.renderModal();
      });
    } else if (this.modal === 'settings') {
      card.innerHTML = `
        <div class="bp-modal-head"><h2 class="bp-modal-title">Sound &amp; Settings</h2><button class="bp-close" data-close="1">✕</button></div>
        <div class="bp-slider-group"><div class="bp-slider-lbl"><span>Background Music</span><span>${Math.round(this.save.bgmVolume * 100)}%</span></div><input class="bp-slider" type="range" min="0" max="100" value="${Math.round(this.save.bgmVolume * 100)}" data-s="bgm"/></div>
        <div class="bp-slider-group"><div class="bp-slider-lbl"><span>Sound Effects</span><span>${Math.round(this.save.sfxVolume * 100)}%</span></div><input class="bp-slider" type="range" min="0" max="100" value="${Math.round(this.save.sfxVolume * 100)}" data-s="sfx"/></div>
        <button class="bp-btn-sec" data-act="mute">${this.save.muted ? 'Unmute All' : 'Mute All'}</button>
        <button class="bp-btn-sec" data-act="themes">Switch Theme</button>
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
        <div class="bp-modal-head"><h2 class="bp-modal-title">How to Play</h2><button class="bp-close" data-close="1">✕</button></div>
        <p style="margin:0;font-weight:700;font-size:0.9rem;line-height:1.45;">Drag to aim and release to shoot glossy 3D bubbles. Bounce off walls for trick shots! Match 3+ of the same color to pop them and drop disconnected bubbles below. Use <strong>Fireball</strong> to blast through any cluster!</p>
        <button class="bp-btn-primary" data-close="1">Got It!</button>
      `;
    } else if (this.modal === 'win') {
      const stars = this.shotsLeft >= 10 ? 3 : this.shotsLeft >= 4 ? 2 : 1;
      card.classList.add('bp-modal-banner');
      card.innerHTML = `
        <div class="bp-modal-hero is-win">
          <div class="bp-stars">${[0, 1, 2].map((i) => `<span class="bp-star ${i < stars ? 'is-lit' : ''}" style="--d:${i * 110}ms">★</span>`).join('')}</div>
          <h2 class="bp-hero-title">LEVEL CLEAR!</h2>
          <p class="bp-hero-sub">${this.levelName} Mastered</p>
        </div>
        <div class="bp-modal-inner">
          <div class="bp-score-cards">
            <div class="bp-sc"><span>SCORE</span><strong>${this.score.toLocaleString()}</strong></div>
            <div class="bp-sc is-gold"><span>BEST</span><strong>${this.save.bestScore.toLocaleString()}</strong></div>
          </div>
          <button class="bp-btn-primary" data-act="next">Next Level →</button>
          <button class="bp-btn-sec" data-act="home">Home</button>
        </div>
      `;
      card.addEventListener('click', (e) => {
        const act = (e.target as HTMLElement).closest<HTMLElement>('[data-act]')?.dataset.act;
        if (act === 'next') {
          void this.sdk.showInterstitial('bubble_pop_next_level').then(() => this.startLevel());
        } else if (act === 'home') this.goHome();
      });
    } else if (this.modal === 'fail') {
      card.classList.add('bp-modal-banner');
      card.innerHTML = `
        <div class="bp-modal-hero is-fail">
          <div class="bp-hero-kicker">SO CLOSE!</div>
          <h2 class="bp-hero-title">OUT OF BUBBLES!</h2>
          <p class="bp-hero-sub">Score: ${this.score.toLocaleString()}</p>
        </div>
        <div class="bp-modal-inner">
          <button class="bp-btn-primary" data-act="extra">🫧 +8 Extra Bubbles (AD)</button>
          <button class="bp-btn-sec" data-act="retry">↻ Retry Level</button>
        </div>
      `;
      card.addEventListener('click', (e) => {
        const act = (e.target as HTMLElement).closest<HTMLElement>('[data-act]')?.dataset.act;
        if (act === 'extra') {
          void this.sdk.requestRewarded('bubble_pop_extra').then((res) => {
            if (res !== 'dismissed') {
              this.shotsLeft += 8;
              this.modal = 'none';
              if (this.shotsEl) this.shotsEl.textContent = String(this.shotsLeft);
              this.renderModal();
            }
          });
        } else if (act === 'retry') this.startLevel();
      });
    }

    bg.addEventListener('click', (e) => {
      if ((e.target === bg && this.modal !== 'win' && this.modal !== 'fail') || (e.target as HTMLElement).closest('[data-close]')) {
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
    this.bubbleR = Math.min(this.w / (COLS * 2 + 1), this.h / ((ROWS + 3) * 1.8));
    const gridSpan = COLS * (this.bubbleR * 2) + this.bubbleR;
    this.wallLeft = Math.max(0, Math.floor((this.w - gridSpan) / 2));
    this.wallRight = Math.min(this.w, Math.ceil((this.w + gridSpan) / 2));
    this.draw();
  }

  private cellCenter(r: number, c: number): { x: number; y: number } {
    const d = this.bubbleR * 2;
    const startX = (this.w - COLS * d - this.bubbleR) / 2 + this.bubbleR;
    const offset = r % 2 === 1 ? this.bubbleR : 0;
    return { x: startX + c * d + offset, y: this.bubbleR + 12 + r * (this.bubbleR * 1.76) };
  }

  private updateAimFromEvent(e: PointerEvent): void {
    if (!this.canvas) return;
    const rect = this.canvas.getBoundingClientRect();
    const dx = e.clientX - rect.left - this.w / 2;
    const dy = e.clientY - rect.top - (this.h - 34);
    this.aimAngle = Math.max(-Math.PI + 0.18, Math.min(-0.18, Math.atan2(dy, dx)));
  }

  private onDown = (e: PointerEvent): void => {
    if (this.modal !== 'none' || this.shot) return;
    this.audio.unlock();
    if (this.canvas) {
      const rect = this.canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      const sx = this.w / 2;
      const sy = this.h - 34;
      const nx = sx + this.bubbleR * 2.95;
      const ny = this.h - 25;
      if (Math.hypot(px - sx, py - sy) <= this.bubbleR * 1.45 || Math.hypot(px - nx, py - ny) <= this.bubbleR * 1.35) {
        this.swapShooter();
        return;
      }
    }
    this.aiming = true;
    this.updateAimFromEvent(e);
  };

  private onMove = (e: PointerEvent): void => {
    if (!this.aiming) return;
    this.updateAimFromEvent(e);
  };

  private onUp = (e: PointerEvent): void => {
    if (!this.aiming) return;
    this.aiming = false;
    this.updateAimFromEvent(e);
    this.fireShot();
  };

  private swapShooter(): void {
    const t = this.currentColor;
    this.currentColor = this.nextColor;
    this.nextColor = t;
    this.audio.click();
    this.sdk.vibrate?.('light');
  }

  private async useFireball(): Promise<void> {
    if (this.fireballArmed) return;
    if (this.freeFireball <= 0) {
      const res = await this.sdk.requestRewarded('bubble_pop_fireball');
      if (res === 'dismissed') return;
    } else {
      this.freeFireball -= 1;
    }
    this.fireballArmed = true;
    this.audio.fanfare();
    this.toast('Fireball ready! Aim & blast!');
    const badge = this.rootEl.querySelector<HTMLElement>('[data-ref="fb"] .bp-badge');
    if (badge) {
      badge.textContent = this.freeFireball > 0 ? 'FREE' : 'AD';
      badge.className = `bp-badge ${this.freeFireball > 0 ? 'is-free' : 'is-ad'}`;
    }
  }

  private fireShot(): void {
    if (this.shot || this.shotsLeft <= 0 || this.modal !== 'none') return;
    const spd = 740;
    this.shot = {
      x: this.w / 2,
      y: this.h - 34,
      vx: Math.cos(this.aimAngle) * spd,
      vy: Math.sin(this.aimAngle) * spd,
      color: this.currentColor,
      fireball: this.fireballArmed,
      trail: [],
    };
    this.fireballArmed = false;
    this.cannonRecoil = 1;
    this.clashVfx.spawnHit(
      this.w / 2 + Math.cos(this.aimAngle) * (this.bubbleR + 12),
      this.h - 34 + Math.sin(this.aimAngle) * (this.bubbleR + 12),
      this.shot.fireball ? '#ff9500' : '#fff6d6',
      0.85,
    );
    this.shotsLeft -= 1;
    if (this.shotsEl) this.shotsEl.textContent = String(this.shotsLeft);
    this.audio.whoosh(true);
    this.audio.tone(360, 620, 0.08, 'sine', 0.2);
    this.sdk.vibrate?.('light');
    this.currentColor = this.nextColor;
    this.nextColor = this.pickBoardColor();
  }

  private snapShot(s: Shot): void {
    let bestR = 0;
    let bestC = 0;
    let bestDist = Infinity;
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (this.grid[r][c] !== -1) continue;
        const pos = this.cellCenter(r, c);
        const d = Math.hypot(pos.x - s.x, pos.y - s.y);
        if (d < bestDist) {
          bestDist = d;
          bestR = r;
          bestC = c;
        }
      }
    }

    if (s.fireball) {
      let blasted = 0;
      const center = this.cellCenter(bestR, bestC);
      this.rings.push({ x: center.x, y: center.y, maxR: this.bubbleR * 5.2, color: '#ffd400', life: 0, maxLife: 0.45 });
      this.rings.push({ x: center.x, y: center.y, maxR: this.bubbleR * 3.8, color: '#ff5500', life: 0, maxLife: 0.34 });
      this.clashVfx.spawnBlast(center.x, center.y, this.bubbleR * 3.1, '#ff7300', 'fire');
      this.shakeTime = 0.28;
      this.shakeAmp = 8;
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          if (this.grid[r][c] < 0) continue;
          const p = this.cellCenter(r, c);
          if (Math.hypot(p.x - center.x, p.y - center.y) <= this.bubbleR * 4.4) {
            this.flashes.push({ x: p.x, y: p.y, r: this.bubbleR, color: '#ffd400', life: 0, maxLife: 0.26 });
            this.drops.push({ x: p.x, y: p.y, vx: (Math.random() - 0.5) * 160, vy: -100, color: this.grid[r][c] });
            this.spawnPopSparks(p.x, p.y, '#ff7300', 8);
            this.grid[r][c] = -1;
            blasted++;
          }
        }
      }
      const pts = blasted * 45;
      this.score += pts;
      if (pts > 0) this.popups.push({ x: center.x, y: center.y, text: `FIREBALL +${pts}!`, color: '#ffd400', life: 1.15, banner: true });
      this.audio.blast();
      this.audio.fanfare();
      this.sdk.vibrate?.('heavy');
    } else {
      this.grid[bestR][bestC] = s.color;
      if (this.wobble[bestR]) this.wobble[bestR][bestC] = 1;
      for (const [nr, nc] of this.neighbors(bestR, bestC)) {
        if (this.wobble[nr]) this.wobble[nr][nc] = Math.max(this.wobble[nr][nc] ?? 0, 0.85);
      }
      const matched = this.findCluster(bestR, bestC, s.color);
      if (matched.length >= 3) {
        let cx = 0;
        let cy = 0;
        for (const [r, c] of matched) {
          const p = this.cellCenter(r, c);
          cx += p.x;
          cy += p.y;
          const spec = COLORS[this.grid[r][c] % COLORS.length];
          this.flashes.push({ x: p.x, y: p.y, r: this.bubbleR, color: spec.fill, life: 0, maxLife: 0.22 });
          this.rings.push({ x: p.x, y: p.y, maxR: this.bubbleR * 2.1, color: spec.fill, life: 0, maxLife: 0.34 });
          this.drops.push({ x: p.x, y: p.y, vx: (Math.random() - 0.5) * 130, vy: -85, color: this.grid[r][c] });
          this.spawnPopSparks(p.x, p.y, spec.fill, 8);
          this.grid[r][c] = -1;
        }
        const pts = matched.length * 30;
        this.score += pts;
        const big = matched.length >= 5;
        if (big) {
          this.shakeTime = 0.2;
          this.shakeAmp = 5.5;
          this.clashVfx.spawnBlast(cx / matched.length, cy / matched.length, this.bubbleR * 2.2, '#ffae00', 'elixir');
        } else {
          this.clashVfx.spawnHit(cx / matched.length, cy / matched.length, '#ffd400', 1.25);
        }
        this.popups.push({
          x: cx / matched.length,
          y: cy / matched.length,
          text: big ? `SUPER POP +${pts}!` : `+${pts}`,
          color: big ? '#ffd400' : '#ffffff',
          life: big ? 1.1 : 0.9,
          banner: big,
        });
        this.audio.pop(Math.min(8, matched.length));
        if (big) this.audio.blast();
        this.sdk.vibrate?.(big ? 'heavy' : 'medium');
      }
    }

    // Drop any floating bubbles not connected to top row!
    const anchored = new Set<string>();
    const q: [number, number][] = [];
    for (let c = 0; c < COLS; c++) {
      if (this.grid[0][c] >= 0) {
        anchored.add(`0,${c}`);
        q.push([0, c]);
      }
    }
    while (q.length > 0) {
      const [r, c] = q.shift()!;
      for (const [nr, nc] of this.neighbors(r, c)) {
        const k = `${nr},${nc}`;
        if (!anchored.has(k) && this.grid[nr][nc] >= 0) {
          anchored.add(k);
          q.push([nr, nc]);
        }
      }
    }
    let dropBonus = 0;
    let dropX = 0;
    let dropY = 0;
    let dropCount = 0;
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (this.grid[r][c] >= 0 && !anchored.has(`${r},${c}`)) {
          const p = this.cellCenter(r, c);
          this.drops.push({ x: p.x, y: p.y, vx: (Math.random() - 0.5) * 90, vy: 20, color: this.grid[r][c] });
          this.spawnPopSparks(p.x, p.y, '#fef08a', 3);
          this.grid[r][c] = -1;
          dropBonus += 50;
          dropX += p.x;
          dropY += p.y;
          dropCount++;
        }
      }
    }
    if (dropBonus > 0 && dropCount > 0) {
      this.score += dropBonus;
      if (dropCount >= 3) {
        this.shakeTime = Math.max(this.shakeTime, 0.22);
        this.shakeAmp = Math.max(this.shakeAmp, 6);
        this.audio.noteStep(Math.min(10, dropCount + 4));
      }
      this.popups.push({
        x: dropX / dropCount,
        y: dropY / dropCount + 16,
        text: dropCount >= 4 ? `AVALANCHE +${dropBonus}!` : `DROP +${dropBonus}!`,
        color: '#00ff88',
        life: 1.15,
        banner: dropCount >= 4,
      });
    }

    if (this.score > this.save.bestScore) {
      this.save.bestScore = this.score;
      this.persist();
    }
    if (this.scoreEl) this.scoreEl.textContent = this.score.toLocaleString();
    this.sdk.reportScore(this.score);

    const remaining = this.grid.some((row) => row.some((c) => c >= 0));
    if (!remaining) {
      this.save.level += 1;
      if (this.save.level > this.save.unlockedLevel) {
        this.save.unlockedLevel = this.save.level;
      }
      this.persist();
      this.audio.fanfare();
      this.sdk.vibrate?.('success');
      this.modal = 'win';
      this.renderModal();
    } else {
      // Auto-sync shooter so player NEVER holds a dead bubble color not on the board!
      this.ensureValidShooterColors();
      if (this.shotsLeft <= 0 || this.grid[ROWS - 1].some((c) => c >= 0)) {
        this.audio.fail();
        this.modal = 'fail';
        this.renderModal();
      }
    }
  }

  private neighbors(r: number, c: number): [number, number][] {
    const even = r % 2 === 0;
    const dirs = even
      ? [[-1, -1], [-1, 0], [0, -1], [0, 1], [1, -1], [1, 0]]
      : [[-1, 0], [-1, 1], [0, -1], [0, 1], [1, 0], [1, 1]];
    return dirs
      .map(([dr, dc]) => [r + dr, c + dc] as [number, number])
      .filter(([nr, nc]) => nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS);
  }

  private findCluster(sr: number, sc: number, color: number): [number, number][] {
    const vis = new Set<string>([`${sr},${sc}`]);
    const res: [number, number][] = [[sr, sc]];
    const q: [number, number][] = [[sr, sc]];
    while (q.length > 0) {
      const [r, c] = q.shift()!;
      for (const [nr, nc] of this.neighbors(r, c)) {
        const k = `${nr},${nc}`;
        const cell = this.grid[nr][nc];
        if (!vis.has(k) && (cell === color || cell === RAINBOW_COLOR)) {
          vis.add(k);
          res.push([nr, nc]);
          q.push([nr, nc]);
        }
      }
    }
    return res;
  }

  private startLoop(): void {
    this.stopLoop();
    this.lastTs = performance.now();
    const tick = (now: number) => {
      if (this.destroyed) return;
      const dt = Math.min(0.033, Math.max(0.001, (now - this.lastTs) / 1000));
      this.lastTs = now;
      if (!this.paused) {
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

  private spawnPopSparks(x: number, y: number, color: string, count: number): void {
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + Math.random() * 0.5;
      const spd = 85 + Math.random() * 150;
      this.sparks.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        color: i % 3 === 0 ? '#fff59d' : color,
        r: 3.2 + Math.random() * 3.4,
        life: 0.55,
        star: i % 2 === 0,
        rot: Math.random() * Math.PI * 2,
      });
    }
  }

  private update(dt: number): void {
    this.animTime += dt;
    if (this.shakeTime > 0) this.shakeTime = Math.max(0, this.shakeTime - dt);
    if (this.cannonRecoil > 0) {
      this.cannonRecoil = Math.max(0, this.cannonRecoil - dt * 6.5);
    }
    for (let r = 0; r < this.wobble.length; r++) {
      for (let c = 0; c < this.wobble[r].length; c++) {
        if (this.wobble[r][c] > 0) {
          this.wobble[r][c] = Math.max(0, this.wobble[r][c] - dt * 3.4);
        }
      }
    }
    const gp = this.sdk.getGamepadState?.();
    if (gp?.connected && Math.abs(gp.stickX) > 0.16 && this.modal === 'none') {
      this.aimAngle = Math.max(-Math.PI + 0.18, Math.min(-0.18, this.aimAngle + gp.stickX * 2.2 * dt));
    }

    if (this.shot) {
      const s = this.shot;
      s.trail.push({ x: s.x, y: s.y });
      if (s.trail.length > 7) s.trail.shift();

      s.x += s.vx * dt;
      s.y += s.vy * dt;
      if (s.x < this.wallLeft + this.bubbleR) {
        s.x = this.wallLeft + this.bubbleR;
        s.vx = Math.abs(s.vx);
        this.rings.push({ x: this.wallLeft + 2, y: s.y, maxR: this.bubbleR * 1.6, color: '#bae6fd', life: 0, maxLife: 0.24 });
        this.audio.click();
      } else if (s.x > this.wallRight - this.bubbleR) {
        s.x = this.wallRight - this.bubbleR;
        s.vx = -Math.abs(s.vx);
        this.rings.push({ x: this.wallRight - 2, y: s.y, maxR: this.bubbleR * 1.6, color: '#bae6fd', life: 0, maxLife: 0.24 });
        this.audio.click();
      }

      let hit = s.y <= this.bubbleR + 12;
      if (!hit) {
        outer: for (let r = 0; r < ROWS; r++) {
          for (let c = 0; c < COLS; c++) {
            if (this.grid[r][c] < 0) continue;
            const p = this.cellCenter(r, c);
            if (Math.hypot(p.x - s.x, p.y - s.y) <= this.bubbleR * 1.85) {
              hit = true;
              break outer;
            }
          }
        }
      }
      if (hit) {
        this.shot = null;
        this.snapShot(s);
      }
    }

    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i];
      d.vy += 680 * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      if (d.y > this.h + 40) this.drops.splice(i, 1);
    }

    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const sp = this.sparks[i];
      sp.life -= dt;
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.vy += 170 * dt;
      if (sp.rot !== undefined) sp.rot += dt * 7;
      if (sp.life <= 0) this.sparks.splice(i, 1);
    }

    for (let i = this.flashes.length - 1; i >= 0; i--) {
      this.flashes[i].life += dt;
      if (this.flashes[i].life >= this.flashes[i].maxLife) this.flashes.splice(i, 1);
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      this.rings[i].life += dt;
      if (this.rings[i].life >= this.rings[i].maxLife) this.rings.splice(i, 1);
    }
    this.clashVfx.update(dt);

    for (let i = this.popups.length - 1; i >= 0; i--) {
      const pop = this.popups[i];
      pop.life -= dt;
      pop.y -= 42 * dt;
      if (pop.life <= 0) this.popups.splice(i, 1);
    }
  }

  private drawOrb(x: number, y: number, r: number, colorIdx: number, fireball = false): void {
    if (!this.ctx || r <= 1) return;
    const ctx = this.ctx;

    if (fireball) {
      // 3D Blazing Molten Fireball with flickering corona!
      ctx.save();
      const coronaR = r * (1.28 + 0.08 * Math.sin(this.animTime * 16));
      const corona = ctx.createRadialGradient(x, y, r * 0.4, x, y, coronaR);
      corona.addColorStop(0, 'rgba(254, 240, 138, 0.85)');
      corona.addColorStop(0.55, 'rgba(249, 115, 22, 0.65)');
      corona.addColorStop(1, 'rgba(220, 38, 38, 0)');
      ctx.fillStyle = corona;
      ctx.beginPath();
      ctx.arc(x, y, coronaR, 0, Math.PI * 2);
      ctx.fill();

      const core = ctx.createRadialGradient(x - r * 0.25, y - r * 0.28, r * 0.08, x, y, r);
      core.addColorStop(0, '#ffffff');
      core.addColorStop(0.32, '#fef08a');
      core.addColorStop(0.68, '#f97316');
      core.addColorStop(1, '#991b1b');
      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    if (colorIdx === RAINBOW_COLOR) {
      // 3D Iridescent Rainbow Prism Wild Bubble (matches ANY adjacent color!)
      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.3)';
      ctx.beginPath();
      ctx.arc(x + r * 0.06, y + r * 0.14, r * 0.98, 0, Math.PI * 2);
      ctx.fill();

      const spin = this.animTime * 2.4;
      const g = ctx.createLinearGradient(
        x + Math.cos(spin) * r,
        y + Math.sin(spin) * r,
        x - Math.cos(spin) * r,
        y - Math.sin(spin) * r,
      );
      g.addColorStop(0, '#fb7185');
      g.addColorStop(0.25, '#facc15');
      g.addColorStop(0.5, '#4ade80');
      g.addColorStop(0.75, '#38bdf8');
      g.addColorStop(1, '#c084fc');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = Math.max(1.4, r * 0.09);
      ctx.stroke();

      // White star glint in center
      ctx.fillStyle = '#ffffff';
      ctx.font = `900 ${Math.round(r * 1.1)}px Fredoka, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('★', x, y + 1);
      ctx.restore();
      return;
    }

    const spec = COLORS[colorIdx % COLORS.length];
    ctx.save();

    // 1. Soft 3D Contact Drop Shadow / Ambient Occlusion
    ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
    ctx.beginPath();
    ctx.arc(x + r * 0.06, y + r * 0.14, r * 0.98, 0, Math.PI * 2);
    ctx.fill();

    // 2. Main 3D Spherical Body with Fresnel Rim Edge
    const sphereGrad = ctx.createRadialGradient(
      x - r * 0.34,
      y - r * 0.38,
      r * 0.06,
      x,
      y,
      r,
    );
    sphereGrad.addColorStop(0, spec.hi);
    sphereGrad.addColorStop(0.26, spec.fill);
    sphereGrad.addColorStop(0.66, spec.mid);
    sphereGrad.addColorStop(0.88, spec.shade);
    sphereGrad.addColorStop(1, spec.rimBounce);
    ctx.fillStyle = sphereGrad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    // 3. Subsurface Translucent Bounce-Light Crescent (bottom-right internal refraction!)
    const bounceGrad = ctx.createRadialGradient(
      x + r * 0.32,
      y + r * 0.36,
      r * 0.05,
      x + r * 0.24,
      y + r * 0.28,
      r * 0.72,
    );
    bounceGrad.addColorStop(0, spec.rimBounce);
    bounceGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.14)');
    bounceGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.globalAlpha = 0.65;
    ctx.fillStyle = bounceGrad;
    ctx.beginPath();
    ctx.arc(x, y, r * 0.96, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // 4. Borderless 3D Crystal Internal Rim Glow & Subtle Inner Facet Emblem
    const innerRim = ctx.createRadialGradient(x, y, r * 0.68, x, y, r);
    innerRim.addColorStop(0, 'rgba(255, 255, 255, 0)');
    innerRim.addColorStop(0.84, 'rgba(255, 255, 255, 0.12)');
    innerRim.addColorStop(1, 'rgba(255, 255, 255, 0.36)');
    ctx.fillStyle = innerRim;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    // Subtle crystalline inner gem glint (aids instant color readability + 3D depth)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
    ctx.beginPath();
    const gr = r * 0.32;
    const shapeKind = colorIdx % 5;
    if (shapeKind === 0) {
      ctx.moveTo(x, y - gr);
      ctx.lineTo(x + gr * 0.85, y);
      ctx.lineTo(x, y + gr);
      ctx.lineTo(x - gr * 0.85, y);
      ctx.closePath();
    } else if (shapeKind === 1) {
      for (let k = 0; k < 4; k++) {
        const a = (k * Math.PI) / 2;
        ctx.lineTo(x + Math.cos(a) * gr, y + Math.sin(a) * gr);
        ctx.lineTo(x + Math.cos(a + Math.PI / 4) * gr * 0.42, y + Math.sin(a + Math.PI / 4) * gr * 0.42);
      }
      ctx.closePath();
    } else if (shapeKind === 2) {
      ctx.moveTo(x, y - gr);
      ctx.lineTo(x + gr * 0.9, y + gr * 0.72);
      ctx.lineTo(x - gr * 0.9, y + gr * 0.72);
      ctx.closePath();
    } else if (shapeKind === 3) {
      ctx.arc(x, y, gr * 0.62, 0, Math.PI * 2);
    } else {
      for (let k = 0; k < 6; k++) {
        const a = (k * Math.PI) / 3 - Math.PI / 6;
        if (k === 0) ctx.moveTo(x + Math.cos(a) * gr * 0.85, y + Math.sin(a) * gr * 0.85);
        else ctx.lineTo(x + Math.cos(a) * gr * 0.85, y + Math.sin(a) * gr * 0.85);
      }
      ctx.closePath();
    }
    ctx.fill();

    // 5. Primary Curved Glossy Window Highlight (top-left)
    ctx.save();
    ctx.translate(x - r * 0.33, y - r * 0.36);
    ctx.rotate(-0.58);
    const glintGrad = ctx.createLinearGradient(0, -r * 0.18, 0, r * 0.18);
    glintGrad.addColorStop(0, 'rgba(255, 255, 255, 0.94)');
    glintGrad.addColorStop(1, 'rgba(255, 255, 255, 0.25)');
    ctx.fillStyle = glintGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.33, r * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 6. Pinpoint Secondary Glass Sparkle Dot
    ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
    ctx.beginPath();
    ctx.arc(x - r * 0.56, y - r * 0.08, Math.max(1.2, r * 0.085), 0, Math.PI * 2);
    ctx.fill();

    // 7. Delicate Bottom-Right Rim Reflection Arc
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
    ctx.lineWidth = Math.max(1.1, r * 0.08);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(x, y, r * 0.78, 0.3, 1.15);
    ctx.stroke();

    ctx.restore();
  }

  private draw(): void {
    if (!this.ctx) return;
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.w, this.h);
    ctx.save();
    if (this.shakeTime > 0) {
      const m = this.shakeAmp * (this.shakeTime / 0.28);
      ctx.translate((Math.random() - 0.5) * m * 2, (Math.random() - 0.5) * m * 2);
    }

    const sx = this.w / 2;
    const sy = this.h - 34;

    // 1. Open-stage shimmering starlight bank-shot rails tightly hugging the bubble column + drifting fairy sparkles!
    const railAlpha = 0.26 + 0.14 * Math.sin(this.animTime * 3.4);
    for (const side of [0, 1]) {
      const rx = side === 0 ? this.wallLeft : this.wallRight;
      const rg = ctx.createLinearGradient(rx, 0, side === 0 ? rx + 12 : rx - 12, 0);
      rg.addColorStop(0, `rgba(186, 230, 253, ${railAlpha})`);
      rg.addColorStop(1, 'rgba(186, 230, 253, 0)');
      ctx.fillStyle = rg;
      ctx.fillRect(side === 0 ? rx : rx - 12, 6, 12, this.h - 12);

      // Hairline luminous starlight filament + subtle energy pulse bead
      ctx.fillStyle = `rgba(224, 242, 254, ${railAlpha + 0.18})`;
      ctx.fillRect(side === 0 ? rx : rx - 1.5, 6, 1.5, this.h - 12);
      const pulseY = ((this.animTime * 95 + side * 210) % Math.max(40, this.h - 24)) + 12;
      const pg = ctx.createRadialGradient(rx, pulseY, 0.5, rx, pulseY, 10);
      pg.addColorStop(0, 'rgba(255, 255, 255, 0.72)');
      pg.addColorStop(1, 'rgba(186, 230, 253, 0)');
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.arc(rx, pulseY, 10, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 10; i++) {
      const span = Math.max(40, this.wallRight - this.wallLeft - 24);
      const fx = this.wallLeft + 12 + ((i * 89.7 + 29) % span) + Math.sin(this.animTime * 1.4 + i) * 8;
      const fy = this.h - (((this.animTime * (14 + (i % 3) * 6) + i * 97) % (this.h + 24)) - 12);
      const fa = 0.18 + 0.22 * Math.sin(this.animTime * 2.8 + i * 2.1);
      ctx.fillStyle = `rgba(224, 242, 254, ${fa})`;
      ctx.beginPath();
      ctx.arc(fx, fy, 1.8 + (i % 3) * 0.7, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. Full-length wall-bounce bank-shot aim guide + landing target ghost orb!
    if (!this.shot && this.modal === 'none') {
      ctx.save();
      const spec = COLORS[this.currentColor % COLORS.length];
      let ax = sx;
      let ay = sy;
      let vx = Math.cos(this.aimAngle);
      let vy = Math.sin(this.aimAngle);
      const pts: { x: number; y: number }[] = [{ x: ax, y: ay }];
      for (let step = 0; step < 125; step++) {
        ax += vx * 8;
        ay += vy * 8;
        if (ax < this.wallLeft + this.bubbleR) {
          ax = this.wallLeft + this.bubbleR;
          vx = -vx;
        } else if (ax > this.wallRight - this.bubbleR) {
          ax = this.wallRight - this.bubbleR;
          vx = -vx;
        }
        pts.push({ x: ax, y: ay });
        let collided = ay <= this.bubbleR + 12;
        if (!collided) {
          outerAim: for (let r = 0; r < ROWS; r++) {
            for (let c = 0; c < COLS; c++) {
              if (this.grid[r][c] < 0) continue;
              const p = this.cellCenter(r, c);
              if (Math.hypot(p.x - ax, p.y - ay) <= this.bubbleR * 1.85) {
                collided = true;
                break outerAim;
              }
            }
          }
        }
        if (collided) break;
      }

      // Draw high-contrast 3D glowing pearl-bead trajectory dots (crisp on both bright Sky Pop & dark themes!)
      for (let i = 2; i < pts.length; i += 2) {
        const pt = pts[i];
        const frac = 1 - i / (pts.length + 12);
        const alpha = Math.max(0.32, frac * 0.92);
        ctx.globalAlpha = alpha;
        // Dark contrast halo for legibility against bright sky/clouds
        ctx.fillStyle = 'rgba(15, 23, 42, 0.48)';
        ctx.beginPath();
        ctx.arc(pt.x, pt.y + 0.5, 3.8, 0, Math.PI * 2);
        ctx.fill();
        // Saturated color ring
        ctx.fillStyle = this.fireballArmed ? '#f97316' : spec.fill;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 3.0, 0, Math.PI * 2);
        ctx.fill();
        // Glossy white pearl core
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(pt.x - 0.6, pt.y - 0.6, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Target landing ghost ring with high-contrast outer shadow
      const pulse = 0.7 + 0.3 * Math.sin(this.animTime * 7);
      const targetR = this.bubbleR * (0.86 + 0.12 * pulse);
      ctx.globalAlpha = 0.9;
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.42)';
      ctx.lineWidth = 4.6;
      ctx.beginPath();
      ctx.arc(ax, ay, targetR, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = this.fireballArmed ? '#fb923c' : spec.fill;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(ax, ay, targetR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 3. Grid 3D Bubbles with neighbor impact wobble
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (this.grid[r][c] < 0) continue;
        const p = this.cellCenter(r, c);
        const wob = this.wobble[r]?.[c] ?? 0;
        const wobOff = wob > 0 ? Math.sin(wob * Math.PI * 3) * wob * 3.5 : 0;
        const radScale = wob > 0 ? 1 + Math.sin(wob * Math.PI * 2) * 0.08 * wob : 1;
        this.drawOrb(p.x, p.y - wobOff, (this.bubbleR - 0.6) * radScale, this.grid[r][c]);
      }
    }

    // 4. Falling popped 3D bubbles
    for (const d of this.drops) {
      this.drawOrb(d.x, d.y, this.bubbleR - 0.8, d.color);
    }

    // 5. Active flying shot with glowing ribbon trail
    if (this.shot) {
      const sSpec = COLORS[this.shot.color % COLORS.length];
      for (let i = 0; i < this.shot.trail.length; i++) {
        const pt = this.shot.trail[i];
        const frac = (i + 1) / (this.shot.trail.length + 1);
        ctx.save();
        ctx.globalAlpha = frac * 0.36;
        ctx.fillStyle = this.shot.fireball ? '#fb923c' : sSpec.rimBounce;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, this.bubbleR * 0.55 * frac, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      this.drawOrb(this.shot.x, this.shot.y, this.bubbleR - 0.6, this.shot.color, this.shot.fireball);
    }

    // 5b. Bloat-pop white flash bursts on popped bubbles (ZERO shadowBlur!)
    for (const fl of this.flashes) {
      const t = fl.life / fl.maxLife;
      const rad = fl.r * (0.9 + t * 0.55);
      ctx.save();
      ctx.globalAlpha = Math.max(0, (1 - t) * 0.36);
      ctx.fillStyle = fl.color;
      ctx.beginPath();
      ctx.arc(fl.x, fl.y, rad * 1.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = Math.max(0, 1 - t);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(fl.x, fl.y, rad, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 6. Expanding Soap-Bubble Pop Shockwave Rings (ZERO shadowBlur!)
    for (const rg of this.rings) {
      const t = rg.life / rg.maxLife;
      const rad = this.bubbleR * 0.5 + (rg.maxR - this.bubbleR * 0.5) * (1 - Math.pow(1 - t, 3));
      ctx.save();
      ctx.globalAlpha = Math.max(0, (1 - t) * 0.3);
      ctx.strokeStyle = rg.color;
      ctx.lineWidth = Math.max(4, 11 * (1 - t));
      ctx.beginPath();
      ctx.arc(rg.x, rg.y, rad, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = Math.max(0, 1 - t);
      ctx.lineWidth = Math.max(1.8, 5.5 * (1 - t));
      ctx.stroke();
      ctx.restore();
    }

    // 7. Glossy Mini Bubble Droplets & Spinning Star Confetti
    for (const sp of this.sparks) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, sp.life / 0.55);
      ctx.translate(sp.x, sp.y);
      ctx.fillStyle = sp.color;
      if (sp.star) {
        ctx.rotate(sp.rot ?? 0);
        const rr = sp.r * 1.45;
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
        ctx.arc(0, 0, sp.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.beginPath();
        ctx.arc(-sp.r * 0.3, -sp.r * 0.3, sp.r * 0.34, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 8. Floating score popups & comic starburst hype banners
    for (const pop of this.popups) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, pop.life * 1.4);
      ctx.translate(pop.x, pop.y);
      if (pop.banner) {
        ctx.save();
        ctx.rotate(this.animTime * 1.5);
        ctx.beginPath();
        for (let k = 0; k < 20; k++) {
          const a = (k * Math.PI) / 10;
          const rr = k % 2 === 0 ? 64 : 38;
          const bx = Math.cos(a) * rr;
          const by = Math.sin(a) * rr * 0.5;
          if (k === 0) ctx.moveTo(bx, by);
          else ctx.lineTo(bx, by);
        }
        ctx.closePath();
        const sg = ctx.createRadialGradient(0, 0, 5, 0, 0, 64);
        sg.addColorStop(0, '#fff7aa');
        sg.addColorStop(0.55, '#ff7b00');
        sg.addColorStop(1, '#ff1e8a');
        ctx.fillStyle = sg;
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#ffffff';
        ctx.stroke();
        ctx.restore();
      }
      ctx.font = `800 ${pop.banner ? 19 : 17}px Fredoka, Nunito, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#1b073d';
      ctx.strokeText(pop.text, 0, 0);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, 0, 0);
      ctx.restore();
    }

    // Clash of Clans Billowing Fireball & Cloud Pop Blasts!
    this.clashVfx.draw(ctx);

    // 9. 3D Sculpted Clash Royal Brass & Iron Mortar Cannon (borderless, recoil + shadow!)
    const kick = this.cannonRecoil * 9;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(this.aimAngle + Math.PI / 2);
    ctx.translate(0, kick);
    ctx.scale(1 + this.cannonRecoil * 0.11, 1 - this.cannonRecoil * 0.13);

    // Barrel shadow
    ctx.fillStyle = 'rgba(10, 8, 24, 0.45)';
    ctx.beginPath();
    ctx.roundRect(-14, -this.bubbleR - 15, 28, this.bubbleR + 20, 9);
    ctx.fill();

    // Cylindrical cast-iron / sapphire 3D barrel
    const barrelGrad = ctx.createLinearGradient(-15, 0, 15, 0);
    barrelGrad.addColorStop(0, '#172038');
    barrelGrad.addColorStop(0.28, '#475569');
    barrelGrad.addColorStop(0.5, '#e2e8f0');
    barrelGrad.addColorStop(0.75, '#334155');
    barrelGrad.addColorStop(1, '#0f172a');
    ctx.fillStyle = barrelGrad;
    ctx.beginPath();
    ctx.roundRect(-13.5, -this.bubbleR - 18, 27, this.bubbleR + 18, 9);
    ctx.fill();

    // Sculpted Royal Gold muzzle collar & reinforcement band
    const goldBand = ctx.createLinearGradient(-16, 0, 16, 0);
    goldBand.addColorStop(0, '#994d00');
    goldBand.addColorStop(0.35, '#ffdf54');
    goldBand.addColorStop(0.6, '#fff4b8');
    goldBand.addColorStop(1, '#8a4200');
    ctx.fillStyle = this.fireballArmed ? '#ff5500' : goldBand;
    ctx.beginPath();
    ctx.roundRect(-16, -this.bubbleR - 20, 32, 7.5, 4);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(-14.5, -this.bubbleR - 6, 29, 4.5, 2.5);
    ctx.fill();
    ctx.restore();

    // 3D Carved Stone & Gold Turret Pedestal (zero thin outline!)
    ctx.save();
    ctx.fillStyle = 'rgba(8, 6, 22, 0.48)';
    ctx.beginPath();
    ctx.arc(sx, sy + 5, this.bubbleR + 10.5, 0, Math.PI * 2);
    ctx.fill();

    const brassRim = ctx.createLinearGradient(sx, sy - this.bubbleR - 10, sx, sy + this.bubbleR + 10);
    brassRim.addColorStop(0, this.fireballArmed ? '#ff9d2e' : '#ffe36e');
    brassRim.addColorStop(0.55, this.fireballArmed ? '#ea580c' : '#d9820b');
    brassRim.addColorStop(1, this.fireballArmed ? '#7c2d12' : '#7a4200');
    ctx.fillStyle = brassRim;
    ctx.beginPath();
    ctx.arc(sx, sy, this.bubbleR + 9.5, 0, Math.PI * 2);
    ctx.fill();

    const domeGrad = ctx.createRadialGradient(sx - 5, sy - 6, 2, sx, sy, this.bubbleR + 6);
    domeGrad.addColorStop(0, '#475569');
    domeGrad.addColorStop(0.65, '#1e293b');
    domeGrad.addColorStop(1, '#0f172a');
    ctx.fillStyle = domeGrad;
    ctx.beginPath();
    ctx.arc(sx, sy, this.bubbleR + 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    this.drawOrb(sx, sy, this.bubbleR + 1.2, this.currentColor, this.fireballArmed);

    // 3D Carved Ivory-Gold "NEXT" Pedestal (tap to swap!)
    const nx = sx + this.bubbleR * 2.95;
    const ny = this.h - 25;
    ctx.save();
    ctx.fillStyle = 'rgba(8, 6, 22, 0.4)';
    ctx.beginPath();
    ctx.arc(nx, ny + 4, this.bubbleR * 1.02, 0, Math.PI * 2);
    ctx.fill();
    const nextPed = ctx.createLinearGradient(nx, ny - this.bubbleR, nx, ny + this.bubbleR);
    nextPed.addColorStop(0, '#fffdf7');
    nextPed.addColorStop(1, '#d9cbb0');
    ctx.fillStyle = nextPed;
    ctx.beginPath();
    ctx.arc(nx, ny, this.bubbleR * 0.98, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(20, 14, 38, 0.72)';
    ctx.beginPath();
    ctx.arc(nx, ny, this.bubbleR * 0.82, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff8dc';
    ctx.font = '900 9px Nunito, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('NEXT ⇄', nx, ny - this.bubbleR * 1.18);
    ctx.restore();
    this.drawOrb(nx, ny, this.bubbleR * 0.76, this.nextColor);
    ctx.restore();
  }

  destroy(): void {
    this.destroyed = true;
    this.stopLoop();
    if (this.toastTimer !== null) window.clearTimeout(this.toastTimer);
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
