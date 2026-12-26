import type { GameSdk } from '../../sdk/gameSdk';
import { publicAssetUrl } from '../../sdk/threeUtils';
import { ParkingJamAudio } from './audio';
import { getParkingLevel, TOTAL_PARKING_LEVELS, type ParkingCarDef } from './levels';
import { ParkingJamScene3D } from './scene3d';
import './parking-jam.css';

type ThemeId = 'toy-city' | 'harbor' | 'night-drive';
type ViewMode = 'home' | 'play';
type ModalMode = 'none' | 'levels' | 'themes' | 'settings' | 'how' | 'win';

const STORAGE_KEY = 'pocketgames.parking-jam.v1';

const THEMES: { id: ThemeId; name: string; palette: string; swatches: string[] }[] = [
  { id: 'toy-city', name: 'Toy City', palette: 'sunny', swatches: ['#bae6fd', '#f43f5e', '#4ade80'] },
  { id: 'harbor', name: 'Harbor Marina', palette: 'ocean', swatches: ['#38bdf8', '#0284c7', '#f59e0b'] },
  { id: 'night-drive', name: 'Night Drive', palette: 'neon', swatches: ['#1e1b4b', '#38bdf8', '#818cf8'] },
];

interface PaintSpec {
  light: string;
  base: string;
  dark: string;
  chassis: string;
  accent: string;
  kind: 'sports' | 'sedan' | 'taxi' | 'suv';
}

const CAR_PAINTS: Record<string, PaintSpec> = {
  '#f43f5e': {
    light: '#fb7185',
    base: '#e11d48',
    dark: '#9f1239',
    chassis: '#881337',
    accent: '#ffffff',
    kind: 'sports',
  },
  '#38bdf8': {
    light: '#38bdf8',
    base: '#0284c7',
    dark: '#0369a1',
    chassis: '#0c4a6e',
    accent: '#e0f2fe',
    kind: 'suv',
  },
  '#4ade80': {
    light: '#4ade80',
    base: '#16a34a',
    dark: '#15803d',
    chassis: '#14532d',
    accent: '#dcfce7',
    kind: 'sedan',
  },
  '#facc15': {
    light: '#fde047',
    base: '#eab308',
    dark: '#a16207',
    chassis: '#78350f',
    accent: '#1e293b',
    kind: 'taxi',
  },
  '#c084fc': {
    light: '#c084fc',
    base: '#9333ea',
    dark: '#6b21a8',
    chassis: '#4c1d95',
    accent: '#f3e8ff',
    kind: 'sedan',
  },
  '#fb923c': {
    light: '#fb923c',
    base: '#ea580c',
    dark: '#c2410c',
    chassis: '#7c2d12',
    accent: '#ffedd5',
    kind: 'suv',
  },
  '#2dd4bf': {
    light: '#2dd4bf',
    base: '#0d9488',
    dark: '#0f766e',
    chassis: '#134e4a',
    accent: '#ccfbf1',
    kind: 'suv',
  },
  '#f472b6': {
    light: '#f472b6',
    base: '#db2777',
    dark: '#9d174d',
    chassis: '#831843',
    accent: '#fce7f3',
    kind: 'sedan',
  },
};

type Car = ParkingCarDef;

interface SaveData {
  level: number;
  unlockedLevel: number;
  starsByLevel: Record<number, number>;
  theme: ThemeId;
  muted: boolean;
  sfxVolume: number;
  bgmVolume: number;
}

