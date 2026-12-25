import { ArcadeAudio } from '../../sdk/arcadeAudio';
import type { GameSdk } from '../../sdk/gameSdk';
import './stack-tower.css';

type ThemeId = 'pastel-sky' | 'neon-cyber' | 'sweet-cake';
type DifficultyId = 'relaxed' | 'classic' | 'pro';
type ViewMode = 'home' | 'play';
type ModalMode = 'none' | 'themes' | 'settings' | 'how' | 'gameover';

const STORAGE_KEY = 'pocketgames.stack-tower.v1';

interface DiffSpec {
  id: DifficultyId;
  label: string;
  desc: string;
  baseSize: number;
  baseSpeed: number;
  maxSpeed: number;
  speedStep: number;
  perfectTol: number;
  multLabel: string;
}

const DIFFICULTIES: readonly DiffSpec[] = [
  { id: 'relaxed', label: 'Relaxed', desc: 'Wide blocks • Gentle speed', baseSize: 132, baseSpeed: 108, maxSpeed: 195, speedStep: 1.9, perfectTol: 10.5, multLabel: '1×' },
  { id: 'classic', label: 'Classic', desc: 'Balanced 3D arcade pace', baseSize: 118, baseSpeed: 136, maxSpeed: 255, speedStep: 2.8, perfectTol: 7.5, multLabel: '1.5×' },
  { id: 'pro', label: 'Pro', desc: 'Fast glide • Razor perfects', baseSize: 102, baseSpeed: 168, maxSpeed: 315, speedStep: 3.6, perfectTol: 5.2, multLabel: '2×' },
];

const THEMES: { id: ThemeId; name: string; palette: string; hueStart: number; swatches: string[] }[] = [
  { id: 'pastel-sky', name: 'Candy Sky', palette: 'pastel', hueStart: 325, swatches: ['#bae6fd', '#ec4899', '#8b5cf6'] },
  { id: 'neon-cyber', name: 'Neon Prism', palette: 'neon', hueStart: 195, swatches: ['#312e81', '#38bdf8', '#f43f5e'] },
  { id: 'sweet-cake', name: 'Sugar Cake', palette: 'sunny', hueStart: 18, swatches: ['#fff5d6', '#f97316', '#ec4899'] },
];

interface IsoSlab {
  x: number; // center along X axis
  z: number; // center along Z axis
  w: number; // size along X axis
  d: number; // size along Z axis
  hue: number;
  layer: number;
}

interface FallingChunk {
  x: number;
  z: number;
  w: number;
  d: number;
  yOffset: number; // screen vertical drop offset
  vx: number;
  vz: number;
  vy: number;
  rot: number;
  vRot: number;
  hue: number;
  layer: number;
  alpha: number;
}

interface PerfectWave {
  x: number;
  z: number;
  w: number;
  d: number;
  layer: number;
  life: number;
  maxLife: number;
}

interface StarParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  life: number;
  maxLife: number;
}

interface SaveData {
  bestScore: number;
  bestByDiff: Record<DifficultyId, number>;
  difficulty: DifficultyId;
  theme: ThemeId;
  muted: boolean;
  sfxVolume: number;
  bgmVolume: number;
}

