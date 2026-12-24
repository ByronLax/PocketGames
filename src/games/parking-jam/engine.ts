import { ArcadeAudio } from '../../sdk/arcadeAudio';
import type { GameSdk } from '../../sdk/gameSdk';
import './parking-jam.css';

type ThemeId = 'toy-city' | 'harbor' | 'night-drive';
type ViewMode = 'home' | 'play';
type ModalMode = 'none' | 'themes' | 'settings' | 'how' | 'win';

const STORAGE_KEY = 'pocketgames.parking-jam.v1';

const THEMES: { id: ThemeId; name: string; palette: string; swatches: string[] }[] = [
  { id: 'toy-city', name: 'Toy City', palette: 'sunny', swatches: ['#bae6fd', '#f43f5e', '#4ade80'] },
  { id: 'harbor', name: 'Harbor Boats', palette: 'ocean', swatches: ['#38bdf8', '#0284c7', '#f59e0b'] },
  { id: 'night-drive', name: 'Night Drive', palette: 'neon', swatches: ['#1e1b4b', '#38bdf8', '#818cf8'] },
];

interface Car {
  id: number;
  r: number;
  c: number;
  len: number;
  dir: 'h' | 'v';
  color: string;
  hero?: boolean;
}

interface DustPuff {
  x: number;
  y: number;
  r: number;
  life: number;
}

// Every level below is hand-verified & BFS-solvable!
const LEVELS: Car[][] = [
  // Level 1: 4 cars — warm-up
  [
    { id: 0, r: 2, c: 0, len: 2, dir: 'h', color: '#f43f5e', hero: true },
    { id: 1, r: 1, c: 2, len: 3, dir: 'v', color: '#38bdf8' },
    { id: 2, r: 0, c: 3, len: 2, dir: 'h', color: '#4ade80' },
    { id: 3, r: 4, c: 1, len: 2, dir: 'h', color: '#facc15' },
  ],
  // Level 2: 5 cars
  [
    { id: 0, r: 2, c: 1, len: 2, dir: 'h', color: '#f43f5e', hero: true },
    { id: 1, r: 0, c: 3, len: 3, dir: 'v', color: '#38bdf8' },
    { id: 2, r: 3, c: 2, len: 2, dir: 'h', color: '#c084fc' },
    { id: 3, r: 0, c: 0, len: 2, dir: 'v', color: '#4ade80' },
    { id: 4, r: 4, c: 4, len: 2, dir: 'v', color: '#fb923c' },
  ],
  // Level 3: 6 cars — fixed & verified solvable (orange left -> green down -> yellow left -> blue down -> hero out!)
  [
    { id: 0, r: 2, c: 0, len: 2, dir: 'h', color: '#f43f5e', hero: true },
    { id: 1, r: 0, c: 2, len: 3, dir: 'v', color: '#38bdf8' },
    { id: 2, r: 3, c: 1, len: 2, dir: 'h', color: '#facc15' },
    { id: 3, r: 1, c: 4, len: 3, dir: 'v', color: '#4ade80' },
    { id: 4, r: 0, c: 3, len: 2, dir: 'h', color: '#c084fc' },
    { id: 5, r: 4, c: 3, len: 2, dir: 'h', color: '#fb923c' },
  ],
  // Level 4: 7 cars — fixed & verified solvable (yellow left -> teal right -> blue down -> teal left -> purple down -> hero out!)
  [
    { id: 0, r: 2, c: 1, len: 2, dir: 'h', color: '#f43f5e', hero: true },
    { id: 1, r: 0, c: 0, len: 3, dir: 'v', color: '#4ade80' },
    { id: 2, r: 0, c: 3, len: 3, dir: 'v', color: '#38bdf8' },
    { id: 3, r: 3, c: 2, len: 2, dir: 'h', color: '#facc15' },
    { id: 4, r: 1, c: 5, len: 3, dir: 'v', color: '#c084fc' },
    { id: 5, r: 4, c: 0, len: 2, dir: 'v', color: '#fb923c' },
    { id: 6, r: 5, c: 3, len: 2, dir: 'h', color: '#2dd4bf' },
  ],
  // Level 5: 7 cars — verified solvable (purple left -> yellow down -> green right -> blue up -> hero out!)
  [
    { id: 0, r: 2, c: 0, len: 2, dir: 'h', color: '#f43f5e', hero: true },
    { id: 1, r: 1, c: 2, len: 2, dir: 'v', color: '#38bdf8' },
    { id: 2, r: 0, c: 1, len: 3, dir: 'h', color: '#4ade80' },
    { id: 3, r: 0, c: 4, len: 3, dir: 'v', color: '#facc15' },
    { id: 4, r: 3, c: 1, len: 3, dir: 'h', color: '#c084fc' },
    { id: 5, r: 3, c: 5, len: 3, dir: 'v', color: '#fb923c' },
    { id: 6, r: 4, c: 2, len: 2, dir: 'v', color: '#2dd4bf' },
  ],
  // Level 6: 8 cars — clever double-unlock (teal right -> orange down -> yellow left -> blue down -> purple left -> green up -> hero out!)
  [
    { id: 0, r: 2, c: 0, len: 2, dir: 'h', color: '#f43f5e', hero: true },
    { id: 1, r: 0, c: 2, len: 3, dir: 'v', color: '#38bdf8' },
    { id: 2, r: 3, c: 1, len: 2, dir: 'h', color: '#facc15' },
    { id: 3, r: 2, c: 4, len: 2, dir: 'v', color: '#4ade80' },
    { id: 4, r: 0, c: 3, len: 2, dir: 'h', color: '#c084fc' },
    { id: 5, r: 1, c: 5, len: 3, dir: 'v', color: '#fb923c' },
    { id: 6, r: 5, c: 2, len: 2, dir: 'h', color: '#2dd4bf' },
    { id: 7, r: 4, c: 0, len: 2, dir: 'v', color: '#f472b6' },
  ],
];