const SVG_BACK = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>`;
const SVG_HOME = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5L12 3l9 7.5"/><path d="M5 10v10h14V10"/></svg>`;
const SVG_SETTINGS = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`;

export class ParkingJamEngine {
  private container: HTMLElement;
  private sdk: GameSdk;
  private rootEl: HTMLDivElement;
  private audio: ParkingJamAudio;
  private save: SaveData;

  private view: ViewMode = 'home';
  private modal: ModalMode = 'none';
  private levelPage = 0;
  private clearedLevel = 1;
  private parMoves = 4;
  private cars: Car[] = [];
  private history: Car[][] = [];
  private moves = 0;
  private dragCar: {
    id: number;
    startBoardCoord: number;
    origR: number;
    origC: number;
    minPos: number;
    maxPos: number;
    floatPos: number;
    hitBound: boolean;
  } | null = null;
  private exitZoom = 0;
  private exitRaf: number | null = null;
  private selectedCarIdx = 0;
  private bumpCarId: number | null = null;
  private bumpTimer: number | null = null;
  private freeHints = 2;
  private freeTows = 1;
  private towMode = false;

  private canvas: HTMLCanvasElement | null = null;
  private scene3d: ParkingJamScene3D | null = null;
  private movesEl: HTMLElement | null = null;
  private paceStarsEl: HTMLElement | null = null;
  private resizeObs: ResizeObserver | null = null;

  private unsubAd: (() => void) | null = null;
  private unsubBack: (() => void) | null = null;
  private unsubGamepad: (() => void) | null = null;

  constructor(container: HTMLElement, sdk: GameSdk) {
    this.container = container;
    this.sdk = sdk;
    this.save = this.loadSave();
    this.audio = new ParkingJamAudio(this.save.muted, this.save.sfxVolume, this.save.bgmVolume, this.save.theme);

    this.rootEl = document.createElement('div');
    this.rootEl.className = 'pj-root';
    this.rootEl.dataset.theme = this.save.theme;
    this.container.appendChild(this.rootEl);
    this.rootEl.addEventListener('pointerdown', this.onUnlock, { passive: true });

    this.unsubAd = this.sdk.onAdLifecycle({
      onPause: () => this.audio.suspend(),
      onResume: () => this.audio.resume(),
    });
    this.unsubBack =
      this.sdk.onBackRequest?.(() => {
        if (this.modal !== 'none') {
          this.modal = 'none';
          this.renderModal();
          return true;
        }
        if (this.view === 'play') {
          this.view = 'home';
          this.render();
          return true;
        }
        return false;
      }) ?? null;
    this.unsubGamepad =
      this.sdk.onGamepad?.((act) => {
        if (this.view !== 'play' || this.modal !== 'none' || this.cars.length === 0) return false;
        this.audio.unlock();
        if (act === 'lb' || act === 'rb' || act === 'y') {
          this.selectedCarIdx = (this.selectedCarIdx + (act === 'lb' ? -1 : 1) + this.cars.length) % this.cars.length;
          this.audio.click();
          this.draw();
          return true;
        }
        const car = this.cars[this.selectedCarIdx];
        if (!car) return false;
        if (car.dir === 'h' && (act === 'left' || act === 'right')) {
          this.nudgeCar(car, 0, act === 'right' ? 1 : -1);
          return true;
        }
        if (car.dir === 'v' && (act === 'up' || act === 'down')) {
          this.nudgeCar(car, act === 'down' ? 1 : -1, 0);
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
        const lvl = typeof p.level === 'number' && p.level >= 1 ? p.level : 1;
        const unlocked =
          typeof p.unlockedLevel === 'number' && p.unlockedLevel >= lvl ? p.unlockedLevel : lvl;
        return {
          level: lvl,
          unlockedLevel: unlocked,
          starsByLevel: p.starsByLevel && typeof p.starsByLevel === 'object' ? p.starsByLevel : {},
          theme: p.theme && THEMES.some((t) => t.id === p.theme) ? p.theme : 'toy-city',
          muted: Boolean(p.muted),
          sfxVolume: typeof p.sfxVolume === 'number' ? p.sfxVolume : 0.85,
          bgmVolume: typeof p.bgmVolume === 'number' ? p.bgmVolume : 0.4,
        };
      }
    } catch {
      // ignore
    }
    return { level: 1, unlockedLevel: 1, starsByLevel: {}, theme: 'toy-city', muted: false, sfxVolume: 0.85, bgmVolume: 0.4 };
  }

  private persist(): void {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.save));
    } catch {
      // ignore
    }
  }

  private startLevel(): void {
    if (this.exitRaf !== null) {
      window.cancelAnimationFrame(this.exitRaf);
      this.exitRaf = null;
    }
    const spec = getParkingLevel(this.save.level);
    this.parMoves = spec.parMoves;
    this.cars = spec.cars.map((c) => ({ ...c }));
    this.history = [];
    this.exitZoom = 0;
    this.moves = 0;
    this.selectedCarIdx = 0;
    this.freeHints = 2;
    this.freeTows = 1;
    this.towMode = false;
    this.view = 'play';
    this.modal = 'none';
    this.render();
  }

  /** Fast bounded BFS finding the optimal next car slide toward escaping the Red Sports Car. */
  private findOptimalHintMove(): { carId: number; nr: number; nc: number } | null {
    const heroIdx = this.cars.findIndex((c) => c.hero);
    if (heroIdx < 0) return null;
    const n = this.cars.length;
    const initPos = this.cars.map((c) => (c.dir === 'h' ? c.c : c.r));
    const encode = (pos: number[]) => pos.join(',');
    const visited = new Set<string>([encode(initPos)]);
    const queue: { pos: number[]; firstMove: { idx: number; val: number } | null }[] = [
      { pos: initPos, firstMove: null },
    ];
    let head = 0;
    const grid = new Int8Array(36);

    while (head < queue.length && head < 4500) {
      const cur = queue[head++];
      if (cur.pos[heroIdx] + this.cars[heroIdx].len === 6) {
        if (!cur.firstMove) return null;
        const car = this.cars[cur.firstMove.idx];
        return {
          carId: car.id,
          nr: car.dir === 'v' ? cur.firstMove.val : car.r,
          nc: car.dir === 'h' ? cur.firstMove.val : car.c,
        };
      }
      grid.fill(-1);
      for (let i = 0; i < n; i++) {
        const car = this.cars[i];
        const p = cur.pos[i];
        for (let k = 0; k < car.len; k++) {
          const r = car.dir === 'v' ? p + k : car.r;
          const c = car.dir === 'h' ? p + k : car.c;
          grid[r * 6 + c] = i;
        }
      }
      for (let i = 0; i < n; i++) {
        const car = this.cars[i];
        const p = cur.pos[i];
        for (const step of [-1, 1]) {
          let np = p + step;
          while (np >= 0 && np + car.len <= 6) {
            const checkR = car.dir === 'v' ? (step > 0 ? np + car.len - 1 : np) : car.r;
            const checkC = car.dir === 'h' ? (step > 0 ? np + car.len - 1 : np) : car.c;
            if (grid[checkR * 6 + checkC] !== -1) break;
            const nextPos = cur.pos.slice();
            nextPos[i] = np;
            const key = encode(nextPos);
            if (!visited.has(key)) {
              visited.add(key);
              queue.push({
                pos: nextPos,
                firstMove: cur.firstMove ?? { idx: i, val: np },
              });
            }
            np += step;
          }
        }
      }
    }
    return null;
  }

  private async useHint(): Promise<void> {
    if (this.exitRaf !== null) return;
    const best = this.findOptimalHintMove();
    if (!best) return;
    if (this.freeHints <= 0) {
      const res = await this.sdk.requestRewarded('parking_jam_hint');
      if (res === 'dismissed') return;
    } else {
      this.freeHints -= 1;
    }
    const car = this.cars.find((c) => c.id === best.carId);
    if (!car) return;
    this.history.push(this.cars.map((x) => ({ ...x })));
    car.r = best.nr;
    car.c = best.nc;
    this.moves += 1;
    this.updateMovesHud();
    this.syncBoosterDock();
    this.audio.carSlideStep(car.len >= 3);
    this.scene3d?.spawnBumpSparks(car.c + 0.5, car.r + 0.5);
    this.sdk.vibrate?.('medium');
    this.draw();
    this.checkWin();
  }

  private async armTowBooster(): Promise<void> {
    if (this.exitRaf !== null) return;
    if (this.towMode) {
      this.towMode = false;
      this.freeTows += 1;
      this.syncBoosterDock();
      return;
    }
    if (this.freeTows <= 0) {
      const res = await this.sdk.requestRewarded('parking_jam_tow');
      if (res === 'dismissed') return;
    } else {
      this.freeTows -= 1;
    }
    this.towMode = true;
    this.audio.click();
    this.syncBoosterDock();
    if (this.movesEl) this.movesEl.textContent = '🚁 Tap any blocking car to Tow Lift!';
  }

  private syncBoosterDock(): void {
    const hintBadge = this.rootEl.querySelector<HTMLElement>('[data-act="hint"] .pj-badge');
    if (hintBadge) {
      hintBadge.textContent = this.freeHints > 0 ? String(this.freeHints) : 'AD';
    }
    const towBtn = this.rootEl.querySelector<HTMLElement>('[data-act="tow"]');
    if (towBtn) {
      towBtn.style.boxShadow = this.towMode ? '0 0 0 3px #fde047' : '';
      const towBadge = towBtn.querySelector<HTMLElement>('.pj-badge');
      if (towBadge) towBadge.textContent = this.freeTows > 0 ? 'FREE' : 'AD';
    }
  }

  private getSlideBounds(car: Car): { min: number; max: number } {
    const base = car.dir === 'h' ? car.c : car.r;
    let min = base;
    while (
      min > 0 &&
      this.canPlaceCar(car, car.dir === 'v' ? min - 1 : car.r, car.dir === 'h' ? min - 1 : car.c)
    ) {
      min--;
    }
    let max = base;
    while (
      max + car.len < 6 &&
      this.canPlaceCar(car, car.dir === 'v' ? max + 1 : car.r, car.dir === 'h' ? max + 1 : car.c)
    ) {
      max++;
    }
    return { min, max };
  }

  private isOccupied(r: number, c: number, ignoreId: number): boolean {
    if (r < 0 || r >= 6 || c < 0 || c >= 6) return true;
    for (const car of this.cars) {
      if (car.id === ignoreId) continue;
      for (let i = 0; i < car.len; i++) {
        const cr = car.dir === 'v' ? car.r + i : car.r;
        const cc = car.dir === 'h' ? car.c + i : car.c;
        if (cr === r && cc === c) return true;
      }
    }
    return false;
  }

  private canPlaceCar(car: Car, nr: number, nc: number): boolean {
    for (let i = 0; i < car.len; i++) {
      const cr = car.dir === 'v' ? nr + i : nr;
      const cc = car.dir === 'h' ? nc + i : nc;
      if (this.isOccupied(cr, cc, car.id)) return false;
    }
    return true;
  }

  private triggerBump(carId: number): void {
    this.bumpCarId = carId;
    if (this.bumpTimer !== null) window.clearTimeout(this.bumpTimer);
    this.draw();
    this.bumpTimer = window.setTimeout(() => {
      this.bumpCarId = null;
      this.bumpTimer = null;
      this.draw();
    }, 150);
  }

  private updateMovesHud(): void {
    if (this.movesEl) {
      this.movesEl.textContent = `Moves ${this.moves} • Par ${this.parMoves}`;
    }
    if (this.paceStarsEl) {
      const liveStars = this.moves <= this.parMoves + 2 ? 3 : this.moves <= this.parMoves + 6 ? 2 : 1;
      this.paceStarsEl.innerHTML = [1, 2, 3]
        .map((n) => `<span class="pj-pace-star ${n <= liveStars ? 'is-on' : ''}">★</span>`)
        .join('');
    }
  }

  private nudgeCar(car: Car, dr: number, dc: number): void {
    const nr = car.r + dr;
    const nc = car.c + dc;
    if (!this.canPlaceCar(car, nr, nc)) {
      this.audio.carBump(car.len >= 3, Boolean(car.hero));
      const sx = car.dir === 'h' ? (dc > 0 ? car.c + car.len : car.c) : car.c + 0.5;
      const sy = car.dir === 'v' ? (dr > 0 ? car.r + car.len : car.r) : car.r + 0.5;
      this.scene3d?.spawnBumpSparks(sx, sy);
      this.sdk.vibrate?.('light');
      this.triggerBump(car.id);
      return;
    }
    this.history.push(this.cars.map((x) => ({ ...x })));
    car.r = nr;
    car.c = nc;
    this.moves += 1;
    this.updateMovesHud();
    this.audio.carSlideStep(car.len >= 3);
    this.sdk.vibrate?.('light');
    this.draw();
    this.checkWin();
  }

  private checkWin(): void {
    const hero = this.cars.find((c) => c.hero);
    if (hero && hero.c + hero.len === 6 && this.exitRaf === null) {
      this.clearedLevel = this.save.level;
      const earnedStars = this.moves <= this.parMoves + 2 ? 3 : this.moves <= this.parMoves + 6 ? 2 : 1;
      const prevStars = this.save.starsByLevel[this.clearedLevel] ?? 0;
      if (earnedStars > prevStars) {
        this.save.starsByLevel[this.clearedLevel] = earnedStars;
      }
      this.audio.heroEscapeFanfare();
      this.scene3d?.spawnExitCelebration();
      this.sdk.vibrate?.('success');
      this.save.level = Math.min(TOTAL_PARKING_LEVELS, this.save.level + 1);
      if (this.save.level > this.save.unlockedLevel) {
        this.save.unlockedLevel = this.save.level;
      }
      this.persist();
      this.sdk.reportScore(this.save.unlockedLevel);

      // Smooth celebratory 3D Hero Zoom-Out animation with lifting boom gate!
      let last = performance.now();
      let puffAccum = 0;
      const stepZoom = (now: number) => {
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        this.exitZoom = Math.min(1, this.exitZoom + dt * 2.1);
        puffAccum += dt;
        if (puffAccum > 0.045) {
          puffAccum = 0;
          this.scene3d?.spawnExhaustPuff(hero.c + this.exitZoom * 3.8 + 0.1, hero.r + 0.5 + (Math.random() - 0.5) * 0.25);
        }
        this.draw();
        if (this.exitZoom < 1) {
          this.exitRaf = window.requestAnimationFrame(stepZoom);
        } else {
          this.exitRaf = null;
          this.modal = 'win';
          this.renderModal();
        }
      };
      this.exitRaf = window.requestAnimationFrame(stepZoom);
    }
  }

  private render(): void {
    this.resizeObs?.disconnect();
    this.resizeObs = null;
    this.scene3d?.dispose();
    this.scene3d = null;
    this.canvas = null;
    this.paceStarsEl = null;
    this.rootEl.innerHTML = '';
    this.rootEl.dataset.theme = this.save.theme;

    if (this.view === 'home') {
      const home = document.createElement('div');
      home.className = 'pj-home';
      const heroSrc = publicAssetUrl('models/parking-jam/hero.png');
      const pct = Math.min(100, Math.round((this.save.unlockedLevel / TOTAL_PARKING_LEVELS) * 100));
      const totalStars = Object.values(this.save.starsByLevel).reduce((s, v) => s + v, 0);
      const chapter = Math.floor((this.save.level - 1) / 30) + 1;
      home.innerHTML = `
        <div class="pj-top">
          <button class="pj-hub-btn" data-act="hub">${SVG_BACK}<span>PocketGames</span></button>
          <div class="pj-chapter-chip">Ch. ${chapter} • ⭐ ${totalStars}</div>
          <button class="pj-icon-btn" data-act="settings" aria-label="Settings">${SVG_SETTINGS}</button>
        </div>
        <div class="pj-hero">
          <div class="pj-hero-stage">
            <div class="pj-hero-glow"></div>
            <img class="pj-hero-img" src="${heroSrc}" alt="Parking Jam 3D" draggable="false" />
            <span class="pj-edition-badge">3D DIORAMA</span>
          </div>
          <h1 class="pj-title">Parking Jam</h1>
          <p class="pj-sub">Slide 3D cars, taxis &amp; city buses out of the lot to free your sports car!</p>
          <div class="pj-home-progress">
            <div class="pj-home-progress-top">
              <span>🚦 Level <strong>${this.save.level}</strong> of ${TOTAL_PARKING_LEVELS}</span>
              <span>${pct}% Unlocked</span>
            </div>
            <div class="pj-progress-track"><div class="pj-progress-fill" style="width:${pct}%"></div></div>
          </div>
        </div>
        <div class="pj-actions">
          <button class="pj-play-cta" data-act="play"><span class="pj-cta-ic">▶</span><span>PLAY LEVEL ${this.save.level}</span></button>
          <div class="pj-home-grid">
            <button class="pj-sec-btn" data-act="levels"><span class="pj-sec-ic">🗺️</span><span>Levels (${TOTAL_PARKING_LEVELS})</span></button>
            <button class="pj-sec-btn" data-act="themes"><span class="pj-sec-ic">🎨</span><span>Themes</span></button>
            <button class="pj-sec-btn" data-act="settings"><span class="pj-sec-ic">🔊</span><span>Sound</span></button>
            <button class="pj-sec-btn" data-act="how"><span class="pj-sec-ic">❓</span><span>How to Play</span></button>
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
      play.className = 'pj-play';
      play.innerHTML = `
        <div class="pj-top">
          <button class="pj-icon-btn" data-act="home" aria-label="Home">${SVG_HOME}</button>
          <div class="pj-hud-center">
            <button class="pj-lvl-pill" data-act="levels" title="Select Level">
              <span class="pj-lvl-badge">LV</span>
              <span>${this.save.level}</span>
              <span class="pj-pace-stars" data-ref="stars"></span>
              <span style="font-size:0.75rem;opacity:0.75;">▾</span>
            </button>
            <div class="pj-moves-chip" data-ref="moves">Moves ${this.moves} • Par ${this.parMoves}</div>
          </div>
          <div class="pj-top-right">
            <button class="pj-icon-btn" data-act="themes" aria-label="Themes" title="Themes">🎨</button>
            <button class="pj-icon-btn" data-act="settings" aria-label="Settings">${SVG_SETTINGS}</button>
          </div>
        </div>
        <div class="pj-board-wrap"><canvas class="pj-canvas" data-ref="canvas"></canvas></div>
        <div class="pj-dock">
          <button class="pj-dock-btn is-undo" data-act="undo"><span>↩</span><span>Undo</span></button>
          <button class="pj-dock-btn is-reset" data-act="hint"><span>💡</span><span>Hint</span><span class="pj-badge">${this.freeHints > 0 ? this.freeHints : 'AD'}</span></button>
          <button class="pj-dock-btn is-skip" data-act="tow"><span>🚁</span><span>Tow</span><span class="pj-badge">${this.freeTows > 0 ? 'FREE' : 'AD'}</span></button>
          <button class="pj-dock-btn is-reset" data-act="reset"><span>↻</span></button>
        </div>
      `;
      this.rootEl.appendChild(play);
      this.canvas = play.querySelector<HTMLCanvasElement>('[data-ref="canvas"]');
      this.movesEl = play.querySelector('[data-ref="moves"]');
      this.paceStarsEl = play.querySelector('[data-ref="stars"]');
      this.updateMovesHud();

      play.addEventListener('click', (e) => {
        const act = (e.target as HTMLElement).closest<HTMLElement>('[data-act]')?.dataset.act;
        if (!act) return;
        this.audio.unlock();
        if (act === 'home') {
          this.view = 'home';
          this.render();
        } else if (act === 'levels') {
          this.audio.click();
          this.levelPage = Math.floor((this.save.level - 1) / 30);
          this.modal = 'levels';
          this.renderModal();
        } else if (act === 'themes') {
          this.modal = 'themes';
          this.renderModal();
        } else if (act === 'settings') {
          this.modal = 'settings';
          this.renderModal();
        } else if (act === 'undo') {
          const prev = this.history.pop();
          if (prev) {
            this.cars = prev;
            this.moves = Math.max(0, this.moves - 1);
            this.updateMovesHud();
            this.audio.undo();
            this.draw();
          }
        } else if (act === 'hint') void this.useHint();
        else if (act === 'tow') void this.armTowBooster();
        else if (act === 'reset') this.startLevel();
      });

      if (this.canvas) {
        this.scene3d = new ParkingJamScene3D(this.canvas, this.save.theme);

        this.canvas.addEventListener('pointerdown', (e) => {
          this.audio.unlock();
          if (this.exitRaf !== null || !this.scene3d) return;
          const boardPt = this.scene3d.clientToBoardCoords(e.clientX, e.clientY);
          const pickedId = this.scene3d.pickCarAtClientPoint(e.clientX, e.clientY);
          let hit = pickedId !== null ? this.cars.find((c) => c.id === pickedId) : undefined;
          if (!hit && boardPt) {
            const c = Math.floor(boardPt.col);
            const r = Math.floor(boardPt.row);
            hit = this.cars.find((car) => {
              for (let i = 0; i < car.len; i++) {
                const cr = car.dir === 'v' ? car.r + i : car.r;
                const cc = car.dir === 'h' ? car.c + i : car.c;
                if (cr === r && cc === c) return true;
              }
              return false;
            });
          }
          if (hit && this.towMode) {
            if (hit.hero) {
              this.audio.carBump(false, true);
              this.triggerBump(hit.id);
              return;
            }
            this.towMode = false;
            this.history.push(this.cars.map((x) => ({ ...x })));
            this.scene3d.spawnBumpSparks(hit.c + 0.5, hit.r + 0.5);
            this.cars = this.cars.filter((c) => c.id !== hit!.id);
            this.audio.heroEscapeFanfare();
            this.sdk.vibrate?.('heavy');
            this.updateMovesHud();
            this.syncBoosterDock();
            this.draw();
            this.checkWin();
            return;
          }
          if (hit && boardPt) {
            const idx = this.cars.indexOf(hit);
            if (idx >= 0) this.selectedCarIdx = idx;
            this.history.push(this.cars.map((x) => ({ ...x })));
            const bounds = this.getSlideBounds(hit);
            this.dragCar = {
              id: hit.id,
              startBoardCoord: hit.dir === 'h' ? boardPt.col : boardPt.row,
              origR: hit.r,
              origC: hit.c,
              minPos: bounds.min,
              maxPos: bounds.max,
              floatPos: hit.dir === 'h' ? hit.c : hit.r,
              hitBound: false,
            };
            this.audio.carGrab(hit.len >= 3, Boolean(hit.hero));
            this.canvas?.setPointerCapture?.(e.pointerId);
            this.draw();
          }
        });
        this.canvas.addEventListener('pointermove', (e) => {
          if (!this.dragCar || !this.scene3d) return;
          const car = this.cars.find((x) => x.id === this.dragCar!.id);
          if (!car) return;
          const boardPt = this.scene3d.clientToBoardCoords(e.clientX, e.clientY);
          if (!boardPt) return;

          const curCoord = car.dir === 'h' ? boardPt.col : boardPt.row;
          const rawDelta = curCoord - this.dragCar.startBoardCoord;
          const orig = car.dir === 'h' ? this.dragCar.origC : this.dragCar.origR;
          const desired = orig + rawDelta;
          const clamped = Math.max(this.dragCar.minPos, Math.min(this.dragCar.maxPos, desired));
          const atBound = Math.abs(desired - clamped) > 0.14;
          if (atBound && !this.dragCar.hitBound) {
            this.dragCar.hitBound = true;
            this.audio.carBump(car.len >= 3, Boolean(car.hero));
            const dirPos = desired > clamped;
            const sx = car.dir === 'h' ? (dirPos ? clamped + car.len : clamped) : car.c + 0.5;
            const sy = car.dir === 'v' ? (dirPos ? clamped + car.len : clamped) : car.r + 0.5;
            this.scene3d.spawnBumpSparks(sx, sy);
            this.triggerBump(car.id);
          } else if (!atBound) {
            this.dragCar.hitBound = false;
          }

          if (Math.abs(clamped - this.dragCar.floatPos) > 0.18) {
            const px = car.dir === 'h' ? clamped + (clamped > this.dragCar.floatPos ? 0.1 : car.len - 0.1) : car.c + 0.5;
            const py = car.dir === 'v' ? clamped + (clamped > this.dragCar.floatPos ? 0.1 : car.len - 0.1) : car.r + 0.5;
            this.scene3d.spawnExhaustPuff(px, py);
          }

          this.dragCar.floatPos = clamped;
          const snapped = Math.round(clamped);
          if (car.dir === 'h' && car.c !== snapped) {
            car.c = snapped;
            this.audio.carSlideStep(car.len >= 3);
          } else if (car.dir === 'v' && car.r !== snapped) {
            car.r = snapped;
            this.audio.carSlideStep(car.len >= 3);
          }
          this.draw();
        });
        this.canvas.addEventListener('pointerup', () => {
          if (!this.dragCar) return;
          const car = this.cars.find((x) => x.id === this.dragCar!.id);
          const dc = this.dragCar;
          this.dragCar = null;
          if (car) {
            if (car.dir === 'h') car.c = Math.round(dc.floatPos);
            else car.r = Math.round(dc.floatPos);
          }
          this.draw();
          if (car && (car.r !== dc.origR || car.c !== dc.origC)) {
            this.moves += 1;
            this.updateMovesHud();
            this.audio.carSnap();
            this.sdk.vibrate?.('light');
            this.checkWin();
          } else {
            this.history.pop();
          }
        });

        const wrap = this.canvas.parentElement;
        if (wrap) {
          this.resizeObs = new ResizeObserver(() => window.requestAnimationFrame(() => this.resize()));
          this.resizeObs.observe(wrap);
        }
        this.resize();
      }
    }
    this.renderModal();
  }

  private renderModal(): void {
    this.rootEl.querySelector('.pj-modal-backdrop')?.remove();
    this.scene3d?.setRenderPaused(this.modal !== 'none');
    if (this.modal === 'none') return;
    const bg = document.createElement('div');
    bg.className = 'pj-modal-backdrop';
    bg.setAttribute('role', 'dialog');
    bg.setAttribute('aria-modal', 'true');
    const card = document.createElement('div');
    card.className = 'pj-modal';

    if (this.modal === 'levels') {
      const pageSize = 30;
      const totalPages = Math.ceil(TOTAL_PARKING_LEVELS / pageSize);
      const start = this.levelPage * pageSize + 1;
      const end = Math.min(TOTAL_PARKING_LEVELS, start + pageSize - 1);
      const tabs = Array.from({ length: totalPages }, (_, p) => {
        const s = p * pageSize + 1;
        const e = Math.min(TOTAL_PARKING_LEVELS, s + pageSize - 1);
        return `<button class="pj-page-tab ${p === this.levelPage ? 'is-active' : ''}" data-page="${p}">${s}–${e}</button>`;
      }).join('');
      const buttons = Array.from({ length: end - start + 1 }, (_, idx) => {
        const lv = start + idx;
        const unlocked = lv <= this.save.unlockedLevel;
        const active = lv === this.save.level;
        const st = this.save.starsByLevel[lv] ?? 0;
        const starsHtml = unlocked && st > 0 ? `<div style="font-size:0.55rem;line-height:1;color:#fbbf24;margin-top:2px;">${'★'.repeat(st)}</div>` : '';
        return `<button class="pj-lvl-cell ${active ? 'is-active' : ''}" ${unlocked ? `data-lv="${lv}"` : 'disabled'} style="padding:7px 4px;font-size:0.82rem;opacity:${unlocked ? '1' : '0.42'};display:flex;flex-direction:column;align-items:center;justify-content:center;"><span>${unlocked ? lv : '🔒'}</span>${starsHtml}</button>`;
      }).join('');
      card.innerHTML = `
        <div class="pj-modal-head"><h2 class="pj-modal-title">Select Level (${TOTAL_PARKING_LEVELS})</h2><button class="pj-close" data-close="1">✕</button></div>
        <div class="pj-page-tabs">${tabs}</div>
        <div class="pj-level-grid" style="grid-template-columns:repeat(5,1fr);">${buttons}</div>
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
        if (!lvStr) return;
        this.audio.click();
        this.save.level = Number(lvStr);
        this.persist();
        this.startLevel();
      });
    } else if (this.modal === 'themes') {
      card.innerHTML = `
        <div class="pj-modal-head"><h2 class="pj-modal-title">Themes</h2><button class="pj-close" data-close="1">✕</button></div>
        ${THEMES.map((t) => `<button class="pj-theme-opt ${this.save.theme === t.id ? 'is-active' : ''}" style="display:flex;align-items:center;justify-content:space-between;padding:11px 14px;" data-tid="${t.id}"><span>${t.name}</span><span style="display:inline-flex;gap:5px;">${t.swatches.map((s) => `<span style="width:16px;height:16px;border-radius:50%;background:${s};border:1.5px solid rgba(255,255,255,0.7);"></span>`).join('')}</span></button>`).join('')}
      `;
      card.addEventListener('click', (e) => {
        const tid = (e.target as HTMLElement).closest<HTMLElement>('[data-tid]')?.dataset.tid as ThemeId | undefined;
        if (!tid) return;
        this.save.theme = tid;
        this.rootEl.dataset.theme = tid;
        this.audio.setTheme(tid);
        this.persist();
        const chip = this.rootEl.querySelector('.pj-chapter-chip');
        if (chip) {
          const ch = Math.floor((this.save.level - 1) / 30) + 1;
          const tName = THEMES.find((t) => t.id === tid)?.name ?? THEMES[0].name;
          chip.textContent = `Ch. ${ch} • ${tName}`;
        }
        this.draw();
        this.renderModal();
      });
    } else if (this.modal === 'settings') {
      card.innerHTML = `
        <div class="pj-modal-head"><h2 class="pj-modal-title">Sound &amp; Settings</h2><button class="pj-close" data-close="1">✕</button></div>
        <label style="font-weight:800;font-size:0.86rem;">Background Music<input style="width:100%;" type="range" min="0" max="100" value="${Math.round(this.save.bgmVolume * 100)}" data-s="bgm"/></label>
        <label style="font-weight:800;font-size:0.86rem;">Sound Effects<input style="width:100%;" type="range" min="0" max="100" value="${Math.round(this.save.sfxVolume * 100)}" data-s="sfx"/></label>
        <button class="pj-btn-sec" data-act="mute">${this.save.muted ? 'Unmute All' : 'Mute All'}</button>
        <button class="pj-btn-sec" data-act="themes">Switch Theme</button>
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
        <div class="pj-modal-head"><h2 class="pj-modal-title">How to Play</h2><button class="pj-close" data-close="1">✕</button></div>
        <p style="margin:0;font-weight:700;font-size:0.9rem;line-height:1.45;">Drag 3D cars, taxis, and city buses forward or backward along their lanes to open the road for the red sports car to zoom out the <strong>EXIT</strong> gate!</p>
        <button class="pj-btn-primary" data-close="1">Got It!</button>
      `;
    } else if (this.modal === 'win') {
      const stars = this.moves <= this.parMoves + 2 ? 3 : this.moves <= this.parMoves + 6 ? 2 : 1;
      const rating = stars === 3 ? 'PERFECT ESCAPE!' : stars === 2 ? 'SMOOTH DRIVE!' : 'LOT CLEARED!';
      const pct = Math.min(100, Math.round((this.save.unlockedLevel / TOTAL_PARKING_LEVELS) * 100));
      card.classList.add('pj-modal-win');
      card.innerHTML = `
        <div class="pj-win-header">
          <div class="pj-win-checkers"></div>
          <div class="pj-win-badge">🏁 ${rating}</div>
          <h2 class="pj-win-title">Level ${this.clearedLevel} Cleared!</h2>
          <div class="pj-stars-stage" aria-label="${stars} out of 3 stars">
            ${[1, 2, 3].map((n) => `<span class="pj-star ${n <= stars ? 'is-lit' : ''}" style="--d:${n * 95}ms">★</span>`).join('')}
          </div>
        </div>
        <div class="pj-win-body">
          <div class="pj-stat-row">
            <div class="pj-stat-tile is-moves"><span>Your Moves</span><strong>${this.moves}</strong></div>
            <div class="pj-stat-tile is-par"><span>Target Par</span><strong>${this.parMoves}</strong></div>
            <div class="pj-stat-tile is-prog"><span>Campaign</span><strong>${pct}%</strong></div>
          </div>
          <div class="pj-progress-track"><div class="pj-progress-fill" style="width:${pct}%"></div></div>
          <div class="pj-win-actions">
            <button class="pj-btn-primary" data-act="next">▶ Next Level (${this.save.level}) →</button>
            <div class="pj-win-subrow">
              <button class="pj-btn-sec" data-act="replay">↺ Replay</button>
              <button class="pj-btn-sec" data-act="levels">🗺️ Levels</button>
            </div>
          </div>
        </div>
      `;
      card.addEventListener('click', (e) => {
        const act = (e.target as HTMLElement).closest<HTMLElement>('[data-act]')?.dataset.act;
        if (act === 'next') {
          void this.sdk.showInterstitial('parking_jam_next_level').then(() => this.startLevel());
        } else if (act === 'replay') {
          this.audio.click();
          this.save.level = this.clearedLevel;
          this.persist();
          this.startLevel();
        } else if (act === 'levels') {
          this.audio.click();
          this.levelPage = Math.floor((this.save.level - 1) / 30);
          this.modal = 'levels';
          this.renderModal();
        }
      });
    }

    bg.addEventListener('click', (e) => {
      if ((e.target === bg && this.modal !== 'win') || (e.target as HTMLElement).closest('[data-close]')) {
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
    const w = Math.max(240, Math.ceil(rect.width));
    const h = Math.max(240, Math.ceil(rect.height));
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    this.scene3d?.resize(w, h);
    this.draw();
  }

  private draw(): void {
    if (!this.scene3d) return;
    const hero = this.cars.find((c) => c.hero);
    const heroClearFrac = hero && hero.c >= 3 ? 0.35 : 0;

    const carInfos = this.cars.map((car) => {
      const isDragged = this.dragCar?.id === car.id;
      const drawC =
        isDragged && car.dir === 'h'
          ? this.dragCar!.floatPos
          : car.hero && this.exitZoom > 0
            ? car.c + this.exitZoom * 3.8
            : car.c;
      const drawR = isDragged && car.dir === 'v' ? this.dragCar!.floatPos : car.r;
      const braking = this.bumpCarId === car.id || Boolean(isDragged && this.dragCar?.hitBound);
      const paint = CAR_PAINTS[car.color] ?? CAR_PAINTS['#38bdf8'];
      return {
        car,
        paint,
        drawC,
        drawR,
        braking,
        selected: isDragged,
        bumpOffset: this.bumpCarId === car.id ? 1 : 0,
      };
    });

    this.scene3d.syncState({
      theme: this.save.theme,
      cars: carInfos,
      exitZoom: this.exitZoom,
      heroClearFrac,
    });
  }

  destroy(): void {
    if (this.exitRaf !== null) window.cancelAnimationFrame(this.exitRaf);
    if (this.bumpTimer !== null) window.clearTimeout(this.bumpTimer);
    this.scene3d?.dispose();
    this.scene3d = null;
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
