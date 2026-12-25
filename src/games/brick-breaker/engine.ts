import type { GameSdk } from '../../sdk/gameSdk';
import { publicAssetUrl } from '../../sdk/threeUtils';
import { BrickBreakerAudio } from './audio';
import './brick-breaker.css';

type ThemeId = 'neon-arcade' | 'candy-blocks' | 'ocean-glow';
type DifficultyId = 'chill' | 'arcade' | 'extreme';
type ViewMode = 'home' | 'play';
type ModalMode = 'none' | 'themes' | 'settings' | 'how' | 'gameover';

interface DiffSpec {
  id: DifficultyId;
  label: string;
  desc: string;
  startBalls: number;
  hpMult: number;
  ballSpeed: number;
  extraOrbChance: number;
}

const DIFFICULTIES: readonly DiffSpec[] = [
  { id: 'chill', label: 'Chill', desc: '7 starting balls • Softer crystals', startBalls: 7, hpMult: 0.75, ballSpeed: 580, extraOrbChance: 0.42 },
  { id: 'arcade', label: 'Arcade', desc: '5 starting balls • Classic waves', startBalls: 5, hpMult: 1, ballSpeed: 635, extraOrbChance: 0.16 },
  { id: 'extreme', label: 'Extreme', desc: 'Fast plasma • Armored boss waves', startBalls: 4, hpMult: 1.35, ballSpeed: 720, extraOrbChance: 0.22 },
];

// 12 rotating sculpted 7-column wave architectures so waves never look bland or random!
const WAVE_PATTERNS: readonly number[][] = [
  [1, 1, 0, 2, 0, 1, 1], // Twin Wings
  [0, 1, 1, 2, 1, 1, 0], // Crystal Pyramid
  [1, 0, 1, 1, 1, 0, 1], // Royal Arch
  [2, 1, 0, 1, 0, 1, 2], // Fortress Towers
  [1, 0, 1, 0, 1, 0, 1], // Candy Checker
  [0, 2, 1, 0, 1, 2, 0], // Twin Pillars
  [1, 1, 1, 0, 1, 1, 1], // Bridge Gate
  [0, 1, 2, 2, 2, 1, 0], // Diamond Core
  [2, 0, 1, 2, 1, 0, 2], // Crown Wave
  [1, 2, 0, 1, 0, 2, 1], // Chevron Strike
  [1, 1, 2, 1, 2, 1, 1], // Heavy Wall
  [0, 2, 0, 3, 0, 2, 0], // Boss Gem Core
];

const COLS = 7;
const MAX_ROWS = 8;
const STORAGE_KEY = 'pocketgames.brick-breaker.v1';

const THEMES: { id: ThemeId; name: string; palette: string; swatches: string[] }[] = [
  { id: 'neon-arcade', name: 'Neon Arcade', palette: 'neon', swatches: ['#261b54', '#38bdf8', '#f43f5e'] },
  { id: 'candy-blocks', name: 'Candy Blocks', palette: 'pastel', swatches: ['#ffe4f3', '#ec4899', '#f59e0b'] },
  { id: 'ocean-glow', name: 'Ocean Glow', palette: 'ocean', swatches: ['#0c4a6e', '#2dd4bf', '#38bdf8'] },
];

interface BrickPalette {
  top: string;
  faceTop: string;
  faceBot: string;
  side: string;
  base: string;
  glow: string;
}

// Deeply saturated jewel tones (no pastel wash-out) with bright rim highlights
const BRICK_PALETTES: BrickPalette[] = [
  // Cyan Crystal
  { top: '#67e8f9', faceTop: '#06b6d4', faceBot: '#0369a1', side: '#075985', base: '#082f49', glow: '#22d3ee' },
  // Emerald Gem
  { top: '#6ee7b7', faceTop: '#10b981', faceBot: '#047857', side: '#065f46', base: '#022c22', glow: '#34d399' },
  // Golden Amber
  { top: '#fde047', faceTop: '#f59e0b', faceBot: '#b45309', side: '#92400e', base: '#451a03', glow: '#fbbf24' },
  // Blaze Coral
  { top: '#fdba74', faceTop: '#f97316', faceBot: '#c2410c', side: '#9a3412', base: '#431407', glow: '#fb923c' },
  // Ruby Rose
  { top: '#fda4af', faceTop: '#f43f5e', faceBot: '#be123c', side: '#9f1239', base: '#4c0519', glow: '#fb7185' },
  // Amethyst Prism
  { top: '#d8b4fe', faceTop: '#a855f7', faceBot: '#6d28d9', side: '#5b21b6', base: '#2e1065', glow: '#c084fc' },
];

function getBrickPalette(hp: number): BrickPalette {
  if (hp <= 1) return BRICK_PALETTES[0];
  if (hp === 2) return BRICK_PALETTES[1];
  if (hp <= 4) return BRICK_PALETTES[2];
  if (hp <= 7) return BRICK_PALETTES[3];
  if (hp <= 12) return BRICK_PALETTES[4];
  if (hp <= 19) return BRICK_PALETTES[5];
  return BRICK_PALETTES[(Math.floor(hp / 5) + 2) % BRICK_PALETTES.length];
}

