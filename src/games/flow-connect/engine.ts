import type { GameSdk } from '../../sdk/types';
import { FlowConnectAudio } from './audio';
import { generateFlowLevel, TOTAL_FLOW_LEVELS, type FlowLevel, type GridPos } from './levels';
import './flow-connect.css';

type ThemeId = 'neon-arcade' | 'pastel-candy' | 'mint-meadow';
type ViewMode = 'home' | 'play';
type ModalMode = 'none' | 'levels' | 'themes' | 'settings' | 'how' | 'win';

interface SaveData {
  unlockedLevel: number;
  clearedLevels: number[];
  starsByLevel: Record<number, number>;
  theme: ThemeId;
  muted: boolean;
  sfxVolume: number;
  bgmVolume: number;
  showLabels: boolean;
}

const STORAGE_KEY = 'pocketgames.flow-connect.v1';

const THEMES: { id: ThemeId; name: string; swatches: string[] }[] = [
  { id: 'neon-arcade', name: 'Neon Arcade', swatches: ['#0f172a', '#38bdf8', '#ff4d6d'] },
  { id: 'pastel-candy', name: 'Pastel Candy', swatches: ['#fff1f5', '#ec4899', '#8b5cf6'] },
  { id: 'mint-meadow', name: 'Mint Meadow', swatches: ['#ecfdf5', '#10b981', '#0ea5e9'] },
];

