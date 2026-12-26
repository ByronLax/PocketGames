import type { GameSdk } from '../../sdk/types';
import { publicAssetUrl } from '../../sdk/assetUrl';
import { ClashVfxSystem } from '../../sdk/clashVfx';
import { FlowConnectAudio } from './audio';
import { generateFlowLevel, TOTAL_FLOW_LEVELS, type FlowLevel, type GridPos } from './levels';
import './flow-connect.css';

type ThemeId = 'neon-arcade' | 'pastel-candy' | 'mint-meadow';
type ViewMode = 'home' | 'play';
type PlayMode = 'campaign' | 'rush';
type ModalMode = 'none' | 'levels' | 'themes' | 'settings' | 'how' | 'win' | 'rush-over';

interface SaveData {
  unlockedLevel: number;
  clearedLevels: number[];
  starsByLevel: Record<number, number>;
  rushBest: number;
  theme: ThemeId;
  muted: boolean;
  sfxVolume: number;
  bgmVolume: number;
  showLabels: boolean;
}

const STORAGE_KEY = 'pocketgames.flow-connect.v1';

const THEMES: { id: ThemeId; name: string; bgImage: string; swatches: string[] }[] = [
  { id: 'neon-arcade', name: 'Circuit Midnight', bgImage: 'models/flow-connect/bg.jpg', swatches: ['#10b981', '#06b6d4', '#0f172a'] },
  { id: 'pastel-candy', name: 'Laser Magenta', bgImage: '', swatches: ['#ec4899', '#8b5cf6', '#1e1b4b'] },
  { id: 'mint-meadow', name: 'Cyber Mint', bgImage: '', swatches: ['#14b8a6', '#22d3ee', '#042f2e'] },
];

interface FlowRing {
  x: number;
  y: number;
  maxR: number;
  color: string;
  life: number;
  maxLife: number;
}

interface FlowSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  r: number;
  life: number;
  rot: number;
}

