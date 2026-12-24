import { ArcadeAudio } from '../../sdk/arcadeAudio';
import type { GameSdk } from '../../sdk/gameSdk';
import './brick-breaker.css';

type ThemeId = 'neon-arcade' | 'candy-blocks' | 'ocean-glow';
type ViewMode = 'home' | 'play';
type ModalMode = 'none' | 'themes' | 'settings' | 'how' | 'gameover';

const COLS = 7;
const MAX_ROWS = 8;
const STORAGE_KEY = 'pocketgames.brick-breaker.v1';

const THEMES: { id: ThemeId; name: string; palette: string; swatches: string[] }[] = [
  { id: 'neon-arcade', name: 'Neon Arcade', palette: 'neon', swatches: ['#261b54', '#38bdf8', '#f43f5e'] },
  { id: 'candy-blocks', name: 'Candy Blocks', palette: 'pastel', swatches: ['#ffe4f3', '#ec4899', '#f59e0b'] },
  { id: 'ocean-glow', name: 'Ocean Glow', palette: 'ocean', swatches: ['#0c4a6e', '#2dd4bf', '#38bdf8'] },
];

interface Brick {
  r: number;
  c: number;
  hp: number;
  maxHp: number;
  hitFlash?: number;
}

interface BonusOrb {
  r: number;
  c: number;
}

interface Ball {
  x: number;
  y: number;
  vx: number;
  vy: number;
  trail: { x: number; y: number }[];
}

interface FloatText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  life: number;
}

interface SaveData {
  bestWave: number;
  theme: ThemeId;
  muted: boolean;
  sfxVolume: number;
  bgmVolume: number;
}

