import { ArcadeAudio } from '../../sdk/arcadeAudio';
import type { GameSdk } from '../../sdk/gameSdk';
import './stack-tower.css';

type ThemeId = 'pastel-sky' | 'neon-cyber' | 'sweet-cake';
type ViewMode = 'home' | 'play';
type ModalMode = 'none' | 'themes' | 'settings' | 'how' | 'gameover';

const STORAGE_KEY = 'pocketgames.stack-tower.v1';

const THEMES: { id: ThemeId; name: string; palette: string; hueStart: number; swatches: string[] }[] = [
  { id: 'pastel-sky', name: 'Pastel Sky', palette: 'pastel', hueStart: 195, swatches: ['#bae6fd', '#ec4899', '#8b5cf6'] },
  { id: 'neon-cyber', name: 'Neon Cyber', palette: 'neon', hueStart: 270, swatches: ['#312e81', '#38bdf8', '#f43f5e'] },
  { id: 'sweet-cake', name: 'Sweet Cake', palette: 'sunny', hueStart: 15, swatches: ['#fff5d6', '#f97316', '#ec4899'] },
];

interface Slab {
  x: number;
  w: number;
  hue: number;
}

interface FallingSlice {
  x: number;
  y: number;
  w: number;
  vx: number;
  vy: number;
  rot: number;
  vRot: number;
  hue: number;
}

interface StarParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  life: number;
}

interface SaveData {
  bestScore: number;
  theme: ThemeId;
  muted: boolean;
  sfxVolume: number;
  bgmVolume: number;
}

