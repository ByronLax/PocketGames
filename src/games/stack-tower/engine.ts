import type { GameSdk } from '../../sdk/gameSdk';
import { publicAssetUrl } from '../../sdk/threeUtils';
import { StackTowerAudio } from './audio';
import { StackTowerScene3D } from './scene3d';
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
  { id: 'classic', label: 'Classic', desc: 'Balanced 3D arcade pace', baseSize: 118, baseSpeed: 156, maxSpeed: 290, speedStep: 3.6, perfectTol: 6, multLabel: '1.5×' },
  { id: 'pro', label: 'Pro', desc: 'Fast glide • Razor perfects', baseSize: 102, baseSpeed: 190, maxSpeed: 340, speedStep: 4.6, perfectTol: 4.2, multLabel: '2×' },
];

const THEMES: { id: ThemeId; name: string; palette: string; hueStart: number; swatches: string[] }[] = [
  { id: 'pastel-sky', name: 'Candy Pop', palette: 'pastel', hueStart: 335, swatches: ['#38bdf8', '#ec4899', '#f59e0b'] },
  { id: 'neon-cyber', name: 'Neon Prism', palette: 'neon', hueStart: 190, swatches: ['#1e1b4b', '#06b6d4', '#f43f5e'] },
  { id: 'sweet-cake', name: 'Sugar Cake', palette: 'sunny', hueStart: 14, swatches: ['#fb923c', '#ec4899', '#eab308'] },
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
  yOffset: number; // drop offset
  vx: number;
  vz: number;
  vy: number;
  rot: number;
  vRot: number;
  axis: 'x' | 'z';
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

export class StackTowerEngine {
  private container: HTMLElement;
  private sdk: GameSdk;
  private rootEl: HTMLDivElement;
  private audio: StackTowerAudio;
  private save: SaveData;

  private view: ViewMode = 'home';
  private modal: ModalMode = 'none';
  private stack: IsoSlab[] = [];
  private chunks: FallingChunk[] = [];
  private waves: PerfectWave[] = [];

  private activeAxis: 'x' | 'z' = 'x';
  private activeX = 0;
  private activeZ = 0;
  private activeW = 118;
  private activeD = 118;
  private activeDir = 1;
  private speed = 136;
  private score = 0;
  private perfectStreak = 0;
  private maxRunStreak = 0;
  private wasNewBest = false;
  private perfectTextTimer = 0;
  private perfectBannerText = '';
  private cameraLayer = 0;
  private towerBounce = 0;
  private animTime = 0;
  private revived = false;
  private freeSlowMo = 1;
  private slowMoDrops = 0;
  private bonusGem: { x: number; z: number; layer: number } | null = null;
  private gemsCollected = 0;

  private canvas: HTMLCanvasElement | null = null;
  private scene3d: StackTowerScene3D | null = null;
  private scoreEl: HTMLElement | null = null;
  private bestHudEl: HTMLElement | null = null;
  private streakMeterEl: HTMLElement | null = null;
  private milestoneEl: HTMLElement | null = null;
  private slowMoBtnEl: HTMLButtonElement | null = null;
  private perfectEl: HTMLElement | null = null;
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
    this.audio = new StackTowerAudio(this.save.muted, this.save.sfxVolume, this.save.bgmVolume, this.save.theme);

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
        if (act === 'x') {
          this.audio.unlock();
          void this.activateSlowMo();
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
    this.maxRunStreak = 0;
    this.wasNewBest = false;
    this.perfectTextTimer = 0;
    this.perfectBannerText = '';
    this.towerBounce = 0;
    this.cameraLayer = 0;
    this.revived = false;
    this.freeSlowMo = 1;
    this.slowMoDrops = 0;
    this.bonusGem = null;
    this.gemsCollected = 0;
    this.speed = diff.baseSpeed;
    this.chunks = [];
    this.waves = [];
    this.activeW = diff.baseSize;
    this.activeD = diff.baseSize;
    this.stack = [{ x: 0, z: 0, w: diff.baseSize, d: diff.baseSize, hue: this.baseHue(), layer: 0 }];
    this.audio.setTowerHeight(0);
    this.spawnNextGlider();
    this.render();
    this.startLoop();
  }

  private spawnNextGlider(): void {
    const prev = this.stack[this.stack.length - 1];
    const nextLayer = prev.layer + 1;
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
    // Spawn a hovering 3D golden Bonus Gem every 4th layer!
    if (nextLayer >= 4 && nextLayer % 4 === 0) {
      this.bonusGem = { x: prev.x, z: prev.z, layer: nextLayer };
    } else {
      this.bonusGem = null;
    }
  }

  private async activateSlowMo(): Promise<void> {
    if (this.slowMoDrops > 0 || this.modal !== 'none') return;
    if (this.freeSlowMo <= 0) {
      const res = await this.sdk.requestRewarded('stack_tower_slowmo');
      if (res === 'dismissed') return;
    } else {
      this.freeSlowMo -= 1;
    }
    this.slowMoDrops = 3;
    this.audio.perfectSnap(3, false);
    this.syncSlowMoBtn();
  }

  private syncSlowMoBtn(): void {
    if (!this.slowMoBtnEl) return;
    if (this.slowMoDrops > 0) {
      this.slowMoBtnEl.textContent = `⏱️ ${this.slowMoDrops}`;
      this.slowMoBtnEl.style.boxShadow = '0 0 0 3px #38bdf8';
    } else {
      this.slowMoBtnEl.textContent = this.freeSlowMo > 0 ? '⏱️' : '⏱️AD';
      this.slowMoBtnEl.style.boxShadow = '';
    }
  }

  private updateMilestoneHud(): void {
    if (!this.milestoneEl) return;
    const milestones = [10, 20, 35, 50, 75, 100, 150];
    const nextTarget = milestones.find((m) => m > this.score) ?? Math.ceil((this.score + 25) / 25) * 25;
    const prevTarget = [...milestones].reverse().find((m) => m <= this.score) ?? 0;
    const pct = Math.min(100, Math.round(((this.score - prevTarget) / Math.max(1, nextTarget - prevTarget)) * 100));
    this.milestoneEl.innerHTML = `<span style="font-size:0.65rem;font-weight:900;opacity:0.9;">🎯 Goal ${nextTarget} (${pct}%)${this.gemsCollected > 0 ? ` • 💎 ${this.gemsCollected}` : ''}</span>`;
  }

  private dropSlab(): void {
    if (this.modal !== 'none') return;
    const diff = this.getDiff();
    const prev = this.stack[this.stack.length - 1];
    const nextLayer = prev.layer + 1;
    const hue = (this.baseHue() + nextLayer * 22) % 360;

    const delta = this.activeAxis === 'x' ? this.activeX - prev.x : this.activeZ - prev.z;
    const prevSpan = this.activeAxis === 'x' ? prev.w : prev.d;
    const isFever = this.perfectStreak >= 5;
    const effTol = isFever ? diff.perfectTol * 1.35 : diff.perfectTol;
    let placedSlab: IsoSlab | null = null;

    if (Math.abs(delta) <= effTol) {
      // PERFECT 3D SNAP!
      this.perfectStreak += 1;
      if (this.perfectStreak > this.maxRunStreak) this.maxRunStreak = this.perfectStreak;
      this.perfectTextTimer = 1;
      this.perfectBannerText =
        this.perfectStreak >= 5
          ? `🌈 FEVER 2× (×${this.perfectStreak})!`
          : `PERFECT ×${this.perfectStreak}!`;
      let newW = prev.w;
      let newD = prev.d;
      const isGrowth = this.perfectStreak >= 4;
      if (isGrowth) {
        if (this.activeAxis === 'x') newW = Math.min(diff.baseSize, prev.w + 8);
        else newD = Math.min(diff.baseSize, prev.d + 8);
      }
      placedSlab = { x: prev.x, z: prev.z, w: newW, d: newD, hue, layer: nextLayer };
      this.stack.push(placedSlab);
      this.activeW = newW;
      this.activeD = newD;

      this.waves.push({ x: placedSlab.x, z: placedSlab.z, w: placedSlab.w, d: placedSlab.d, layer: nextLayer, life: 0, maxLife: 0.58 });
      this.scene3d?.triggerSlabPop(nextLayer, true, isGrowth);
      this.scene3d?.spawnPerfectBurst(placedSlab.x, placedSlab.z, nextLayer, isGrowth);
      this.audio.perfectSnap(this.perfectStreak, isGrowth);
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
          axis: this.activeAxis,
          hue,
          layer: nextLayer,
          alpha: 1,
        });
        this.audio.gameOver();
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
        placedSlab = { x: newX, z: prev.z, w: overlap, d: prev.d, hue, layer: nextLayer };
        this.stack.push(placedSlab);
        this.activeW = overlap;
        const seamX = newX + dirSign * (overlap / 2);
        const chunkX = newX + dirSign * (overlap / 2 + cutSpan / 2);
        this.scene3d?.triggerSlabPop(nextLayer, false);
        this.scene3d?.triggerSliceImpact(seamX, prev.z, nextLayer, hue);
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
          axis: 'x',
          hue,
          layer: nextLayer,
          alpha: 1,
        });
      } else {
        const newZ = prev.z + delta / 2;
        placedSlab = { x: prev.x, z: newZ, w: prev.w, d: overlap, hue, layer: nextLayer };
        this.stack.push(placedSlab);
        this.activeD = overlap;
        const seamZ = newZ + dirSign * (overlap / 2);
        const chunkZ = newZ + dirSign * (overlap / 2 + cutSpan / 2);
        this.scene3d?.triggerSlabPop(nextLayer, false);
        this.scene3d?.triggerSliceImpact(prev.x, seamZ, nextLayer, hue);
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
          axis: 'z',
          hue,
          layer: nextLayer,
          alpha: 1,
        });
      }

      this.audio.placeSlice(this.score);
      this.sdk.vibrate?.('light');
    }

    if (this.slowMoDrops > 0) {
      this.slowMoDrops -= 1;
      this.syncSlowMoBtn();
    }

    // Check 3D Floating Bonus Gem capture (+3 points + golden burst!)
    let ptsGained = this.perfectStreak >= 5 ? 2 : 1;
    if (this.bonusGem && placedSlab && this.bonusGem.layer === nextLayer) {
      const dx = Math.abs(this.bonusGem.x - placedSlab.x);
      const dz = Math.abs(this.bonusGem.z - placedSlab.z);
      if (dx <= placedSlab.w * 0.55 && dz <= placedSlab.d * 0.55) {
        this.gemsCollected += 1;
        ptsGained += 3;
        this.perfectTextTimer = 1;
        this.perfectBannerText = '💎 GEM BONUS +3!';
        this.scene3d?.spawnPerfectBurst(this.bonusGem.x, this.bonusGem.z, nextLayer, true);
        this.audio.perfectSnap(Math.max(4, this.perfectStreak), true);
      }
      this.bonusGem = null;
    }

    this.towerBounce = 1;
    this.score += ptsGained;
    this.audio.setTowerHeight(this.score);
    this.speed = Math.min(diff.maxSpeed, diff.baseSpeed + this.stack.length * diff.speedStep);
    if (this.score > (this.save.bestByDiff[diff.id] ?? 0)) {
      this.save.bestByDiff[diff.id] = this.score;
      this.wasNewBest = true;
    }
    if (this.score > this.save.bestScore) {
      this.save.bestScore = this.score;
    }
    this.persist();
    this.sdk.reportScore(this.save.bestScore);

    if (this.scoreEl) {
      this.scoreEl.textContent = String(this.score);
      this.scoreEl.classList.toggle('is-perfect', this.perfectStreak > 0);
      this.scoreEl.classList.add('is-pop');
      window.setTimeout(() => this.scoreEl?.classList.remove('is-pop'), 140);
    }
    this.updateStreakHud();
    this.updateMilestoneHud();
    if (this.bestHudEl) this.bestHudEl.textContent = `🏆 ${this.save.bestByDiff[diff.id]}`;
    const hint = this.rootEl.querySelector<HTMLElement>('[data-ref="hint"]');
    if (hint && this.score >= 2) hint.style.opacity = '0';

    this.spawnNextGlider();
  }

  private updateStreakHud(): void {
    if (!this.streakMeterEl) return;
    if (this.perfectStreak <= 0) {
      this.streakMeterEl.classList.remove('is-active', 'is-growth');
      this.streakMeterEl.innerHTML = '';
      return;
    }
    const isFever = this.perfectStreak >= 5;
    const isGrowth = this.perfectStreak >= 4;
    const dots = [1, 2, 3, 4, 5]
      .map((n) => `<span class="st-streak-dot ${n <= Math.min(5, this.perfectStreak) ? 'is-on' : ''}"></span>`)
      .join('');
    this.streakMeterEl.classList.add('is-active');
    this.streakMeterEl.classList.toggle('is-growth', isGrowth);
    this.streakMeterEl.innerHTML = `<span>${isFever ? '🌈 FEVER 2× ×' + this.perfectStreak : isGrowth ? '✨ GROWING ×' + this.perfectStreak : '🔥 STREAK ×' + this.perfectStreak}</span><span class="st-streak-dots">${dots}</span>`;
  }

  private render(): void {
    this.stopLoop();
    this.resizeObs?.disconnect();
    this.resizeObs = null;
    this.scene3d?.dispose();
    this.scene3d = null;
    this.canvas = null;
    this.perfectEl = null;
    this.streakMeterEl = null;
    this.rootEl.innerHTML = '';
    this.rootEl.dataset.theme = this.save.theme;

    const diff = this.getDiff();

    if (this.view === 'home') {
      const home = document.createElement('div');
      home.className = 'st-home';
      const heroSrc = publicAssetUrl('models/stack-tower/hero.png');
      const curTheme = THEMES.find((t) => t.id === this.save.theme) ?? THEMES[0];
      home.innerHTML = `
        <div class="st-top">
          <button class="st-hub-btn" data-act="hub">${SVG_BACK}<span>PocketGames</span></button>
          <div class="st-record-chip">🏆 <span>Best ${this.save.bestScore}</span></div>
          <button class="st-icon-btn" data-act="settings" aria-label="Settings">${SVG_SETTINGS}</button>
        </div>
        <div class="st-hero">
          <div class="st-hero-stage">
            <div class="st-hero-glow"></div>
            <img class="st-hero-img" src="${heroSrc}" alt="Stack Tower 3D" draggable="false" />
            <span class="st-edition-badge">3D EDITION</span>
          </div>
          <h1 class="st-title">Stack Tower</h1>
          <p class="st-sub">Tap with precision to stack glossy 3D rainbow blocks into the sky!</p>
          <div class="st-diff-bar" role="group" aria-label="Difficulty">
            ${DIFFICULTIES.map((d) => `<button class="st-diff-pill ${d.id === this.save.difficulty ? 'is-active' : ''}" data-diff="${d.id}"><strong>${d.label}</strong><span>Best ${this.save.bestByDiff[d.id] ?? 0}</span></button>`).join('')}
          </div>
          <div class="st-diff-note">${diff.desc} • Theme: <strong>${curTheme.name}</strong></div>
        </div>
        <div class="st-actions">
          <button class="st-play-cta" data-act="play"><span class="st-cta-icon">▶</span><span>PLAY ${diff.label.toUpperCase()}</span></button>
          <div class="st-home-grid">
            <button class="st-sec-btn" data-act="themes"><span class="st-sec-ic">🎨</span><span>Themes</span></button>
            <button class="st-sec-btn" data-act="settings"><span class="st-sec-ic">🔊</span><span>Sound</span></button>
            <button class="st-sec-btn" data-act="how"><span class="st-sec-ic">❓</span><span>Guide</span></button>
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
            <span class="st-hud-best" data-ref="best">🏆 ${this.save.bestByDiff[diff.id] ?? 0}</span>
          </div>
          <div class="st-top-right">
            <button class="st-icon-btn" data-act="slowmo" data-ref="slowmo" aria-label="Slow-Mo Focus" title="Slow-Mo Focus (3 drops)">⏱️</button>
            <button class="st-icon-btn st-btn-theme" data-act="themes" aria-label="Themes" title="Themes">🎨</button>
            <button class="st-icon-btn" data-act="settings" aria-label="Settings">${SVG_SETTINGS}</button>
          </div>
        </div>
        <div class="st-score-cluster">
          <div class="st-score-hero" data-ref="score">${this.score}</div>
          <div data-ref="milestone" style="margin-top:-2px;"></div>
          <div class="st-streak-meter" data-ref="streak"></div>
        </div>
        <div class="st-perfect-callout" data-ref="perfect"></div>
        <canvas class="st-canvas" data-ref="canvas"></canvas>
        <div class="st-tap-hint" data-ref="hint">👆 Tap anywhere or press Space to drop</div>
      `;
      this.rootEl.appendChild(play);
      this.canvas = play.querySelector<HTMLCanvasElement>('[data-ref="canvas"]');
      this.scoreEl = play.querySelector('[data-ref="score"]');
      this.bestHudEl = play.querySelector('[data-ref="best"]');
      this.streakMeterEl = play.querySelector('[data-ref="streak"]');
      this.milestoneEl = play.querySelector('[data-ref="milestone"]');
      this.slowMoBtnEl = play.querySelector<HTMLButtonElement>('[data-ref="slowmo"]');
      this.perfectEl = play.querySelector('[data-ref="perfect"]');
      this.updateStreakHud();
      this.updateMilestoneHud();
      this.syncSlowMoBtn();

      play.addEventListener('click', (e) => {
        const act = (e.target as HTMLElement).closest<HTMLElement>('[data-act]')?.dataset.act;
        if (act === 'home') {
          this.stopLoop();
          this.view = 'home';
          this.render();
        } else if (act === 'slowmo') {
          void this.activateSlowMo();
        } else if (act === 'themes') {
          this.modal = 'themes';
          this.renderModal();
        } else if (act === 'settings') {
          this.modal = 'settings';
          this.renderModal();
        }
      });

      if (this.canvas) {
        this.scene3d = new StackTowerScene3D(this.canvas, this.save.theme);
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
        ${THEMES.map((t) => `<button class="st-theme-opt ${this.save.theme === t.id ? 'is-active' : ''}" style="display:flex;align-items:center;justify-content:space-between;padding:11px 14px;" data-tid="${t.id}"><span>${t.name}</span><span style="display:inline-flex;gap:5px;">${t.swatches.map((s) => `<span style="width:16px;height:16px;border-radius:50%;background:${s};border:1.5px solid rgba(255,255,255,0.7);"></span>`).join('')}</span></button>`).join('')}
      `;
      card.addEventListener('click', (e) => {
        const tid = (e.target as HTMLElement).closest<HTMLElement>('[data-tid]')?.dataset.tid as ThemeId | undefined;
        if (!tid) return;
        this.save.theme = tid;
        this.rootEl.dataset.theme = tid;
        const nextBase = this.baseHue();
        for (const s of this.stack) {
          s.hue = (nextBase + s.layer * 22) % 360;
        }
        const diffNote = this.rootEl.querySelector('.st-diff-note');
        if (diffNote) {
          const tName = THEMES.find((t) => t.id === tid)?.name ?? THEMES[0].name;
          diffNote.innerHTML = `${this.getDiff().desc} • Theme: <strong>${tName}</strong>`;
        }
        this.audio.setTheme(tid);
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
      const diffBest = this.save.bestByDiff[diff.id] ?? 0;
      const tiers = [
        { min: 0, next: 10, label: 'Cloud Hopper', icon: '☁️' },
        { min: 10, next: 20, label: 'Sky Builder', icon: '🏗️' },
        { min: 20, next: 35, label: 'Tower Architect', icon: '🏛️' },
        { min: 35, next: 60, label: 'Stratosphere King', icon: '👑' },
        { min: 60, next: 100, label: 'Starlight Legend', icon: '🌟' },
      ];
      const tier = [...tiers].reverse().find((t) => this.score >= t.min) ?? tiers[0];
      const pct = Math.min(100, Math.round(((this.score - tier.min) / Math.max(1, tier.next - tier.min)) * 100));
      card.classList.add('st-modal-result');
      card.innerHTML = `
        <div class="st-result-header">
          <div class="st-result-emblem">${this.wasNewBest ? '👑' : tier.icon}</div>
          ${this.wasNewBest ? `<div class="st-new-best-pill">✨ NEW ${diff.label.toUpperCase()} RECORD!</div>` : `<div class="st-rank-pill">${tier.icon} ${tier.label}</div>`}
          <h2 class="st-result-title">Tower Complete!</h2>
          <div class="st-score-showcase">
            <span class="st-score-showcase-label">FINAL HEIGHT</span>
            <strong class="st-score-showcase-val">${this.score}</strong>
          </div>
        </div>
        <div class="st-result-body">
          <div class="st-stat-row">
            <div class="st-stat-tile is-best"><span>${diff.label} Best</span><strong>${diffBest}</strong></div>
            <div class="st-stat-tile is-streak"><span>Max Streak</span><strong>×${this.maxRunStreak}</strong></div>
            <div class="st-stat-tile is-all"><span>All-Time</span><strong>${this.save.bestScore}</strong></div>
          </div>
          <div class="st-progress-wrap">
            <div class="st-progress-labels"><span>${tier.icon} ${tier.label}</span><span>Next Rank: ${tier.next}</span></div>
            <div class="st-progress-track"><div class="st-progress-fill" style="width:${pct}%"></div></div>
          </div>
          <div class="st-modal-actions">
            ${!this.revived ? `<button class="st-btn-primary st-btn-revive" data-act="revive">✨ Restore Full Block &amp; Continue <span class="st-ad-tag">AD</span></button>` : ''}
            <button class="st-btn-primary" data-act="retry">▶ Play Again</button>
            <button class="st-btn-sec" data-act="home">🏠 Home &amp; Difficulty</button>
          </div>
        </div>
      `;
      card.addEventListener('click', (e) => {
        const act = (e.target as HTMLElement).closest<HTMLElement>('[data-act]')?.dataset.act;
        if (act === 'revive') {
          void this.sdk.requestRewarded('stack_tower_revive').then((res) => {
            if (res !== 'dismissed') {
              this.revived = true;
              this.audio.revive();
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
    this.scene3d?.resize(this.w, this.h);
  }

  private startLoop(): void {
    this.stopLoop();
    this.lastTs = performance.now();
    const tick = (now: number) => {
      if (this.destroyed) return;
      const dt = Math.min(0.033, Math.max(0.001, (now - this.lastTs) / 1000));
      this.lastTs = now;
      if (!this.paused) {
        const idleBehindModal = this.modal !== 'none' && this.chunks.length === 0 && this.waves.length === 0;
        if (!idleBehindModal) {
          this.update(dt);
          this.draw(dt);
        }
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
    const targetCam = Math.max(0, this.stack.length - 4);
    this.cameraLayer += (targetCam - this.cameraLayer) * (1 - Math.exp(-7.5 * dt));

    if (this.modal === 'none') {
      const prev = this.stack[this.stack.length - 1];
      const maxOff = Math.max(135, Math.max(this.activeW, this.activeD) * 1.2);
      const effSpeed = this.slowMoDrops > 0 ? this.speed * 0.55 : this.speed;
      if (this.activeAxis === 'x') {
        this.activeX += this.activeDir * effSpeed * dt;
        if (this.activeX > prev.x + maxOff) this.activeDir = -1;
        if (this.activeX < prev.x - maxOff) this.activeDir = 1;
      } else {
        this.activeZ += this.activeDir * effSpeed * dt;
        if (this.activeZ > prev.z + maxOff) this.activeDir = -1;
        if (this.activeZ < prev.z - maxOff) this.activeDir = 1;
      }
    }

    if (this.perfectTextTimer > 0) this.perfectTextTimer = Math.max(0, this.perfectTextTimer - dt * 1.45);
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
  }

  private draw(dt: number): void {
    const diff = this.getDiff();
    const nextLayer = this.stack.length;
    const nextHue = (this.baseHue() + nextLayer * 22) % 360;

    this.scene3d?.render(
      {
        theme: this.save.theme,
        baseSize: diff.baseSize,
        baseHue: this.baseHue(),
        score: this.score,
        animTime: this.animTime,
        cameraLayer: this.cameraLayer,
        towerBounce: this.towerBounce,
        stack: this.stack,
        chunks: this.chunks,
        waves: this.waves,
        activeGlider: {
          visible: this.modal === 'none',
          x: this.activeX,
          z: this.activeZ,
          w: this.activeW,
          d: this.activeD,
          layer: nextLayer,
          hue: nextHue,
        },
        perfectOverlay: {
          timer: this.perfectTextTimer,
          streak: this.perfectStreak,
        },
        bonusGem: this.bonusGem,
        feverMode: this.perfectStreak >= 5,
      },
      dt,
    );

    if (this.perfectEl) {
      if (this.perfectTextTimer > 0) {
        const popScale = 1 + Math.sin(this.perfectTextTimer * Math.PI) * 0.18;
        const lift = (1 - this.perfectTextTimer) * 24;
        this.perfectEl.textContent = this.perfectBannerText || `PERFECT ×${this.perfectStreak}!`;
        this.perfectEl.style.opacity = String(Math.min(1, this.perfectTextTimer * 1.6));
        this.perfectEl.style.transform = `translate(-50%, ${-lift}px) scale(${popScale})`;
      } else {
        this.perfectEl.style.opacity = '0';
      }
    }
  }

  destroy(): void {
    this.destroyed = true;
    this.stopLoop();
    this.scene3d?.dispose();
    this.scene3d = null;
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