const SVG_BACK = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>`;
const SVG_HOME = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5L12 3l9 7.5"/><path d="M5 10v10h14V10"/></svg>`;
const SVG_SOUND_ON = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/></svg>`;
const SVG_SOUND_OFF = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>`;
const SVG_SETTINGS = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`;
const SVG_GRID = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>`;
const SVG_PALETTE = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="13.5" cy="6.5" r="1"/><circle cx="17.5" cy="10.5" r="1"/><circle cx="8.5" cy="7.5" r="1"/><circle cx="6.5" cy="12.5" r="1"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.9 0 1.6-.7 1.6-1.6 0-.4-.2-.8-.4-1.1-.3-.3-.4-.7-.4-1.1 0-.9.7-1.6 1.6-1.6H16c3.3 0 6-2.7 6-6 0-4.9-4.5-8.6-10-8.6z"/></svg>`;
const SVG_HELP = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`;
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
  private modal: ModalMode = 'none';
  private levelPage = 0;
  private currentLevelNum = 1;
  private level: FlowLevel;
  private paths = new Map<number, GridPos[]>();
  private undoStack: Map<number, GridPos[]>[] = [];
  private activePairId: number | null = null;
  private moves = 0;
  private freeHintsLeft = 1;
  private won = false;

  // DOM & canvas
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private flowsStatEl: HTMLElement | null = null;
  private pipeStatEl: HTMLElement | null = null;
  private hintBtnEl: HTMLButtonElement | null = null;
  private resizeObs: ResizeObserver | null = null;
  private boardPx = 320;
  private cellPx = 64;

  // Lifecycle
  private rafId: number | null = null;
  private animPhase = 0;
  private lastTs = 0;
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
      if (this.view === 'play') {
        this.draw();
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
      theme: 'neon-arcade',
      muted: false,
      sfxVolume: 0.85,
      bgmVolume: 0.4,
      showLabels: false,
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

  private startLevel(levelNum: number): void {
    this.currentLevelNum = Math.max(1, levelNum);
    this.level = generateFlowLevel(this.currentLevelNum);
    this.paths.clear();
    this.undoStack = [];
    this.activePairId = null;
    this.moves = 0;
    this.freeHintsLeft = 1;
    this.won = false;
    this.view = 'play';
    this.modal = 'none';
    this.render();
  }

  private goHome(): void {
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
          <button class="fc-icon-btn" data-act="mute" aria-label="Toggle sound">${this.save.muted ? SVG_SOUND_OFF : SVG_SOUND_ON}</button>
          <button class="fc-icon-btn" data-act="settings" aria-label="Settings">${SVG_SETTINGS}</button>
        </div>
      </div>

      <div class="fc-hero">
        <div class="fc-logo-badge">
          <svg width="74" height="74" viewBox="0 0 80 80" fill="none">
            <path d="M18 22H42V58H62" stroke="#38bdf8" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M18 58H30V38H62V22" stroke="#ff4d6d" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
            <circle cx="18" cy="22" r="8" fill="#38bdf8"/>
            <circle cx="62" cy="58" r="8" fill="#38bdf8"/>
            <circle cx="18" cy="58" r="8" fill="#ff4d6d"/>
            <circle cx="62" cy="22" r="8" fill="#ff4d6d"/>
          </svg>
        </div>
        <h1 class="fc-title">Flow Connect</h1>
        <p class="fc-subtitle">Connect matching color dots with glowing pipes and fill every tile!</p>
        <div class="fc-level-pill">Level ${this.save.unlockedLevel} • ${this.save.clearedLevels.length} Cleared</div>
      </div>

      <div class="fc-home-actions">
        <button class="fc-play-cta" data-act="play">${SVG_PLAY}<span>PLAY LEVEL ${this.save.unlockedLevel}</span></button>
        <div class="fc-home-grid">
          <button class="fc-secondary-btn" data-act="levels">${SVG_GRID}<span>Levels</span></button>
          <button class="fc-secondary-btn" data-act="themes">${SVG_PALETTE}<span>Themes</span></button>
          <button class="fc-secondary-btn" data-act="how">${SVG_HELP}<span>How to Play</span></button>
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
        <button class="fc-icon-btn" data-act="home" aria-label="Home">${SVG_HOME}</button>
        <div class="fc-hud-center">
          <div style="display:flex;align-items:center;justify-content:center;gap:8px;">
            <button style="padding:2px 6px;font-weight:900;opacity:${this.level.level > 1 ? 1 : 0.3};" data-act="prev-lvl" ${this.level.level <= 1 ? 'disabled' : ''} aria-label="Previous level">‹</button>
            <button class="fc-hud-level" data-act="levels">Level ${this.level.level} · ${this.level.size}×${this.level.size}</button>
            <button style="padding:2px 6px;font-weight:900;opacity:${this.level.level < this.save.unlockedLevel ? 1 : 0.3};" data-act="next-lvl" ${this.level.level >= this.save.unlockedLevel ? 'disabled' : ''} aria-label="Next level">›</button>
          </div>
          <div class="fc-hud-stats">
            <span data-ref="flows">Flows 0/${this.level.pairs.length}</span>
            <span>•</span>
            <span data-ref="pipe">Pipe 0%</span>
            <span>•</span>
            <span data-ref="moves">Moves 0</span>
          </div>
          <div class="fc-pipe-track"><div class="fc-pipe-fill" data-ref="pipe-fill" style="width:0%"></div></div>
        </div>
        <button class="fc-icon-btn" data-act="settings" aria-label="Settings">${SVG_SETTINGS}</button>
      </div>

      <div class="fc-board-wrap">
        <div class="fc-board-frame">
          <canvas class="fc-canvas" data-ref="canvas"></canvas>
        </div>
      </div>

      <div class="fc-dock">
        <button class="fc-dock-btn fc-dock-primary" data-act="hint" data-ref="hint">${SVG_HINT}<span>Hint</span><span class="fc-corner-badge is-free">${this.freeHintsLeft > 0 ? 'FREE' : 'AD'}</span></button>
        <button class="fc-dock-btn" data-act="undo">${SVG_BACK}<span>Undo</span></button>
        <button class="fc-dock-btn" data-act="reset">${SVG_RESET}<span>Reset</span></button>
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
          <h2 class="fc-modal-title">Select Level (${TOTAL_FLOW_LEVELS})</h2>
          <button class="fc-close-btn" data-close="1">✕</button>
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
    } else if (this.modal === 'win') {
      backdrop.classList.add('is-win');
      const stars = this.moves <= this.level.pairs.length ? 3 : this.moves <= this.level.pairs.length + 3 ? 2 : 1;
      const confettiColors = ['#38bdf8', '#f43f5e', '#facc15', '#4ade80', '#c084fc'];
      const confettiHtml = Array.from({ length: 18 }, (_, i) => {
        const left = 6 + ((i * 37) % 88);
        const delay = (i % 6) * 0.08;
        const col = confettiColors[i % confettiColors.length];
        return `<span class="fc-confetti" style="left:${left}%;background:${col};animation-delay:${delay}s;"></span>`;
      }).join('');
      card.innerHTML = `
        <div class="fc-confetti-wrap" aria-hidden="true">${confettiHtml}</div>
        <div class="fc-modal-head" style="justify-content:center;text-align:center;">
          <h2 class="fc-modal-title" style="width:100%;text-align:center;">🎉 Level ${this.level.level} Cleared!</h2>
        </div>
        <div style="text-align:center;font-size:2.15rem;letter-spacing:6px;color:#facc15;text-shadow:0 3px 10px rgba(250,204,21,0.45);">${'★'.repeat(stars)}<span style="opacity:0.28;">${'★'.repeat(3 - stars)}</span></div>
        <p style="margin:0;text-align:center;font-weight:800;color:var(--fc-muted);">Perfect 100% pipe flow in ${this.moves} moves!</p>
        <button class="fc-btn-primary" data-act="next">Next Level →</button>
        <button class="fc-btn-secondary" data-act="go-home">Back to Home</button>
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
      if (e.target === backdrop && this.modal !== 'win') {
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
    this.audio.win();
    this.sdk.vibrate?.('success');
    const stars = this.moves <= this.level.pairs.length ? 3 : this.moves <= this.level.pairs.length + 3 ? 2 : 1;
    this.save.starsByLevel[this.level.level] = Math.max(this.save.starsByLevel[this.level.level] ?? 0, stars);
    if (!this.save.clearedLevels.includes(this.level.level)) {
      this.save.clearedLevels.push(this.level.level);
    }
    if (this.level.level >= this.save.unlockedLevel) {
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

    // 3D Sculpted Recessed Candy-Glass Board Frame & Cushion Grid Tiles
    ctx.fillStyle = isDark ? '#0b1121' : '#e2e8f0';
    ctx.beginPath();
    ctx.roundRect(0, 0, this.boardPx, this.boardPx, 22);
    ctx.fill();
    ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.25)' : 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 3;
    ctx.stroke();

    const pad = Math.max(2.5, cell * 0.06);
    const tileR = Math.max(6, cell * 0.18);
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const tx = c * cell + pad;
        const ty = r * cell + pad;
        const ts = cell - pad * 2;
        // Soft 3D cell recessed bevel
        ctx.fillStyle = isDark ? 'rgba(15, 23, 42, 0.72)' : 'rgba(148, 163, 184, 0.26)';
        ctx.beginPath();
        ctx.roundRect(tx, ty + 2, ts, ts, tileR);
        ctx.fill();

        const tileGrad = ctx.createLinearGradient(tx, ty, tx, ty + ts);
        if (isDark) {
          tileGrad.addColorStop(0, 'rgba(38, 50, 74, 0.75)');
          tileGrad.addColorStop(1, 'rgba(22, 31, 50, 0.78)');
        } else {
          tileGrad.addColorStop(0, '#ffffff');
          tileGrad.addColorStop(1, '#f1f5f9');
        }
        ctx.fillStyle = tileGrad;
        ctx.beginPath();
        ctx.roundRect(tx, ty, ts, ts, tileR);
        ctx.fill();
        ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.16)' : 'rgba(255, 255, 255, 0.9)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }

    // Subtle tinted candy-glow for drawn paths
    for (const pair of this.level.pairs) {
      const path = this.paths.get(pair.id);
      if (!path) continue;
      ctx.fillStyle = `${pair.color}${isDark ? '2c' : '22'}`;
      for (const p of path) {
        ctx.beginPath();
        ctx.roundRect(p.c * cell + pad, p.r * cell + pad, cell - pad * 2, cell - pad * 2, tileR);
        ctx.fill();
      }
    }

    // 3D Translucent Candy-Glass Pipes with Drop Shadow & Specular Highlight!
    const pipeW = Math.max(8, cell * 0.25);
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
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.34)';
      ctx.lineWidth = pipeW * 1.15;
      tracePipe(3.5);
      ctx.stroke();

      // Outer neon glow
      if (isDark) {
        ctx.strokeStyle = `${pair.color}55`;
        ctx.lineWidth = pipeW * 1.6;
        tracePipe(0);
        ctx.stroke();
      }

      // Main 3D glossy candy tube
      ctx.strokeStyle = pair.color;
      ctx.lineWidth = pipeW;
      tracePipe(0);
      ctx.stroke();

      // Top-edge curved glass specular gleam
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.58)';
      ctx.lineWidth = Math.max(2.2, pipeW * 0.28);
      tracePipe(-pipeW * 0.16);
      ctx.stroke();

      // Traveling energy pearl along completed pipes!
      if (this.isPairComplete(pair.id) && path.length >= 2) {
        const segCount = path.length - 1;
        const posF = ((this.animPhase * 1.45 + pair.id * 0.37) % 1) * segCount;
        const segIdx = Math.min(segCount - 1, Math.floor(posF));
        const segT = posF - segIdx;
        const a = path[segIdx];
        const b = path[segIdx + 1];
        const px = (a.c + 0.5 + (b.c - a.c) * segT) * cell;
        const py = (a.r + 0.5 + (b.r - a.r) * segT) * cell;
        ctx.fillStyle = '#ffffff';
        ctx.shadowColor = '#ffffff';
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(px, py, Math.max(3.2, pipeW * 0.36), 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      }
      ctx.restore();
    }

    // 3D Domed Candy-Gem Endpoint Orbs!
    const dotR = cell * 0.265;
    for (const pair of this.level.pairs) {
      const connected = this.isPairComplete(pair.id);
      const breathe = connected ? 1 + 0.08 * Math.sin(this.animPhase * 4.5 + pair.id) : 1;
      const ringR = cell * 0.335 * breathe;
      for (const ep of [pair.start, pair.end]) {
        const cx = (ep.c + 0.5) * cell;
        const cy = (ep.r + 0.5) * cell;

        ctx.save();
        // Outer halo ring
        ctx.beginPath();
        ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
        ctx.fillStyle = `${pair.color}${connected ? '32' : '18'}`;
        ctx.fill();
        ctx.strokeStyle = `${pair.color}${connected ? 'dd' : '60'}`;
        ctx.lineWidth = connected ? 2.2 : 1.5;
        ctx.stroke();

        // 3D contact shadow under gem orb
        ctx.fillStyle = 'rgba(15, 23, 42, 0.34)';
        ctx.beginPath();
        ctx.arc(cx + 1, cy + 3, dotR * 0.98, 0, Math.PI * 2);
        ctx.fill();

        // 3D Spherical Candy-Gem Gradient
        if (isDark) {
          ctx.shadowColor = pair.color;
          ctx.shadowBlur = connected ? 16 : 10;
        }
        const grad = ctx.createRadialGradient(
          cx - dotR * 0.34,
          cy - dotR * 0.36,
          dotR * 0.08,
          cx,
          cy,
          dotR,
        );
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.26, pair.color);
        grad.addColorStop(0.84, pair.color);
        grad.addColorStop(1, 'rgba(15, 23, 42, 0.55)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, cy, dotR, 0, Math.PI * 2);
        ctx.fill();

        ctx.shadowBlur = 0;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
        ctx.lineWidth = 1.4;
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

    // Controller cell cursor
    if (this.gpCursor) {
      const gx = this.gpCursor.c * cell + 3;
      const gy = this.gpCursor.r * cell + 3;
      ctx.save();
      ctx.strokeStyle = this.activePairId !== null ? '#facc15' : '#38bdf8';
      ctx.lineWidth = 3;
      ctx.shadowColor = ctx.strokeStyle;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.roundRect(gx, gy, cell - 6, cell - 6, 10);
      ctx.stroke();
      ctx.restore();
    }
  }

  destroy(): void {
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