interface Brick {
  r: number;
  c: number;
  hp: number;
  maxHp: number;
  hitFlash?: number;
  spawnPop?: number;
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

interface Shard {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vRot: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
}

interface HitRing {
  x: number;
  y: number;
  maxR: number;
  color: string;
  life: number;
  maxLife: number;
}

interface SaveData {
  bestWave: number;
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

export class BrickBreakerEngine {
  private container: HTMLElement;
  private sdk: GameSdk;
  private rootEl: HTMLDivElement;
  private audio: BrickBreakerAudio;
  private save: SaveData;
  private runStartBest = 0;
  private shake = 0;
  private combo = 0;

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
  private turretKick = 0;
  private waveSlide = 0;
  private bricks: Brick[] = [];
  private orbs: BonusOrb[] = [];
  private balls: Ball[] = [];
  private shards: Shard[] = [];
  private rings: HitRing[] = [];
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
    this.audio = new BrickBreakerAudio(this.save.muted, this.save.sfxVolume, this.save.bgmVolume, this.save.theme);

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

  private getDiff(): DiffSpec {
    return DIFFICULTIES.find((d) => d.id === this.save.difficulty) ?? DIFFICULTIES[1];
  }

  private loadSave(): SaveData {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const p = JSON.parse(raw) as Partial<SaveData>;
        const best = typeof p.bestWave === 'number' ? p.bestWave : 0;
        const diff: DifficultyId =
          p.difficulty === 'chill' || p.difficulty === 'arcade' || p.difficulty === 'extreme'
            ? p.difficulty
            : 'arcade';
        const bestByDiff: Record<DifficultyId, number> = {
          chill: p.bestByDiff?.chill ?? 0,
          arcade: p.bestByDiff?.arcade ?? best,
          extreme: p.bestByDiff?.extreme ?? 0,
        };
        return {
          bestWave: Math.max(best, bestByDiff.chill, bestByDiff.arcade, bestByDiff.extreme),
          bestByDiff,
          difficulty: diff,
          theme: p.theme && THEMES.some((t) => t.id === p.theme) ? p.theme : 'neon-arcade',
          muted: Boolean(p.muted),
          sfxVolume: typeof p.sfxVolume === 'number' ? p.sfxVolume : 0.85,
          bgmVolume: typeof p.bgmVolume === 'number' ? p.bgmVolume : 0.4,
        };
      }
    } catch {
      // ignore
    }
    return {
      bestWave: 0,
      bestByDiff: { chill: 0, arcade: 0, extreme: 0 },
      difficulty: 'arcade',
      theme: 'neon-arcade',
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

  private startGame(): void {
    const diff = this.getDiff();
    this.view = 'play';
    this.modal = 'none';
    this.wave = 1;
    this.ballCount = diff.startBalls;
    this.pendingExtraBalls = 0;
    this.firing = false;
    this.toSpawn = 0;
    this.turretKick = 0;
    this.waveSlide = 0;
    this.bricks = [];
    this.orbs = [];
    this.balls = [];
    this.shards = [];
    this.rings = [];
    this.popups = [];
    this.freeClear = diff.id === 'chill' ? 2 : 1;
    this.runStartBest = this.save.bestByDiff[diff.id] ?? 0;
    this.shake = 0;
    this.combo = 0;
    this.aimAngle = -Math.PI / 2;
    this.spawnWaveRow(false);
    this.render();
    this.launchX = this.w / 2;
    this.startLoop();
  }

  private spawnWaveRow(animateSlide = true): void {
    const diff = this.getDiff();
    for (const b of this.bricks) b.r += 1;
    for (const o of this.orbs) o.r += 1;
    this.orbs = this.orbs.filter((o) => o.r < this.maxRows);
    if (animateSlide) this.waveSlide = 1;

    const baseHp = Math.max(1, Math.round((this.wave + Math.floor(this.wave * 0.55)) * diff.hpMult));
    const pat = WAVE_PATTERNS[(this.wave - 1) % WAVE_PATTERNS.length];
    const isBossWave = this.wave % 5 === 0;

    const openCols = pat.map((v, idx) => (v === 0 ? idx : -1)).filter((i) => i >= 0);
    const orbCol =
      openCols.length > 0
        ? openCols[(this.wave * 3) % openCols.length]
        : (this.wave * 2) % COLS;
    const secondOrbCol =
      Math.random() < diff.extraOrbChance && openCols.length > 1
        ? openCols[(this.wave * 3 + 1) % openCols.length]
        : -1;

    for (let c = 0; c < COLS; c++) {
      if (c === orbCol || c === secondOrbCol) {
        this.orbs.push({ r: 0, c });
      } else if (pat[c] > 0) {
        const mult = pat[c] === 3 ? 2.4 : pat[c] === 2 ? 1.65 : 1;
        const bossBoost = isBossWave && c === 3 ? 1.5 : 1;
        const bHp = Math.max(1, Math.round(baseHp * mult * bossBoost));
        this.bricks.push({ r: 0, c, hp: bHp, maxHp: bHp, spawnPop: 1 });
      }
    }

    if (this.wave > (this.save.bestByDiff[diff.id] ?? 0)) {
      this.save.bestByDiff[diff.id] = this.wave;
    }
    if (this.wave > this.save.bestWave) {
      this.save.bestWave = this.wave;
    }
    this.persist();
    this.sdk.reportScore(this.save.bestWave);

    if (this.bricks.some((b) => b.r >= this.maxRows)) {
      this.audio.gameOver();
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
    this.combo = 0;
    this.audio.launch();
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
    this.audio.waveAdvance();
    this.spawnWaveRow(true);
    const bestEl = this.rootEl.querySelector('[data-ref="best"]');
    if (bestEl) bestEl.textContent = String(this.save.bestByDiff[this.getDiff().id] ?? this.wave);
  }

  private syncRecallBtn(): void {
    const btn = this.rootEl.querySelector<HTMLButtonElement>('[data-ref="recall"]');
    if (btn) {
      btn.disabled = !this.firing;
      btn.style.opacity = this.firing ? '1' : '0.45';
    }
  }

  private spawnBrickShatter(cx: number, cy: number, pal: BrickPalette, count: number): void {
    this.rings.push({ x: cx, y: cy, maxR: this.cellW * 1.05, color: pal.glow, life: 0, maxLife: 0.38 });
    this.rings.push({ x: cx, y: cy, maxR: this.cellW * 0.6, color: '#ffffff', life: 0, maxLife: 0.24 });
    this.shake = Math.min(9, this.shake + (count >= 14 ? 3.4 : 2));
    for (let k = 0; k < count; k++) {
      const a = (Math.PI * 2 * k) / count + (Math.random() - 0.5) * 0.45;
      const spd = 85 + Math.random() * 185;
      this.shards.push({
        x: cx + (Math.random() - 0.5) * 12,
        y: cy + (Math.random() - 0.5) * 8,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 45,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 14,
        size: 4 + Math.random() * 4.5,
        color: k % 3 === 0 ? pal.top : k % 2 === 0 ? pal.faceTop : pal.glow,
        life: 0,
        maxLife: 0.48 + Math.random() * 0.16,
      });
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
    for (const br of this.bricks) {
      if (br.r === maxR) {
        this.spawnBrickShatter(
          (br.c + 0.5) * this.cellW,
          (br.r + 0.5) * this.cellH + 12,
          getBrickPalette(br.hp),
          12,
        );
      }
    }
    this.bricks = this.bricks.filter((b) => b.r < maxR);
    this.shake = 10;
    this.audio.rowClear();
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
      const best = this.save.bestByDiff[this.getDiff().id] ?? 0;
      const bestAll = this.save.bestWave;
      const pct = Math.min(100, Math.round((bestAll / 50) * 100));
      const heroSrc = publicAssetUrl('models/brick-breaker/hero.png');
      home.innerHTML = `
        <div class="br-top">
          <button class="br-hub-btn" data-act="hub">${SVG_BACK}<span>PocketGames</span></button>
          <div class="br-record-chip">🏆 Best Wave <strong>${bestAll}</strong></div>
          <button class="br-icon-btn" data-act="settings" aria-label="Settings">${SVG_SETTINGS}</button>
        </div>
        <div class="br-hero">
          <div class="br-hero-stage">
            <div class="br-hero-glow"></div>
            <img class="br-hero-img" src="${heroSrc}" alt="Brick Breaker 3D" draggable="false" />
            <span class="br-edition-badge">3D EDITION</span>
          </div>
          <h1 class="br-title">Brick Breaker</h1>
          <p class="br-sub">Fire streams of glowing plasma orbs to shatter crystal waves!</p>
          <div class="br-home-progress">
            <div class="br-home-progress-top"><span>⚡ ${this.getDiff().label} best: Wave <strong>${best}</strong></span><span>${pct}% to Wave 50</span></div>
            <div class="br-progress-track"><div class="br-progress-fill" style="width:${pct}%"></div></div>
          </div>
          <div class="br-diff-bar" role="group" aria-label="Difficulty">
            ${DIFFICULTIES.map((d) => `<button class="br-diff-pill is-${d.id} ${d.id === this.save.difficulty ? 'is-active' : ''}" data-diff="${d.id}"><strong>${d.label}</strong><span>Wave ${this.save.bestByDiff[d.id] ?? 0}</span></button>`).join('')}
          </div>
          <div class="br-diff-desc">${this.getDiff().desc}</div>
        </div>
        <div class="br-actions">
          <button class="br-play-cta" data-act="play"><span>▶</span><span>PLAY ${this.getDiff().label.toUpperCase()}</span></button>
          <div class="br-home-grid">
            <button class="br-sec-btn is-themes" data-act="themes"><span class="br-sec-ic">🎨</span><span>Themes</span></button>
            <button class="br-sec-btn is-sound" data-act="settings"><span class="br-sec-ic">🔊</span><span>Sound</span></button>
            <button class="br-sec-btn is-how" data-act="how"><span class="br-sec-ic">❓</span><span>How to Play</span></button>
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
      play.className = 'br-play';
      play.innerHTML = `
        <div class="br-top">
          <button class="br-icon-btn" data-act="home" aria-label="Home">${SVG_HOME}</button>
          <div class="br-hud-mid">
            <div class="br-stat is-wave"><span class="br-stat-lbl">Wave</span><span class="br-stat-val" data-ref="wave">${this.wave}</span></div>
            <div class="br-stat is-balls"><span class="br-stat-lbl">Balls</span><span class="br-stat-val" data-ref="balls">×${this.ballCount}</span></div>
            <div class="br-stat is-best"><span class="br-stat-lbl">Best</span><span class="br-stat-val" data-ref="best">${this.save.bestByDiff[this.getDiff().id] ?? 0}</span></div>
          </div>
          <div style="display:flex;gap:6px;">
            <button class="br-icon-btn" data-act="themes" aria-label="Themes" title="Themes">🎨</button>
            <button class="br-icon-btn" data-act="settings" aria-label="Settings">${SVG_SETTINGS}</button>
          </div>
        </div>
        <div class="br-stage"><canvas class="br-canvas" data-ref="canvas"></canvas></div>
        <div class="br-dock">
          <button class="br-dock-btn is-recall" data-act="recall" data-ref="recall" disabled style="opacity:0.45;"><span>⚡</span><span>Fast Return</span></button>
          <button class="br-dock-btn is-clear" data-act="clear" data-ref="clr"><span>💥</span><span>Clear Row</span><span class="br-badge ${this.freeClear > 0 ? 'is-free' : 'is-ad'}">${this.freeClear > 0 ? 'FREE' : 'AD'}</span></button>
          <button class="br-dock-btn is-restart" data-act="restart"><span>↻</span><span>Restart</span></button>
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
        } else if (act === 'themes') {
          this.modal = 'themes';
          this.renderModal();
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
        this.audio.setTheme(tid);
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
        <p style="margin:0;font-weight:700;font-size:0.9rem;line-height:1.45;">Drag to aim the plasma turret and release to fire a stream of chrome energy balls! Bounce balls behind crystal bricks for huge combos and collect glowing <strong>+1</strong> orbs!</p>
        <button class="br-btn-primary" data-close="1">Got It!</button>
      `;
    } else if (this.modal === 'gameover') {
      const diffId = this.getDiff().id;
      const bestNow = this.save.bestByDiff[diffId] ?? this.wave;
      const isRecord = this.wave > this.runStartBest && this.wave > 1;
      const rank =
        this.wave >= 35 ? 'MYTHIC' : this.wave >= 20 ? 'LEGEND' : this.wave >= 10 ? 'CRUSHER' : this.wave >= 5 ? 'BREAKER' : 'ROOKIE';
      const pct = Math.min(100, Math.round((this.wave / 50) * 100));
      card.classList.add('br-modal-end');
      card.innerHTML = `
        <div class="br-end-header">
          <div class="br-end-badge">${isRecord ? '🏆 NEW RECORD!' : `🎖️ ${rank}`}</div>
          <h2 class="br-end-title">Wave ${this.wave} Reached!</h2>
          <div class="br-end-sub">${isRecord ? 'You smashed your personal best' : `Rank: ${rank} • ${this.getDiff().label}`}</div>
        </div>
        <div class="br-end-body">
          <div class="br-stat-row">
            <div class="br-stat-tile is-wave"><span>Wave</span><strong>${this.wave}</strong></div>
            <div class="br-stat-tile is-best"><span>Best</span><strong>${bestNow}</strong></div>
            <div class="br-stat-tile is-balls"><span>Balls</span><strong>×${this.ballCount}</strong></div>
          </div>
          <div class="br-progress-track"><div class="br-progress-fill" style="width:${pct}%"></div></div>
          <div class="br-end-actions">
            <button class="br-btn-primary" data-act="revive">💥 Clear Bottom 2 Rows (AD)</button>
            <div class="br-end-subrow">
              <button class="br-btn-sec is-retry" data-act="retry">↺ Play Again</button>
              <button class="br-btn-sec" data-act="home">🏠 Home</button>
            </div>
          </div>
        </div>
      `;
      card.addEventListener('click', (e) => {
        const act = (e.target as HTMLElement).closest<HTMLElement>('[data-act]')?.dataset.act;
        if (act === 'revive') {
          void this.sdk.requestRewarded('brick_breaker_revive').then((res) => {
            if (res !== 'dismissed') {
              this.bricks = this.bricks.filter((b) => b.r < this.maxRows - 2);
              this.shake = 10;
              this.audio.revive();
              this.modal = 'none';
              this.renderModal();
            }
          });
        } else if (act === 'retry') {
          this.audio.click();
          this.startGame();
        } else if (act === 'home') {
          this.audio.click();
          this.modal = 'none';
          this.stopLoop();
          this.view = 'home';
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
    if (!this.canvas || !this.canvas.parentElement) return;
    const rect = this.canvas.parentElement.getBoundingClientRect();
    this.w = Math.max(240, Math.floor(rect.width));
    this.h = Math.max(300, Math.floor(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.floor(this.w * dpr);
    this.canvas.height = Math.floor(this.h * dpr);
    this.ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.cellW = this.w / COLS;
    this.cellH = Math.max(28, Math.min(Math.round(this.cellW * 0.72), (this.h - 62) / (MAX_ROWS + 1)));
    this.maxRows = Math.max(MAX_ROWS, Math.min(13, Math.floor((this.h - 66) / this.cellH)));
    this.launchX = Math.max(22, Math.min(this.w - 22, this.launchX));
  }

  private updateAim(e: PointerEvent): void {
    if (!this.canvas) return;
    const rect = this.canvas.getBoundingClientRect();
    const dx = e.clientX - rect.left - this.launchX;
    const dy = e.clientY - rect.top - (this.h - 22);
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
    if (this.turretKick > 0) this.turretKick = Math.max(0, this.turretKick - dt * 10);
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 28);
    if (this.waveSlide > 0) this.waveSlide = Math.max(0, this.waveSlide - dt * 4.8);

    for (const br of this.bricks) {
      if (br.hitFlash && br.hitFlash > 0) {
        br.hitFlash = Math.max(0, br.hitFlash - dt * 7.5);
      }
      if (br.spawnPop && br.spawnPop > 0) {
        br.spawnPop = Math.max(0, br.spawnPop - dt * 5);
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
          this.spawnTimer = 0.062;
          this.toSpawn -= 1;
          this.turretKick = 1;
          if (this.toSpawn % 3 === 0) this.audio.launch();
          const spd = this.getDiff().ballSpeed;
          this.balls.push({
            x: this.launchX + Math.cos(this.aimAngle) * 14,
            y: this.h - 22 + Math.sin(this.aimAngle) * 14,
            vx: Math.cos(this.aimAngle) * spd,
            vy: Math.sin(this.aimAngle) * spd,
            trail: [],
          });
        }
      }

      const r = 6.5;
      const substeps = 2;
      const sdt = dt / substeps;
      for (let s = 0; s < substeps; s++) {
        for (let i = this.balls.length - 1; i >= 0; i--) {
          const b = this.balls[i];
          if (s === 0) {
            b.trail.push({ x: b.x, y: b.y });
            if (b.trail.length > 9) b.trail.shift();
          }
          b.x += b.vx * sdt;
          b.y += b.vy * sdt;

          if (b.x < r) {
            b.x = r;
            b.vx = Math.abs(b.vx);
          }
          if (b.x > this.w - r) {
            b.x = this.w - r;
            b.vx = -Math.abs(b.vx);
          }
          if (b.y < r) {
            b.y = r;
            b.vy = Math.abs(b.vy);
          }

          // Collect +1 orbs
          for (let oi = this.orbs.length - 1; oi >= 0; oi--) {
            const o = this.orbs[oi];
            const ox = (o.c + 0.5) * this.cellW;
            const oy = (o.r + 0.5) * this.cellH + 12;
            if (Math.hypot(b.x - ox, b.y - oy) < 17) {
              this.orbs.splice(oi, 1);
              this.pendingExtraBalls += 1;
              this.rings.push({ x: ox, y: oy, maxR: 26, color: '#4ade80', life: 0, maxLife: 0.32 });
              this.popups.push({ x: ox, y: oy, text: '+1 BALL', color: '#4ade80', life: 0.85 });
              this.audio.orb();
            }
          }

          // Brick collisions
          for (let bi = this.bricks.length - 1; bi >= 0; bi--) {
            const br = this.bricks[bi];
            const bx = br.c * this.cellW + 3.5;
            const by = br.r * this.cellH + 12;
            const bw = this.cellW - 7;
            const bh = this.cellH - 6;
            const cx = Math.max(bx, Math.min(bx + bw, b.x));
            const cy = Math.max(by, Math.min(by + bh, b.y));
            const dx = b.x - cx;
            const dy = b.y - cy;
            if (dx * dx + dy * dy <= r * r) {
              if (Math.abs(dx) > Math.abs(dy)) b.vx = -b.vx;
              else b.vy = -b.vy;
              const pal = getBrickPalette(br.hp);
              br.hp -= 1;
              br.hitFlash = 1;
              this.hitPitch = (this.hitPitch + 1) % 10;
              this.combo += 1;
              if (br.hp > 0) this.audio.ricochet(this.hitPitch);
              if (this.combo > 0 && this.combo % 10 === 0) {
                this.popups.push({
                  x: this.w / 2,
                  y: this.h * 0.55,
                  text: `COMBO ×${this.combo}!`,
                  color: '#fde047',
                  life: 1.0,
                });
              }
              // Hit spark chip
              this.shards.push({
                x: cx,
                y: cy,
                vx: (Math.random() - 0.5) * 120,
                vy: -40 - Math.random() * 70,
                rot: Math.random() * 6,
                vRot: 10,
                size: 3.2,
                color: '#ffffff',
                life: 0,
                maxLife: 0.24,
              });
              if (br.hp <= 0) {
                this.audio.shatter(br.maxHp >= 5);
                this.spawnBrickShatter(bx + bw / 2, by + bh / 2, pal, br.maxHp >= 5 ? 18 : 14);
                this.bricks.splice(bi, 1);
                this.sdk.vibrate?.('light');
              }
              break;
            }
          }

          if (b.y > this.h - 12) {
            if (this.nextLaunchX === null) {
              this.nextLaunchX = Math.max(22, Math.min(this.w - 22, b.x));
            }
            this.balls.splice(i, 1);
          }
        }
      }

      if (this.toSpawn === 0 && this.balls.length === 0) {
        this.finishTurn();
      }
    }

    for (let i = this.shards.length - 1; i >= 0; i--) {
      const sh = this.shards[i];
      sh.life += dt;
      sh.vy += 420 * dt;
      sh.x += sh.vx * dt;
      sh.y += sh.vy * dt;
      sh.rot += sh.vRot * dt;
      if (sh.life >= sh.maxLife) this.shards.splice(i, 1);
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      this.rings[i].life += dt;
      if (this.rings[i].life >= this.rings[i].maxLife) this.rings.splice(i, 1);
    }

    for (let i = this.popups.length - 1; i >= 0; i--) {
      const p = this.popups[i];
      p.life -= dt;
      p.y -= 38 * dt;
      if (p.life <= 0) this.popups.splice(i, 1);
    }
  }

  private draw3DCrystalBrick(ctx: CanvasRenderingContext2D, br: Brick, slideOffsetPx: number): void {
    const pal = getBrickPalette(br.hp);
    const flash = br.hitFlash ?? 0;
    const pop = br.spawnPop ?? 0;
    const jolt = flash > 0 ? Math.sin(flash * Math.PI * 3) * 2.4 : 0;
    const scale = (1 + Math.sin(flash * Math.PI) * 0.08) * (1 - pop * 0.32);

    const rawX = br.c * this.cellW + 3.5 + jolt;
    const rawY = br.r * this.cellH + 11 - (br.r > 0 ? slideOffsetPx : slideOffsetPx * 0.6);
    const bw = this.cellW - 7;
    const bh = this.cellH - 6.5;

    ctx.save();
    ctx.translate(rawX + bw / 2, rawY + bh / 2);
    ctx.scale(scale, scale);
    const x = -bw / 2;
    const y = -bh / 2;
    const rad = 7;

    // 1. Colored neon glow + ambient drop shadow
    ctx.save();
    ctx.shadowColor = pal.glow;
    ctx.shadowBlur = 12;
    ctx.fillStyle = 'rgba(2, 6, 23, 0.5)';
    ctx.beginPath();
    ctx.roundRect(x + 1, y + 5.5, bw, bh, rad);
    ctx.fill();
    ctx.restore();

    // 2. Thick 3D Extruded Lower Base
    ctx.fillStyle = pal.base;
    ctx.beginPath();
    ctx.roundRect(x, y + 3.8, bw, bh, rad);
    ctx.fill();

    // 3. Outer Beveled Gem Body
    const outerGrad = ctx.createLinearGradient(x, y, x, y + bh);
    outerGrad.addColorStop(0, pal.top);
    outerGrad.addColorStop(0.2, pal.faceTop);
    outerGrad.addColorStop(0.85, pal.faceBot);
    outerGrad.addColorStop(1, pal.side);
    ctx.fillStyle = outerGrad;
    ctx.beginPath();
    ctx.roundRect(x, y, bw, bh, rad);
    ctx.fill();

    // 4. Faceted Top & Bottom Prism Bevel Planes
    const bev = 4.2;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
    ctx.beginPath();
    ctx.moveTo(x + 3, y + 1);
    ctx.lineTo(x + bw - 3, y + 1);
    ctx.lineTo(x + bw - bev - 1, y + bev);
    ctx.lineTo(x + bev + 1, y + bev);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
    ctx.beginPath();
    ctx.moveTo(x + 3, y + bh - 1);
    ctx.lineTo(x + bw - 3, y + bh - 1);
    ctx.lineTo(x + bw - bev - 1, y + bh - bev);
    ctx.lineTo(x + bev + 1, y + bh - bev);
    ctx.closePath();
    ctx.fill();

    // 5. Recessed Inner Crystal Plate
    const innerGrad = ctx.createLinearGradient(x, y + bev, x + bw, y + bh - bev);
    innerGrad.addColorStop(0, pal.faceTop);
    innerGrad.addColorStop(1, pal.faceBot);
    ctx.fillStyle = innerGrad;
    ctx.beginPath();
    ctx.roundRect(x + bev, y + bev, bw - bev * 2, bh - bev * 2, 4);
    ctx.fill();

    // Diagonal glass sheen slash across crystal face
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x + bev, y + bev, bw - bev * 2, bh - bev * 2, 4);
    ctx.clip();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.beginPath();
    ctx.moveTo(x + 2, y + bh);
    ctx.lineTo(x + bw * 0.46, y);
    ctx.lineTo(x + bw * 0.66, y);
    ctx.lineTo(x + bw * 0.22, y + bh);
    ctx.closePath();
    ctx.fill();

    // Progressive crystalline fracture cracks when damaged (< 50% HP)
    if (br.maxHp >= 3 && br.hp <= br.maxHp * 0.5) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.62)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(x + bev + 2, y + bev + 3);
      ctx.lineTo(x + bw * 0.36, y + bh * 0.48);
      ctx.lineTo(x + bw * 0.28, y + bh - bev - 2);
      ctx.moveTo(x + bw - bev - 2, y + bh - bev - 3);
      ctx.lineTo(x + bw * 0.68, y + bh * 0.54);
      ctx.stroke();
    }
    ctx.restore();

    // Low-HP pulsing neon rim
    if (br.hp <= 2) {
      const pulse = 0.55 + 0.45 * Math.sin(this.animTime * 9);
      ctx.strokeStyle = `rgba(255, 255, 255, ${0.5 + pulse * 0.45})`;
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.roundRect(x + 0.8, y + 0.8, bw - 1.6, bh - 1.6, rad - 0.5);
      ctx.stroke();
    }

    // White impact flash overlay
    if (flash > 0) {
      ctx.globalAlpha = flash * 0.72;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(x, y, bw, bh, rad);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    // High-contrast HP counter pill & crisp typography
    ctx.fillStyle = 'rgba(15, 23, 42, 0.34)';
    ctx.beginPath();
    ctx.roundRect(-12, -7.5, 24, 15, 6);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 13px Fredoka, Nunito, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(br.hp), 0, 0.5);

    ctx.restore();
  }

  private draw3DPlasmaBall(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
    ctx.save();
    // Outer soft plasma halo
    const aura = ctx.createRadialGradient(x, y, r * 0.3, x, y, r * 1.9);
    aura.addColorStop(0, 'rgba(125, 211, 252, 0.65)');
    aura.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(x, y, r * 1.9, 0, Math.PI * 2);
    ctx.fill();

    // 3D Chrome/Energy Spherical Body
    const sphere = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
    sphere.addColorStop(0, '#ffffff');
    sphere.addColorStop(0.45, '#bae6fd');
    sphere.addColorStop(0.82, '#0ea5e9');
    sphere.addColorStop(1, '#0369a1');
    ctx.fillStyle = sphere;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    // Specular pearl glint
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x - r * 0.3, y - r * 0.32, r * 0.26, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private draw(): void {
    if (!this.ctx) return;
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.w, this.h);
    ctx.save();
    if (this.shake > 0.2) {
      ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    }
    this.drawArena(ctx);

    const slideEase = this.waveSlide * this.waveSlide * this.cellH;

    // 1. 3D Faceted Crystal Bricks
    for (const br of this.bricks) {
      this.draw3DCrystalBrick(ctx, br, slideEase);
    }

    // 2. 3D Pulsing +1 Extra-Ball Energy Orbs
    const orbPulse = 0.5 + 0.5 * Math.sin(this.animTime * 6.5);
    for (const o of this.orbs) {
      const ox = (o.c + 0.5) * this.cellW;
      const oy = (o.r + 0.5) * this.cellH + 12 - (o.r > 0 ? slideEase : slideEase * 0.6);
      ctx.save();
      ctx.strokeStyle = `rgba(74, 222, 128, ${0.4 + orbPulse * 0.5})`;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(ox, oy, 13 + orbPulse * 2.8, 0, Math.PI * 2);
      ctx.stroke();

      const orbGrad = ctx.createRadialGradient(ox - 3.5, oy - 3.5, 1.5, ox, oy, 11);
      orbGrad.addColorStop(0, '#dcfce7');
      orbGrad.addColorStop(0.45, '#22c55e');
      orbGrad.addColorStop(1, '#15803d');
      ctx.fillStyle = orbGrad;
      ctx.beginPath();
      ctx.arc(ox, oy, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = '900 10.5px Nunito, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('+1', ox, oy + 0.5);
      ctx.restore();
    }

    // 3. Danger line near bottom
    ctx.save();
    ctx.setLineDash([6, 6]);
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.45)';
    ctx.lineWidth = 1.6;
    const dangerY = this.maxRows * this.cellH + 10;
    ctx.beginPath();
    ctx.moveTo(6, dangerY);
    ctx.lineTo(this.w - 6, dangerY);
    ctx.stroke();
    ctx.restore();

    // 4. Laser-Sight Aim Guide with Wall Reflection & Impact Reticle!
    const turretY = this.h - 22;
    const isLightCandy = this.save.theme === 'candy-blocks';
    if (!this.firing && this.modal === 'none') {
      ctx.save();
      let ax = this.launchX;
      let ay = turretY;
      let vx = Math.cos(this.aimAngle);
      let vy = Math.sin(this.aimAngle);
      const aimPath = new Path2D();
      aimPath.moveTo(ax, ay);
      for (let step = 0; step < 95; step++) {
        ax += vx * 8;
        ay += vy * 8;
        if (ax < 7) {
          ax = 7;
          vx = -vx;
        } else if (ax > this.w - 7) {
          ax = this.w - 7;
          vx = -vx;
        }
        aimPath.lineTo(ax, ay);
        let hitBrick = ay < 12;
        if (!hitBrick) {
          for (const br of this.bricks) {
            const bx = br.c * this.cellW + 3;
            const by = br.r * this.cellH + 11;
            if (ax >= bx - 5 && ax <= bx + this.cellW - 1 && ay >= by - 5 && ay <= by + this.cellH - 1) {
              hitBrick = true;
              break;
            }
          }
        }
        if (hitBrick) break;
      }
      ctx.setLineDash([6, 7]);
      ctx.lineDashOffset = -this.animTime * 42;
      if (isLightCandy) {
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
        ctx.lineWidth = 4.2;
        ctx.stroke(aimPath);
      }
      ctx.strokeStyle = isLightCandy ? '#0284c7' : 'rgba(125, 211, 252, 0.9)';
      ctx.lineWidth = 2.4;
      ctx.stroke(aimPath);
      ctx.setLineDash([]);

      // Glowing target reticle at laser impact point
      ctx.strokeStyle = isLightCandy ? '#0284c7' : '#38bdf8';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(ax, ay, 7 + Math.sin(this.animTime * 8) * 1.8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 5. 3D Rotating Sci-Fi Turret Cannon & Pedestal
    ctx.save();
    const baseGrad = ctx.createLinearGradient(this.launchX - 28, 0, this.launchX + 28, 0);
    baseGrad.addColorStop(0, '#0f172a');
    baseGrad.addColorStop(0.5, '#334155');
    baseGrad.addColorStop(1, '#0f172a');
    ctx.fillStyle = baseGrad;
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.7)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(this.launchX - 26, this.h - 13, 52, 10, 5);
    ctx.fill();
    ctx.stroke();

    // Rotating turret barrel with recoil
    ctx.save();
    ctx.translate(this.launchX, turretY);
    ctx.rotate(this.aimAngle + Math.PI / 2);
    ctx.translate(0, this.turretKick * 5);
    const barrelGrad = ctx.createLinearGradient(-9, 0, 9, 0);
    barrelGrad.addColorStop(0, '#1e293b');
    barrelGrad.addColorStop(0.5, '#e2e8f0');
    barrelGrad.addColorStop(1, '#0f172a');
    ctx.fillStyle = barrelGrad;
    ctx.beginPath();
    ctx.roundRect(-8.5, -20, 17, 20, 5);
    ctx.fill();
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(-9.5, -18, 19, 3.5);
    ctx.restore();

    this.draw3DPlasmaBall(ctx, this.launchX, turretY, 7.5);
    if (this.toSpawn > 0 || !this.firing) {
      const rem = this.firing ? this.toSpawn : this.ballCount;
      const label = `×${rem}`;
      ctx.font = '800 11px Fredoka, Nunito, sans-serif';
      const pillW = Math.max(26, ctx.measureText(label).width + 11);
      const pillX = this.launchX + 30 + pillW > this.w - 6 ? this.launchX - 18 - pillW : this.launchX + 18;
      const pillY = turretY - 14;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.72)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(pillX, pillY, pillW, 16, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, pillX + pillW / 2, pillY + 8.5);
    }
    ctx.restore();

    // 6. Active Balls with Smooth Tapered Glowing Comet Ribbons!
    for (const b of this.balls) {
      if (b.trail.length >= 2) {
        ctx.save();
        ctx.lineCap = 'round';
        for (let ti = 1; ti < b.trail.length; ti++) {
          const p0 = b.trail[ti - 1];
          const p1 = b.trail[ti];
          const frac = ti / b.trail.length;
          ctx.strokeStyle = `rgba(56, 189, 248, ${frac * 0.55})`;
          ctx.lineWidth = 1.5 + frac * 7.5;
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();
        }
        const last = b.trail[b.trail.length - 1];
        ctx.strokeStyle = 'rgba(186, 230, 253, 0.72)';
        ctx.lineWidth = 9;
        ctx.beginPath();
        ctx.moveTo(last.x, last.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
        ctx.restore();
      }
      this.draw3DPlasmaBall(ctx, b.x, b.y, 6.5);
    }

    // 7. Expanding Crystal Shatter Rings
    for (const rg of this.rings) {
      const t = rg.life / rg.maxLife;
      const rad = 6 + (rg.maxR - 6) * (1 - Math.pow(1 - t, 3));
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - t);
      ctx.strokeStyle = rg.color;
      ctx.lineWidth = Math.max(1.5, 4.5 * (1 - t));
      ctx.beginPath();
      ctx.arc(rg.x, rg.y, rad, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 8. 3D Spinning Crystal Shards
    for (const sh of this.shards) {
      const alpha = Math.max(0, 1 - sh.life / sh.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(sh.x, sh.y);
      ctx.rotate(sh.rot);
      ctx.fillStyle = sh.color;
      ctx.beginPath();
      ctx.moveTo(0, -sh.size);
      ctx.lineTo(sh.size * 0.78, 0.2 * sh.size);
      ctx.lineTo(-sh.size * 0.65, sh.size * 0.8);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // 9. Floating +1 Popups
    for (const pop of this.popups) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, pop.life * 1.6);
      ctx.font = '800 14px Fredoka, Nunito, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.75)';
      ctx.strokeText(pop.text, pop.x, pop.y);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    }
    ctx.restore();
  }

  private drawArena(ctx: CanvasRenderingContext2D): void {
    const th = this.save.theme;
    const rgb = th === 'candy-blocks' ? '236, 72, 153' : th === 'ocean-glow' ? '45, 212, 191' : '56, 189, 248';
    // Glowing neon side rails
    for (const side of [0, 1]) {
      const x0 = side === 0 ? 0 : this.w;
      const g = ctx.createLinearGradient(x0, 0, side === 0 ? 14 : this.w - 14, 0);
      g.addColorStop(0, `rgba(${rgb}, 0.55)`);
      g.addColorStop(1, `rgba(${rgb}, 0)`);
      ctx.fillStyle = g;
      ctx.fillRect(side === 0 ? 0 : this.w - 14, 0, 14, this.h);
    }
    // Faint lane dividers + scrolling glow
    ctx.strokeStyle = `rgba(${rgb}, 0.1)`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let c = 1; c < COLS; c++) {
      ctx.moveTo(c * this.cellW, 0);
      ctx.lineTo(c * this.cellW, this.h);
    }
    ctx.stroke();
    // Launch-pad floor glow (full-canvas rect so radial falloff never clips a horizontal seam)
    const fg = ctx.createRadialGradient(this.launchX, this.h, 4, this.launchX, this.h, Math.min(this.w * 0.62, this.h * 0.5));
    fg.addColorStop(0, `rgba(${rgb}, 0.34)`);
    fg.addColorStop(1, `rgba(${rgb}, 0)`);
    ctx.fillStyle = fg;
    ctx.fillRect(0, 0, this.w, this.h);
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