const SVG_BACK = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>`;
const SVG_HOME = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5L12 3l9 7.5"/><path d="M5 10v10h14V10"/></svg>`;
const SVG_SOUND_ON = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/></svg>`;
const SVG_SOUND_OFF = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>`;
const SVG_SETTINGS = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`;
const SVG_GRID = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>`;
const SVG_PALETTE = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="13.5" cy="6.5" r="1"/><circle cx="17.5" cy="10.5" r="1"/><circle cx="8.5" cy="7.5" r="1"/><circle cx="6.5" cy="12.5" r="1"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.9 0 1.6-.7 1.6-1.6 0-.4-.2-.8-.4-1.1-.3-.3-.4-.7-.4-1.1 0-.9.7-1.6 1.6-1.6H16c3.3 0 6-2.7 6-6 0-4.9-4.5-8.6-10-8.6z"/></svg>`;
const SVG_PLAY = `<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"/></svg>`;
const SVG_HINT = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6"/><path d="M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z"/></svg>`;
const SVG_RESET = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>`;

function samePos(a: GridPos, b: GridPos): boolean {
  return a.r === b.r && a.c === b.c;
}

function isAdjacent(a: GridPos, b: GridPos): boolean {
  return Math.abs(a.r - b.r) + Math.abs(a.c - b.c) === 1;
}

export class FlowConnectEngine {
  private container: HTMLElement;
  private sdk: GameSdk;
  private rootEl: HTMLDivElement;
  private audio: FlowConnectAudio;
  private save: SaveData;

  private view: ViewMode = 'home';
  private playMode: PlayMode = 'campaign';
  private modal: ModalMode = 'none';
  private levelPage = 0;
  private currentLevelNum = 1;
  private forcedSize: number | undefined = undefined;
  private rushTime = 90;
  private rushCleared = 0;
  private rushInterval: number | null = null;
  private level: FlowLevel;
  private paths = new Map<number, GridPos[]>();
  private undoStack: Map<number, GridPos[]>[] = [];
  private activePairId: number | null = null;
  private moves = 0;
  private freeHintsLeft = 1;
  private won = false;
  private boardCache: HTMLCanvasElement | null = null;
  private boardCacheKey = '';

  // DOM & canvas
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private flowsStatEl: HTMLElement | null = null;
  private pipeStatEl: HTMLElement | null = null;
  private hintBtnEl: HTMLButtonElement | null = null;
  private resizeObs: ResizeObserver | null = null;
  private boardPx = 320;
  private cellPx = 64;

  // Lifecycle & VFX
  private rafId: number | null = null;
  private animPhase = 0;
  private lastTs = 0;
  private burstRings: FlowRing[] = [];
  private burstSparks: FlowSpark[] = [];
  private clashVfx = new ClashVfxSystem();
  private toastTimer: number | null = null;
  private unsubAd: (() => void) | null = null;
  private unsubBack: (() => void) | null = null;
  private unsubGamepad: (() => void) | null = null;
  private gpCursor: GridPos | null = null;

  constructor(container: HTMLElement, sdk: GameSdk) {
    this.container = container;
    this.sdk = sdk;
    this.save = this.loadSave();
    this.currentLevelNum = this.save.unlockedLevel;
    this.level = generateFlowLevel(this.currentLevelNum);
    this.audio = new FlowConnectAudio(this.save.muted, this.save.sfxVolume, this.save.bgmVolume);
    this.audio.setTheme(this.save.theme);

    this.rootEl = document.createElement('div');
    this.rootEl.className = 'fc-root';
    this.rootEl.dataset.theme = this.save.theme;
    this.container.appendChild(this.rootEl);

    this.rootEl.addEventListener('pointerdown', this.handleFirstUnlock, { passive: true });
    window.addEventListener('keydown', this.onKeyDown);

    this.unsubAd = this.sdk.onAdLifecycle?.({
      onPause: () => this.audio.suspend(),
      onResume: () => this.audio.resume(),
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
        if (this.view !== 'play' || this.modal !== 'none' || this.won) {
          return false;
        }
        this.audio.unlock();
        if (!this.gpCursor) {
          this.gpCursor = { r: 0, c: 0 };
        }
        if (action === 'up' || action === 'down' || action === 'left' || action === 'right') {
          const next: GridPos = {
            r: Math.max(0, Math.min(this.level.size - 1, this.gpCursor.r + (action === 'down' ? 1 : action === 'up' ? -1 : 0))),
            c: Math.max(0, Math.min(this.level.size - 1, this.gpCursor.c + (action === 'right' ? 1 : action === 'left' ? -1 : 0))),
          };
          if (!samePos(next, this.gpCursor)) {
            this.gpCursor = next;
            if (this.activePairId !== null) {
              this.advancePathToCell(next);
            } else {
              this.audio.click();
              this.draw();
            }
          }
          return true;
        }
        if (action === 'confirm') {
          if (this.activePairId !== null) {
            this.activePairId = null;
            this.draw();
          } else {
            this.startPathAtCell(this.gpCursor);
          }
          return true;
        }
        if (action === 'y') {
          void this.useHint();
          return true;
        }
        if (action === 'x') {
          this.audio.click();
          this.paths.clear();
          this.activePairId = null;
          this.moves = 0;
          this.updateStats();
          this.draw();
          return true;
        }
        return false;
      }) ?? null;

    this.render();
  }

  private handleFirstUnlock = (): void => {
    this.audio.unlock();
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    if (e.key === 'Escape' && this.modal !== 'none' && this.modal !== 'win') {
      this.modal = 'none';
      this.renderModalOnly();
    }
  };

  private startIdleLoop(): void {
    this.stopIdleLoop();
    this.lastTs = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTs) / 1000));
      this.lastTs = now;
      this.animPhase += dt;
      for (let i = this.burstRings.length - 1; i >= 0; i--) {
        this.burstRings[i].life += dt;
        if (this.burstRings[i].life >= this.burstRings[i].maxLife) this.burstRings.splice(i, 1);
      }
      for (let i = this.burstSparks.length - 1; i >= 0; i--) {
        const sp = this.burstSparks[i];
        sp.life -= dt;
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.rot += dt * 7;
        if (sp.life <= 0) this.burstSparks.splice(i, 1);
      }
      this.clashVfx.update(dt);
      if (this.view === 'play') {
        if (this.modal === 'none') {
          this.draw();
        }
        this.rafId = window.requestAnimationFrame(tick);
      } else {
        this.rafId = null;
      }
    };
    this.rafId = window.requestAnimationFrame(tick);
  }

  private stopIdleLoop(): void {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private loadSave(): SaveData {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const p = JSON.parse(raw) as Partial<SaveData>;
        return {
          unlockedLevel: typeof p.unlockedLevel === 'number' && p.unlockedLevel >= 1 ? p.unlockedLevel : 1,
          clearedLevels: Array.isArray(p.clearedLevels) ? p.clearedLevels : [],
          starsByLevel: p.starsByLevel && typeof p.starsByLevel === 'object' ? p.starsByLevel : {},
          rushBest: typeof p.rushBest === 'number' ? p.rushBest : 0,
          theme: p.theme && THEMES.some((t) => t.id === p.theme) ? p.theme : 'neon-arcade',
          muted: Boolean(p.muted),
          sfxVolume: typeof p.sfxVolume === 'number' ? p.sfxVolume : 0.85,
          bgmVolume: typeof p.bgmVolume === 'number' ? p.bgmVolume : 0.4,
          showLabels: Boolean(p.showLabels),
        };
      }
    } catch {
      // ignore
    }
    return {
      unlockedLevel: 1,
      clearedLevels: [],
      starsByLevel: {},
      rushBest: 0,
      theme: 'neon-arcade',
      muted: false,
      sfxVolume: 0.85,
      bgmVolume: 0.4,
      showLabels: false,
    };
  }

  private stopRushTimer(): void {
    if (this.rushInterval !== null) {
      window.clearInterval(this.rushInterval);
      this.rushInterval = null;
    }
  }

  private startRush(): void {
    this.stopRushTimer();
    this.playMode = 'rush';
    this.rushTime = 90;
    this.rushCleared = 0;
    this.forcedSize = undefined;
    this.startRushBoard();
    this.rushInterval = window.setInterval(() => {
      if (this.view !== 'play' || this.playMode !== 'rush' || this.modal !== 'none') return;
      this.rushTime = Math.max(0, this.rushTime - 1);
      const tEl = this.rootEl.querySelector<HTMLElement>('[data-ref="rush-timer"]');
      if (tEl) tEl.textContent = `⏱ ${this.rushTime}s • Cleared ${this.rushCleared}`;
      if (this.rushTime <= 0) {
        this.stopRushTimer();
        if (this.rushCleared > this.save.rushBest) {
          this.save.rushBest = this.rushCleared;
          this.persistSave();
        }
        this.audio.win();
        this.modal = 'rush-over';
        this.renderModalOnly();
      }
    }, 1000);
  }

  private startRushBoard(): void {
    const size = this.rushCleared < 2 ? 5 : this.rushCleared < 5 ? 6 : 7;
    this.level = generateFlowLevel(500 + this.rushCleared * 13 + Math.floor(Math.random() * 9), size);
    this.paths.clear();
    this.undoStack = [];
    this.activePairId = null;
    this.moves = 0;
    this.freeHintsLeft = 1;
    this.won = false;
    this.boardCacheKey = '';
    this.view = 'play';
    this.modal = 'none';
    this.render();
  }

  private persistSave(): void {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.save));
    } catch {
      // ignore
    }
  }

  private showToast(msg: string): void {
    const old = this.rootEl.querySelector('.fc-toast');
    if (old) old.remove();
    if (this.toastTimer !== null) window.clearTimeout(this.toastTimer);
    const el = document.createElement('div');
    el.className = 'fc-toast';
    el.textContent = msg;
    this.rootEl.appendChild(el);
    this.toastTimer = window.setTimeout(() => {
      el.remove();
      this.toastTimer = null;
    }, 1800);
  }

  private startLevel(levelNum: number, forcedSize?: number): void {
    this.stopRushTimer();
    this.playMode = 'campaign';
    this.forcedSize = forcedSize;
    this.currentLevelNum = Math.max(1, levelNum);
    this.level = generateFlowLevel(this.currentLevelNum, forcedSize);
    this.paths.clear();
    this.undoStack = [];
    this.activePairId = null;
    this.moves = 0;
    this.freeHintsLeft = 1;
    this.won = false;
    this.boardCacheKey = '';
    this.view = 'play';
    this.modal = 'none';
    this.render();
  }

  private goHome(): void {
    this.stopRushTimer();
    this.view = 'home';
    this.modal = 'none';
    this.render();
  }

  private render(): void {
    this.stopIdleLoop();
    if (this.resizeObs) {
      this.resizeObs.disconnect();
      this.resizeObs = null;
    }
    this.rootEl.innerHTML = '';
    this.rootEl.dataset.theme = this.save.theme;
    const tDef = THEMES.find((t) => t.id === this.save.theme) ?? THEMES[0];
    this.rootEl.style.setProperty('--fc-bg-img', tDef.bgImage ? `url('${publicAssetUrl(tDef.bgImage)}')` : 'none');

    if (this.view === 'home') {
      this.renderHome();
    } else {
      this.renderPlay();
      this.startIdleLoop();
    }
    this.renderModalOnly();
  }

  private renderHome(): void {
    const home = document.createElement('div');
    home.className = 'fc-home';
    home.innerHTML = `
      <div class="fc-home-top">
        <button class="fc-hub-btn" data-act="hub">${SVG_BACK}<span>PocketGames</span></button>
        <div class="fc-top-icons">
          <button class="fc-icon-btn fc-btn-sound" data-act="mute" aria-label="Toggle sound">${this.save.muted ? SVG_SOUND_OFF : SVG_SOUND_ON}</button>
          <button class="fc-icon-btn fc-btn-settings" data-act="settings" aria-label="Settings">${SVG_SETTINGS}</button>
        </div>
      </div>

      <div class="fc-hero">
        <div class="fc-kicker">⚡ NEON ENERGY CONDUITS</div>
        <div class="fc-logo-badge">
          <svg width="78" height="78" viewBox="0 0 80 80" fill="none">
            <path d="M18 22H42V58H62" stroke="#00d8ff" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M18 58H30V38H62V22" stroke="#ff2454" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M18 22H42V58H62" stroke="#b8f3ff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M18 58H30V38H62V22" stroke="#ffb8c8" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
            <circle cx="18" cy="22" r="9.5" fill="#00d8ff" stroke="#ffffff" stroke-width="2.2"/>
            <circle cx="62" cy="58" r="9.5" fill="#00d8ff" stroke="#ffffff" stroke-width="2.2"/>
            <circle cx="18" cy="58" r="9.5" fill="#ff2454" stroke="#ffffff" stroke-width="2.2"/>
            <circle cx="62" cy="22" r="9.5" fill="#ff2454" stroke="#ffffff" stroke-width="2.2"/>
          </svg>
        </div>
        <h1 class="fc-title">FLOW CONNECT</h1>
        <p class="fc-subtitle">Link glowing neon orbs with blazing plasma conduits and energize 100% of the grid!</p>
        <div class="fc-level-pill">🏆 Level ${this.save.unlockedLevel} • ${this.save.clearedLevels.length} Cleared${this.save.rushBest > 0 ? ` • ⚡ Rush ${this.save.rushBest}` : ''}</div>
      </div>

      <div class="fc-home-actions">
        <button class="fc-play-cta" data-act="play">${SVG_PLAY}<span>PLAY LEVEL ${this.save.unlockedLevel}</span></button>
        <div class="fc-home-grid">
          <button class="fc-secondary-btn" data-act="rush"><span>⚡</span><span>90s Rush</span></button>
          <button class="fc-secondary-btn" data-act="levels">${SVG_GRID}<span>Packs</span></button>
          <button class="fc-secondary-btn" data-act="themes">${SVG_PALETTE}<span>Themes</span></button>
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
      else if (act === 'rush') this.startRush();
      else if (act === 'mute') this.toggleMute();
      else if (act === 'levels') {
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
  }

  private renderPlay(): void {
    const play = document.createElement('div');
    play.className = 'fc-play';
    play.innerHTML = `
      <div class="fc-hud">
        <button class="fc-icon-btn fc-btn-home" data-act="home" aria-label="Home">${SVG_HOME}</button>
        <div class="fc-hud-center">
          ${
            this.playMode === 'rush'
              ? `<div class="fc-hud-level" data-ref="rush-timer">⏱ ${this.rushTime}s • Cleared ${this.rushCleared}</div>`
              : `<div style="display:flex;align-items:center;justify-content:center;gap:8px;">
            <button style="padding:2px 6px;font-weight:900;opacity:${this.level.level > 1 ? 1 : 0.3};" data-act="prev-lvl" ${this.level.level <= 1 ? 'disabled' : ''} aria-label="Previous level">‹</button>
            <button class="fc-hud-level" data-act="levels">Level ${this.level.level} · ${this.level.size}×${this.level.size}</button>
            <button style="padding:2px 6px;font-weight:900;opacity:${this.level.level < this.save.unlockedLevel ? 1 : 0.3};" data-act="next-lvl" ${this.level.level >= this.save.unlockedLevel ? 'disabled' : ''} aria-label="Next level">›</button>
          </div>`
          }
          <div class="fc-hud-stats">
            <span data-ref="flows">Flows 0/${this.level.pairs.length}</span>
            <span>•</span>
            <span data-ref="pipe">Pipe 0%</span>
            <span>•</span>
            <span data-ref="moves">Moves 0</span>
          </div>
          <div class="fc-pipe-track"><div class="fc-pipe-fill" data-ref="pipe-fill" style="width:0%"></div></div>
        </div>
        <button class="fc-icon-btn fc-btn-settings" data-act="settings" aria-label="Settings">${SVG_SETTINGS}</button>
      </div>

      <div class="fc-board-wrap">
        <div class="fc-board-frame">
          <canvas class="fc-canvas" data-ref="canvas"></canvas>
        </div>
      </div>

      <div class="fc-dock">
        <button class="fc-dock-btn fc-dock-hint" data-act="hint" data-ref="hint">${SVG_HINT}<span>Hint</span><span class="fc-corner-badge is-free">${this.freeHintsLeft > 0 ? 'FREE' : 'AD'}</span></button>
        <button class="fc-dock-btn fc-dock-undo" data-act="undo">${SVG_BACK}<span>Undo</span></button>
        <button class="fc-dock-btn fc-dock-reset" data-act="reset">${SVG_RESET}<span>Reset</span></button>
      </div>
    `;

    this.rootEl.appendChild(play);
    this.canvas = play.querySelector<HTMLCanvasElement>('[data-ref="canvas"]');
    this.ctx = this.canvas?.getContext('2d') ?? null;
    this.flowsStatEl = play.querySelector<HTMLElement>('[data-ref="flows"]');
    this.pipeStatEl = play.querySelector<HTMLElement>('[data-ref="pipe"]');
    this.hintBtnEl = play.querySelector<HTMLButtonElement>('[data-ref="hint"]');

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
      } else if (act === 'hint') {
        void this.useHint();
      } else if (act === 'reset') {
        this.audio.click();
        this.paths.clear();
        this.activePairId = null;
        this.moves = 0;
        this.updateStats();
        this.draw();
      } else if (act === 'undo') {
        const snap = this.undoStack.pop();
        if (snap) {
          this.audio.click();
          this.paths = snap;
          this.activePairId = null;
          this.updateStats();
          this.draw();
        }
      } else if (act === 'prev-lvl' && this.level.level > 1) {
        this.audio.click();
        this.startLevel(this.level.level - 1);
      } else if (act === 'next-lvl' && this.level.level < this.save.unlockedLevel) {
        this.audio.click();
        this.startLevel(this.level.level + 1);
      } else if (act === 'levels') {
        this.audio.click();
        this.modal = 'levels';
        this.renderModalOnly();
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
          window.requestAnimationFrame(() => this.resizeCanvas());
        });
        this.resizeObs.observe(wrap);
      }
      this.resizeCanvas();
    }
    this.updateStats();
  }

  private renderModalOnly(): void {
    const old = this.rootEl.querySelector('.fc-modal-backdrop');
    if (old) old.remove();
    if (this.modal === 'none') return;

    const backdrop = document.createElement('div');
    backdrop.className = 'fc-modal-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    const card = document.createElement('div');
    card.className = 'fc-modal';

    if (this.modal === 'levels') {
      const pageSize = 30;
      const totalLevels = Math.max(TOTAL_FLOW_LEVELS, this.save.unlockedLevel + 4);
      const totalPages = Math.ceil(totalLevels / pageSize);
      const start = this.levelPage * pageSize + 1;
      const end = Math.min(totalLevels, start + pageSize - 1);
      const tabs = Array.from({ length: totalPages }, (_, p) => {
        const s = p * pageSize + 1;
        const e = Math.min(totalLevels, s + pageSize - 1);
        return `<button class="fc-page-tab ${p === this.levelPage ? 'is-active' : ''}" data-page="${p}">${s}–${e}</button>`;
      }).join('');
      card.innerHTML = `
        <div class="fc-modal-head">
          <h2 class="fc-modal-title">Levels &amp; Board Packs</h2>
          <button class="fc-close-btn" data-close="1">✕</button>
        </div>
        <div style="display:grid;grid-template-columns:repeat(5,1fr);gap:5px;">
          ${[5, 6, 7, 8, 9].map((sz) => `<button class="fc-page-tab" data-quick-size="${sz}">${sz}×${sz}</button>`).join('')}
        </div>
        <div class="fc-page-tabs">${tabs}</div>
        <div class="fc-level-grid">
          ${Array.from({ length: end - start + 1 }, (_, idx) => {
            const num = start + idx;
            const unlocked = num <= this.save.unlockedLevel;
            const cleared = this.save.clearedLevels.includes(num);
            const st = this.save.starsByLevel[num] ?? (cleared ? 1 : 0);
            const starHtml = cleared ? `<span style="display:block;font-size:0.52rem;line-height:1;color:#fde047;">${'★'.repeat(st)}</span>` : '';
            return `<button class="fc-lvl-cell ${cleared ? 'cleared' : ''} ${!unlocked ? 'locked' : ''}" style="flex-direction:column;gap:1px;" data-lvl="${num}" ${!unlocked ? 'disabled' : ''}><span>${unlocked ? num : '🔒'}</span>${starHtml}</button>`;
          }).join('')}
        </div>
      `;
      card.addEventListener('click', (e) => {
        const qsz = (e.target as HTMLElement).closest<HTMLElement>('[data-quick-size]')?.dataset.quickSize;
        if (qsz) {
          this.audio.click();
          this.startLevel(Math.floor(Math.random() * 100) + 20, Number(qsz));
          return;
        }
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
    } else if (this.modal === 'themes') {
      card.innerHTML = `
        <div class="fc-modal-head">
          <h2 class="fc-modal-title">Themes</h2>
          <button class="fc-close-btn" data-close="1">✕</button>
        </div>
        <div class="fc-theme-list">
          ${THEMES.map(
            (t) => `
            <button class="fc-theme-opt ${this.save.theme === t.id ? 'active' : ''}" data-theme-id="${t.id}">
              <span>${t.name}</span>
              <span class="fc-swatch-row">${t.swatches.map((s) => `<span class="fc-swatch" style="background:${s}"></span>`).join('')}</span>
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
          this.rootEl.style.setProperty('--fc-bg-img', chosen.bgImage ? `url('${publicAssetUrl(chosen.bgImage)}')` : 'none');
          this.boardCacheKey = '';
          this.persistSave();
          this.draw();
          this.renderModalOnly();
        }
      });
    } else if (this.modal === 'settings') {
      card.innerHTML = `
        <div class="fc-modal-head">
          <h2 class="fc-modal-title">Sound & Settings</h2>
          <button class="fc-close-btn" data-close="1">✕</button>
        </div>
        <div class="fc-slider-group">
          <div class="fc-slider-label"><span>Background Music</span><span data-ref="bgm-pct">${Math.round(this.save.bgmVolume * 100)}%</span></div>
          <input class="fc-slider" type="range" min="0" max="100" value="${Math.round(this.save.bgmVolume * 100)}" data-slider="bgm" />
        </div>
        <div class="fc-slider-group">
          <div class="fc-slider-label"><span>Sound Effects</span><span data-ref="sfx-pct">${Math.round(this.save.sfxVolume * 100)}%</span></div>
          <input class="fc-slider" type="range" min="0" max="100" value="${Math.round(this.save.sfxVolume * 100)}" data-slider="sfx" />
        </div>
        <button class="fc-toggle-row" data-act="toggle-labels">
          <span>Number Labels (Colorblind Assist)</span>
          <span>${this.save.showLabels ? 'ON' : 'OFF'}</span>
        </button>
        <button class="fc-btn-secondary" data-act="toggle-mute">${this.save.muted ? 'Unmute All Audio' : 'Mute All Audio'}</button>
        ${this.view === 'play' ? `<button class="fc-btn-secondary" data-act="open-themes">Change Theme</button>` : ''}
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
        } else if (btn.dataset.act === 'toggle-labels') {
          this.audio.click();
          this.save.showLabels = !this.save.showLabels;
          this.persistSave();
          this.draw();
          this.renderModalOnly();
        } else if (btn.dataset.act === 'open-themes') {
          this.audio.click();
          this.modal = 'themes';
          this.renderModalOnly();
        }
      });
    } else if (this.modal === 'how') {
      card.innerHTML = `
        <div class="fc-modal-head">
          <h2 class="fc-modal-title">How to Play</h2>
          <button class="fc-close-btn" data-close="1">✕</button>
        </div>
        <ul class="fc-rules-list">
          <li>Drag from any colored dot to its matching pair to draw a glowing pipe.</li>
          <li>Pipes cannot cross or overlap — crossing another pipe will break it!</li>
          <li>Connect every color pair and fill <strong>100% of the board</strong> to clear the level.</li>
          <li>Need help? Turn on <strong>Number Labels</strong> in Settings or tap <strong>Hint</strong>!</li>
        </ul>
        <button class="fc-btn-primary" data-close="1">Got It!</button>
      `;
    } else if (this.modal === 'rush-over') {
      card.classList.add('fc-modal-banner');
      card.innerHTML = `
        <div class="fc-win-hero">
          <div class="fc-win-stars"><span class="fc-win-star is-lit">⚡</span><span class="fc-win-star is-lit">★</span><span class="fc-win-star is-lit">⚡</span></div>
          <h2 class="fc-win-title">RUSH COMPLETE!</h2>
          <p class="fc-win-sub">Boards Cleared: ${this.rushCleared} • Best: ${this.save.rushBest}</p>
        </div>
        <div class="fc-win-body">
          <button class="fc-btn-primary" data-act="retry-rush">⚡ Play 90s Rush Again</button>
          <button class="fc-btn-secondary" data-act="go-home">Back to Home</button>
        </div>
      `;
      card.addEventListener('click', (e) => {
        const btn = (e.target as HTMLElement).closest<HTMLElement>('[data-act]');
        if (!btn) return;
        this.audio.click();
        if (btn.dataset.act === 'retry-rush') this.startRush();
        else if (btn.dataset.act === 'go-home') this.goHome();
      });
    } else if (this.modal === 'win') {
      backdrop.classList.add('is-win');
      card.classList.add('fc-modal-banner');
      const stars = this.moves <= this.level.pairs.length ? 3 : this.moves <= this.level.pairs.length + 3 ? 2 : 1;
      const confettiColors = ['#00d8ff', '#ff2454', '#ffd900', '#00f068', '#bd3bff'];
      const confettiHtml = Array.from({ length: 22 }, (_, i) => {
        const left = 4 + ((i * 37) % 92);
        const delay = (i % 7) * 0.07;
        const col = confettiColors[i % confettiColors.length];
        return `<span class="fc-confetti" style="left:${left}%;background:${col};animation-delay:${delay}s;"></span>`;
      }).join('');
      card.innerHTML = `
        <div class="fc-confetti-wrap" aria-hidden="true">${confettiHtml}</div>
        <div class="fc-win-hero">
          <div class="fc-win-stars">${[0, 1, 2].map((i) => `<span class="fc-win-star ${i < stars ? 'is-lit' : ''}" style="--d:${i * 110}ms">★</span>`).join('')}</div>
          <h2 class="fc-win-title">FLOW COMPLETE!</h2>
          <p class="fc-win-sub">Level ${this.level.level} • ${this.level.size}×${this.level.size} Energized</p>
        </div>
        <div class="fc-win-body">
          <div class="fc-win-stats">
            <div class="fc-ws"><span>MOVES</span><strong>${this.moves}</strong></div>
            <div class="fc-ws is-gold"><span>FLOWS</span><strong>${this.level.pairs.length}/${this.level.pairs.length}</strong></div>
          </div>
          <button class="fc-btn-primary" data-act="next">Next Level →</button>
          <button class="fc-btn-secondary" data-act="go-home">Back to Home</button>
        </div>
      `;
      card.addEventListener('click', (e) => {
        const btn = (e.target as HTMLElement).closest<HTMLElement>('[data-act]');
        if (!btn) return;
        this.audio.click();
        if (btn.dataset.act === 'next') {
          void this.goNextLevel();
        } else if (btn.dataset.act === 'go-home') {
          this.goHome();
        }
      });
    }

    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop && this.modal !== 'win' && this.modal !== 'rush-over') {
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
    if (!this.canvas) return;
    const wrap = this.rootEl.querySelector<HTMLElement>('.fc-board-wrap');
    if (!wrap) return;
    const rect = wrap.getBoundingClientRect();
    const side = Math.max(210, Math.floor(Math.min(rect.width - 16, rect.height - 16)));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.boardPx = side;
    this.cellPx = side / this.level.size;
    this.canvas.style.width = `${side}px`;
    this.canvas.style.height = `${side}px`;
    this.canvas.width = Math.floor(side * dpr);
    this.canvas.height = Math.floor(side * dpr);
    if (this.ctx) {
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    this.draw();
  }

  private cellFromPointer(e: PointerEvent): GridPos | null {
    if (!this.canvas) return null;
    const rect = this.canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const c = Math.floor(x / this.cellPx);
    const r = Math.floor(y / this.cellPx);
    if (r < 0 || r >= this.level.size || c < 0 || c >= this.level.size) return null;
    return { r, c };
  }

  private endpointPairAt(pos: GridPos): number | null {
    for (const pair of this.level.pairs) {
      if (samePos(pair.start, pos) || samePos(pair.end, pos)) return pair.id;
    }
    return null;
  }

  private onPointerDown = (e: PointerEvent): void => {
    if (this.modal !== 'none' || this.won) return;
    this.audio.unlock();
    const cell = this.cellFromPointer(e);
    if (!cell) return;
    this.gpCursor = null;
    if (this.startPathAtCell(cell)) {
      this.canvas?.setPointerCapture?.(e.pointerId);
    }
  };

  private pushUndoSnapshot(): void {
    const clone = new Map<number, GridPos[]>();
    for (const [k, v] of this.paths.entries()) {
      clone.set(k, v.map((p) => ({ ...p })));
    }
    this.undoStack.push(clone);
    if (this.undoStack.length > 20) this.undoStack.shift();
  }

  private startPathAtCell(cell: GridPos): boolean {
    const ep = this.endpointPairAt(cell);
    if (ep !== null) {
      this.pushUndoSnapshot();
      this.activePairId = ep;
      this.paths.set(ep, [cell]);
      this.moves += 1;
      this.audio.step(1);
      this.updateStats();
      this.draw();
      return true;
    }

    for (const [pairId, path] of this.paths.entries()) {
      const idx = path.findIndex((p) => samePos(p, cell));
      if (idx !== -1) {
        this.activePairId = pairId;
        this.paths.set(pairId, path.slice(0, idx + 1));
        this.audio.step(idx + 1);
        this.updateStats();
        this.draw();
        return true;
      }
    }
    return false;
  }

  private onPointerMove = (e: PointerEvent): void => {
    if (this.activePairId === null || this.won) return;
    const cell = this.cellFromPointer(e);
    if (!cell) return;
    this.advancePathToCell(cell);
  };

  private advancePathToCell(cell: GridPos): void {
    if (this.activePairId === null || this.won) return;
    const path = this.paths.get(this.activePairId);
    if (!path || path.length === 0) return;
    const last = path[path.length - 1];
    if (samePos(last, cell)) return;

    const selfIdx = path.findIndex((p) => samePos(p, cell));
    if (selfIdx !== -1) {
      this.paths.set(this.activePairId, path.slice(0, selfIdx + 1));
      this.audio.step(selfIdx + 1);
      this.updateStats();
      this.draw();
      return;
    }

    if (!isAdjacent(last, cell)) return;

    const pair = this.level.pairs[this.activePairId];
    if (path.length > 1 && (samePos(last, pair.start) || samePos(last, pair.end))) {
      return;
    }

    const otherEp = this.endpointPairAt(cell);
    if (otherEp !== null && otherEp !== this.activePairId) return;

    for (const [otherId, otherPath] of this.paths.entries()) {
      if (otherId === this.activePairId) continue;
      const hitIdx = otherPath.findIndex((p) => samePos(p, cell));
      if (hitIdx !== -1) {
        this.paths.set(otherId, otherPath.slice(0, hitIdx));
      }
    }

    path.push(cell);
    const connected = path.length > 1 && (samePos(cell, pair.start) || samePos(cell, pair.end));
    if (connected) {
      this.spawnConnectBurst(cell, pair.color);
      this.audio.connect();
      this.sdk.vibrate?.('medium');
      if (this.gpCursor) this.activePairId = null;
    } else {
      this.audio.step(path.length);
    }

    this.updateStats();
    this.draw();
    this.checkWin();
  }

  private spawnConnectBurst(pos: GridPos, color: string): void {
    const cx = (pos.c + 0.5) * this.cellPx;
    const cy = (pos.r + 0.5) * this.cellPx;
    this.clashVfx.spawnBlast(cx, cy, Math.max(32, this.cellPx * 0.72), color, 'crystal');
    this.burstRings.push({
      x: cx,
      y: cy,
      maxR: this.cellPx * 1.15,
      color,
      life: 0,
      maxLife: 0.42,
    });
    for (let i = 0; i < 12; i++) {
      const a = (Math.PI * 2 * i) / 12 + Math.random() * 0.3;
      const spd = 65 + Math.random() * 115;
      this.burstSparks.push({
        x: cx,
        y: cy,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        color: i % 3 === 0 ? '#ffffff' : color,
        r: 3 + Math.random() * 2.5,
        life: 0.45,
        rot: Math.random() * Math.PI * 2,
      });
    }
  }

  private onPointerUp = (): void => {
    this.activePairId = null;
    this.draw();
  };

  private isPairComplete(pairId: number): boolean {
    const pair = this.level.pairs[pairId];
    const path = this.paths.get(pairId);
    if (!path || path.length < 2) return false;
    const first = path[0];
    const last = path[path.length - 1];
    return (
      (samePos(first, pair.start) && samePos(last, pair.end)) ||
      (samePos(first, pair.end) && samePos(last, pair.start))
    );
  }

  private getCoverageCount(): number {
    const filled = new Set<number>();
    for (const path of this.paths.values()) {
      for (const p of path) filled.add(p.r * 16 + p.c);
    }
    return filled.size;
  }

  private updateStats(): void {
    let connected = 0;
    for (const pair of this.level.pairs) {
      if (this.isPairComplete(pair.id)) connected++;
    }
    const pct = Math.round((this.getCoverageCount() / (this.level.size * this.level.size)) * 100);
    if (this.flowsStatEl) this.flowsStatEl.textContent = `Flows ${connected}/${this.level.pairs.length}`;
    if (this.pipeStatEl) this.pipeStatEl.textContent = `Pipe ${pct}%`;
    const movesEl = this.rootEl.querySelector<HTMLElement>('[data-ref="moves"]');
    if (movesEl) movesEl.textContent = `Moves ${this.moves}`;
    const fillEl = this.rootEl.querySelector<HTMLElement>('[data-ref="pipe-fill"]');
    if (fillEl) fillEl.style.width = `${pct}%`;
  }

  private checkWin(): void {
    if (this.won) return;
    const allConnected = this.level.pairs.every((p) => this.isPairComplete(p.id));
    if (!allConnected) return;

    const fullBoard = this.getCoverageCount() === this.level.size * this.level.size;
    if (!fullBoard) {
      this.showToast('Almost! Fill all remaining empty cells!');
      return;
    }

    this.won = true;
    this.activePairId = null;
    this.clashVfx.spawnBlast(this.boardPx * 0.5, this.boardPx * 0.5, this.boardPx * 0.34, '#ffd43b', 'fire');
    this.audio.win();
    this.sdk.vibrate?.('success');

    if (this.playMode === 'rush') {
      this.rushCleared += 1;
      this.rushTime = Math.min(120, this.rushTime + 12);
      this.showToast(`⚡ CLEAR #${this.rushCleared}! +12s BONUS!`);
      window.setTimeout(() => {
        if (this.view === 'play' && this.playMode === 'rush' && this.modal === 'none') {
          this.startRushBoard();
        }
      }, 480);
      return;
    }

    const stars = this.moves <= this.level.pairs.length ? 3 : this.moves <= this.level.pairs.length + 3 ? 2 : 1;
    this.save.starsByLevel[this.level.level] = Math.max(this.save.starsByLevel[this.level.level] ?? 0, stars);
    if (!this.save.clearedLevels.includes(this.level.level)) {
      this.save.clearedLevels.push(this.level.level);
    }
    if (this.level.level >= this.save.unlockedLevel && !this.forcedSize) {
      this.save.unlockedLevel = this.level.level + 1;
    }
    this.sdk.reportScore(this.save.unlockedLevel);
    this.persistSave();
    this.modal = 'win';
    this.renderModalOnly();
  }

  private async useHint(): Promise<void> {
    if (this.won) return;
    const unsolved = this.level.pairs.find((p) => {
      const path = this.paths.get(p.id);
      if (!path || path.length !== p.solution.length) return true;
      return !this.isPairComplete(p.id);
    });
    if (!unsolved) return;

    if (this.freeHintsLeft <= 0) {
      const res = await this.sdk.requestRewarded?.('flow_connect_hint');
      if (res === 'dismissed') {
        this.showToast('Hint cancelled');
        return;
      }
    } else {
      this.freeHintsLeft -= 1;
    }

    // Clear any paths that conflict with this solution
    const solKeys = new Set(unsolved.solution.map((p) => p.r * 16 + p.c));
    for (const [otherId, otherPath] of this.paths.entries()) {
      if (otherId === unsolved.id) continue;
      if (otherPath.some((p) => solKeys.has(p.r * 16 + p.c))) {
        this.paths.delete(otherId);
      }
    }

    this.paths.set(unsolved.id, unsolved.solution.map((p) => ({ ...p })));
    this.audio.connect();
    this.updateStats();
    this.draw();
    this.showToast(`Hint: Connected Flow #${unsolved.label}!`);
    if (this.hintBtnEl) {
      const tag = this.hintBtnEl.querySelector('.fc-corner-badge');
      if (tag) {
        tag.textContent = this.freeHintsLeft > 0 ? 'FREE' : 'AD';
        tag.className = `fc-corner-badge ${this.freeHintsLeft > 0 ? 'is-free' : 'is-ad'}`;
      }
    }
    this.checkWin();
  }

  private async goNextLevel(): Promise<void> {
    await this.sdk.showInterstitial?.('flow_connect_next_level');
    this.startLevel(this.level.level + 1);
  }

  private draw(): void {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const n = this.level.size;
    const cell = this.cellPx;
    const isDark = this.save.theme === 'neon-arcade';

    ctx.clearRect(0, 0, this.boardPx, this.boardPx);

    // Pre-baked Offscreen Static Board + Recessed Tile Grid + Orb Pedestals (1 drawImage per frame instead of 135+ gradients!)
    const pad = Math.max(2.5, cell * 0.06);
    const tileR = Math.max(7, cell * 0.2);
    const dotR = cell * 0.275;
    const cacheKey = `${this.save.theme}|${this.level.level}|${n}|${this.boardPx}|${this.save.showLabels ? 1 : 0}`;
    if (!this.boardCache || this.boardCacheKey !== cacheKey) {
      this.boardCacheKey = cacheKey;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const off = document.createElement('canvas');
      off.width = Math.floor(this.boardPx * dpr);
      off.height = Math.floor(this.boardPx * dpr);
      const bctx = off.getContext('2d');
      if (bctx) {
        bctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const boardGrad = bctx.createLinearGradient(0, 0, 0, this.boardPx);
        boardGrad.addColorStop(0, isDark ? 'rgba(14, 20, 44, 0.68)' : 'rgba(22, 18, 52, 0.66)');
        boardGrad.addColorStop(1, 'rgba(8, 12, 28, 0.74)');
        bctx.fillStyle = boardGrad;
        bctx.beginPath();
        bctx.roundRect(0, 0, this.boardPx, this.boardPx, 20);
        bctx.fill();

        for (let r = 0; r < n; r++) {
          for (let c = 0; c < n; c++) {
            const tx = c * cell + pad;
            const ty = r * cell + pad;
            const ts = cell - pad * 2;
            bctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
            bctx.beginPath();
            bctx.roundRect(tx, ty + 1, ts, ts, tileR);
            bctx.fill();

            const tileGrad = bctx.createLinearGradient(tx, ty, tx, ty + ts);
            tileGrad.addColorStop(0, 'rgba(9, 14, 34, 0.72)');
            tileGrad.addColorStop(1, 'rgba(22, 32, 62, 0.62)');
            bctx.fillStyle = tileGrad;
            bctx.beginPath();
            bctx.roundRect(tx, ty, ts, ts, tileR);
            bctx.fill();
          }
        }
        // Pre-bake Metallic Orb Pedestal Sockets!
        for (const pair of this.level.pairs) {
          for (const ep of [pair.start, pair.end]) {
            const cx = (ep.c + 0.5) * cell;
            const cy = (ep.r + 0.5) * cell;
            const pedGrad = bctx.createLinearGradient(cx, cy - dotR * 1.1, cx, cy + dotR * 1.2);
            pedGrad.addColorStop(0, '#64748b');
            pedGrad.addColorStop(0.5, '#1e293b');
            pedGrad.addColorStop(1, '#090d1f');
            bctx.fillStyle = pedGrad;
            bctx.beginPath();
            bctx.arc(cx, cy + 2.5, dotR * 1.14, 0, Math.PI * 2);
            bctx.fill();
          }
        }
      }
      this.boardCache = off;
    }

    if (this.boardCache) {
      ctx.drawImage(this.boardCache, 0, 0, this.boardPx, this.boardPx);
    }

    // Golden Energy Star Waypoint Nodes (light up brightly when energized by a drawn pipe!)
    if (this.level.bonusStars?.length) {
      const covered = new Set<number>();
      for (const path of this.paths.values()) {
        for (const p of path) covered.add(p.r * 16 + p.c);
      }
      for (const st of this.level.bonusStars) {
        const lit = covered.has(st.r * 16 + st.c);
        const sx = (st.c + 0.5) * cell;
        const sy = (st.r + 0.5) * cell;
        const sr = cell * (lit ? 0.24 : 0.19) * (1 + 0.08 * Math.sin(this.animPhase * 5.2));
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(this.animPhase * (lit ? 1.8 : 0.7));
        ctx.fillStyle = lit ? '#fef08a' : 'rgba(250, 204, 21, 0.72)';
        ctx.strokeStyle = lit ? '#ffffff' : '#92400e';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        for (let k = 0; k < 10; k++) {
          const a = (k * Math.PI) / 5 - Math.PI / 2;
          const rad = k % 2 === 0 ? sr : sr * 0.45;
          if (k === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
          else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

    // Helpful golden pulse on unfilled gap cells if all flows are connected!
    const allConnected = this.level.pairs.every((p) => this.isPairComplete(p.id));
    if (allConnected && this.getCoverageCount() < n * n) {
      const filled = new Set<number>();
      for (const path of this.paths.values()) {
        for (const p of path) filled.add(p.r * 16 + p.c);
      }
      const pulse = 0.25 + 0.25 * Math.sin(this.animPhase * 7);
      ctx.strokeStyle = `rgba(253, 224, 71, ${pulse + 0.35})`;
      ctx.lineWidth = 2.4;
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          if (!filled.has(r * 16 + c)) {
            ctx.beginPath();
            ctx.roundRect(c * cell + pad + 2, r * cell + pad + 2, cell - pad * 2 - 4, cell - pad * 2 - 4, tileR);
            ctx.stroke();
          }
        }
      }
    }

    // Vibrant luminous cell wash for drawn plasma paths
    for (const pair of this.level.pairs) {
      const path = this.paths.get(pair.id);
      if (!path) continue;
      ctx.fillStyle = `${pair.color}36`;
      for (const p of path) {
        ctx.beginPath();
        ctx.roundRect(p.c * cell + pad, p.r * cell + pad, cell - pad * 2, cell - pad * 2, tileR);
        ctx.fill();
      }
    }

    // 3D Blazing Neon Plasma Pipes with Drop Shadow, Bloom & Dual Energy Pearls!
    const pipeW = Math.max(9, cell * 0.28);
    for (const pair of this.level.pairs) {
      const path = this.paths.get(pair.id);
      if (!path || path.length < 2) continue;

      const tracePipe = (offY = 0) => {
        ctx.beginPath();
        path.forEach((p, idx) => {
          const cx = (p.c + 0.5) * cell;
          const cy = (p.r + 0.5) * cell + offY;
          if (idx === 0) ctx.moveTo(cx, cy);
          else ctx.lineTo(cx, cy);
        });
      };

      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // 3D drop shadow under pipe
      ctx.strokeStyle = 'rgba(5, 4, 18, 0.52)';
      ctx.lineWidth = pipeW * 1.18;
      tracePipe(3.5);
      ctx.stroke();

      // Blazing outer neon bloom (always on!)
      ctx.strokeStyle = `${pair.color}66`;
      ctx.lineWidth = pipeW * 1.72;
      tracePipe(0);
      ctx.stroke();

      // Main vibrant plasma tube
      ctx.strokeStyle = pair.color;
      ctx.lineWidth = pipeW;
      tracePipe(0);
      ctx.stroke();

      // Luminous inner core highlight
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.lineWidth = Math.max(2.6, pipeW * 0.3);
      tracePipe(-pipeW * 0.14);
      ctx.stroke();

      // Dual traveling energy pearls along completed conduits!
      if (this.isPairComplete(pair.id) && path.length >= 2) {
        const segCount = path.length - 1;
        for (const offset of [0, 0.5]) {
          const posF = ((this.animPhase * 1.55 + pair.id * 0.37 + offset) % 1) * segCount;
          const segIdx = Math.min(segCount - 1, Math.floor(posF));
          const segT = posF - segIdx;
          const a = path[segIdx];
          const b = path[segIdx + 1];
          const px = (a.c + 0.5 + (b.c - a.c) * segT) * cell;
          const py = (a.r + 0.5 + (b.r - a.r) * segT) * cell;
          ctx.fillStyle = `${pair.color}55`;
          ctx.beginPath();
          ctx.arc(px, py, Math.max(6.2, pipeW * 0.68), 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(px, py, Math.max(3.6, pipeW * 0.38), 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // Active drag live energy comet orb at the moving pipe tip!
      if (this.activePairId === pair.id && !this.isPairComplete(pair.id)) {
        const tip = path[path.length - 1];
        const tx = (tip.c + 0.5) * cell;
        const ty = (tip.r + 0.5) * cell;
        const pulse = 1 + 0.14 * Math.sin(this.animPhase * 11);
        ctx.fillStyle = `${pair.color}55`;
        ctx.beginPath();
        ctx.arc(tx, ty, pipeW * 0.95 * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(tx, ty, pipeW * 0.42, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 3D Sculpted Crystal Energy Orbs (sockets already pre-baked into boardCache!)
    for (const pair of this.level.pairs) {
      const connected = this.isPairComplete(pair.id);
      const breathe = connected ? 1 + 0.08 * Math.sin(this.animPhase * 4.5 + pair.id) : 1;
      const ringR = cell * 0.355 * breathe;
      for (const ep of [pair.start, pair.end]) {
        const cx = (ep.c + 0.5) * cell;
        const cy = (ep.r + 0.5) * cell;

        ctx.save();
        // Fast translucent energy aura (no per-frame radial gradient allocation!)
        ctx.fillStyle = `${pair.color}${connected ? '44' : '22'}`;
        ctx.beginPath();
        ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
        ctx.fill();

        // Crisp 3D crystal gem body
        ctx.fillStyle = pair.color;
        ctx.beginPath();
        ctx.arc(cx, cy, dotR, 0, Math.PI * 2);
        ctx.fill();

        // Bottom ambient bevel shadow arc
        ctx.strokeStyle = 'rgba(8, 10, 28, 0.42)';
        ctx.lineWidth = Math.max(2, dotR * 0.22);
        ctx.beginPath();
        ctx.arc(cx, cy, dotR * 0.88, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();

        // Curved top-left specular candy glaze + pinpoint sparkle
        ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.beginPath();
        ctx.ellipse(cx - dotR * 0.3, cy - dotR * 0.33, dotR * 0.28, dotR * 0.14, -0.58, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(cx - dotR * 0.5, cy - dotR * 0.04, Math.max(1.2, dotR * 0.09), 0, Math.PI * 2);
        ctx.fill();

        if (this.save.showLabels) {
          ctx.fillStyle = '#ffffff';
          ctx.font = `900 ${Math.max(11, Math.floor(dotR * 1.02))}px Nunito, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.lineWidth = 2.6;
          ctx.strokeStyle = 'rgba(15, 23, 42, 0.65)';
          ctx.strokeText(pair.label, cx, cy + 0.5);
          ctx.fillText(pair.label, cx, cy + 0.5);
        }
        ctx.restore();
      }
    }

    // Expanding Neon Connection Shockwaves & Star Sparks (ZERO shadowBlur!)
    for (const rg of this.burstRings) {
      const t = rg.life / rg.maxLife;
      const rad = this.cellPx * 0.2 + (rg.maxR - this.cellPx * 0.2) * (1 - Math.pow(1 - t, 3));
      ctx.save();
      ctx.globalAlpha = Math.max(0, (1 - t) * 0.32);
      ctx.strokeStyle = rg.color;
      ctx.lineWidth = Math.max(4, 12 * (1 - t));
      ctx.beginPath();
      ctx.arc(rg.x, rg.y, rad, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = Math.max(0, 1 - t);
      ctx.lineWidth = Math.max(1.8, 5 * (1 - t));
      ctx.stroke();
      ctx.restore();
    }

    for (const sp of this.burstSparks) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, sp.life / 0.45);
      ctx.translate(sp.x, sp.y);
      ctx.rotate(sp.rot);
      ctx.fillStyle = sp.color;
      const rr = sp.r * 1.45;
      ctx.beginPath();
      for (let k = 0; k < 4; k++) {
        const a = (k * Math.PI) / 2;
        ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
        ctx.lineTo(Math.cos(a + Math.PI / 4) * rr * 0.35, Math.sin(a + Math.PI / 4) * rr * 0.35);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    this.clashVfx.draw(ctx);

    // Controller cell cursor
    if (this.gpCursor) {
      const gx = this.gpCursor.c * cell + 3;
      const gy = this.gpCursor.r * cell + 3;
      ctx.save();
      ctx.strokeStyle = this.activePairId !== null ? '#facc15' : '#38bdf8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(gx, gy, cell - 6, cell - 6, 10);
      ctx.stroke();
      ctx.restore();
    }
  }

  destroy(): void {
    this.stopRushTimer();
    this.stopIdleLoop();
    window.removeEventListener('keydown', this.onKeyDown);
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