const SVG_BACK = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>`;
const SVG_HOME = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5L12 3l9 7.5"/><path d="M5 10v10h14V10"/></svg>`;
const SVG_SETTINGS = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`;

const ISO_X = 0.86;
const ISO_Y = 0.44;
const SLAB_H = 22;

export class StackTowerEngine {
  private container: HTMLElement;
  private sdk: GameSdk;
  private rootEl: HTMLDivElement;
  private audio: ArcadeAudio;
  private save: SaveData;

  private view: ViewMode = 'home';
  private modal: ModalMode = 'none';
  private stack: IsoSlab[] = [];
  private chunks: FallingChunk[] = [];
  private waves: PerfectWave[] = [];
  private confetti: StarParticle[] = [];

  private activeAxis: 'x' | 'z' = 'x';
  private activeX = 0;
  private activeZ = 0;
  private activeW = 118;
  private activeD = 118;
  private activeDir = 1;
  private speed = 136;
  private score = 0;
  private perfectStreak = 0;
  private perfectTextTimer = 0;
  private cameraLayer = 0;
  private towerBounce = 0;
  private animTime = 0;
  private revived = false;

  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private scoreEl: HTMLElement | null = null;
  private bestHudEl: HTMLElement | null = null;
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

  private getDiff(): DiffSpec {
    return DIFFICULTIES.find((d) => d.id === this.save.difficulty) ?? DIFFICULTIES[1];
  }

  private loadSave(): SaveData {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const p = JSON.parse(raw) as Partial<SaveData>;
        const best = typeof p.bestScore === 'number' ? p.bestScore : 0;
        const diff: DifficultyId =
          p.difficulty === 'relaxed' || p.difficulty === 'classic' || p.difficulty === 'pro'
            ? p.difficulty
            : 'classic';
        const bestByDiff: Record<DifficultyId, number> = {
          relaxed: p.bestByDiff?.relaxed ?? 0,
          classic: p.bestByDiff?.classic ?? best,
          pro: p.bestByDiff?.pro ?? 0,
        };
        return {
          bestScore: Math.max(best, bestByDiff.relaxed, bestByDiff.classic, bestByDiff.pro),
          bestByDiff,
          difficulty: diff,
          theme: p.theme && THEMES.some((t) => t.id === p.theme) ? p.theme : 'pastel-sky',
          muted: Boolean(p.muted),
          sfxVolume: typeof p.sfxVolume === 'number' ? p.sfxVolume : 0.85,
          bgmVolume: typeof p.bgmVolume === 'number' ? p.bgmVolume : 0.4,
        };
      }
    } catch {
      // ignore
    }
    return {
      bestScore: 0,
      bestByDiff: { relaxed: 0, classic: 0, pro: 0 },
      difficulty: 'classic',
      theme: 'pastel-sky',
      muted: false,
      sfxVolume: 0.85,
      bgmVolume: 0.4,
    };
  }

  private persist(): void {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.save));
    } catch {
      // ignore
    }
  }

  private baseHue(): number {
    return THEMES.find((t) => t.id === this.save.theme)?.hueStart ?? 325;
  }

  private startGame(): void {
    const diff = this.getDiff();
    this.view = 'play';
    this.modal = 'none';
    this.score = 0;
    this.perfectStreak = 0;
    this.perfectTextTimer = 0;
    this.towerBounce = 0;
    this.cameraLayer = 0;
    this.revived = false;
    this.speed = diff.baseSpeed;
    this.chunks = [];
    this.waves = [];
    this.confetti = [];
    this.activeW = diff.baseSize;
    this.activeD = diff.baseSize;
    this.stack = [{ x: 0, z: 0, w: diff.baseSize, d: diff.baseSize, hue: this.baseHue(), layer: 0 }];
    this.spawnNextGlider();
    this.render();
    this.startLoop();
  }

  private spawnNextGlider(): void {
    const prev = this.stack[this.stack.length - 1];
    this.activeAxis = this.stack.length % 2 === 1 ? 'x' : 'z';
    this.activeDir = this.stack.length % 4 <= 1 ? 1 : -1;
    const travel = Math.max(125, Math.max(this.activeW, this.activeD) * 1.15);
    if (this.activeAxis === 'x') {
      this.activeX = prev.x - this.activeDir * travel;
      this.activeZ = prev.z;
    } else {
      this.activeX = prev.x;
      this.activeZ = prev.z - this.activeDir * travel;
    }
  }

  private project(x: number, z: number, layer: number): { sx: number; sy: number } {
    const settle = Math.sin(this.towerBounce * Math.PI) * 5;
    const baseY = this.h * 0.67 + this.cameraLayer * SLAB_H + settle;
    return {
      sx: this.w / 2 + (x - z) * ISO_X,
      sy: baseY + (x + z) * ISO_Y - layer * SLAB_H,
    };
  }

  private dropSlab(): void {
    if (this.modal !== 'none') return;
    const diff = this.getDiff();
    const prev = this.stack[this.stack.length - 1];
    const nextLayer = prev.layer + 1;
    const hue = (this.baseHue() + nextLayer * 16) % 360;

    const delta = this.activeAxis === 'x' ? this.activeX - prev.x : this.activeZ - prev.z;
    const prevSpan = this.activeAxis === 'x' ? prev.w : prev.d;

    if (Math.abs(delta) <= diff.perfectTol) {
      // PERFECT ISOMETRIC SNAP!
      this.perfectStreak += 1;
      this.perfectTextTimer = 1;
      let newW = prev.w;
      let newD = prev.d;
      if (this.perfectStreak >= 4) {
        if (this.activeAxis === 'x') newW = Math.min(diff.baseSize, prev.w + 8);
        else newD = Math.min(diff.baseSize, prev.d + 8);
      }
      const placed: IsoSlab = { x: prev.x, z: prev.z, w: newW, d: newD, hue, layer: nextLayer };
      this.stack.push(placed);
      this.activeW = newW;
      this.activeD = newD;

      this.waves.push({ x: placed.x, z: placed.z, w: placed.w, d: placed.d, layer: nextLayer, life: 0, maxLife: 0.55 });
      const pt = this.project(placed.x, placed.z, nextLayer);
      this.spawnPerfectConfetti(pt.sx, pt.sy);
      this.audio.noteStep(Math.min(9, this.perfectStreak));
      this.sdk.vibrate?.('medium');
    } else {
      const overlap = prevSpan - Math.abs(delta);
      if (overlap <= 6) {
        // Missed completely -> tumble whole slab & end run
        this.chunks.push({
          x: this.activeX,
          z: this.activeZ,
          w: this.activeW,
          d: this.activeD,
          yOffset: 0,
          vx: this.activeAxis === 'x' ? Math.sign(delta) * 55 : 0,
          vz: this.activeAxis === 'z' ? Math.sign(delta) * 55 : 0,
          vy: 25,
          rot: 0,
          vRot: Math.sign(delta || 1) * 2.5,
          hue,
          layer: nextLayer,
          alpha: 1,
        });
        this.audio.fail();
        this.sdk.vibrate?.('heavy');
        this.modal = 'gameover';
        this.renderModal();
        void this.sdk.showInterstitial('stack_tower_game_over');
        return;
      }

      this.perfectStreak = 0;
      const cutSpan = Math.abs(delta);
      const dirSign = delta > 0 ? 1 : -1;

      if (this.activeAxis === 'x') {
        const newX = prev.x + delta / 2;
        this.stack.push({ x: newX, z: prev.z, w: overlap, d: prev.d, hue, layer: nextLayer });
        this.activeW = overlap;
        const chunkX = newX + dirSign * (overlap / 2 + cutSpan / 2);
        this.chunks.push({
          x: chunkX,
          z: prev.z,
          w: cutSpan,
          d: prev.d,
          yOffset: 0,
          vx: dirSign * (45 + cutSpan * 0.5),
          vz: 0,
          vy: 10,
          rot: 0,
          vRot: dirSign * 2.4,
          hue,
          layer: nextLayer,
          alpha: 1,
        });
      } else {
        const newZ = prev.z + delta / 2;
        this.stack.push({ x: prev.x, z: newZ, w: prev.w, d: overlap, hue, layer: nextLayer });
        this.activeD = overlap;
        const chunkZ = newZ + dirSign * (overlap / 2 + cutSpan / 2);
        this.chunks.push({
          x: prev.x,
          z: chunkZ,
          w: prev.w,
          d: cutSpan,
          yOffset: 0,
          vx: 0,
          vz: dirSign * (45 + cutSpan * 0.5),
          vy: 10,
          rot: 0,
          vRot: -dirSign * 2.4,
          hue,
          layer: nextLayer,
          alpha: 1,
        });
      }

      this.audio.tone(360 + this.score * 8, 440 + this.score * 8, 0.08, 'triangle', 0.2);
      this.sdk.vibrate?.('light');
    }

    this.towerBounce = 1;
    this.score += 1;
    this.speed = Math.min(diff.maxSpeed, diff.baseSpeed + this.score * diff.speedStep);
    if (this.score > (this.save.bestByDiff[diff.id] ?? 0)) {
      this.save.bestByDiff[diff.id] = this.score;
    }
    if (this.score > this.save.bestScore) {
      this.save.bestScore = this.score;
    }
    this.persist();
    this.sdk.reportScore(this.save.bestScore);

    if (this.scoreEl) this.scoreEl.textContent = String(this.score);
    if (this.bestHudEl) this.bestHudEl.textContent = `Best ${this.save.bestByDiff[diff.id]}`;
    const hint = this.rootEl.querySelector<HTMLElement>('[data-ref="hint"]');
    if (hint && this.score >= 2) hint.style.opacity = '0';

    this.spawnNextGlider();
  }

  private render(): void {
    this.stopLoop();
    this.resizeObs?.disconnect();
    this.resizeObs = null;
    this.rootEl.innerHTML = '';
    this.rootEl.dataset.theme = this.save.theme;

    const diff = this.getDiff();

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
            <svg width="82" height="82" viewBox="0 0 88 88">
              <!-- True 3D Isometric Candy Tower Icon -->
              <polygon points="44,58 76,44 76,56 44,70" fill="#0284c7"/>
              <polygon points="44,58 12,44 12,56 44,70" fill="#38bdf8"/>
              <polygon points="44,30 76,44 44,58 12,44" fill="#bae6fd"/>
              <polygon points="44,44 70,32 70,43 44,55" fill="#be185d"/>
              <polygon points="44,44 18,32 18,43 44,55" fill="#ec4899"/>
              <polygon points="44,20 70,32 44,44 18,32" fill="#fbcfe8"/>
              <polygon points="44,30 64,21 64,31 44,40" fill="#ca8a04"/>
              <polygon points="44,30 24,21 24,31 44,40" fill="#facc15"/>
              <polygon points="44,12 64,21 44,30 24,21" fill="#fef08a"/>
            </svg>
          </div>
          <h1 class="st-title">Stack Tower 3D</h1>
          <p class="st-sub">Tap with precision to stack glossy 3D isometric candy blocks into the stars!</p>
          <div class="st-diff-bar" role="group" aria-label="Difficulty">
            ${DIFFICULTIES.map((d) => `<button class="st-diff-pill ${d.id === this.save.difficulty ? 'is-active' : ''}" data-diff="${d.id}"><strong>${d.label}</strong><span>Best ${this.save.bestByDiff[d.id] ?? 0}</span></button>`).join('')}
          </div>
          <div class="st-diff-note">${diff.desc}</div>
        </div>
        <div class="st-actions">
          <button class="st-play-cta" data-act="play">PLAY ${diff.label.toUpperCase()}</button>
          <div class="st-home-grid">
            <button class="st-sec-btn" data-act="themes">Themes</button>
            <button class="st-sec-btn" data-act="settings">Sound</button>
            <button class="st-sec-btn" data-act="how">How to Play</button>
          </div>
        </div>
      `;
      home.addEventListener('click', (e) => {
        const diffBtn = (e.target as HTMLElement).closest<HTMLElement>('[data-diff]');
        if (diffBtn?.dataset.diff) {
          this.audio.unlock();
          this.audio.click();
          this.save.difficulty = diffBtn.dataset.diff as DifficultyId;
          this.persist();
          this.render();
          return;
        }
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
          <div class="st-hud-pill">
            <span class="st-diff-tag">${diff.label}</span>
            <span data-ref="best">Best ${this.save.bestByDiff[diff.id] ?? 0}</span>
          </div>
          <div style="display:flex;gap:6px;">
            <button class="st-icon-btn" data-act="themes" aria-label="Themes" title="Themes">🎨</button>
            <button class="st-icon-btn" data-act="settings" aria-label="Settings">${SVG_SETTINGS}</button>
          </div>
        </div>
        <div class="st-score-hero" data-ref="score">${this.score}</div>
        <canvas class="st-canvas" data-ref="canvas"></canvas>
        <div class="st-tap-hint" data-ref="hint">Tap anywhere or press Space / A to drop 3D block</div>
      `;
      this.rootEl.appendChild(play);
      this.canvas = play.querySelector<HTMLCanvasElement>('[data-ref="canvas"]');
      this.ctx = this.canvas?.getContext('2d') ?? null;
      this.scoreEl = play.querySelector('[data-ref="score"]');
      this.bestHudEl = play.querySelector('[data-ref="best"]');

      play.addEventListener('click', (e) => {
        const act = (e.target as HTMLElement).closest<HTMLElement>('[data-act]')?.dataset.act;
        if (act === 'home') {
          this.stopLoop();
          this.view = 'home';
          this.render();
        } else if (act === 'themes') {
          this.modal = 'themes';
          this.renderModal();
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
        <p style="margin:0;font-weight:700;font-size:0.9rem;line-height:1.45;">Tap right when the gliding 3D isometric candy block aligns over the tower! Chain <strong>4+ Perfects</strong> in a row to grow your block back wider.</p>
        <button class="st-btn-primary" data-close="1">Got It!</button>
      `;
    } else if (this.modal === 'gameover') {
      const diff = this.getDiff();
      card.innerHTML = `
        <div class="st-modal-head"><h2 class="st-modal-title">Tower Complete!</h2></div>
        <p style="margin:0;font-weight:800;text-align:center;">${diff.label} Height: <strong>${this.score}</strong> • Best: <strong>${this.save.bestByDiff[diff.id] ?? 0}</strong></p>
        ${!this.revived ? `<button class="st-btn-primary" data-act="revive">Restore Full Block &amp; Continue (AD)</button>` : ''}
        <button class="st-btn-sec" data-act="retry">Play Again</button>
        <button class="st-btn-sec" data-act="home">Change Difficulty</button>
      `;
      card.addEventListener('click', (e) => {
        const act = (e.target as HTMLElement).closest<HTMLElement>('[data-act]')?.dataset.act;
        if (act === 'revive') {
          void this.sdk.requestRewarded('stack_tower_revive').then((res) => {
            if (res !== 'dismissed') {
              this.revived = true;
              this.activeW = diff.baseSize;
              this.activeD = diff.baseSize;
              const top = this.stack[this.stack.length - 1];
              top.w = diff.baseSize;
              top.d = diff.baseSize;
              this.spawnNextGlider();
              this.modal = 'none';
              this.renderModal();
            }
          });
        } else if (act === 'retry') this.startGame();
        else if (act === 'home') {
          this.stopLoop();
          this.view = 'home';
          this.modal = 'none';
          this.render();
        }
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
    const colors = ['#fde047', '#f472b6', '#38bdf8', '#4ade80', '#ffffff', '#c084fc'];
    for (let i = 0; i < 20; i++) {
      const a = (Math.PI * 2 * i) / 20 + Math.random() * 0.25;
      const spd = 80 + Math.random() * 155;
      this.confetti.push({
        x: cx,
        y: cy,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 65,
        color: colors[i % colors.length],
        size: 3.5 + Math.random() * 3.5,
        life: 0,
        maxLife: 0.72 + Math.random() * 0.2,
      });
    }
  }

  private update(dt: number): void {
    this.animTime += dt;
    const targetCam = Math.max(0, this.stack.length - 5);
    this.cameraLayer += (targetCam - this.cameraLayer) * Math.min(1, dt * 6.5);

    if (this.modal === 'none') {
      const prev = this.stack[this.stack.length - 1];
      const maxOff = Math.max(135, Math.max(this.activeW, this.activeD) * 1.2);
      if (this.activeAxis === 'x') {
        this.activeX += this.activeDir * this.speed * dt;
        if (this.activeX > prev.x + maxOff) this.activeDir = -1;
        if (this.activeX < prev.x - maxOff) this.activeDir = 1;
      } else {
        this.activeZ += this.activeDir * this.speed * dt;
        if (this.activeZ > prev.z + maxOff) this.activeDir = -1;
        if (this.activeZ < prev.z - maxOff) this.activeDir = 1;
      }
    }

    if (this.perfectTextTimer > 0) this.perfectTextTimer = Math.max(0, this.perfectTextTimer - dt * 1.6);
    if (this.towerBounce > 0) this.towerBounce = Math.max(0, this.towerBounce - dt * 7);

    for (let i = this.chunks.length - 1; i >= 0; i--) {
      const c = this.chunks[i];
      c.vy += 620 * dt;
      c.yOffset += c.vy * dt;
      c.x += c.vx * dt;
      c.z += c.vz * dt;
      c.rot += c.vRot * dt;
      c.alpha = Math.max(0, c.alpha - dt * 0.9);
      if (c.alpha <= 0 || c.yOffset > 450) this.chunks.splice(i, 1);
    }

    for (let i = this.waves.length - 1; i >= 0; i--) {
      this.waves[i].life += dt;
      if (this.waves[i].life >= this.waves[i].maxLife) this.waves.splice(i, 1);
    }

    for (let i = this.confetti.length - 1; i >= 0; i--) {
      const p = this.confetti[i];
      p.life += dt;
      p.vy += 290 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.life >= p.maxLife) this.confetti.splice(i, 1);
    }
  }

  private drawIsoBlock(
    ctx: CanvasRenderingContext2D,
    x: number,
    z: number,
    w: number,
    d: number,
    layer: number,
    hue: number,
    heightPx = SLAB_H,
    extraY = 0,
    rot = 0,
    alpha = 1,
  ): void {
    const hw = w / 2;
    const hd = d / 2;

    // 4 top corners in isometric screen space:
    // N = (-hw, -hd), E = (+hw, -hd), S = (+hw, +hd), W = (-hw, +hd)
    const pN = this.project(x - hw, z - hd, layer);
    const pE = this.project(x + hw, z - hd, layer);
    const pS = this.project(x + hw, z + hd, layer);
    const pW = this.project(x - hw, z + hd, layer);
    const center = this.project(x, z, layer);

    ctx.save();
    ctx.globalAlpha = alpha;
    if (extraY !== 0 || rot !== 0) {
      ctx.translate(center.sx, center.sy + extraY);
      if (rot !== 0) ctx.rotate(rot);
      ctx.translate(-center.sx, -center.sy);
    }

    // 1. Left 3D Face (W -> S -> S+h -> W+h) — sunlit side!
    const leftGrad = ctx.createLinearGradient(pW.sx, pW.sy, pS.sx, pS.sy + heightPx);
    leftGrad.addColorStop(0, `hsl(${hue}, 82%, 58%)`);
    leftGrad.addColorStop(1, `hsl(${hue}, 80%, 44%)`);
    ctx.fillStyle = leftGrad;
    ctx.beginPath();
    ctx.moveTo(pW.sx, pW.sy);
    ctx.lineTo(pS.sx, pS.sy);
    ctx.lineTo(pS.sx, pS.sy + heightPx);
    ctx.lineTo(pW.sx, pW.sy + heightPx);
    ctx.closePath();
    ctx.fill();

    // 2. Right 3D Face (S -> E -> E+h -> S+h) — deeper shaded side!
    const rightGrad = ctx.createLinearGradient(pS.sx, pS.sy, pE.sx, pE.sy + heightPx);
    rightGrad.addColorStop(0, `hsl(${hue}, 82%, 44%)`);
    rightGrad.addColorStop(1, `hsl(${hue}, 84%, 30%)`);
    ctx.fillStyle = rightGrad;
    ctx.beginPath();
    ctx.moveTo(pS.sx, pS.sy);
    ctx.lineTo(pE.sx, pE.sy);
    ctx.lineTo(pE.sx, pE.sy + heightPx);
    ctx.lineTo(pS.sx, pS.sy + heightPx);
    ctx.closePath();
    ctx.fill();

    // 3. Top Glossy Candy Diamond Face (N -> E -> S -> W)
    const topGrad = ctx.createLinearGradient(pN.sx, pN.sy, pS.sx, pS.sy);
    topGrad.addColorStop(0, `hsl(${hue}, 96%, 84%)`);
    topGrad.addColorStop(0.5, `hsl(${hue}, 88%, 70%)`);
    topGrad.addColorStop(1, `hsl(${hue}, 84%, 60%)`);
    ctx.fillStyle = topGrad;
    ctx.beginPath();
    ctx.moveTo(pN.sx, pN.sy);
    ctx.lineTo(pE.sx, pE.sy);
    ctx.lineTo(pS.sx, pS.sy);
    ctx.lineTo(pW.sx, pW.sy);
    ctx.closePath();
    ctx.fill();

    // Specular candy glaze sheen across upper half of top diamond!
    ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.beginPath();
    ctx.moveTo(pN.sx, pN.sy + 1.5);
    ctx.lineTo((pN.sx + pE.sx) * 0.52, (pN.sy + pE.sy) * 0.52);
    ctx.lineTo(center.sx, center.sy - 1);
    ctx.lineTo((pN.sx + pW.sx) * 0.52, (pN.sy + pW.sy) * 0.52);
    ctx.closePath();
    ctx.fill();

    // Crisp glossy highlight edges along top ridge
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.58)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(pW.sx, pW.sy);
    ctx.lineTo(pS.sx, pS.sy);
    ctx.lineTo(pE.sx, pE.sy);
    ctx.stroke();

    // Center vertical corner sheen
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(pS.sx, pS.sy);
    ctx.lineTo(pS.sx, pS.sy + heightPx);
    ctx.stroke();

    ctx.restore();
  }

  private draw(): void {
    if (!this.ctx) return;
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.w, this.h);

    // 1. Dynamic scenic atmospheric shift + parallax clouds (fades smoothly at top edge so zero HUD seam!)
    const alt = Math.min(1, this.cameraLayer / 35);
    const skyHue = (this.baseHue() + this.score * 5) % 360;
    const skyGrad = ctx.createLinearGradient(0, 0, 0, this.h);
    skyGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
    skyGrad.addColorStop(0.24, `hsla(${skyHue}, 75%, ${55 - alt * 30}%, ${0.18 + alt * 0.28})`);
    skyGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, this.w, this.h);

    // Drifting soft 3D clouds
    ctx.save();
    for (let i = 0; i < 4; i++) {
      const cx = ((this.animTime * (8 + i * 3) + i * 120) % (this.w + 140)) - 70;
      const cy = ((i * 95 + this.cameraLayer * 8) % (this.h + 80)) - 30;
      ctx.fillStyle = this.save.theme === 'neon-cyber' ? 'rgba(129, 140, 248, 0.08)' : 'rgba(255, 255, 255, 0.34)';
      ctx.beginPath();
      ctx.arc(cx, cy, 24, 0, Math.PI * 2);
      ctx.arc(cx + 22, cy - 6, 20, 0, Math.PI * 2);
      ctx.arc(cx + 42, cy, 18, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 2. Tall 3D foundation pedestal under layer 0
    const base = this.stack[0];
    if (base) {
      this.drawIsoBlock(ctx, base.x, base.z, base.w, base.d, 0, base.hue, 120);
    }

    // 3. Draw stacked 3D isometric tower slabs (bottom -> top)
    const startIdx = Math.max(1, this.stack.length - 16);
    for (let i = startIdx; i < this.stack.length; i++) {
      const s = this.stack[i];
      this.drawIsoBlock(ctx, s.x, s.z, s.w, s.d, s.layer, s.hue, SLAB_H);
    }

    // 4. Expanding Golden Isometric Perfect Aura Waves
    for (const wv of this.waves) {
      const t = wv.life / wv.maxLife;
      const grow = 1 + t * 0.55;
      const hw = (wv.w / 2) * grow;
      const hd = (wv.d / 2) * grow;
      const pN = this.project(wv.x - hw, wv.z - hd, wv.layer);
      const pE = this.project(wv.x + hw, wv.z - hd, wv.layer);
      const pS = this.project(wv.x + hw, wv.z + hd, wv.layer);
      const pW = this.project(wv.x - hw, wv.z + hd, wv.layer);
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - t);
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = Math.max(1.5, 5.5 * (1 - t));
      ctx.shadowColor = '#facc15';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.moveTo(pN.sx, pN.sy);
      ctx.lineTo(pE.sx, pE.sy);
      ctx.lineTo(pS.sx, pS.sy);
      ctx.lineTo(pW.sx, pW.sy);
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    }

    // 5. Tumbling 3D Isometric Sliced Chunks
    for (const c of this.chunks) {
      this.drawIsoBlock(ctx, c.x, c.z, c.w, c.d, c.layer, c.hue, SLAB_H, c.yOffset, c.rot, c.alpha);
    }

    // 6. Active Gliding 3D Isometric Block
    if (this.modal === 'none') {
      const nextLayer = this.stack.length;
      const hue = (this.baseHue() + nextLayer * 16) % 360;
      this.drawIsoBlock(ctx, this.activeX, this.activeZ, this.activeW, this.activeD, nextLayer, hue, SLAB_H);
    }

    // 7. Celebratory PERFECT Callout & Star Confetti!
    if (this.perfectTextTimer > 0) {
      const top = this.stack[this.stack.length - 1];
      const pt = this.project(top.x, top.z, top.layer + 1.4);
      ctx.save();
      ctx.globalAlpha = Math.min(1, this.perfectTextTimer * 1.4);
      const popScale = 1 + Math.sin(this.perfectTextTimer * Math.PI) * 0.14;
      ctx.translate(pt.sx, pt.sy - (1 - this.perfectTextTimer) * 28);
      ctx.scale(popScale, popScale);
      ctx.font = '800 22px Fredoka, Nunito, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 5.5;
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.strokeText(`PERFECT ×${this.perfectStreak}!`, 0, 0);
      ctx.fillStyle = '#fde047';
      ctx.fillText(`PERFECT ×${this.perfectStreak}!`, 0, 0);
      ctx.restore();
    }

    for (const p of this.confetti) {
      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.life * 8);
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
