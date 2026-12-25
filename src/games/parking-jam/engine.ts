import { ArcadeAudio } from '../../sdk/arcadeAudio';
import type { GameSdk } from '../../sdk/gameSdk';
import './parking-jam.css';

type ThemeId = 'toy-city' | 'harbor' | 'night-drive';
type ViewMode = 'home' | 'play';
type ModalMode = 'none' | 'levels' | 'themes' | 'settings' | 'how' | 'win';

const STORAGE_KEY = 'pocketgames.parking-jam.v1';
const LOT_PAD = 14;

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
    light: '#fda4af',
    base: '#f43f5e',
    dark: '#be123c',
    chassis: '#881337',
    accent: '#ffffff',
    kind: 'sports',
  },
  '#38bdf8': {
    light: '#bae6fd',
    base: '#0ea5e9',
    dark: '#0369a1',
    chassis: '#0c4a6e',
    accent: '#e0f2fe',
    kind: 'suv',
  },
  '#4ade80': {
    light: '#bbf7d0',
    base: '#22c55e',
    dark: '#15803d',
    chassis: '#14532d',
    accent: '#dcfce7',
    kind: 'sedan',
  },
  '#facc15': {
    light: '#fef08a',
    base: '#eab308',
    dark: '#b45309',
    chassis: '#78350f',
    accent: '#1e293b',
    kind: 'taxi',
  },
  '#c084fc': {
    light: '#e9d5ff',
    base: '#a855f7',
    dark: '#6b21a8',
    chassis: '#4c1d95',
    accent: '#f3e8ff',
    kind: 'sedan',
  },
  '#fb923c': {
    light: '#fed7aa',
    base: '#f97316',
    dark: '#c2410c',
    chassis: '#7c2d12',
    accent: '#ffedd5',
    kind: 'suv',
  },
  '#2dd4bf': {
    light: '#99f6e4',
    base: '#14b8a6',
    dark: '#0f766e',
    chassis: '#134e4a',
    accent: '#ccfbf1',
    kind: 'suv',
  },
  '#f472b6': {
    light: '#fbcfe8',
    base: '#ec4899',
    dark: '#9d174d',
    chassis: '#831843',
    accent: '#fce7f3',
    kind: 'sedan',
  },
};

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
  // Level 1: 4 vehicles (1 City Bus + 3 Cars)
  [
    { id: 0, r: 2, c: 0, len: 2, dir: 'h', color: '#f43f5e', hero: true },
    { id: 1, r: 1, c: 2, len: 3, dir: 'v', color: '#38bdf8' },
    { id: 2, r: 0, c: 3, len: 2, dir: 'h', color: '#4ade80' },
    { id: 3, r: 4, c: 1, len: 2, dir: 'h', color: '#facc15' },
  ],
  // Level 2: 5 vehicles (1 City Bus + 4 Cars)
  [
    { id: 0, r: 2, c: 1, len: 2, dir: 'h', color: '#f43f5e', hero: true },
    { id: 1, r: 0, c: 3, len: 3, dir: 'v', color: '#38bdf8' },
    { id: 2, r: 3, c: 2, len: 2, dir: 'h', color: '#c084fc' },
    { id: 3, r: 0, c: 0, len: 2, dir: 'v', color: '#4ade80' },
    { id: 4, r: 4, c: 4, len: 2, dir: 'v', color: '#fb923c' },
  ],
  // Level 3: 6 vehicles (2 Buses + 4 Cars)
  [
    { id: 0, r: 2, c: 0, len: 2, dir: 'h', color: '#f43f5e', hero: true },
    { id: 1, r: 0, c: 2, len: 3, dir: 'v', color: '#38bdf8' },
    { id: 2, r: 3, c: 1, len: 2, dir: 'h', color: '#facc15' },
    { id: 3, r: 1, c: 4, len: 3, dir: 'v', color: '#4ade80' },
    { id: 4, r: 0, c: 3, len: 2, dir: 'h', color: '#c084fc' },
    { id: 5, r: 4, c: 3, len: 2, dir: 'h', color: '#fb923c' },
  ],
  // Level 4: 7 vehicles (3 Buses + 4 Cars)
  [
    { id: 0, r: 2, c: 1, len: 2, dir: 'h', color: '#f43f5e', hero: true },
    { id: 1, r: 0, c: 0, len: 3, dir: 'v', color: '#4ade80' },
    { id: 2, r: 0, c: 3, len: 3, dir: 'v', color: '#38bdf8' },
    { id: 3, r: 3, c: 2, len: 2, dir: 'h', color: '#facc15' },
    { id: 4, r: 1, c: 5, len: 3, dir: 'v', color: '#c084fc' },
    { id: 5, r: 4, c: 0, len: 2, dir: 'v', color: '#fb923c' },
    { id: 6, r: 5, c: 3, len: 2, dir: 'h', color: '#2dd4bf' },
  ],
  // Level 5: 7 vehicles (4 Buses + 3 Cars)
  [
    { id: 0, r: 2, c: 0, len: 2, dir: 'h', color: '#f43f5e', hero: true },
    { id: 1, r: 1, c: 2, len: 2, dir: 'v', color: '#38bdf8' },
    { id: 2, r: 0, c: 1, len: 3, dir: 'h', color: '#4ade80' },
    { id: 3, r: 0, c: 4, len: 3, dir: 'v', color: '#facc15' },
    { id: 4, r: 3, c: 1, len: 3, dir: 'h', color: '#c084fc' },
    { id: 5, r: 3, c: 5, len: 3, dir: 'v', color: '#fb923c' },
    { id: 6, r: 4, c: 2, len: 2, dir: 'v', color: '#2dd4bf' },
  ],
  // Level 6: 8 vehicles (2 Buses + 6 Cars)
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
  unlockedLevel: number;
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
        const lvl = typeof p.level === 'number' && p.level >= 1 ? p.level : 1;
        const unlocked =
          typeof p.unlockedLevel === 'number' && p.unlockedLevel >= lvl ? p.unlockedLevel : lvl;
        return {
          level: lvl,
          unlockedLevel: unlocked,
          theme: p.theme && THEMES.some((t) => t.id === p.theme) ? p.theme : 'toy-city',
          muted: Boolean(p.muted),
          sfxVolume: typeof p.sfxVolume === 'number' ? p.sfxVolume : 0.85,
          bgmVolume: typeof p.bgmVolume === 'number' ? p.bgmVolume : 0.4,
        };
      }
    } catch {
      // ignore
    }
    return { level: 1, unlockedLevel: 1, theme: 'toy-city', muted: false, sfxVolume: 0.85, bgmVolume: 0.4 };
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
    }, 150);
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
      if (this.save.level > this.save.unlockedLevel) {
        this.save.unlockedLevel = this.save.level;
      }
      this.persist();
      this.sdk.reportScore(this.save.unlockedLevel);

      // Smooth celebratory Hero Zoom-Out animation with lifting boom gate!
      let last = performance.now();
      const stepZoom = (now: number) => {
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        this.exitZoom = Math.min(1, this.exitZoom + dt * 3.1);
        this.puffs.push({
          x: LOT_PAD + (hero.c + this.exitZoom * 2.4) * this.cellPx + 8,
          y: LOT_PAD + (hero.r + 0.5) * this.cellPx + (Math.random() - 0.5) * 10,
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
            <svg width="82" height="82" viewBox="0 0 88 88">
              <defs>
                <linearGradient id="pj-red" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stop-color="#fda4af"/>
                  <stop offset="45%" stop-color="#f43f5e"/>
                  <stop offset="100%" stop-color="#be123c"/>
                </linearGradient>
                <linearGradient id="pj-bus" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stop-color="#bae6fd"/>
                  <stop offset="50%" stop-color="#0ea5e9"/>
                  <stop offset="100%" stop-color="#0369a1"/>
                </linearGradient>
              </defs>
              <!-- 3D Blue City Bus -->
              <rect x="55" y="12" width="22" height="64" rx="7" fill="#0c4a6e"/>
              <rect x="55" y="9" width="22" height="63" rx="7" fill="url(#pj-bus)"/>
              <rect x="58" y="16" width="16" height="40" rx="4" fill="#38bdf8" opacity="0.7"/>
              <rect x="61" y="21" width="10" height="10" rx="2.5" fill="#e0f2fe"/>
              <rect x="61" y="37" width="10" height="10" rx="2.5" fill="#e0f2fe"/>
              <rect x="57" y="60" width="18" height="8" rx="3" fill="#1e293b"/>
              <circle cx="61" cy="71" r="2.2" fill="#fef08a"/>
              <circle cx="71" cy="71" r="2.2" fill="#fef08a"/>
              <!-- 3D Red Sports Car -->
              <rect x="11" y="39" width="10" height="4" rx="1.5" fill="#0f172a"/>
              <rect x="33" y="39" width="10" height="4" rx="1.5" fill="#0f172a"/>
              <rect x="11" y="65" width="10" height="4" rx="1.5" fill="#0f172a"/>
              <rect x="33" y="65" width="10" height="4" rx="1.5" fill="#0f172a"/>
              <rect x="7" y="45" width="42" height="24" rx="9" fill="#881337"/>
              <rect x="7" y="41" width="42" height="24" rx="9" fill="url(#pj-red)"/>
              <rect x="14" y="51" width="28" height="4" rx="2" fill="#ffffff" opacity="0.85"/>
              <rect x="15" y="44" width="20" height="18" rx="5" fill="#1e293b"/>
              <rect x="18" y="45" width="11" height="16" rx="4" fill="#fb7185"/>
              <ellipse cx="47" cy="46" rx="2" ry="3.2" fill="#fef08a"/>
              <ellipse cx="47" cy="60" rx="2" ry="3.2" fill="#fef08a"/>
            </svg>
          </div>
          <h1 class="pj-title">Parking Jam</h1>
          <p class="pj-sub">Slide 3D cars, taxis &amp; city buses out of the way to free your red sports car!</p>
          <div style="font-weight:800;">Level ${this.save.level}</div>
        </div>
        <div class="pj-actions">
          <button class="pj-play-cta" data-act="play">PLAY LEVEL ${this.save.level}</button>
          <div class="pj-home-grid">
            <button class="pj-sec-btn" data-act="levels">Levels</button>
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
        else if (act === 'levels' || act === 'themes' || act === 'settings' || act === 'how') {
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
            <button class="pj-lvl-pill" data-act="levels" title="Select Level"><span>Level ${this.save.level}</span><span style="font-size:0.75rem;opacity:0.75;">▾</span></button>
            <div style="font-size:0.78rem;font-weight:800;color:var(--pj-muted);margin-top:2px;" data-ref="moves">Moves ${this.moves}</div>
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
        } else if (act === 'levels') {
          this.audio.click();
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
            if (this.movesEl) this.movesEl.textContent = `Moves ${this.moves}`;
            this.audio.click();
            this.draw();
          }
        } else if (act === 'reset') this.startLevel();
        else if (act === 'skip') {
          void this.sdk.requestRewarded('parking_jam_skip').then((res) => {
            if (res !== 'dismissed') {
              this.save.level += 1;
              if (this.save.level > this.save.unlockedLevel) {
                this.save.unlockedLevel = this.save.level;
              }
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
          const c = Math.floor((e.clientX - rect.left - LOT_PAD) / this.cellPx);
          const r = Math.floor((e.clientY - rect.top - LOT_PAD) / this.cellPx);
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
              LOT_PAD +
              (car.dir === 'h'
                ? (clamped + (clamped > this.dragCar.floatPos ? 0 : car.len)) * this.cellPx
                : (car.c + 0.5) * this.cellPx);
            const py =
              LOT_PAD +
              (car.dir === 'v'
                ? (clamped + (clamped > this.dragCar.floatPos ? 0 : car.len)) * this.cellPx
                : (car.r + 0.5) * this.cellPx);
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

    if (this.modal === 'levels') {
      const total = Math.max(LEVELS.length, this.save.unlockedLevel + 2);
      const buttons = Array.from({ length: total }, (_, idx) => {
        const lv = idx + 1;
        const unlocked = lv <= this.save.unlockedLevel;
        const active = lv === this.save.level;
        return `<button class="pj-btn-sec" ${unlocked ? `data-lv="${lv}"` : 'disabled'} style="padding:10px 6px;opacity:${unlocked ? '1' : '0.45'};border:${active ? '2px solid var(--pj-accent)' : '1.5px solid var(--pj-border)'}">${unlocked ? `Lv ${lv}` : `🔒 ${lv}`}</button>`;
      }).join('');
      card.innerHTML = `
        <div class="pj-modal-head"><h2 class="pj-modal-title">Select Level</h2><button class="pj-close" data-close="1">✕</button></div>
        <div class="pj-level-grid">${buttons}</div>
      `;
      card.addEventListener('click', (e) => {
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
        <p style="margin:0;font-weight:700;font-size:0.9rem;line-height:1.45;">Drag 3D cars, taxis, and city buses forward or backward along their lanes to open the road for the red sports car to zoom out the <strong>EXIT</strong> gate!</p>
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
    this.cellPx = (side - LOT_PAD * 2) / 6;
    this.canvas.style.width = `${side}px`;
    this.canvas.style.height = `${side}px`;
    this.canvas.width = Math.floor(side * dpr);
    this.canvas.height = Math.floor(side * dpr);
    this.ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.draw();
  }

  private drawLotEnvironment(ctx: CanvasRenderingContext2D, cs: number): void {
    const bp = this.boardPx;
    const isHarbor = this.save.theme === 'harbor';
    const isNight = this.save.theme === 'night-drive';

    // 3D Raised concrete sidewalk / wooden boardwalk frame
    const curbGrad = ctx.createLinearGradient(0, 0, 0, bp);
    if (isHarbor) {
      curbGrad.addColorStop(0, '#bae6fd');
      curbGrad.addColorStop(1, '#38bdf8');
    } else if (isNight) {
      curbGrad.addColorStop(0, '#475569');
      curbGrad.addColorStop(1, '#1e293b');
    } else {
      curbGrad.addColorStop(0, '#e2e8f0');
      curbGrad.addColorStop(1, '#94a3b8');
    }
    ctx.fillStyle = curbGrad;
    ctx.beginPath();
    ctx.roundRect(0, 0, bp, bp, 22);
    ctx.fill();

    // Inner curb drop bevel
    ctx.fillStyle = isNight ? '#0f172a' : 'rgba(15, 23, 42, 0.25)';
    ctx.beginPath();
    ctx.roundRect(LOT_PAD - 3, LOT_PAD - 3, bp - (LOT_PAD - 3) * 2, bp - (LOT_PAD - 3) * 2, 15);
    ctx.fill();

    // Rich textured asphalt lot surface
    const roadGrad = ctx.createLinearGradient(0, LOT_PAD, 0, bp - LOT_PAD);
    if (isNight) {
      roadGrad.addColorStop(0, '#1e293b');
      roadGrad.addColorStop(1, '#0f172a');
    } else if (isHarbor) {
      roadGrad.addColorStop(0, '#1e3a5f');
      roadGrad.addColorStop(1, '#172554');
    } else {
      roadGrad.addColorStop(0, '#3b495e');
      roadGrad.addColorStop(1, '#293548');
    }
    ctx.fillStyle = roadGrad;
    ctx.beginPath();
    ctx.roundRect(LOT_PAD - 1.5, LOT_PAD - 1, bp - (LOT_PAD - 1.5) * 2, bp - (LOT_PAD - 1) * 2, 13);
    ctx.fill();

    // Open EXIT roadway cut-out on Row 2 right curb
    const exitTop = LOT_PAD + 2 * cs + 2;
    const exitH = cs - 4;
    ctx.fillStyle = roadGrad;
    ctx.fillRect(bp - LOT_PAD - 3, exitTop, LOT_PAD + 3, exitH);

    // Painted EXIT lane green guide chevrons on Row 2
    ctx.save();
    ctx.fillStyle = 'rgba(34, 197, 94, 0.16)';
    ctx.fillRect(LOT_PAD, LOT_PAD + 2 * cs + 3, bp - LOT_PAD * 2, cs - 6);
    ctx.strokeStyle = 'rgba(74, 222, 128, 0.55)';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let k = 4; k <= 5; k++) {
      const ax = LOT_PAD + (k + 0.45) * cs;
      const ay = LOT_PAD + 2.5 * cs;
      ctx.beginPath();
      ctx.moveTo(ax - 5, ay - 7);
      ctx.lineTo(ax + 4, ay);
      ctx.lineTo(ax - 5, ay + 7);
      ctx.stroke();
    }
    ctx.restore();

    // Crisp parking bay grid markers & dashed lane lines
    ctx.save();
    ctx.setLineDash([6, 6]);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 1.4;
    for (let i = 1; i < 6; i++) {
      const pos = LOT_PAD + i * cs;
      ctx.beginPath();
      ctx.moveTo(pos, LOT_PAD + 4);
      ctx.lineTo(pos, bp - LOT_PAD - 4);
      ctx.moveTo(LOT_PAD + 4, pos);
      ctx.lineTo(bp - LOT_PAD - 4, pos);
      ctx.stroke();
    }
    ctx.restore();

    // Cute 3D corner hedges / bollards on the sidewalk curb
    const corners = [
      [8, 8],
      [bp - 8, 8],
      [8, bp - 8],
      [bp - 8, bp - 8],
    ];
    for (const [cx, cy] of corners) {
      ctx.fillStyle = isHarbor ? '#f59e0b' : '#16a34a';
      ctx.beginPath();
      ctx.arc(cx, cy, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = isHarbor ? '#fef08a' : '#4ade80';
      ctx.beginPath();
      ctx.arc(cx - 1.1, cy - 1.1, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3D EXIT Gate Pillars + Animated Lifting Boom Barrier Arm on outer right curb!
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.roundRect(bp - 11, exitTop - 7, 10, 7, 3);
    ctx.roundRect(bp - 11, exitTop + exitH, 10, 7, 3);
    ctx.fill();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(bp - 6, exitTop - 3.5, 2.3, 0, Math.PI * 2);
    ctx.fill();

    // Boom arm swings open as exitZoom increases (or lifts slightly when path is clear)
    const hero = this.cars.find((c) => c.hero);
    const openFrac = this.exitZoom > 0 ? Math.min(1, this.exitZoom * 2.5) : hero && hero.c >= 3 ? 0.35 : 0;
    const armLen = (exitH + 2) * (1 - openFrac * 0.85);
    ctx.save();
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(bp - 5.5, exitTop, 4, Math.max(4, armLen), 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Bright EXIT sign tab sitting cleanly on the right curb apron (zero overlap with column 5!)
    ctx.save();
    ctx.fillStyle = '#16a34a';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(bp - 13.5, exitTop + 5, 12.5, exitH - 10, 4);
    ctx.fill();
    ctx.stroke();
    ctx.translate(bp - 7.2, LOT_PAD + 2.5 * cs);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 8.8px Nunito, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('EXIT', 0, 0);
    ctx.restore();
  }

  private draw3DVehicle(
    ctx: CanvasRenderingContext2D,
    car: Car,
    x: number,
    y: number,
    w: number,
    h: number,
    braking: boolean,
  ): void {
    const paint = CAR_PAINTS[car.color] ?? CAR_PAINTS['#38bdf8'];
    const isBus = car.len >= 3;
    const isHero = Boolean(car.hero);
    const isNight = this.save.theme === 'night-drive';

    // 1. Soft 3D Ground Cast Shadow (offset bottom-right)
    ctx.save();
    ctx.fillStyle = 'rgba(2, 6, 23, 0.42)';
    ctx.beginPath();
    ctx.roundRect(x + 3, y + 6, w, h, isBus ? 10 : 13);
    ctx.fill();
    ctx.restore();

    // 2. Tires with 3D tread & silver alloy hubcaps
    const drawWheelH = (wx: number, wy: number) => {
      ctx.fillStyle = '#090d16';
      ctx.beginPath();
      ctx.roundRect(wx, wy, 13, 5, 2.2);
      ctx.fill();
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(wx + 3.5, wy + 1, 6, 1.8);
    };
    const drawWheelV = (wx: number, wy: number) => {
      ctx.fillStyle = '#090d16';
      ctx.beginPath();
      ctx.roundRect(wx, wy, 5, 13, 2.2);
      ctx.fill();
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(wx + 1, wy + 3.5, 1.8, 6);
    };

    if (car.dir === 'h') {
      const inset = isBus ? 14 : 10;
      drawWheelH(x + inset, y - 2.5);
      drawWheelH(x + w - inset - 13, y - 2.5);
      drawWheelH(x + inset, y + h - 0.5);
      drawWheelH(x + w - inset - 13, y + h - 0.5);
    } else {
      const inset = isBus ? 14 : 10;
      drawWheelV(x - 2.5, y + inset);
      drawWheelV(x - 2.5, y + h - inset - 13);
      drawWheelV(x + w - 1.5, y + inset);
      drawWheelV(x + w - 1.5, y + h - inset - 13);
    }

    // 3. 3D Extruded Lower Chassis Skirt (gives real vertical thickness!)
    const cornerR = isBus ? 9 : 13;
    ctx.fillStyle = paint.chassis;
    ctx.beginPath();
    ctx.roundRect(x, y + 3.5, w, h - 1, cornerR);
    ctx.fill();

    // 4. Local vehicle coordinate frame: +X is ALWAYS Front, -X is Rear, Y is Left..Right
    const L = car.dir === 'h' ? w : h;
    const W = car.dir === 'h' ? h : w;
    const cx = x + w / 2;
    const cy = y + h / 2 - 2; // Elevated 3D upper deck!

    ctx.save();
    ctx.translate(cx, cy);
    if (car.dir === 'v') ctx.rotate(Math.PI / 2);

    // Headlight asphalt beams (always visible on Hero & in Night Drive theme!)
    if (isHero || isNight) {
      const beamGrad = ctx.createLinearGradient(L / 2, 0, L / 2 + 34, 0);
      beamGrad.addColorStop(0, isHero ? 'rgba(254, 240, 138, 0.42)' : 'rgba(254, 240, 138, 0.25)');
      beamGrad.addColorStop(1, 'rgba(254, 240, 138, 0)');
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.moveTo(L / 2 - 2, -W * 0.38);
      ctx.lineTo(L / 2 + 34, -W * 0.56);
      ctx.lineTo(L / 2 + 34, W * 0.56);
      ctx.lineTo(L / 2 - 2, W * 0.38);
      ctx.closePath();
      ctx.fill();
    }

    // Metallic 3D Upper Body Shell
    const bodyGrad = ctx.createLinearGradient(0, -W / 2, 0, W / 2);
    bodyGrad.addColorStop(0, paint.light);
    bodyGrad.addColorStop(0.28, paint.base);
    bodyGrad.addColorStop(0.82, paint.dark);
    bodyGrad.addColorStop(1, paint.chassis);

    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.roundRect(-L / 2, -W / 2, L, W, cornerR);
    ctx.fill();

    // Crisp metallic top rim highlight
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.36)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(-L / 2 + 1, -W / 2 + 1, L - 2, W - 2, cornerR - 1);
    ctx.stroke();

    if (isBus) {
      // ================= 3D CITY BUS / TOUR COACH =================
      // Protruding bus side mirrors on front arms
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.roundRect(L / 2 - 12, -W / 2 - 3.5, 6, 3.5, 1.5);
      ctx.roundRect(L / 2 - 12, W / 2, 6, 3.5, 1.5);
      ctx.fill();

      // White/accent coach stripe along sides
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.fillRect(-L / 2 + 8, -W / 2 + 2.5, L - 20, 2);
      ctx.fillRect(-L / 2 + 8, W / 2 - 4.5, L - 20, 2);

      // Panoramic curved dark-tinted bus front windshield
      const wsGrad = ctx.createLinearGradient(L / 2 - 18, -W / 2, L / 2 - 4, W / 2);
      wsGrad.addColorStop(0, '#334155');
      wsGrad.addColorStop(0.5, '#0f172a');
      wsGrad.addColorStop(1, '#1e293b');
      ctx.fillStyle = wsGrad;
      ctx.beginPath();
      ctx.roundRect(L / 2 - 17, -W / 2 + 3.5, 12, W - 7, [3, 6, 6, 3]);
      ctx.fill();

      // Windshield diagonal glass glare + LED destination bar
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.52)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(L / 2 - 14, -W / 2 + 6);
      ctx.lineTo(L / 2 - 8, -W / 2 + 14);
      ctx.stroke();

      ctx.fillStyle = '#fde047';
      ctx.fillRect(L / 2 - 16, -6, 2.2, 12);

      // 4 Segmented passenger side windows on left & right
      ctx.fillStyle = '#0f172a';
      const winSpan = L - 36;
      const winCount = 4;
      const segW = winSpan / winCount;
      for (let k = 0; k < winCount; k++) {
        const wx = -L / 2 + 10 + k * segW + 1.5;
        const ww = segW - 3;
        ctx.beginPath();
        ctx.roundRect(wx, -W / 2 + 2.5, ww, 4.2, 1.5);
        ctx.roundRect(wx, W / 2 - 6.7, ww, 4.2, 1.5);
        ctx.fill();
      }

      // Rear bus window
      ctx.beginPath();
      ctx.roundRect(-L / 2 + 3.5, -W / 2 + 5, 5.5, W - 10, 2.5);
      ctx.fill();

      // Elevated 3D Bus Roof Deck with 2 AC / Skylight Pods!
      const roofGrad = ctx.createLinearGradient(0, -W / 2 + 6, 0, W / 2 - 6);
      roofGrad.addColorStop(0, paint.light);
      roofGrad.addColorStop(0.55, paint.base);
      roofGrad.addColorStop(1, paint.dark);
      ctx.fillStyle = roofGrad;
      ctx.beginPath();
      ctx.roundRect(-L / 2 + 9, -W / 2 + 6.5, L - 26, W - 13, 5);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Two 3D rooftop AC units with cooling vents
      for (const acX of [-L * 0.18, L * 0.1]) {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
        ctx.beginPath();
        ctx.roundRect(acX - 8, -W * 0.22 + 1.5, 16, W * 0.44, 3.5);
        ctx.fill();

        ctx.fillStyle = '#f1f5f9';
        ctx.beginPath();
        ctx.roundRect(acX - 8, -W * 0.22, 16, W * 0.44, 3.5);
        ctx.fill();

        ctx.fillStyle = '#64748b';
        ctx.fillRect(acX - 4.5, -W * 0.13, 2, W * 0.26);
        ctx.fillRect(acX - 0.5, -W * 0.13, 2, W * 0.26);
        ctx.fillRect(acX + 3.5, -W * 0.13, 2, W * 0.26);
      }
    } else {
      // ================= 3D SPORTS COUPE / SEDAN / TAXI / SUV =================
      // Protruding sculpted side wing mirrors
      ctx.fillStyle = paint.dark;
      ctx.beginPath();
      ctx.roundRect(L * 0.12, -W / 2 - 3, 5.5, 3.2, 1.5);
      ctx.roundRect(L * 0.12, W / 2 - 0.2, 5.5, 3.2, 1.5);
      ctx.fill();

      if (isHero) {
        // Twin white/silver racing stripes along hood & trunk!
        ctx.fillStyle = 'rgba(255, 255, 255, 0.86)';
        ctx.fillRect(-L / 2 + 4, -4.2, L - 8, 2.8);
        ctx.fillRect(-L / 2 + 4, 1.4, L - 8, 2.8);

        // Rear carbon/crimson racing spoiler wing!
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.roundRect(-L / 2 + 2.5, -W / 2 + 3, 5.5, W - 6, 2.5);
        ctx.fill();
      } else {
        // Sculpted hood crease lines converging toward front grille
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.26)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(L * 0.18, -W * 0.28);
        ctx.lineTo(L / 2 - 5, -W * 0.22);
        ctx.moveTo(L * 0.18, W * 0.28);
        ctx.lineTo(L / 2 - 5, W * 0.22);
        ctx.stroke();
      }

      // Dark 3D Glass Greenhouse (Front windshield + side windows + rear window)
      const ghRear = -L * 0.32;
      const ghFront = L * 0.22;
      const ghW = W - 8;
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.roundRect(ghRear, -ghW / 2, ghFront - ghRear, ghW, 6);
      ctx.fill();

      // Angled front windshield glass sheen
      const glassGrad = ctx.createLinearGradient(L * 0.04, -ghW / 2, ghFront, ghW / 2);
      glassGrad.addColorStop(0, '#334155');
      glassGrad.addColorStop(0.5, '#1e293b');
      glassGrad.addColorStop(1, '#0f172a');
      ctx.fillStyle = glassGrad;
      ctx.beginPath();
      ctx.moveTo(L * 0.05, -ghW / 2 + 3);
      ctx.lineTo(ghFront - 1, -ghW / 2 + 1.5);
      ctx.lineTo(ghFront - 1, ghW / 2 - 1.5);
      ctx.lineTo(L * 0.05, ghW / 2 - 3);
      ctx.closePath();
      ctx.fill();

      // Crisp diagonal sky reflection on front windshield
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(L * 0.09, -ghW * 0.28);
      ctx.lineTo(ghFront - 3.5, -ghW * 0.05);
      ctx.stroke();

      // Elevated 3D Cabin Roof Panel (creates true 3D greenhouse height!)
      const roofX = -L * 0.22;
      const roofLen = L * 0.29;
      const roofW = ghW - 5;
      const roofGrad = ctx.createLinearGradient(0, -roofW / 2, 0, roofW / 2);
      roofGrad.addColorStop(0, paint.light);
      roofGrad.addColorStop(0.45, paint.base);
      roofGrad.addColorStop(1, paint.dark);
      ctx.fillStyle = roofGrad;
      ctx.beginPath();
      ctx.roundRect(roofX, -roofW / 2, roofLen, roofW, 4.5);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // B-pillar window dividers connecting roof to door sills
      ctx.strokeStyle = paint.base;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(roofX + roofLen * 0.52, -ghW / 2);
      ctx.lineTo(roofX + roofLen * 0.52, -roofW / 2);
      ctx.moveTo(roofX + roofLen * 0.52, roofW / 2);
      ctx.lineTo(roofX + roofLen * 0.52, ghW / 2);
      ctx.stroke();

      // Special 3D Roof Accessories by Vehicle Type!
      if (paint.kind === 'taxi') {
        // Cute 3D NYC Taxi Roof Sign + subtle checker dots!
        ctx.fillStyle = '#fef08a';
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(roofX + roofLen * 0.3, -6, 6.5, 12, 2);
        ctx.fill();
        ctx.stroke();
      } else if (paint.kind === 'suv') {
        // Silver SUV Roof Rack Rails
        ctx.fillStyle = 'rgba(241, 245, 249, 0.78)';
        ctx.fillRect(roofX + 2, -roofW / 2 + 1.5, roofLen - 4, 1.8);
        ctx.fillRect(roofX + 2, roofW / 2 - 3.3, roofLen - 4, 1.8);
      } else if (isHero) {
        // Subtle glowing golden star emblem on Hero roof!
        ctx.fillStyle = '#fef08a';
        ctx.font = '900 10px Fredoka, Nunito, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('★', roofX + roofLen * 0.5, 0.5);
      }
    }

    // Front Chrome Grille + Glowing 3D Xenon Headlights
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.roundRect(L / 2 - 2.6, -W * 0.2, 2.4, W * 0.4, 1);
    ctx.fill();

    ctx.fillStyle = '#fef9c3';
    ctx.shadowColor = '#fde047';
    ctx.shadowBlur = 6;
    ctx.beginPath();
    ctx.roundRect(L / 2 - 3.2, -W / 2 + 4, 3.2, 6.5, 1.6);
    ctx.roundRect(L / 2 - 3.2, W / 2 - 10.5, 3.2, 6.5, 1.6);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Glowing Ruby LED Taillights / Brake Lights (flare bright when bumping/braking!)
    ctx.fillStyle = braking ? '#ff2a55' : '#ef4444';
    if (braking) {
      ctx.shadowColor = '#ff2a55';
      ctx.shadowBlur = 10;
    }
    ctx.beginPath();
    ctx.roundRect(-L / 2 - 0.3, -W / 2 + 4.5, 2.8, 6.5, 1.4);
    ctx.roundRect(-L / 2 - 0.3, W / 2 - 11, 2.8, 6.5, 1.4);
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.restore();
  }

  private draw(): void {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const cs = this.cellPx;
    ctx.clearRect(0, 0, this.boardPx, this.boardPx);

    this.drawLotEnvironment(ctx, cs);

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

    // Sort slightly by Y so upper vehicles overlap cleanly with 2.5D depth
    const ordered = [...this.cars].sort((a, b) => a.r - b.r);
    for (const car of ordered) {
      const isDragged = this.dragCar?.id === car.id;
      const drawC =
        isDragged && car.dir === 'h'
          ? this.dragCar!.floatPos
          : car.hero && this.exitZoom > 0
            ? car.c + this.exitZoom * 2.5
            : car.c;
      const drawR = isDragged && car.dir === 'v' ? this.dragCar!.floatPos : car.r;
      const bump = this.bumpCarId === car.id ? 3.5 : 0;
      const pad = 4.5;
      const x = LOT_PAD + drawC * cs + pad + (car.dir === 'h' ? bump : 0);
      const y = LOT_PAD + drawR * cs + pad + (car.dir === 'v' ? bump : 0);
      const w = (car.dir === 'h' ? car.len : 1) * cs - pad * 2;
      const h = (car.dir === 'v' ? car.len : 1) * cs - pad * 2;

      const braking = this.bumpCarId === car.id || Boolean(isDragged && this.dragCar?.hitBound);
      this.draw3DVehicle(ctx, car, x, y, w, h, braking);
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