const SVG_BACK = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>`;
const SVG_HOME = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5L12 3l9 7.5"/><path d="M5 10v10h14V10"/></svg>`;
const SVG_SETTINGS = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`;

export class BrickBreakerEngine {
  private container: HTMLElement;
  private sdk: GameSdk;
  private rootEl: HTMLDivElement;
  private audio: ArcadeAudio;
  private save: SaveData;

  private view: ViewMode = 'home';
  private modal: ModalMode = 'none';
  private wave = 1;
  private ballCount = 5;
  private pendingExtraBalls = 0;
  private launchX = 160;
  private nextLaunchX: number | null = null;
  private aimAngle = -Math.PI / 2;
  private aiming = false;
  private firing = false;
  private toSpawn = 0;
  private spawnTimer = 0;
  private bricks: Brick[] = [];
  private orbs: BonusOrb[] = [];
  private balls: Ball[] = [];
  private sparks: Spark[] = [];
  private popups: FloatText[] = [];
  private hitPitch = 0;
  private freeClear = 1;

  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private waveEl: HTMLElement | null = null;
  private ballsEl: HTMLElement | null = null;
  private resizeObs: ResizeObserver | null = null;
  private w = 320;
  private h = 420;
  private cellW = 44;
  private cellH = 32;
  private maxRows = MAX_ROWS;
  private animTime = 0;

  private rafId: number | null = null;
  private lastTs = 0;
  private paused = false;
  private destroyed = false;
  private unsubAd: (() => void) | null = null;
  private unsubBack: (() => void) | null = null;
  private unsubGamepad: (() => void) | null = null;

  constructor(container: HTMLElement, sdk: GameSdk) {
    this.container = container;
    this.sdk = sdk;
    this.save = this.loadSave();
    const pal = THEMES.find((t) => t.id === this.save.theme)?.palette ?? 'neon';
    this.audio = new ArcadeAudio(this.save.muted, this.save.sfxVolume, this.save.bgmVolume, pal, 'synthwave');

    this.rootEl = document.createElement('div');
    this.rootEl.className = 'br-root';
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
          this.stopLoop();
          this.view = 'home';
          this.render();
          return true;
        }
        return false;
      }) ?? null;
    this.unsubGamepad =
      this.sdk.onGamepad?.((act) => {
        if (this.view !== 'play' || this.modal !== 'none') return false;
        this.audio.unlock();
        if (act === 'left') {
          this.aimAngle = Math.max(-Math.PI + 0.18, this.aimAngle - 0.12);
          return true;
        }
        if (act === 'right') {
          this.aimAngle = Math.min(-0.18, this.aimAngle + 0.12);
          return true;
        }
        if (act === 'confirm') {
          if (!this.firing) this.launchVolley();
          else this.recallBalls();
          return true;
        }
        return false;
      }) ?? null;

    this.render();
  }

  private onUnlock = (): void => this.audio.unlock();

  private loadSave(): SaveData {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const p = JSON.parse(raw) as Partial<SaveData>;
        return {
          bestWave: typeof p.bestWave === 'number' ? p.bestWave : 0,
          theme: p.theme && THEMES.some((t) => t.id === p.theme) ? p.theme : 'neon-arcade',
          muted: Boolean(p.muted),
          sfxVolume: typeof p.sfxVolume === 'number' ? p.sfxVolume : 0.85,
          bgmVolume: typeof p.bgmVolume === 'number' ? p.bgmVolume : 0.4,
        };
      }
    } catch {
      // ignore
    }
    return { bestWave: 0, theme: 'neon-arcade', muted: false, sfxVolume: 0.85, bgmVolume: 0.4 };
  }

  private persist(): void {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.save));
    } catch {
      // ignore
    }
  }

  private startGame(): void {
    this.view = 'play';
    this.modal = 'none';
    this.wave = 1;
    this.ballCount = 5;
    this.pendingExtraBalls = 0;
    this.firing = false;
    this.toSpawn = 0;
    this.bricks = [];
    this.orbs = [];
    this.balls = [];
    this.sparks = [];
    this.popups = [];
    this.freeClear = 1;
    this.aimAngle = -Math.PI / 2;
    this.spawnWaveRow();
    this.render();
    this.launchX = this.w / 2;
    this.startLoop();
  }

  private spawnWaveRow(): void {
    for (const b of this.bricks) b.r += 1;
    for (const o of this.orbs) o.r += 1;
    this.orbs = this.orbs.filter((o) => o.r < this.maxRows);

    const hp = this.wave + Math.floor(this.wave * 0.6);
    const orbCol = Math.floor(Math.random() * COLS);
    for (let c = 0; c < COLS; c++) {
      if (c === orbCol) {
        this.orbs.push({ r: 0, c });
      } else if (Math.random() < 0.56) {
        const bHp = Math.random() < 0.2 ? hp * 2 : hp;
        this.bricks.push({ r: 0, c, hp: bHp, maxHp: bHp });
      }
    }

    if (this.wave > this.save.bestWave) {
      this.save.bestWave = this.wave;
      this.persist();
    }
    this.sdk.reportScore(this.wave);

    if (this.bricks.some((b) => b.r >= this.maxRows)) {
      this.audio.fail();
      this.modal = 'gameover';
      this.renderModal();
      void this.sdk.showInterstitial('brick_breaker_game_over');
    }
  }

  private launchVolley(): void {
    if (this.firing || this.modal !== 'none') return;
    this.firing = true;
    this.syncRecallBtn();
    this.toSpawn = this.ballCount;
    this.spawnTimer = 0;
    this.nextLaunchX = null;
    this.hitPitch = 0;
    this.audio.tone(420, 620, 0.06, 'sine', 0.16);
  }

  private recallBalls(): void {
    if (!this.firing) return;
    this.toSpawn = 0;
    this.balls = [];
    this.finishTurn();
  }

  private finishTurn(): void {
    this.firing = false;
    this.syncRecallBtn();
    this.ballCount += this.pendingExtraBalls;
    this.pendingExtraBalls = 0;
    if (this.nextLaunchX !== null) this.launchX = this.nextLaunchX;
    this.wave += 1;
    if (this.waveEl) this.waveEl.textContent = String(this.wave);
    if (this.ballsEl) this.ballsEl.textContent = `×${this.ballCount}`;
    this.spawnWaveRow();
  }

  private syncRecallBtn(): void {
    const btn = this.rootEl.querySelector<HTMLButtonElement>('[data-ref="recall"]');
    if (btn) {
      btn.disabled = !this.firing;
      btn.style.opacity = this.firing ? '1' : '0.45';
    }
  }

  private async clearBottomRow(): Promise<void> {
    if (this.bricks.length === 0) return;
    if (this.freeClear <= 0) {
      const res = await this.sdk.requestRewarded('brick_breaker_clear_row');
      if (res === 'dismissed') return;
    } else {
      this.freeClear -= 1;
    }
    const maxR = Math.max(...this.bricks.map((b) => b.r));
    this.bricks = this.bricks.filter((b) => b.r < maxR);
    this.audio.fanfare();
    this.sdk.vibrate?.('heavy');
    this.modal = 'none';
    this.renderModal();
    const badge = this.rootEl.querySelector<HTMLElement>('[data-ref="clr"] .br-badge');
    if (badge) {
      badge.textContent = this.freeClear > 0 ? 'FREE' : 'AD';
      badge.className = `br-badge ${this.freeClear > 0 ? 'is-free' : 'is-ad'}`;
    }
  }

  private render(): void {
    this.stopLoop();
    this.resizeObs?.disconnect();
    this.resizeObs = null;
    this.rootEl.innerHTML = '';
    this.rootEl.dataset.theme = this.save.theme;

    if (this.view === 'home') {
      const home = document.createElement('div');
      home.className = 'br-home';
      home.innerHTML = `
        <div class="br-top">
          <button class="br-hub-btn" data-act="hub">${SVG_BACK}<span>PocketGames</span></button>
          <button class="br-icon-btn" data-act="settings" aria-label="Settings">${SVG_SETTINGS}</button>
        </div>
        <div class="br-hero">
          <div class="br-logo">
            <svg width="70" height="70" viewBox="0 0 80 80">
              <rect x="10" y="14" width="26" height="16" rx="5" fill="#f43f5e"/>
              <rect x="44" y="14" width="26" height="16" rx="5" fill="#facc15"/>
              <rect x="26" y="36" width="28" height="16" rx="5" fill="#38bdf8"/>
              <circle cx="40" cy="66" r="7" fill="#ffffff"/>
            </svg>
          </div>
          <h1 class="br-title">Brick Breaker</h1>
          <p class="br-sub">Aim a stream of glowing balls, collect +1 orbs, and shatter neon waves!</p>
          <div style="font-weight:800;">Best Wave: ${this.save.bestWave}</div>
        </div>
        <div class="br-actions">
          <button class="br-play-cta" data-act="play">PLAY NOW</button>
          <div class="br-home-grid">
            <button class="br-sec-btn" data-act="themes">Themes</button>
            <button class="br-sec-btn" data-act="settings">Sound</button>
            <button class="br-sec-btn" data-act="how">How to Play</button>
          </div>
        </div>
      `;
      home.addEventListener('click', (e) => {
        const act = (e.target as HTMLElement).closest<HTMLElement>('[data-act]')?.dataset.act;
        if (!act) return;
        this.audio.unlock();
        this.audio.click();
        if (act === 'hub') this.sdk.exitToHub?.();
        else if (act === 'play') this.startGame();
        else if (act === 'themes' || act === 'settings' || act === 'how') {
          this.modal = act;
          this.renderModal();
        }
      });
      this.rootEl.appendChild(home);
    } else {
      const play = document.createElement('div');
      play.className = 'br-play';
      play.innerHTML = `
        <div class="br-top">
          <button class="br-icon-btn" data-act="home" aria-label="Home">${SVG_HOME}</button>
          <div class="br-hud-mid">
            <div class="br-stat"><span class="br-stat-lbl">Wave</span><span class="br-stat-val" data-ref="wave">${this.wave}</span></div>
            <div class="br-stat"><span class="br-stat-lbl">Balls</span><span class="br-stat-val" data-ref="balls">×${this.ballCount}</span></div>
          </div>
          <button class="br-icon-btn" data-act="settings" aria-label="Settings">${SVG_SETTINGS}</button>
        </div>
        <div class="br-stage"><canvas class="br-canvas" data-ref="canvas"></canvas></div>
        <div class="br-dock">
          <button class="br-dock-btn" data-act="recall" data-ref="recall" disabled style="opacity:0.45;">Fast Return</button>
          <button class="br-dock-btn" data-act="clear" data-ref="clr">Clear Row<span class="br-badge ${this.freeClear > 0 ? 'is-free' : 'is-ad'}">${this.freeClear > 0 ? 'FREE' : 'AD'}</span></button>
          <button class="br-dock-btn" data-act="restart">Restart</button>
        </div>
      `;
      this.rootEl.appendChild(play);
      this.canvas = play.querySelector<HTMLCanvasElement>('[data-ref="canvas"]');
      this.ctx = this.canvas?.getContext('2d') ?? null;
      this.waveEl = play.querySelector('[data-ref="wave"]');
      this.ballsEl = play.querySelector('[data-ref="balls"]');

      play.addEventListener('click', (e) => {
        const act = (e.target as HTMLElement).closest<HTMLElement>('[data-act]')?.dataset.act;
        if (!act) return;
        this.audio.unlock();
        if (act === 'home') {
          this.stopLoop();
          this.view = 'home';
          this.render();
        } else if (act === 'settings') {
          this.modal = 'settings';
          this.renderModal();
        } else if (act === 'recall') this.recallBalls();
        else if (act === 'clear') void this.clearBottomRow();
        else if (act === 'restart') this.startGame();
      });

      if (this.canvas) {
        this.canvas.addEventListener('pointerdown', (e) => {
          if (this.firing || this.modal !== 'none') return;
          this.audio.unlock();
          this.aiming = true;
          this.updateAim(e);
        });
        this.canvas.addEventListener('pointermove', (e) => {
          if (this.aiming) this.updateAim(e);
        });
        this.canvas.addEventListener('pointerup', (e) => {
          if (!this.aiming) return;
          this.aiming = false;
          this.updateAim(e);
          this.launchVolley();
        });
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
    this.rootEl.querySelector('.br-modal-backdrop')?.remove();
    if (this.modal === 'none') return;
    const bg = document.createElement('div');
    bg.className = 'br-modal-backdrop';
    bg.setAttribute('role', 'dialog');
    bg.setAttribute('aria-modal', 'true');
    const card = document.createElement('div');
    card.className = 'br-modal';

    if (this.modal === 'themes') {
      card.innerHTML = `
        <div class="br-modal-head"><h2 class="br-modal-title">Themes</h2><button class="br-close" data-close="1">✕</button></div>
        ${THEMES.map((t) => `<button class="br-btn-sec" style="display:flex;align-items:center;justify-content:space-between;padding:11px 14px;border:${this.save.theme === t.id ? '2px solid var(--br-accent)' : '1.5px solid var(--br-border)'}" data-tid="${t.id}"><span>${t.name}</span><span style="display:inline-flex;gap:5px;">${t.swatches.map((s) => `<span style="width:16px;height:16px;border-radius:50%;background:${s};border:1.5px solid rgba(255,255,255,0.7);"></span>`).join('')}</span></button>`).join('')}
      `;
      card.addEventListener('click', (e) => {
        const tid = (e.target as HTMLElement).closest<HTMLElement>('[data-tid]')?.dataset.tid as ThemeId | undefined;
        if (!tid) return;
        this.save.theme = tid;
        this.rootEl.dataset.theme = tid;
        this.audio.setPalette(THEMES.find((t) => t.id === tid)?.palette ?? 'neon');
        this.persist();
        this.renderModal();
      });
    } else if (this.modal === 'settings') {
      card.innerHTML = `
        <div class="br-modal-head"><h2 class="br-modal-title">Sound &amp; Settings</h2><button class="br-close" data-close="1">✕</button></div>
        <label style="font-weight:800;font-size:0.86rem;">Background Music<input style="width:100%;" type="range" min="0" max="100" value="${Math.round(this.save.bgmVolume * 100)}" data-s="bgm"/></label>
        <label style="font-weight:800;font-size:0.86rem;">Sound Effects<input style="width:100%;" type="range" min="0" max="100" value="${Math.round(this.save.sfxVolume * 100)}" data-s="sfx"/></label>
        <button class="br-btn-sec" data-act="mute">${this.save.muted ? 'Unmute All' : 'Mute All'}</button>
        <button class="br-btn-sec" data-act="themes">Switch Theme</button>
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
        <div class="br-modal-head"><h2 class="br-modal-title">How to Play</h2><button class="br-close" data-close="1">✕</button></div>
        <p style="margin:0;font-weight:700;font-size:0.9rem;line-height:1.45;">Drag to aim and release to fire a stream of balls! Bounce balls behind bricks for massive combos, collect green <strong>+1</strong> orbs to grow your stream, and don't let bricks reach the bottom!</p>
        <button class="br-btn-primary" data-close="1">Got It!</button>
      `;
    } else if (this.modal === 'gameover') {
      card.innerHTML = `
        <div class="br-modal-head"><h2 class="br-modal-title">Wave ${this.wave} Reached!</h2></div>
        <button class="br-btn-primary" data-act="revive">Clear Bottom 2 Rows (AD)</button>
        <button class="br-btn-sec" data-act="retry">Play Again</button>
      `;
      card.addEventListener('click', (e) => {
        const act = (e.target as HTMLElement).closest<HTMLElement>('[data-act]')?.dataset.act;
        if (act === 'revive') {
          void this.sdk.requestRewarded('brick_breaker_revive').then((res) => {
            if (res !== 'dismissed') {
              this.bricks = this.bricks.filter((b) => b.r < this.maxRows - 2);
              this.modal = 'none';
              this.renderModal();
            }
          });
        } else if (act === 'retry') this.startGame();
      });
    }

    bg.addEventListener('click', (e) => {
      if ((e.target === bg && this.modal !== 'gameover') || (e.target as HTMLElement).closest('[data-close]')) {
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
    this.cellW = this.w / COLS;
    this.cellH = Math.max(26, Math.min(Math.round(this.cellW * 0.68), (this.h - 60) / (MAX_ROWS + 1)));
    this.maxRows = Math.max(MAX_ROWS, Math.min(13, Math.floor((this.h - 62) / this.cellH)));
    this.launchX = Math.max(18, Math.min(this.w - 18, this.launchX));
  }

  private updateAim(e: PointerEvent): void {
    if (!this.canvas) return;
    const rect = this.canvas.getBoundingClientRect();
    const dx = e.clientX - rect.left - this.launchX;
    const dy = e.clientY - rect.top - (this.h - 18);
    this.aimAngle = Math.max(-Math.PI + 0.16, Math.min(-0.16, Math.atan2(dy, dx)));
  }

  private startLoop(): void {
    this.stopLoop();
    this.lastTs = performance.now();
    const tick = (now: number) => {
      if (this.destroyed) return;
      const dt = Math.min(0.03, Math.max(0.001, (now - this.lastTs) / 1000));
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

  private update(dt: number): void {
    this.animTime += dt;
    for (const br of this.bricks) {
      if (br.hitFlash && br.hitFlash > 0) {
        br.hitFlash = Math.max(0, br.hitFlash - dt * 7.5);
      }
    }
    const gp = this.sdk.getGamepadState?.();
    if (gp?.connected && Math.abs(gp.stickX) > 0.16 && !this.firing && this.modal === 'none') {
      this.aimAngle = Math.max(-Math.PI + 0.16, Math.min(-0.16, this.aimAngle + gp.stickX * 2.2 * dt));
    }

    if (this.firing) {
      if (this.toSpawn > 0) {
        this.spawnTimer -= dt;
        if (this.spawnTimer <= 0) {
          this.spawnTimer = 0.065;
          this.toSpawn -= 1;
          const spd = 620;
          this.balls.push({
            x: this.launchX,
            y: this.h - 18,
            vx: Math.cos(this.aimAngle) * spd,
            vy: Math.sin(this.aimAngle) * spd,
            trail: [],
          });
        }
      }

      const r = 6;
      const substeps = 2;
      const sdt = dt / substeps;
      for (let s = 0; s < substeps; s++) {
        for (let i = this.balls.length - 1; i >= 0; i--) {
          const b = this.balls[i];
          if (s === 0) {
            b.trail.push({ x: b.x, y: b.y });
            if (b.trail.length > 6) b.trail.shift();
          }
          b.x += b.vx * sdt;
          b.y += b.vy * sdt;

          if (b.x < r) { b.x = r; b.vx = Math.abs(b.vx); }
          if (b.x > this.w - r) { b.x = this.w - r; b.vx = -Math.abs(b.vx); }
          if (b.y < r) { b.y = r; b.vy = Math.abs(b.vy); }

          // Collect +1 orbs
          for (let oi = this.orbs.length - 1; oi >= 0; oi--) {
            const o = this.orbs[oi];
            const ox = (o.c + 0.5) * this.cellW;
            const oy = (o.r + 0.5) * this.cellH + 10;
            if (Math.hypot(b.x - ox, b.y - oy) < 16) {
              this.orbs.splice(oi, 1);
              this.pendingExtraBalls += 1;
              this.popups.push({ x: ox, y: oy, text: '+1', color: '#4ade80', life: 0.75 });
              this.audio.tone(740, 1100, 0.08, 'sine', 0.18);
            }
          }

          // Brick collisions
          for (let bi = this.bricks.length - 1; bi >= 0; bi--) {
            const br = this.bricks[bi];
            const bx = br.c * this.cellW + 3;
            const by = br.r * this.cellH + 12;
            const bw = this.cellW - 6;
            const bh = this.cellH - 6;
            const cx = Math.max(bx, Math.min(bx + bw, b.x));
            const cy = Math.max(by, Math.min(by + bh, b.y));
            const dx = b.x - cx;
            const dy = b.y - cy;
            if (dx * dx + dy * dy <= r * r) {
              if (Math.abs(dx) > Math.abs(dy)) b.vx = -b.vx;
              else b.vy = -b.vy;
              br.hp -= 1;
              br.hitFlash = 1;
              this.hitPitch = (this.hitPitch + 1) % 10;
              this.audio.noteStep(this.hitPitch, 'sine');
              const hue = (Math.max(1, br.hp) * 22 + 190) % 360;
              this.sparks.push({
                x: cx,
                y: cy,
                vx: (Math.random() - 0.5) * 110,
                vy: (Math.random() - 0.5) * 110,
                color: '#ffffff',
                life: 0.18,
              });
              if (br.hp <= 0) {
                for (let k = 0; k < 12; k++) {
                  this.sparks.push({
                    x: bx + bw / 2,
                    y: by + bh / 2,
                    vx: (Math.random() - 0.5) * 240,
                    vy: (Math.random() - 0.5) * 240,
                    color: k % 3 === 0 ? '#ffffff' : `hsl(${hue}, 90%, 64%)`,
                    life: 0.42,
                  });
                }
                this.bricks.splice(bi, 1);
                this.sdk.vibrate?.('light');
              }
              break;
            }
          }

          if (b.y > this.h - 10) {
            if (this.nextLaunchX === null) {
              this.nextLaunchX = Math.max(18, Math.min(this.w - 18, b.x));
            }
            this.balls.splice(i, 1);
          }
        }
      }

      if (this.toSpawn === 0 && this.balls.length === 0) {
        this.finishTurn();
      }
    }

    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const sp = this.sparks[i];
      sp.life -= dt;
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      if (sp.life <= 0) this.sparks.splice(i, 1);
    }

    for (let i = this.popups.length - 1; i >= 0; i--) {
      const p = this.popups[i];
      p.life -= dt;
      p.y -= 38 * dt;
      if (p.life <= 0) this.popups.splice(i, 1);
    }
  }

  private draw(): void {
    if (!this.ctx) return;
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.w, this.h);

    // 3D Beveled Bricks with white hit-flash & micro-shake
    for (const br of this.bricks) {
      const flash = br.hitFlash ?? 0;
      const jolt = flash > 0 ? Math.sin(flash * Math.PI * 3) * 2.2 : 0;
      const x = br.c * this.cellW + 3 + jolt;
      const y = br.r * this.cellH + 12;
      const bw = this.cellW - 6;
      const bh = this.cellH - 5;
      const hue = (br.hp * 22 + 190) % 360;

      // Bottom 3D bevel shadow
      ctx.fillStyle = `hsl(${hue}, 82%, 34%)`;
      ctx.beginPath();
      ctx.roundRect(x, y + 3, bw, bh, 8);
      ctx.fill();

      // Main brick face
      const grad = ctx.createLinearGradient(x, y, x, y + bh);
      grad.addColorStop(0, `hsl(${hue}, 90%, 64%)`);
      grad.addColorStop(1, `hsl(${hue}, 82%, 48%)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(x, y, bw, bh - 2, 8);
      ctx.fill();

      if (flash > 0) {
        ctx.save();
        ctx.globalAlpha = flash * 0.65;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.roundRect(x, y, bw, bh - 2, 8);
        ctx.fill();
        ctx.restore();
      }

      // Glossy top sheen
      ctx.fillStyle = 'rgba(255,255,255,0.34)';
      ctx.beginPath();
      ctx.roundRect(x + 4, y + 3, bw - 8, 4, 2);
      ctx.fill();

      // Low-HP bright shine rim
      if (br.hp <= 2) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(x + 1, y + 1, bw - 2, bh - 4, 7);
        ctx.stroke();
      }

      ctx.fillStyle = '#ffffff';
      ctx.font = '800 13px Fredoka, Nunito, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(br.hp), x + bw / 2, y + bh / 2);
    }

    // Pulsing +1 Green Extra-Ball Orbs
    const orbPulse = 0.5 + 0.5 * Math.sin(this.animTime * 6.5);
    for (const o of this.orbs) {
      const ox = (o.c + 0.5) * this.cellW;
      const oy = (o.r + 0.5) * this.cellH + 10;
      ctx.save();
      ctx.strokeStyle = `rgba(74, 222, 128, ${0.35 + orbPulse * 0.45})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(ox, oy, 12 + orbPulse * 2.5, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.arc(ox, oy, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = '900 10px Nunito, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('+1', ox, oy + 0.5);
      ctx.restore();
    }

    // Danger line near bottom
    ctx.save();
    ctx.setLineDash([6, 6]);
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.42)';
    ctx.lineWidth = 1.5;
    const dangerY = this.maxRows * this.cellH + 10;
    ctx.beginPath();
    ctx.moveTo(6, dangerY);
    ctx.lineTo(this.w - 6, dangerY);
    ctx.stroke();
    ctx.restore();

    // Aim dotted guide with wall reflection!
    if (!this.firing && this.modal === 'none') {
      ctx.save();
      ctx.setLineDash([5, 7]);
      ctx.strokeStyle = 'rgba(255,255,255,0.72)';
      ctx.lineWidth = 2.2;
      let ax = this.launchX;
      let ay = this.h - 18;
      let vx = Math.cos(this.aimAngle);
      let vy = Math.sin(this.aimAngle);
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      for (let step = 0; step < 30; step++) {
        ax += vx * 12;
        ay += vy * 12;
        if (ax < 6) { ax = 6; vx = -vx; }
        else if (ax > this.w - 6) { ax = this.w - 6; vx = -vx; }
        ctx.lineTo(ax, ay);
        if (ay < 16) break;
      }
      ctx.stroke();
      ctx.restore();
    }

    // Glowing launcher pad
    ctx.save();
    const padGrad = ctx.createLinearGradient(this.launchX - 24, 0, this.launchX + 24, 0);
    padGrad.addColorStop(0, '#0284c7');
    padGrad.addColorStop(0.5, '#38bdf8');
    padGrad.addColorStop(1, '#0284c7');
    ctx.fillStyle = padGrad;
    ctx.beginPath();
    ctx.roundRect(this.launchX - 24, this.h - 14, 48, 10, 5);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = '#38bdf8';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(this.launchX, this.h - 18, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Active balls with glowing motion trails
    for (const b of this.balls) {
      for (let ti = 0; ti < b.trail.length; ti++) {
        const pt = b.trail[ti];
        const frac = (ti + 1) / (b.trail.length + 1);
        ctx.save();
        ctx.globalAlpha = frac * 0.42;
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 2.5 + frac * 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(b.x, b.y, 6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Sparks
    for (const sp of this.sparks) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, sp.life / 0.35);
      ctx.fillStyle = sp.color;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Floating +1 popups
    for (const pop of this.popups) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, pop.life * 1.6);
      ctx.font = '800 15px Fredoka, Nunito, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    }
  }

  destroy(): void {
    this.destroyed = true;
    this.stopLoop();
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