const SVG_BACK = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>`;
const SVG_HOME = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5L12 3l9 7.5"/><path d="M5 10v10h14V10"/></svg>`;
const SVG_SETTINGS = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`;

export class StackTowerEngine {
  private container: HTMLElement;
  private sdk: GameSdk;
  private rootEl: HTMLDivElement;
  private audio: ArcadeAudio;
  private save: SaveData;

  private view: ViewMode = 'home';
  private modal: ModalMode = 'none';
  private stack: Slab[] = [];
  private slices: FallingSlice[] = [];
  private confetti: StarParticle[] = [];
  private activeX = 0;
  private activeW = 160;
  private activeDir = 1;
  private speed = 175;
  private score = 0;
  private perfectStreak = 0;
  private perfectFlash = 0;
  private towerBounce = 0;
  private revived = false;

  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private scoreEl: HTMLElement | null = null;
  private resizeObs: ResizeObserver | null = null;
  private w = 320;
  private h = 420;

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
    const pal = THEMES.find((t) => t.id === this.save.theme)?.palette ?? 'pastel';
    this.audio = new ArcadeAudio(this.save.muted, this.save.sfxVolume, this.save.bgmVolume, pal, 'dreamy');

    this.rootEl = document.createElement('div');
    this.rootEl.className = 'st-root';
    this.rootEl.dataset.theme = this.save.theme;
    this.container.appendChild(this.rootEl);
    this.rootEl.addEventListener('pointerdown', this.onUnlock, { passive: true });
    window.addEventListener('keydown', this.onKey);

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
        if (act === 'confirm') {
          this.audio.unlock();
          this.dropSlab();
          return true;
        }
        return false;
      }) ?? null;

    this.render();
  }

  private onUnlock = (): void => this.audio.unlock();

  private onKey = (e: KeyboardEvent): void => {
    if (this.view === 'play' && this.modal === 'none' && (e.code === 'Space' || e.code === 'Enter')) {
      e.preventDefault();
      this.dropSlab();
    }
  };

  private loadSave(): SaveData {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const p = JSON.parse(raw) as Partial<SaveData>;
        return {
          bestScore: typeof p.bestScore === 'number' ? p.bestScore : 0,
          theme: p.theme && THEMES.some((t) => t.id === p.theme) ? p.theme : 'pastel-sky',
          muted: Boolean(p.muted),
          sfxVolume: typeof p.sfxVolume === 'number' ? p.sfxVolume : 0.85,
          bgmVolume: typeof p.bgmVolume === 'number' ? p.bgmVolume : 0.4,
        };
      }
    } catch {
      // ignore
    }
    return { bestScore: 0, theme: 'pastel-sky', muted: false, sfxVolume: 0.85, bgmVolume: 0.4 };
  }

  private persist(): void {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.save));
    } catch {
      // ignore
    }
  }

  private baseHue(): number {
    return THEMES.find((t) => t.id === this.save.theme)?.hueStart ?? 195;
  }

  private startGame(): void {
    this.view = 'play';
    this.modal = 'none';
    this.score = 0;
    this.perfectStreak = 0;
    this.perfectFlash = 0;
    this.towerBounce = 0;
    this.revived = false;
    this.speed = 175;
    this.slices = [];
    this.confetti = [];
    this.activeW = 165;
    this.stack = [{ x: 0, w: this.activeW, hue: this.baseHue() }];
    this.activeX = -110;
    this.activeDir = 1;
    this.render();
    this.startLoop();
  }

  private dropSlab(): void {
    if (this.modal !== 'none') return;
    const prev = this.stack[this.stack.length - 1];
    const diff = this.activeX - prev.x;
    const tol = 8;
    const hue = (this.baseHue() + this.stack.length * 14) % 360;

    if (Math.abs(diff) <= tol) {
      // PERFECT STACK!
      this.perfectStreak += 1;
      this.perfectFlash = 1;
      const bonusW = this.perfectStreak >= 4 ? Math.min(165, prev.w + 8) : prev.w;
      this.stack.push({ x: prev.x, w: bonusW, hue });
      this.activeW = bonusW;
      this.spawnPerfectConfetti(this.w / 2 + prev.x, this.h - 46 - Math.min(10, this.stack.length - 1) * 26);
      this.audio.noteStep(Math.min(9, this.perfectStreak));
      this.sdk.vibrate?.('medium');
    } else {
      const overlap = prev.w - Math.abs(diff);
      if (overlap <= 4) {
        this.audio.fail();
        this.sdk.vibrate?.('heavy');
        this.modal = 'gameover';
        this.renderModal();
        void this.sdk.showInterstitial('stack_tower_game_over');
        return;
      }
      this.perfectStreak = 0;
      const newX = prev.x + diff / 2;
      this.stack.push({ x: newX, w: overlap, hue });
      // Spawn falling overhang slice with rotational tumble physics!
      const sliceW = Math.abs(diff);
      const dirSign = diff > 0 ? 1 : -1;
      const sliceX = diff > 0 ? newX + overlap / 2 + sliceW / 2 : newX - overlap / 2 - sliceW / 2;
      this.slices.push({
        x: sliceX,
        y: 0,
        w: sliceW,
        vx: dirSign * (42 + Math.min(85, sliceW * 0.8)),
        vy: 15,
        rot: 0,
        vRot: dirSign * (2.6 + Math.random() * 1.8),
        hue,
      });
      this.activeW = overlap;
      this.audio.tone(360 + this.score * 8, 420 + this.score * 8, 0.08, 'triangle', 0.2);
      this.sdk.vibrate?.('light');
    }

    this.towerBounce = 1;
    this.score += 1;
    this.speed = Math.min(340, 175 + this.score * 4.2);
    if (this.score > this.save.bestScore) {
      this.save.bestScore = this.score;
      this.persist();
    }
    this.sdk.reportScore(this.score);
    if (this.scoreEl) this.scoreEl.textContent = String(this.score);
    const hint = this.rootEl.querySelector<HTMLElement>('[data-ref="hint"]');
    if (hint && this.score >= 2) hint.style.opacity = '0';

    this.activeDir = this.stack.length % 2 === 0 ? 1 : -1;
    this.activeX = -this.activeDir * 135;
  }

  private render(): void {
    this.stopLoop();
    this.resizeObs?.disconnect();
    this.resizeObs = null;
    this.rootEl.innerHTML = '';
    this.rootEl.dataset.theme = this.save.theme;

    if (this.view === 'home') {
      const home = document.createElement('div');
      home.className = 'st-home';
      home.innerHTML = `
        <div class="st-top">
          <button class="st-hub-btn" data-act="hub">${SVG_BACK}<span>PocketGames</span></button>
          <button class="st-icon-btn" data-act="settings" aria-label="Settings">${SVG_SETTINGS}</button>
        </div>
        <div class="st-hero">
          <div class="st-logo">
            <svg width="72" height="72" viewBox="0 0 80 80">
              <rect x="12" y="54" width="56" height="14" rx="5" fill="#38bdf8"/>
              <rect x="18" y="38" width="44" height="14" rx="5" fill="#ec4899"/>
              <rect x="24" y="22" width="32" height="14" rx="5" fill="#facc15"/>
            </svg>
          </div>
          <h1 class="st-title">Stack Tower</h1>
          <p class="st-sub">One-tap timing! Drop slabs with pinpoint precision to build a sky-high tower.</p>
          <div style="font-weight:800;">Best Tower: ${this.save.bestScore}</div>
        </div>
        <div class="st-actions">
          <button class="st-play-cta" data-act="play">PLAY NOW</button>
          <div class="st-home-grid">
            <button class="st-sec-btn" data-act="themes">Themes</button>
            <button class="st-sec-btn" data-act="settings">Sound</button>
            <button class="st-sec-btn" data-act="how">How to Play</button>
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
      play.className = 'st-play';
      play.innerHTML = `
        <div class="st-top">
          <button class="st-icon-btn" data-act="home" aria-label="Home">${SVG_HOME}</button>
          <div style="font-weight:800;font-size:0.86rem;">Best ${this.save.bestScore}</div>
          <button class="st-icon-btn" data-act="settings" aria-label="Settings">${SVG_SETTINGS}</button>
        </div>
        <div class="st-score-hero" data-ref="score">${this.score}</div>
        <canvas class="st-canvas" data-ref="canvas"></canvas>
        <div class="st-tap-hint" data-ref="hint">Tap anywhere or press A / Space to Drop</div>
      `;
      this.rootEl.appendChild(play);
      this.canvas = play.querySelector<HTMLCanvasElement>('[data-ref="canvas"]');
      this.ctx = this.canvas?.getContext('2d') ?? null;
      this.scoreEl = play.querySelector('[data-ref="score"]');

      play.addEventListener('click', (e) => {
        const act = (e.target as HTMLElement).closest<HTMLElement>('[data-act]')?.dataset.act;
        if (act === 'home') {
          this.stopLoop();
          this.view = 'home';
          this.render();
        } else if (act === 'settings') {
          this.modal = 'settings';
          this.renderModal();
        }
      });

      if (this.canvas) {
        this.canvas.addEventListener('pointerdown', () => {
          this.audio.unlock();
          this.dropSlab();
        });
        this.resizeObs = new ResizeObserver(() =>
          window.requestAnimationFrame(() => {
            if (!this.destroyed) this.resize();
          }),
        );
        this.resizeObs.observe(this.canvas);
        this.resize();
      }
    }
    this.renderModal();
  }

  private renderModal(): void {
    this.rootEl.querySelector('.st-modal-backdrop')?.remove();
    if (this.modal === 'none') return;
    const bg = document.createElement('div');
    bg.className = 'st-modal-backdrop';
    bg.setAttribute('role', 'dialog');
    bg.setAttribute('aria-modal', 'true');
    const card = document.createElement('div');
    card.className = 'st-modal';

    if (this.modal === 'themes') {
      card.innerHTML = `
        <div class="st-modal-head"><h2 class="st-modal-title">Themes</h2><button class="st-close" data-close="1">✕</button></div>
        ${THEMES.map((t) => `<button class="st-btn-sec" style="display:flex;align-items:center;justify-content:space-between;padding:11px 14px;border:${this.save.theme === t.id ? '2px solid var(--st-accent)' : '1.5px solid var(--st-border)'}" data-tid="${t.id}"><span>${t.name}</span><span style="display:inline-flex;gap:5px;">${t.swatches.map((s) => `<span style="width:16px;height:16px;border-radius:50%;background:${s};border:1.5px solid rgba(255,255,255,0.7);"></span>`).join('')}</span></button>`).join('')}
      `;
      card.addEventListener('click', (e) => {
        const tid = (e.target as HTMLElement).closest<HTMLElement>('[data-tid]')?.dataset.tid as ThemeId | undefined;
        if (!tid) return;
        this.save.theme = tid;
        this.rootEl.dataset.theme = tid;
        this.audio.setPalette(THEMES.find((t) => t.id === tid)?.palette ?? 'pastel');
        this.persist();
        this.renderModal();
      });
    } else if (this.modal === 'settings') {
      card.innerHTML = `
        <div class="st-modal-head"><h2 class="st-modal-title">Sound &amp; Settings</h2><button class="st-close" data-close="1">✕</button></div>
        <label style="font-weight:800;font-size:0.86rem;">Background Music<input style="width:100%;" type="range" min="0" max="100" value="${Math.round(this.save.bgmVolume * 100)}" data-s="bgm"/></label>
        <label style="font-weight:800;font-size:0.86rem;">Sound Effects<input style="width:100%;" type="range" min="0" max="100" value="${Math.round(this.save.sfxVolume * 100)}" data-s="sfx"/></label>
        <button class="st-btn-sec" data-act="mute">${this.save.muted ? 'Unmute All' : 'Mute All'}</button>
        <button class="st-btn-sec" data-act="themes">Switch Theme</button>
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
        <div class="st-modal-head"><h2 class="st-modal-title">How to Play</h2><button class="st-close" data-close="1">✕</button></div>
        <p style="margin:0;font-weight:700;font-size:0.9rem;line-height:1.45;">Tap right when the moving slab aligns with the tower! Chain <strong>Perfect</strong> drops for musical combos and bonus slab width.</p>
        <button class="st-btn-primary" data-close="1">Got It!</button>
      `;
    } else if (this.modal === 'gameover') {
      card.innerHTML = `
        <div class="st-modal-head"><h2 class="st-modal-title">Tower Complete!</h2></div>
        <p style="margin:0;font-weight:800;">Height: ${this.score} • Best: ${this.save.bestScore}</p>
        ${!this.revived ? `<button class="st-btn-primary" data-act="revive">Restore Full Width &amp; Continue (AD)</button>` : ''}
        <button class="st-btn-sec" data-act="retry">Play Again</button>
      `;
      card.addEventListener('click', (e) => {
        const act = (e.target as HTMLElement).closest<HTMLElement>('[data-act]')?.dataset.act;
        if (act === 'revive') {
          void this.sdk.requestRewarded('stack_tower_revive').then((res) => {
            if (res !== 'dismissed') {
              this.revived = true;
              this.activeW = 155;
              this.stack[this.stack.length - 1].w = 155;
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
    if (!this.canvas) return;
    const rect = this.canvas.getBoundingClientRect();
    this.w = Math.max(240, Math.floor(rect.width));
    this.h = Math.max(260, Math.floor(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.floor(this.w * dpr);
    this.canvas.height = Math.floor(this.h * dpr);
    this.ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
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

  private spawnPerfectConfetti(cx: number, cy: number): void {
    const colors = ['#fde047', '#f472b6', '#38bdf8', '#4ade80', '#ffffff'];
    for (let i = 0; i < 16; i++) {
      const a = (Math.PI * 2 * i) / 16 + Math.random() * 0.3;
      const spd = 85 + Math.random() * 145;
      this.confetti.push({
        x: cx + (Math.random() - 0.5) * 40,
        y: cy,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 60,
        color: colors[i % colors.length],
        size: 3 + Math.random() * 3.5,
        life: 0.75,
      });
    }
  }

  private update(dt: number): void {
    if (this.modal === 'none') {
      this.activeX += this.activeDir * this.speed * dt;
      if (this.activeX > 145) this.activeDir = -1;
      if (this.activeX < -145) this.activeDir = 1;
    }
    if (this.perfectFlash > 0) this.perfectFlash = Math.max(0, this.perfectFlash - dt * 2.4);
    if (this.towerBounce > 0) this.towerBounce = Math.max(0, this.towerBounce - dt * 6.5);
    for (let i = this.slices.length - 1; i >= 0; i--) {
      const s = this.slices[i];
      s.vy += 680 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.rot += s.vRot * dt;
      if (s.y > 420) this.slices.splice(i, 1);
    }
    for (let i = this.confetti.length - 1; i >= 0; i--) {
      const p = this.confetti[i];
      p.life -= dt;
      p.vy += 260 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.life <= 0) this.confetti.splice(i, 1);
    }
  }

  private drawSlab(cx: number, y: number, w: number, h: number, hue: number): void {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const x = cx - w / 2;

    // Soft cast shadow under slab
    ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
    ctx.beginPath();
    ctx.roundRect(x + 3, y + 6, w, h, 7);
    ctx.fill();

    // 3D top face with perspective lift
    const topGrad = ctx.createLinearGradient(x, y - 8, x, y + 2);
    topGrad.addColorStop(0, `hsl(${hue}, 90%, 80%)`);
    topGrad.addColorStop(1, `hsl(${hue}, 82%, 68%)`);
    ctx.fillStyle = topGrad;
    ctx.beginPath();
    ctx.roundRect(x, y - 7, w, 12, 6);
    ctx.fill();

    // 3D front face with side lighting gradient
    const frontGrad = ctx.createLinearGradient(x, y, x + w, y);
    frontGrad.addColorStop(0, `hsl(${hue}, 80%, 60%)`);
    frontGrad.addColorStop(0.7, `hsl(${hue}, 78%, 54%)`);
    frontGrad.addColorStop(1, `hsl(${hue}, 76%, 44%)`);
    ctx.fillStyle = frontGrad;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 6);
    ctx.fill();

    // Specular edge sheen & bottom bevel
    ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
    ctx.fillRect(x + 6, y + 1, w - 12, 3);
    ctx.fillStyle = `hsl(${hue}, 76%, 38%)`;
    ctx.fillRect(x + 3, y + h - 4, w - 6, 4);
  }

  private draw(): void {
    if (!this.ctx) return;
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.w, this.h);

    // Dynamic altitude sky shimmer as tower climbs
    if (this.score > 0) {
      const skyHue = (this.baseHue() + this.score * 6) % 360;
      const skyGrad = ctx.createLinearGradient(0, 0, 0, this.h);
      skyGrad.addColorStop(0, `hsla(${skyHue}, 75%, 65%, 0.16)`);
      skyGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, this.w, this.h);
    }

    const slabH = 26;
    const visible = this.stack.slice(-11);
    const settleOffset = Math.sin(this.towerBounce * Math.PI) * 5;
    const baseY = this.h - 46 + settleOffset;
    const centerX = this.w / 2;

    visible.forEach((s, idx) => {
      const y = baseY - idx * slabH;
      this.drawSlab(centerX + s.x, y, s.w, slabH - 2, s.hue);
    });

    // Active gliding slab
    if (this.modal === 'none') {
      const activeY = this.h - 46 - visible.length * slabH;
      const hue = (this.baseHue() + this.stack.length * 14) % 360;
      this.drawSlab(centerX + this.activeX, activeY, this.activeW, slabH - 2, hue);
    }

    // High-contrast PERFECT flash drawn ABOVE all slabs!
    if (this.perfectFlash > 0) {
      const top = visible[visible.length - 1];
      const topY = baseY - (visible.length - 1) * slabH;
      ctx.save();
      ctx.globalAlpha = this.perfectFlash;
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(centerX + top.x - top.w / 2 - 4, topY - 8, top.w + 8, slabH + 6, 9);
      ctx.stroke();
      ctx.font = '800 20px Fredoka, Nunito, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 5;
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.82)';
      ctx.strokeText(`PERFECT ×${this.perfectStreak}!`, centerX, topY - 34);
      ctx.fillStyle = '#fde047';
      ctx.fillText(`PERFECT ×${this.perfectStreak}!`, centerX, topY - 34);
      ctx.restore();
    }

    // Tumbling & rotating sliced overhangs
    const topY = baseY - (visible.length - 1) * slabH;
    for (const s of this.slices) {
      ctx.save();
      ctx.translate(centerX + s.x, topY + s.y + (slabH - 2) / 2);
      ctx.rotate(s.rot);
      this.drawSlab(0, -(slabH - 2) / 2, s.w, slabH - 2, s.hue);
      ctx.restore();
    }

    // Star confetti bursts on PERFECT streaks
    for (const p of this.confetti) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / 0.75);
      ctx.fillStyle = p.color;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.life * 6);
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
      ctx.restore();
    }
  }

  destroy(): void {
    this.destroyed = true;
    this.stopLoop();
    window.removeEventListener('keydown', this.onKey);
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