interface SaveData {
  level: number;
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
  private audio: ArcadeAudio;
  private save: SaveData;

  private view: ViewMode = 'home';
  private modal: ModalMode = 'none';
  private cars: Car[] = [];
  private history: Car[][] = [];
  private moves = 0;
  private dragCar: {
    id: number;
    startX: number;
    startY: number;
    origR: number;
    origC: number;
    minPos: number;
    maxPos: number;
    floatPos: number;
    hitBound: boolean;
  } | null = null;
  private puffs: DustPuff[] = [];
  private exitZoom = 0;
  private exitRaf: number | null = null;
  private selectedCarIdx = 0;
  private bumpCarId: number | null = null;
  private bumpTimer: number | null = null;

  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private movesEl: HTMLElement | null = null;
  private resizeObs: ResizeObserver | null = null;
  private boardPx = 320;
  private cellPx = 53;

  private unsubAd: (() => void) | null = null;
  private unsubBack: (() => void) | null = null;
  private unsubGamepad: (() => void) | null = null;

  constructor(container: HTMLElement, sdk: GameSdk) {
    this.container = container;
    this.sdk = sdk;
    this.save = this.loadSave();
    const pal = THEMES.find((t) => t.id === this.save.theme)?.palette ?? 'sunny';
    this.audio = new ArcadeAudio(this.save.muted, this.save.sfxVolume, this.save.bgmVolume, pal, 'funky');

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
        return {
          level: typeof p.level === 'number' && p.level >= 1 ? p.level : 1,
          theme: p.theme && THEMES.some((t) => t.id === p.theme) ? p.theme : 'toy-city',
          muted: Boolean(p.muted),
          sfxVolume: typeof p.sfxVolume === 'number' ? p.sfxVolume : 0.85,
          bgmVolume: typeof p.bgmVolume === 'number' ? p.bgmVolume : 0.4,
        };
      }
    } catch {
      // ignore
    }
    return { level: 1, theme: 'toy-city', muted: false, sfxVolume: 0.85, bgmVolume: 0.4 };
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
    const template = LEVELS[(this.save.level - 1) % LEVELS.length];
    this.cars = template.map((c) => ({ ...c }));
    this.history = [];
    this.puffs = [];
    this.exitZoom = 0;
    this.moves = 0;
    this.selectedCarIdx = 0;
    this.view = 'play';
    this.modal = 'none';
    this.render();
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
    }, 140);
  }

  private nudgeCar(car: Car, dr: number, dc: number): void {
    const nr = car.r + dr;
    const nc = car.c + dc;
    if (!this.canPlaceCar(car, nr, nc)) {
      this.audio.tone(240, 200, 0.08, 'sawtooth', 0.14);
      this.sdk.vibrate?.('light');
      this.triggerBump(car.id);
      return;
    }
    this.history.push(this.cars.map((x) => ({ ...x })));
    car.r = nr;
    car.c = nc;
    this.moves += 1;
    if (this.movesEl) this.movesEl.textContent = `Moves ${this.moves}`;
    this.audio.tone(320, 440, 0.06, 'triangle', 0.16);
    this.sdk.vibrate?.('light');
    this.draw();
    this.checkWin();
  }

  private checkWin(): void {
    const hero = this.cars.find((c) => c.hero);
    if (hero && hero.c + hero.len === 6 && this.exitRaf === null) {
      this.audio.fanfare();
      this.sdk.vibrate?.('success');
      this.save.level += 1;
      this.persist();
      this.sdk.reportScore(this.save.level);

      // Smooth celebratory Hero Zoom-Out animation through the EXIT gate!
      let last = performance.now();
      const stepZoom = (now: number) => {
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        this.exitZoom = Math.min(1, this.exitZoom + dt * 3.2);
        this.puffs.push({
          x: (hero.c + this.exitZoom * 2.4) * this.cellPx + 8,
          y: (hero.r + 0.5) * this.cellPx + (Math.random() - 0.5) * 10,
          r: 5 + Math.random() * 4,
          life: 0.9,
        });
        for (let i = this.puffs.length - 1; i >= 0; i--) {
          this.puffs[i].life -= dt * 2.4;
          if (this.puffs[i].life <= 0) this.puffs.splice(i, 1);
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
    this.rootEl.innerHTML = '';
    this.rootEl.dataset.theme = this.save.theme;

    if (this.view === 'home') {
      const home = document.createElement('div');
      home.className = 'pj-home';
      home.innerHTML = `
        <div class="pj-top">
          <button class="pj-hub-btn" data-act="hub">${SVG_BACK}<span>PocketGames</span></button>
          <button class="pj-icon-btn" data-act="settings" aria-label="Settings">${SVG_SETTINGS}</button>
        </div>
        <div class="pj-hero">
          <div class="pj-logo">
            <svg width="72" height="72" viewBox="0 0 80 80">
              <rect x="10" y="28" width="44" height="24" rx="9" fill="#f43f5e"/>
              <rect x="20" y="33" width="22" height="14" rx="4" fill="#ffe4e6"/>
              <rect x="58" y="10" width="14" height="42" rx="6" fill="#38bdf8"/>
            </svg>
          </div>
          <h1 class="pj-title">Parking Jam</h1>
          <p class="pj-sub">Slide blocking cars out of the way and guide the red hero car to the EXIT!</p>
          <div style="font-weight:800;">Level ${this.save.level}</div>
        </div>
        <div class="pj-actions">
          <button class="pj-play-cta" data-act="play">PLAY LEVEL ${this.save.level}</button>
          <div class="pj-home-grid">
            <button class="pj-sec-btn" data-act="themes">Themes</button>
            <button class="pj-sec-btn" data-act="settings">Sound</button>
            <button class="pj-sec-btn" data-act="how">How to Play</button>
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
        else if (act === 'themes' || act === 'settings' || act === 'how') {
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
          <div style="text-align:center;">
            <div style="font-family:var(--pg-font-display,'Fredoka',sans-serif);font-size:1.25rem;">Level ${this.save.level}</div>
            <div style="font-size:0.8rem;font-weight:800;color:var(--pj-muted);" data-ref="moves">Moves ${this.moves}</div>
          </div>
          <div style="display:flex;gap:6px;">
            <button class="pj-icon-btn" data-act="themes" aria-label="Themes" title="Themes">🎨</button>
            <button class="pj-icon-btn" data-act="settings" aria-label="Settings">${SVG_SETTINGS}</button>
          </div>
        </div>
        <div class="pj-board-wrap"><canvas class="pj-canvas" data-ref="canvas"></canvas></div>
        <div class="pj-dock">
          <button class="pj-dock-btn" data-act="undo">Undo</button>
          <button class="pj-dock-btn" data-act="reset">Reset</button>
          <button class="pj-dock-btn" data-act="skip">Skip<span class="pj-badge">AD</span></button>
        </div>
      `;
      this.rootEl.appendChild(play);
      this.canvas = play.querySelector<HTMLCanvasElement>('[data-ref="canvas"]');
      this.ctx = this.canvas?.getContext('2d') ?? null;
      this.movesEl = play.querySelector('[data-ref="moves"]');

      play.addEventListener('click', (e) => {
        const act = (e.target as HTMLElement).closest<HTMLElement>('[data-act]')?.dataset.act;
        if (!act) return;
        this.audio.unlock();
        if (act === 'home') {
          this.view = 'home';
          this.render();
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
            if (this.movesEl) this.movesEl.textContent = `Moves ${this.moves}`;
            this.audio.click();
            this.draw();
          }
        } else if (act === 'reset') this.startLevel();
        else if (act === 'skip') {
          void this.sdk.requestRewarded('parking_jam_skip').then((res) => {
            if (res !== 'dismissed') {
              this.save.level += 1;
              this.persist();
              this.startLevel();
            }
          });
        }
      });

      if (this.canvas) {
        this.canvas.addEventListener('pointerdown', (e) => {
          this.audio.unlock();
          const rect = this.canvas!.getBoundingClientRect();
          const c = Math.floor((e.clientX - rect.left) / this.cellPx);
          const r = Math.floor((e.clientY - rect.top) / this.cellPx);
          const hit = this.cars.find((car) => {
            for (let i = 0; i < car.len; i++) {
              const cr = car.dir === 'v' ? car.r + i : car.r;
              const cc = car.dir === 'h' ? car.c + i : car.c;
              if (cr === r && cc === c) return true;
            }
            return false;
          });
          if (hit && this.exitRaf === null) {
            this.history.push(this.cars.map((x) => ({ ...x })));
            const bounds = this.getSlideBounds(hit);
            this.dragCar = {
              id: hit.id,
              startX: e.clientX,
              startY: e.clientY,
              origR: hit.r,
              origC: hit.c,
              minPos: bounds.min,
              maxPos: bounds.max,
              floatPos: hit.dir === 'h' ? hit.c : hit.r,
              hitBound: false,
            };
            this.canvas?.setPointerCapture?.(e.pointerId);
          }
        });
        this.canvas.addEventListener('pointermove', (e) => {
          if (!this.dragCar) return;
          const car = this.cars.find((x) => x.id === this.dragCar!.id);
          if (!car) return;
          const rawDelta =
            car.dir === 'h'
              ? (e.clientX - this.dragCar.startX) / this.cellPx
              : (e.clientY - this.dragCar.startY) / this.cellPx;
          const orig = car.dir === 'h' ? this.dragCar.origC : this.dragCar.origR;
          const desired = orig + rawDelta;
          const clamped = Math.max(this.dragCar.minPos, Math.min(this.dragCar.maxPos, desired));
          const atBound = Math.abs(desired - clamped) > 0.14;
          if (atBound && !this.dragCar.hitBound) {
            this.dragCar.hitBound = true;
            this.audio.tone(220, 180, 0.06, 'sawtooth', 0.11);
            this.triggerBump(car.id);
          } else if (!atBound) {
            this.dragCar.hitBound = false;
          }

          if (Math.abs(clamped - this.dragCar.floatPos) > 0.12) {
            const px =
              car.dir === 'h'
                ? (clamped + (clamped > this.dragCar.floatPos ? 0 : car.len)) * this.cellPx
                : (car.c + 0.5) * this.cellPx;
            const py =
              car.dir === 'v'
                ? (clamped + (clamped > this.dragCar.floatPos ? 0 : car.len)) * this.cellPx
                : (car.r + 0.5) * this.cellPx;
            this.puffs.push({ x: px, y: py, r: 4 + Math.random() * 3, life: 0.75 });
            if (this.puffs.length > 14) this.puffs.shift();
          }

          this.dragCar.floatPos = clamped;
          const snapped = Math.round(clamped);
          if (car.dir === 'h' && car.c !== snapped) {
            car.c = snapped;
            this.audio.tone(340, 420, 0.04, 'triangle', 0.11);
          } else if (car.dir === 'v' && car.r !== snapped) {
            car.r = snapped;
            this.audio.tone(340, 420, 0.04, 'triangle', 0.11);
          }
          for (let i = this.puffs.length - 1; i >= 0; i--) {
            this.puffs[i].life -= 0.06;
            if (this.puffs[i].life <= 0) this.puffs.splice(i, 1);
          }
          this.draw();
        });
        this.canvas.addEventListener('pointerup', () => {
          if (!this.dragCar) return;
          const car = this.cars.find((x) => x.id === this.dragCar!.id);
          const dc = this.dragCar;
          this.dragCar = null;
          this.puffs = [];
          if (car) {
            if (car.dir === 'h') car.c = Math.round(dc.floatPos);
            else car.r = Math.round(dc.floatPos);
          }
          this.draw();
          if (car && (car.r !== dc.origR || car.c !== dc.origC)) {
            this.moves += 1;
            if (this.movesEl) this.movesEl.textContent = `Moves ${this.moves}`;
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
    if (this.modal === 'none') return;
    const bg = document.createElement('div');
    bg.className = 'pj-modal-backdrop';
    bg.setAttribute('role', 'dialog');
    bg.setAttribute('aria-modal', 'true');
    const card = document.createElement('div');
    card.className = 'pj-modal';

    if (this.modal === 'themes') {
      card.innerHTML = `
        <div class="pj-modal-head"><h2 class="pj-modal-title">Themes</h2><button class="pj-close" data-close="1">✕</button></div>
        ${THEMES.map((t) => `<button class="pj-btn-sec" style="display:flex;align-items:center;justify-content:space-between;padding:11px 14px;border:${this.save.theme === t.id ? '2px solid var(--pj-accent)' : '1.5px solid var(--pj-border)'}" data-tid="${t.id}"><span>${t.name}</span><span style="display:inline-flex;gap:5px;">${t.swatches.map((s) => `<span style="width:16px;height:16px;border-radius:50%;background:${s};border:1.5px solid rgba(255,255,255,0.7);"></span>`).join('')}</span></button>`).join('')}
      `;
      card.addEventListener('click', (e) => {
        const tid = (e.target as HTMLElement).closest<HTMLElement>('[data-tid]')?.dataset.tid as ThemeId | undefined;
        if (!tid) return;
        this.save.theme = tid;
        this.rootEl.dataset.theme = tid;
        this.audio.setPalette(THEMES.find((t) => t.id === tid)?.palette ?? 'sunny');
        this.persist();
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
        <p style="margin:0;font-weight:700;font-size:0.9rem;line-height:1.45;">Drag vehicles forward or backward along their lanes to clear a path for the red car to reach the <strong>EXIT</strong> arrow on the right!</p>
        <button class="pj-btn-primary" data-close="1">Got It!</button>
      `;
    } else if (this.modal === 'win') {
      card.innerHTML = `
        <div class="pj-modal-head"><h2 class="pj-modal-title">Jam Cleared!</h2></div>
        <p style="margin:0;font-weight:800;">Escaped in ${this.moves} moves!</p>
        <button class="pj-btn-primary" data-act="next">Next Level →</button>
      `;
      card.addEventListener('click', (e) => {
        if ((e.target as HTMLElement).closest('[data-act="next"]')) {
          void this.sdk.showInterstitial('parking_jam_next_level').then(() => this.startLevel());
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
    const side = Math.max(220, Math.floor(Math.min(rect.width - 8, rect.height - 8)));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.boardPx = side;
    this.cellPx = side / 6;
    this.canvas.style.width = `${side}px`;
    this.canvas.style.height = `${side}px`;
    this.canvas.width = Math.floor(side * dpr);
    this.canvas.height = Math.floor(side * dpr);
    this.ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.draw();
  }

  private draw(): void {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const cs = this.cellPx;
    ctx.clearRect(0, 0, this.boardPx, this.boardPx);

    // Sidewalk curb outer frame
    ctx.fillStyle = this.save.theme === 'harbor' ? '#0891b2' : '#94a3b8';
    ctx.beginPath();
    ctx.roundRect(0, 0, this.boardPx, this.boardPx, 20);
    ctx.fill();

    // Recessed asphalt lot
    ctx.fillStyle = this.save.theme === 'harbor' ? '#0e7490' : '#334155';
    ctx.beginPath();
    ctx.roundRect(5, 5, this.boardPx - 10, this.boardPx - 10, 15);
    ctx.fill();

    // Painted asphalt lane dashes
    ctx.save();
    ctx.setLineDash([7, 7]);
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 1.6;
    for (let i = 1; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(i * cs, 8);
      ctx.lineTo(i * cs, this.boardPx - 8);
      ctx.moveTo(8, i * cs);
      ctx.lineTo(this.boardPx - 8, i * cs);
      ctx.stroke();
    }
    ctx.restore();

    // Striped yellow-black EXIT barrier arch on Row 2 right edge
    const exitY = 2 * cs + 4;
    const exitH = cs - 8;
    ctx.fillStyle = '#facc15';
    ctx.fillRect(this.boardPx - 7, exitY - 6, 7, 6);
    ctx.fillRect(this.boardPx - 7, exitY + exitH, 7, 6);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(this.boardPx - 7, exitY - 3, 7, 3);
    ctx.fillRect(this.boardPx - 7, exitY + exitH + 3, 7, 3);

    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.roundRect(this.boardPx - 24, exitY, 24, exitH, [8, 0, 0, 8]);
    ctx.fill();
    ctx.save();
    ctx.translate(this.boardPx - 12, 2.5 * cs);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 10px Nunito, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('EXIT', 0, 0);
    ctx.restore();

    // Exhaust / tire dust puffs
    for (const pf of this.puffs) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pf.life * 0.55);
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.arc(pf.x, pf.y, pf.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Draw cute 3D toy vehicles with smooth pixel drag, wheels, roof shine, windshields & headlights!
    for (const car of this.cars) {
      const isDragged = this.dragCar?.id === car.id;
      const drawC =
        isDragged && car.dir === 'h'
          ? this.dragCar!.floatPos
          : car.hero && this.exitZoom > 0
            ? car.c + this.exitZoom * 2.5
            : car.c;
      const drawR = isDragged && car.dir === 'v' ? this.dragCar!.floatPos : car.r;
      const bump = this.bumpCarId === car.id ? 3.5 : 0;
      const x = drawC * cs + 6 + (car.dir === 'h' ? bump : 0);
      const y = drawR * cs + 6 + (car.dir === 'v' ? bump : 0);
      const w = (car.dir === 'h' ? car.len : 1) * cs - 12;
      const h = (car.dir === 'v' ? car.len : 1) * cs - 12;

      // Rubber wheels peeking out
      ctx.fillStyle = '#0f172a';
      if (car.dir === 'h') {
        ctx.fillRect(x + 8, y - 2.5, 11, 4);
        ctx.fillRect(x + w - 19, y - 2.5, 11, 4);
        ctx.fillRect(x + 8, y + h - 1.5, 11, 4);
        ctx.fillRect(x + w - 19, y + h - 1.5, 11, 4);
      } else {
        ctx.fillRect(x - 2.5, y + 8, 4, 11);
        ctx.fillRect(x - 2.5, y + h - 19, 4, 11);
        ctx.fillRect(x + w - 1.5, y + 8, 4, 11);
        ctx.fillRect(x + w - 1.5, y + h - 19, 4, 11);
      }

      // Ground drop shadow
      ctx.fillStyle = 'rgba(0,0,0,0.34)';
      ctx.beginPath();
      ctx.roundRect(x, y + 4, w, h, 12);
      ctx.fill();

      // Car body
      ctx.fillStyle = car.color;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 12);
      ctx.fill();

      // Glossy top rim
      ctx.fillStyle = 'rgba(255,255,255,0.24)';
      ctx.beginPath();
      ctx.roundRect(x + 3, y + 2, w - 6, 5, 4);
      ctx.fill();

      // Cabin roof & front windshield tint
      ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
      ctx.beginPath();
      ctx.roundRect(x + 8, y + 8, w - 16, h - 16, 6);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      if (car.dir === 'h') {
        ctx.fillRect(x + w - 14, y + 10, 5, h - 20);
        // Yellow headlights on right front + red brake lights on left rear
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(x + w - 4, y + 7, 4, 6);
        ctx.fillRect(x + w - 4, y + h - 13, 4, 6);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(x, y + 7, 3, 6);
        ctx.fillRect(x, y + h - 13, 3, 6);
      } else {
        ctx.fillRect(x + 10, y + h - 14, w - 20, 5);
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(x + 7, y + h - 4, 6, 4);
        ctx.fillRect(x + w - 13, y + h - 4, 6, 4);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(x + 7, y, 6, 3);
        ctx.fillRect(x + w - 13, y, 6, 3);
      }

      if (car.hero) {
        ctx.fillStyle = '#ffffff';
        ctx.font = '900 13px Fredoka, Nunito, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('GO →', x + w / 2, y + h / 2 + 1);
      }
    }
  }

  destroy(): void {
    if (this.exitRaf !== null) window.cancelAnimationFrame(this.exitRaf);
    if (this.bumpTimer !== null) window.clearTimeout(this.bumpTimer);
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
