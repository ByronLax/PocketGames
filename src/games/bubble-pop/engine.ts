import { ArcadeAudio } from '../../sdk/arcadeAudio';
import type { GameSdk } from '../../sdk/gameSdk';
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
  // Ruby Berry
  { hi: '#fff1f2', fill: '#fb7185', mid: '#f43f5e', shade: '#881337', rimBounce: '#fda4af' },
  // Sapphire Aqua
  { hi: '#f0f9ff', fill: '#38bdf8', mid: '#0284c7', shade: '#0c4a6e', rimBounce: '#7dd3fc' },
  // Emerald Jelly
  { hi: '#f0fdf4', fill: '#4ade80', mid: '#16a34a', shade: '#14532d', rimBounce: '#86efac' },
  // Sunny Honey
  { hi: '#fefce8', fill: '#facc15', mid: '#eab308', shade: '#78350f', rimBounce: '#fef08a' },
  // Amethyst Grape
  { hi: '#faf5ff', fill: '#c084fc', mid: '#9333ea', shade: '#3b0764', rimBounce: '#e9d5ff' },
  // Tangerine Candy
  { hi: '#fff7ed', fill: '#fb923c', mid: '#ea580c', shade: '#7c2d12', rimBounce: '#fed7aa' },
];

const THEMES: { id: ThemeId; name: string; palette: string; swatches: string[] }[] = [
  { id: 'sky-pop', name: 'Sky Pop', palette: 'pastel', swatches: ['#9be2ff', '#ec4899', '#8b5cf6'] },
  { id: 'ocean-bubble', name: 'Ocean Bubble', palette: 'ocean', swatches: ['#38bdf8', '#0284c7', '#2dd4bf'] },
  { id: 'star-night', name: 'Starry Night', palette: 'neon', swatches: ['#312e81', '#f43f5e', '#f59e0b'] },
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
  private rings: PopRing[] = [];
  private popups: FloatText[] = [];
  private wobble: number[][] = [];
  private cannonRecoil = 0;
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
    this.audio = new ArcadeAudio(this.save.muted, this.save.sfxVolume, this.save.bgmVolume, pal, 'bouncy');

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
    this.rings = [];
    this.popups = [];
    this.cannonRecoil = 0;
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

    if (this.view === 'home') {
      const home = document.createElement('div');
      home.className = 'bp-home';
      home.innerHTML = `
        <div class="bp-top">
          <button class="bp-hub-btn" data-act="hub">${SVG_BACK}<span>PocketGames</span></button>
          <button class="bp-icon-btn" data-act="settings" aria-label="Settings">${SVG_SETTINGS}</button>
        </div>
        <div class="bp-hero">
          <div class="bp-logo">
            <svg width="80" height="80" viewBox="0 0 84 84">
              <defs>
                <radialGradient id="bp-r" cx="32%" cy="28%" r="68%">
                  <stop offset="0%" stop-color="#fff1f2"/>
                  <stop offset="40%" stop-color="#fb7185"/>
                  <stop offset="82%" stop-color="#be123c"/>
                  <stop offset="100%" stop-color="#fda4af"/>
                </radialGradient>
                <radialGradient id="bp-b" cx="32%" cy="28%" r="68%">
                  <stop offset="0%" stop-color="#f0f9ff"/>
                  <stop offset="40%" stop-color="#38bdf8"/>
                  <stop offset="82%" stop-color="#0369a1"/>
                  <stop offset="100%" stop-color="#7dd3fc"/>
                </radialGradient>
                <radialGradient id="bp-y" cx="32%" cy="28%" r="68%">
                  <stop offset="0%" stop-color="#fefce8"/>
                  <stop offset="40%" stop-color="#facc15"/>
                  <stop offset="82%" stop-color="#b45309"/>
                  <stop offset="100%" stop-color="#fef08a"/>
                </radialGradient>
              </defs>
              <circle cx="26" cy="30" r="17" fill="url(#bp-r)"/>
              <ellipse cx="21" cy="23" rx="5.5" ry="3" transform="rotate(-28 21 23)" fill="#fff" opacity="0.85"/>
              <circle cx="58" cy="30" r="17" fill="url(#bp-b)"/>
              <ellipse cx="53" cy="23" rx="5.5" ry="3" transform="rotate(-28 53 23)" fill="#fff" opacity="0.85"/>
              <circle cx="42" cy="56" r="18" fill="url(#bp-y)"/>
              <ellipse cx="36" cy="48" rx="6" ry="3.2" transform="rotate(-28 36 48)" fill="#fff" opacity="0.88"/>
            </svg>
          </div>
          <h1 class="bp-title">Bubble Pop</h1>
          <p class="bp-sub">Aim bank shots off the walls, pop glossy 3D bubble clusters, and drop huge avalanches!</p>
          <div class="bp-pill">Level ${this.save.level} / ${TOTAL_BUBBLE_LEVELS} • Best ${this.save.bestScore.toLocaleString()}</div>
        </div>
        <div class="bp-actions">
          <button class="bp-play-cta" data-act="play">${SVG_PLAY}<span>PLAY LEVEL ${this.save.level}</span></button>
          <div class="bp-home-grid">
            <button class="bp-sec-btn" data-act="levels">Levels</button>
            <button class="bp-sec-btn" data-act="themes">Themes</button>
            <button class="bp-sec-btn" data-act="settings">Sound</button>
            <button class="bp-sec-btn" data-act="how">How to Play</button>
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
          <button class="bp-icon-btn" data-act="home" aria-label="Home">${SVG_HOME}</button>
          <div class="bp-hud-mid">
            <button class="bp-stat-box" data-act="levels" title="${this.levelName}"><span class="bp-stat-lbl">Level ▾</span><span class="bp-stat-val">${this.save.level}</span></button>
            <div class="bp-stat-box"><span class="bp-stat-lbl">Bubbles</span><span class="bp-stat-val" data-ref="shots">${this.shotsLeft}</span></div>
            <div class="bp-stat-box"><span class="bp-stat-lbl">Score</span><span class="bp-stat-val" data-ref="score">0</span></div>
          </div>
          <div style="display:flex;gap:6px;">
            <button class="bp-icon-btn" data-act="themes" aria-label="Themes" title="Themes">🎨</button>
            <button class="bp-icon-btn" data-act="settings" aria-label="Settings">${SVG_SETTINGS}</button>
          </div>
        </div>
        <div class="bp-stage"><canvas class="bp-canvas" data-ref="canvas"></canvas></div>
        <div class="bp-dock">
          <button class="bp-dock-btn" data-act="swap">Swap ⇄</button>
          <button class="bp-dock-btn" data-act="fireball" data-ref="fb">Fireball<span class="bp-badge ${this.freeFireball > 0 ? 'is-free' : 'is-ad'}">${this.freeFireball > 0 ? 'FREE' : 'AD'}</span></button>
          <button class="bp-dock-btn" data-act="restart">Restart</button>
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
        this.audio.setPalette(THEMES.find((t) => t.id === tid)?.palette ?? 'pastel');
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
      card.innerHTML = `
        <div class="bp-modal-head"><h2 class="bp-modal-title">Level Clear!</h2></div>
        <p style="margin:0;font-weight:800;">Score: ${this.score.toLocaleString()}</p>
        <button class="bp-btn-primary" data-act="next">Next Level →</button>
        <button class="bp-btn-sec" data-act="home">Home</button>
      `;
      card.addEventListener('click', (e) => {
        const act = (e.target as HTMLElement).closest<HTMLElement>('[data-act]')?.dataset.act;
        if (act === 'next') {
          void this.sdk.showInterstitial('bubble_pop_next_level').then(() => this.startLevel());
        } else if (act === 'home') this.goHome();
      });
    } else if (this.modal === 'fail') {
      card.innerHTML = `
        <div class="bp-modal-head"><h2 class="bp-modal-title">Out of Bubbles!</h2></div>
        <button class="bp-btn-primary" data-act="extra">+8 Extra Bubbles (AD)</button>
        <button class="bp-btn-sec" data-act="retry">Retry</button>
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
    this.shotsLeft -= 1;
    if (this.shotsEl) this.shotsEl.textContent = String(this.shotsLeft);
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
      this.rings.push({ x: center.x, y: center.y, maxR: this.bubbleR * 4.6, color: '#fb923c', life: 0, maxLife: 0.42 });
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          if (this.grid[r][c] < 0) continue;
          const p = this.cellCenter(r, c);
          if (Math.hypot(p.x - center.x, p.y - center.y) <= this.bubbleR * 4.4) {
            this.drops.push({ x: p.x, y: p.y, vx: (Math.random() - 0.5) * 140, vy: -80, color: this.grid[r][c] });
            this.spawnPopSparks(p.x, p.y, '#fb923c', 6);
            this.grid[r][c] = -1;
            blasted++;
          }
        }
      }
      const pts = blasted * 45;
      this.score += pts;
      if (pts > 0) this.popups.push({ x: center.x, y: center.y, text: `+${pts} 🔥`, color: '#fde047', life: 0.95 });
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
          this.rings.push({ x: p.x, y: p.y, maxR: this.bubbleR * 1.65, color: spec.rimBounce, life: 0, maxLife: 0.3 });
          this.drops.push({ x: p.x, y: p.y, vx: (Math.random() - 0.5) * 110, vy: -70, color: this.grid[r][c] });
          this.spawnPopSparks(p.x, p.y, spec.fill, 6);
          this.grid[r][c] = -1;
        }
        const pts = matched.length * 30;
        this.score += pts;
        this.popups.push({
          x: cx / matched.length,
          y: cy / matched.length,
          text: `+${pts}${matched.length >= 5 ? '!' : ''}`,
          color: '#ffffff',
          life: 0.9,
        });
        this.audio.noteStep(Math.min(8, matched.length));
        this.sdk.vibrate?.('medium');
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
      this.popups.push({
        x: dropX / dropCount,
        y: dropY / dropCount + 16,
        text: `DROP +${dropBonus}!`,
        color: '#4ade80',
        life: 1.05,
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
      const spd = 75 + Math.random() * 125;
      this.sparks.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        color,
        r: 2.8 + Math.random() * 2.6,
        life: 0.48,
      });
    }
  }

  private update(dt: number): void {
    this.animTime += dt;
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
      if (s.x < this.bubbleR) {
        s.x = this.bubbleR;
        s.vx = Math.abs(s.vx);
      } else if (s.x > this.w - this.bubbleR) {
        s.x = this.w - this.bubbleR;
        s.vx = -Math.abs(s.vx);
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
      sp.vy += 140 * dt;
      if (sp.life <= 0) this.sparks.splice(i, 1);
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      this.rings[i].life += dt;
      if (this.rings[i].life >= this.rings[i].maxLife) this.rings.splice(i, 1);
    }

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

    // 4. Crisp Glass Rim Contour
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
    ctx.lineWidth = Math.max(1, r * 0.07);
    ctx.beginPath();
    ctx.arc(x, y, r - ctx.lineWidth * 0.5, 0, Math.PI * 2);
    ctx.stroke();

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

    const sx = this.w / 2;
    const sy = this.h - 34;

    // 1. Subtle glossy top ceiling bar inside stage
    const barGrad = ctx.createLinearGradient(0, 0, 0, 10);
    barGrad.addColorStop(0, 'rgba(255, 255, 255, 0.32)');
    barGrad.addColorStop(1, 'rgba(255, 255, 255, 0.04)');
    ctx.fillStyle = barGrad;
    ctx.fillRect(0, 0, this.w, 10);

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
        if (ax < this.bubbleR) {
          ax = this.bubbleR;
          vx = -vx;
        } else if (ax > this.w - this.bubbleR) {
          ax = this.w - this.bubbleR;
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

    // 6. Expanding Soap-Bubble Pop Shockwave Rings
    for (const rg of this.rings) {
      const t = rg.life / rg.maxLife;
      const rad = this.bubbleR * 0.5 + (rg.maxR - this.bubbleR * 0.5) * (1 - Math.pow(1 - t, 3));
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - t);
      ctx.strokeStyle = rg.color;
      ctx.lineWidth = Math.max(1.5, 4 * (1 - t));
      ctx.beginPath();
      ctx.arc(rg.x, rg.y, rad, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 7. Glossy Mini Bubble Droplet Sparks
    for (const sp of this.sparks) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, sp.life / 0.48);
      ctx.fillStyle = sp.color;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
      ctx.beginPath();
      ctx.arc(sp.x - sp.r * 0.3, sp.y - sp.r * 0.3, sp.r * 0.32, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 8. Floating score popups
    for (const pop of this.popups) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, pop.life * 1.4);
      ctx.font = '800 17px Fredoka, Nunito, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.78)';
      ctx.strokeText(pop.text, pop.x, pop.y);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    }

    // 9. 3D Rotating Arcade Bubble Cannon with metallic nozzle & recoil kick
    const kick = this.cannonRecoil * 9;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(this.aimAngle + Math.PI / 2);
    ctx.translate(0, kick);
    ctx.scale(1 + this.cannonRecoil * 0.1, 1 - this.cannonRecoil * 0.12);
    const barrelGrad = ctx.createLinearGradient(-15, 0, 15, 0);
    barrelGrad.addColorStop(0, '#1e293b');
    barrelGrad.addColorStop(0.38, '#94a3b8');
    barrelGrad.addColorStop(0.55, '#f8fafc');
    barrelGrad.addColorStop(1, '#0f172a');
    ctx.fillStyle = barrelGrad;
    ctx.beginPath();
    ctx.roundRect(-13, -this.bubbleR - 16, 26, this.bubbleR + 16, 8);
    ctx.fill();

    // Flared gold/cyan nozzle lip
    ctx.fillStyle = this.fireballArmed ? '#f97316' : '#38bdf8';
    ctx.beginPath();
    ctx.roundRect(-15, -this.bubbleR - 17, 30, 5.5, 3);
    ctx.fill();
    ctx.restore();

    // 3D Cannon Pedestal Dome
    ctx.save();
    const domeGrad = ctx.createRadialGradient(sx - 6, sy - 6, 3, sx, sy, this.bubbleR + 9);
    domeGrad.addColorStop(0, 'rgba(71, 85, 105, 0.85)');
    domeGrad.addColorStop(1, 'rgba(15, 23, 42, 0.92)');
    ctx.fillStyle = domeGrad;
    ctx.strokeStyle = this.fireballArmed ? 'rgba(249, 115, 22, 0.95)' : 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(sx, sy, this.bubbleR + 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    this.drawOrb(sx, sy, this.bubbleR + 1.2, this.currentColor, this.fireballArmed);

    // 3D "NEXT" Ring Pedestal
    const nx = sx + this.bubbleR * 2.95;
    const ny = this.h - 25;
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.58)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(nx, ny, this.bubbleR * 0.96, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.font = '800 9px Nunito, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('NEXT', nx, ny - this.bubbleR * 1.18);
    ctx.restore();
    this.drawOrb(nx, ny, this.bubbleR * 0.76, this.nextColor);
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
