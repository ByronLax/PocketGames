import { ArcadeAudio } from '../../sdk/arcadeAudio';
import { ClashVfxSystem } from '../../sdk/clashVfx';
import type { GameSdk } from '../../sdk/gameSdk';
import { publicAssetUrl } from '../../sdk/assetUrl';
import './merge-2048.css';

type ThemeId = 'warm-cream' | 'pastel-pop' | 'neon-dark';
type DifficultyId = 'easy' | 'classic' | 'master';
type ViewMode = 'home' | 'play';
type ModalMode = 'none' | 'themes' | 'settings' | 'how' | 'gameover';

const STORAGE_KEY = 'pocketgames.merge-2048.v1';

interface DiffSpec {
  id: DifficultyId;
  label: string;
  size: number;
  fourChance: number;
  goal: number;
  scoreMult: number;
  desc: string;
}

const DIFFICULTIES: readonly DiffSpec[] = [
  { id: 'easy', label: 'Easy 5×5', size: 5, fourChance: 0.1, goal: 2048, scoreMult: 1, desc: 'Spacious 5×5 board • Relaxed merges' },
  { id: 'classic', label: 'Classic 4×4', size: 4, fourChance: 0.12, goal: 2048, scoreMult: 1, desc: 'Iconic 4×4 challenge • Goal 2048' },
  { id: 'master', label: 'Master 4×4', size: 4, fourChance: 0.35, goal: 4096, scoreMult: 1.5, desc: 'Fast 4-spawns • Goal 4096 • 1.5× pts' },
];

const THEMES: { id: ThemeId; name: string; palette: string; bgImage: string; swatches: string[] }[] = [
  { id: 'warm-cream', name: 'Royal Vault', palette: 'sunny', bgImage: 'models/merge-2048/bg.jpg', swatches: ['#ffd400', '#00c6ff', '#a33bff'] },
  { id: 'pastel-pop', name: 'Sugar Kingdom', palette: 'pastel', bgImage: 'models/critter-crush/bg_candy.jpg', swatches: ['#ff2ba6', '#ffd400', '#a33bff'] },
  { id: 'neon-dark', name: 'Cosmic Prism', palette: 'neon', bgImage: 'models/critter-crush/bg_cosmic.jpg', swatches: ['#00d8ff', '#a33bff', '#ff2ba6'] },
];

interface TileMoveAnim {
  r: number;
  c: number;
  val: number;
  fromR: number;
  fromC: number;
  merged?: boolean;
  spawned?: boolean;
}

// Max-saturation Royal Jewel 3D Tile Palette (zero washed-out pastels!)
const TILE_STYLES: Record<number, { grad: string; base: string; fg: string; glow?: string }> = {
  2: { grad: 'linear-gradient(155deg, #6be7ff 0%, #00b8ff 48%, #0068d6 100%)', base: '#003d8a', fg: '#ffffff' },
  4: { grad: 'linear-gradient(155deg, #75ffb0 0%, #00e064 48%, #009440 100%)', base: '#005723', fg: '#ffffff' },
  8: { grad: 'linear-gradient(155deg, #fff28a 0%, #ffd000 48%, #e67e00 100%)', base: '#8c3f00', fg: '#ffffff', glow: 'rgba(255,208,0,0.5)' },
  16: { grad: 'linear-gradient(155deg, #ffc475 0%, #ff7300 48%, #d43200 100%)', base: '#7d1800', fg: '#ffffff', glow: 'rgba(255,115,0,0.52)' },
  32: { grad: 'linear-gradient(155deg, #ff8ca3 0%, #ff2454 48%, #b8002e 100%)', base: '#6e0019', fg: '#ffffff', glow: 'rgba(255,36,84,0.56)' },
  64: { grad: 'linear-gradient(155deg, #ff99d6 0%, #ff2ba6 48%, #ad006b 100%)', base: '#66003e', fg: '#ffffff', glow: 'rgba(255,43,166,0.6)' },
  128: { grad: 'linear-gradient(155deg, #e0a8ff 0%, #a33bff 48%, #5e00c2 100%)', base: '#340070', fg: '#ffffff', glow: 'rgba(174,72,255,0.65)' },
  256: { grad: 'linear-gradient(155deg, #9effef 0%, #00e6c3 48%, #008578 100%)', base: '#004d46', fg: '#ffffff', glow: 'rgba(0,235,200,0.68)' },
  512: { grad: 'linear-gradient(155deg, #a8adff 0%, #575aff 48%, #2729b8 100%)', base: '#151670', fg: '#ffffff', glow: 'rgba(99,102,255,0.72)' },
  1024: { grad: 'linear-gradient(155deg, #fff099 0%, #ff8800 44%, #ff1e6e 100%)', base: '#800033', fg: '#ffffff', glow: 'rgba(255,100,120,0.78)' },
  2048: { grad: 'linear-gradient(155deg, #ffffff 0%, #fff066 36%, #ffaa00 72%, #ff5500 100%)', base: '#8a3500', fg: '#3b1500', glow: 'rgba(255,212,0,0.92)' },
  4096: { grad: 'linear-gradient(155deg, #ffffff 0%, #00f5ff 38%, #a33bff 72%, #ff2ba6 100%)', base: '#4c0080', fg: '#ffffff', glow: 'rgba(0,245,255,0.92)' },
};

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

export class Merge2048Engine {
  private container: HTMLElement;
  private sdk: GameSdk;
  private rootEl: HTMLDivElement;
  private audio: ArcadeAudio;
  private save: SaveData;

  private view: ViewMode = 'home';
  private modal: ModalMode = 'none';
  private size = 4;
  private grid: number[][] = [];
  private tileAnims: TileMoveAnim[] = [];
  private prevGrid: number[][] | null = null;
  private prevScore = 0;
  private score = 0;
  private freeSmash = 1;
  private swipeStart: { x: number; y: number } | null = null;

  private boardEl: HTMLElement | null = null;
  private vfxCanvas: HTMLCanvasElement | null = null;
  private vfxCtx: CanvasRenderingContext2D | null = null;
  private vfxRaf: number | null = null;
  private vfxLast = 0;
  private clashVfx = new ClashVfxSystem();
  private scoreEl: HTMLElement | null = null;
  private bestEl: HTMLElement | null = null;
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
    this.rootEl.className = 'm2-root';
    this.rootEl.dataset.theme = this.save.theme;
    this.container.appendChild(this.rootEl);
    this.rootEl.addEventListener('pointerdown', this.onUnlock, { passive: true });
    window.addEventListener('keydown', this.onKey);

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
        if (this.view !== 'play' || this.modal !== 'none') return false;
        this.audio.unlock();
        if (act === 'up' || act === 'down' || act === 'left' || act === 'right') {
          this.move(act);
          return true;
        }
        if (act === 'x') {
          this.undo();
          return true;
        }
        return false;
      }) ?? null;

    this.render();
  }

  private onUnlock = (): void => this.audio.unlock();

  private onKey = (e: KeyboardEvent): void => {
    if (this.view !== 'play' || this.modal !== 'none') return;
    if (e.key === 'ArrowUp' || e.key === 'w') this.move('up');
    else if (e.key === 'ArrowDown' || e.key === 's') this.move('down');
    else if (e.key === 'ArrowLeft' || e.key === 'a') this.move('left');
    else if (e.key === 'ArrowRight' || e.key === 'd') this.move('right');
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
          p.difficulty === 'easy' || p.difficulty === 'classic' || p.difficulty === 'master'
            ? p.difficulty
            : 'classic';
        const bestByDiff: Record<DifficultyId, number> = {
          easy: p.bestByDiff?.easy ?? 0,
          classic: p.bestByDiff?.classic ?? best,
          master: p.bestByDiff?.master ?? 0,
        };
        return {
          bestScore: Math.max(best, bestByDiff.easy, bestByDiff.classic, bestByDiff.master),
          bestByDiff,
          difficulty: diff,
          theme: p.theme && THEMES.some((t) => t.id === p.theme) ? p.theme : 'warm-cream',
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
      bestByDiff: { easy: 0, classic: 0, master: 0 },
      difficulty: 'classic',
      theme: 'warm-cream',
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
    this.size = diff.size;
    this.view = 'play';
    this.modal = 'none';
    this.score = 0;
    this.prevGrid = null;
    this.freeSmash = diff.id === 'easy' ? 2 : 1;
    this.grid = Array.from({ length: this.size }, () => Array<number>(this.size).fill(0));
    this.tileAnims = [];
    this.spawnTile();
    this.spawnTile();
    this.syncStaticAnims();
    this.render();
  }

  private syncStaticAnims(): void {
    this.tileAnims = [];
    for (let r = 0; r < this.size; r++) {
      for (let c = 0; c < this.size; c++) {
        if (this.grid[r][c] > 0) {
          this.tileAnims.push({ r, c, val: this.grid[r][c], fromR: r, fromC: c });
        }
      }
    }
  }

  private spawnTile(): [number, number] | null {
    const diff = this.getDiff();
    const empty: [number, number][] = [];
    for (let r = 0; r < this.size; r++) {
      for (let c = 0; c < this.size; c++) if (this.grid[r][c] === 0) empty.push([r, c]);
    }
    if (empty.length === 0) return null;
    const [r, c] = empty[Math.floor(Math.random() * empty.length)];
    this.grid[r][c] = Math.random() < diff.fourChance ? 4 : 2;
    return [r, c];
  }

  private slideLineWithTracks(
    entries: { val: number; origIdx: number }[],
  ): {
    out: number[];
    gained: number;
    tracks: { toIdx: number; fromIdx: number; val: number; merged?: boolean }[];
  } {
    const nonZero = entries.filter((e) => e.val > 0);
    const out: number[] = [];
    const tracks: { toIdx: number; fromIdx: number; val: number; merged?: boolean }[] = [];
    let gained = 0;
    for (let i = 0; i < nonZero.length; i++) {
      const toIdx = out.length;
      if (i + 1 < nonZero.length && nonZero[i].val === nonZero[i + 1].val) {
        const mergedVal = nonZero[i].val * 2;
        out.push(mergedVal);
        gained += mergedVal;
        tracks.push({ toIdx, fromIdx: nonZero[i].origIdx, val: nonZero[i].val });
        tracks.push({ toIdx, fromIdx: nonZero[i + 1].origIdx, val: mergedVal, merged: true });
        i++;
      } else {
        out.push(nonZero[i].val);
        tracks.push({ toIdx, fromIdx: nonZero[i].origIdx, val: nonZero[i].val });
      }
    }
    while (out.length < this.size) out.push(0);
    return { out, gained, tracks };
  }

  private move(dir: 'up' | 'down' | 'left' | 'right'): void {
    const diff = this.getDiff();
    const snapshot = this.grid.map((row) => [...row]);
    let gained = 0;
    let changed = false;
    const anims: TileMoveAnim[] = [];
    const lastIdx = this.size - 1;

    const toCoord = (lineIdx: number, pos: number): [number, number] => {
      if (dir === 'left') return [lineIdx, pos];
      if (dir === 'right') return [lineIdx, lastIdx - pos];
      if (dir === 'up') return [pos, lineIdx];
      return [lastIdx - pos, lineIdx];
    };

    for (let i = 0; i < this.size; i++) {
      const line: { val: number; origIdx: number }[] = [];
      for (let j = 0; j < this.size; j++) {
        const [r, c] = toCoord(i, j);
        line.push({ val: this.grid[r][c], origIdx: j });
      }
      const res = this.slideLineWithTracks(line);
      gained += res.gained;
      for (let j = 0; j < this.size; j++) {
        const [r, c] = toCoord(i, j);
        if (this.grid[r][c] !== res.out[j]) changed = true;
        this.grid[r][c] = res.out[j];
      }
      for (const tr of res.tracks) {
        const [toR, toC] = toCoord(i, tr.toIdx);
        const [fromR, fromC] = toCoord(i, tr.fromIdx);
        anims.push({ r: toR, c: toC, val: tr.val, fromR, fromC, merged: tr.merged });
      }
    }

    if (!changed) return;
    this.prevGrid = snapshot;
    this.prevScore = this.score;
    const pts = Math.round(gained * diff.scoreMult);
    this.score += pts;
    if (this.score > (this.save.bestByDiff[diff.id] ?? 0)) {
      this.save.bestByDiff[diff.id] = this.score;
    }
    if (this.score > this.save.bestScore) {
      this.save.bestScore = this.score;
    }
    this.persist();
    this.sdk.reportScore(this.save.bestScore);

    const spawned = this.spawnTile();
    if (spawned) {
      const [sr, sc] = spawned;
      anims.push({ r: sr, c: sc, val: this.grid[sr][sc], fromR: sr, fromC: sc, spawned: true });
    }
    this.tileAnims = anims;

    if (pts > 0) {
      const topMerged = Math.max(0, ...anims.filter((a) => a.merged).map((a) => a.val));
      this.audio.whoosh(true);
      this.audio.pop(Math.min(10, Math.floor(Math.log2(Math.max(2, gained)))));
      if (topMerged >= 64) this.audio.blast(topMerged >= 256 ? 1.1 : 0.72);
      if (topMerged >= 512) this.audio.fanfare();
      this.sdk.vibrate?.(topMerged >= 128 ? 'heavy' : gained >= 32 ? 'medium' : 'light');
      const label =
        topMerged >= 2048
          ? `👑 ${topMerged} LEGEND! +${pts}`
          : topMerged >= 256
            ? `✨ ${topMerged} MEGA! +${pts}`
            : `+${pts}${gained >= 32 ? ' ✨' : ''}`;
      this.spawnMergePopup(label, topMerged >= 128);
      this.spawnMergedVfx(anims.filter((a) => a.merged));
      if (topMerged >= 64 && this.boardEl) {
        this.boardEl.classList.remove('is-shake');
        void this.boardEl.offsetWidth;
        this.boardEl.classList.add('is-shake');
      }
    } else {
      this.audio.whoosh(false);
    }

    this.renderBoard();
    if (!this.hasMoves()) {
      this.audio.fail();
      this.modal = 'gameover';
      this.renderModal();
      void this.sdk.showInterstitial('merge_2048_game_over');
    }
  }

  private spawnMergePopup(text: string, big = false): void {
    const wrap = this.boardEl?.parentElement;
    if (!wrap) return;
    const el = document.createElement('div');
    el.className = `m2-float-pts${big ? ' is-big' : ''}`;
    el.textContent = text;
    wrap.appendChild(el);
    window.setTimeout(() => el.remove(), big ? 1050 : 760);
  }

  private hasMoves(): boolean {
    for (let r = 0; r < this.size; r++) {
      for (let c = 0; c < this.size; c++) {
        const v = this.grid[r][c];
        if (v === 0) return true;
        if (c < this.size - 1 && this.grid[r][c + 1] === v) return true;
        if (r < this.size - 1 && this.grid[r + 1][c] === v) return true;
      }
    }
    return false;
  }

  private undo(): void {
    if (!this.prevGrid) return;
    this.grid = this.prevGrid;
    this.score = this.prevScore;
    this.prevGrid = null;
    this.syncStaticAnims();
    this.audio.click();
    this.renderBoard();
  }

  private async clearLowTiles(): Promise<void> {
    if (this.freeSmash <= 0) {
      const res = await this.sdk.requestRewarded('merge_2048_clear_low');
      if (res === 'dismissed') return;
    } else {
      this.freeSmash -= 1;
    }
    for (let r = 0; r < this.size; r++) {
      for (let c = 0; c < this.size; c++) {
        if (this.grid[r][c] <= 4) this.grid[r][c] = 0;
      }
    }
    if (this.grid.every((row) => row.every((v) => v === 0))) this.spawnTile();
    this.syncStaticAnims();
    this.audio.fanfare();
    this.sdk.vibrate?.('medium');
    this.modal = 'none';
    this.render();
  }

  private render(): void {
    this.rootEl.innerHTML = '';
    this.rootEl.dataset.theme = this.save.theme;
    const activeTheme = THEMES.find((t) => t.id === this.save.theme) ?? THEMES[0];
    this.rootEl.style.setProperty('--m2-bg-img', `url('${publicAssetUrl(activeTheme.bgImage)}')`);
    const diff = this.getDiff();

    if (this.view === 'home') {
      const home = document.createElement('div');
      home.className = 'm2-home';
      home.innerHTML = `
        <div class="m2-top">
          <button class="m2-hub-btn" data-act="hub">${SVG_BACK}<span>PocketGames</span></button>
          <button class="m2-icon-btn m2-btn-settings" data-act="settings" aria-label="Settings">${SVG_SETTINGS}</button>
        </div>
        <div class="m2-hero">
          <div class="m2-kicker">💎 ROYAL PRISM VAULT</div>
          <div class="m2-logo"><span>2048</span></div>
          <h1 class="m2-title">2048 GEM MERGE</h1>
          <p class="m2-sub">Fuse blazing jewel tiles, chain golden explosions, and crown the Royal 2048!</p>
          <div class="m2-diff-bar" role="group" aria-label="Difficulty">
            ${DIFFICULTIES.map((d) => `<button class="m2-diff-pill ${d.id === this.save.difficulty ? 'is-active' : ''}" data-diff="${d.id}"><strong>${d.label}</strong><span>Best ${(this.save.bestByDiff[d.id] ?? 0).toLocaleString()}</span></button>`).join('')}
          </div>
          <div class="m2-diff-note">${diff.desc}</div>
        </div>
        <div class="m2-actions">
          <button class="m2-play-cta" data-act="play">▶ PLAY ${diff.label.toUpperCase()}</button>
          <div class="m2-home-grid">
            <button class="m2-sec-btn" data-act="themes">🎨 Themes</button>
            <button class="m2-sec-btn" data-act="settings">🎵 Sound</button>
            <button class="m2-sec-btn" data-act="how">❓ How to Play</button>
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
      play.className = 'm2-play';
      play.innerHTML = `
        <div class="m2-top">
          <button class="m2-icon-btn m2-btn-home" data-act="home" aria-label="Home">${SVG_HOME}</button>
          <div class="m2-scores">
            <div class="m2-score-box m2-box-score"><span class="m2-score-lbl">SCORE</span><span class="m2-score-val" data-ref="score">${this.score}</span></div>
            <div class="m2-score-box m2-box-best"><span class="m2-score-lbl">BEST</span><span class="m2-score-val" data-ref="best">${(this.save.bestByDiff[diff.id] ?? 0).toLocaleString()}</span></div>
          </div>
          <div style="display:flex;gap:6px;">
            <button class="m2-icon-btn m2-btn-themes" data-act="themes" aria-label="Themes" title="Themes">🎨</button>
            <button class="m2-icon-btn m2-btn-settings" data-act="settings" aria-label="Settings">${SVG_SETTINGS}</button>
          </div>
        </div>
        <div class="m2-goal-row"><span class="m2-goal-chip" data-ref="goal">${diff.label} • Goal: ${diff.goal}</span></div>
        <div class="m2-board-wrap" style="position:relative;">
          <div class="m2-board" data-size="${this.size}" data-ref="board"></div>
          <canvas data-ref="vfx" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:12;"></canvas>
        </div>
        <div class="m2-dock">
          <button class="m2-dock-btn m2-dock-undo" data-act="undo" data-ref="undo" ${!this.prevGrid ? 'disabled style="opacity:0.45;cursor:not-allowed;"' : ''}>↩ Undo</button>
          <button class="m2-dock-btn m2-dock-clear" data-act="clear">💥 Clear 2s/4s<span class="m2-badge ${this.freeSmash > 0 ? 'is-free' : 'is-ad'}">${this.freeSmash > 0 ? 'FREE' : 'AD'}</span></button>
          <button class="m2-dock-btn m2-dock-restart" data-act="restart">↻ Restart</button>
        </div>
      `;
      this.rootEl.appendChild(play);
      this.boardEl = play.querySelector('[data-ref="board"]');
      this.vfxCanvas = play.querySelector<HTMLCanvasElement>('[data-ref="vfx"]');
      this.vfxCtx = this.vfxCanvas?.getContext('2d') ?? null;
      this.scoreEl = play.querySelector('[data-ref="score"]');
      this.bestEl = play.querySelector('[data-ref="best"]');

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
        } else if (act === 'undo') this.undo();
        else if (act === 'clear') void this.clearLowTiles();
        else if (act === 'restart') this.startGame();
      });

      this.boardEl?.addEventListener('pointerdown', (e) => {
        this.audio.unlock();
        this.swipeStart = { x: e.clientX, y: e.clientY };
      });
      this.boardEl?.addEventListener('pointerup', (e) => {
        if (!this.swipeStart) return;
        const dx = e.clientX - this.swipeStart.x;
        const dy = e.clientY - this.swipeStart.y;
        this.swipeStart = null;
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 22) return;
        if (Math.abs(dx) > Math.abs(dy)) this.move(dx > 0 ? 'right' : 'left');
        else this.move(dy > 0 ? 'down' : 'up');
      });

      this.renderBoard();
    }
    this.renderModal();
  }

  private renderBoard(): void {
    if (!this.boardEl) return;
    const diff = this.getDiff();
    if (this.scoreEl) this.scoreEl.textContent = this.score.toLocaleString();
    if (this.bestEl) this.bestEl.textContent = (this.save.bestByDiff[diff.id] ?? 0).toLocaleString();
    const maxTile = Math.max(0, ...this.grid.flat());
    const goalEl = this.rootEl.querySelector<HTMLElement>('[data-ref="goal"]');
    if (goalEl) {
      goalEl.textContent =
        maxTile >= diff.goal
          ? `👑 ${diff.goal} Crowned • Top: ${maxTile}`
          : `${diff.label} • Goal: ${diff.goal} • Top: ${maxTile || 2}`;
    }
    const undoBtn = this.rootEl.querySelector<HTMLButtonElement>('[data-ref="undo"]');
    if (undoBtn) {
      undoBtn.disabled = !this.prevGrid;
      undoBtn.style.opacity = this.prevGrid ? '1' : '0.45';
      undoBtn.style.cursor = this.prevGrid ? 'pointer' : 'not-allowed';
    }

    const totalCells = this.size * this.size;
    const slotsHtml = Array.from({ length: totalCells }, (_, idx) => {
      const r = Math.floor(idx / this.size) + 1;
      const c = (idx % this.size) + 1;
      return `<div class="m2-cell" style="grid-row:${r};grid-column:${c};"></div>`;
    }).join('');
    const list = this.tileAnims.length > 0 ? this.tileAnims : [];
    const is5 = this.size === 5;
    const tilesHtml = list
      .map((t) => {
        const st = TILE_STYLES[t.val] ?? TILE_STYLES[4096];
        const sz = is5
          ? t.val >= 1024 ? '0.96rem' : t.val >= 128 ? '1.15rem' : '1.42rem'
          : t.val >= 1024 ? '1.3rem' : t.val >= 128 ? '1.52rem' : '1.82rem';
        const dc = t.fromC - t.c;
        const dr = t.fromR - t.r;
        const cls = [
          'm2-tile',
          'has-val',
          t.val >= 1024 ? 'is-royal' : '',
          dc !== 0 || dr !== 0 ? 'is-sliding' : '',
          t.merged ? 'is-merged' : '',
          t.spawned ? 'is-spawn' : '',
        ]
          .filter(Boolean)
          .join(' ');
        const shadow = st.glow
          ? `0 5px 0 ${st.base}, 0 0 18px ${st.glow}, inset 0 2px 0 rgba(255,255,255,0.65)`
          : `0 5px 0 ${st.base}, 0 8px 14px rgba(0,0,0,0.18), inset 0 2px 0 rgba(255,255,255,0.62)`;
        const crown = t.val >= 2048 ? `<span class="m2-crown">👑</span>` : '';
        return `<div class="${cls}" style="grid-row:${t.r + 1};grid-column:${t.c + 1};--dc:${dc};--dr:${dr};background:${st.grad};color:${st.fg};font-size:${sz};box-shadow:${shadow};">${crown}${t.val}</div>`;
      })
      .join('');
    this.boardEl.innerHTML = slotsHtml + tilesHtml;
  }

  private renderModal(): void {
    this.rootEl.querySelector('.m2-modal-backdrop')?.remove();
    if (this.modal === 'none') return;
    const bg = document.createElement('div');
    bg.className = 'm2-modal-backdrop';
    bg.setAttribute('role', 'dialog');
    bg.setAttribute('aria-modal', 'true');
    const card = document.createElement('div');
    card.className = 'm2-modal';

    if (this.modal === 'themes') {
      card.innerHTML = `
        <div class="m2-modal-head"><h2 class="m2-modal-title">Themes</h2><button class="m2-close" data-close="1">✕</button></div>
        ${THEMES.map((t) => `<button class="m2-theme-opt${this.save.theme === t.id ? ' active' : ''}" style="display:flex;align-items:center;justify-content:space-between;padding:12px 14px;width:100%;font-weight:900;" data-tid="${t.id}"><span>${t.name}</span><span style="display:inline-flex;gap:5px;">${t.swatches.map((s) => `<span style="width:16px;height:16px;border-radius:50%;background:${s};box-shadow:0 2px 4px rgba(0,0,0,0.24);"></span>`).join('')}</span></button>`).join('')}
      `;
      card.addEventListener('click', (e) => {
        const tid = (e.target as HTMLElement).closest<HTMLElement>('[data-tid]')?.dataset.tid as ThemeId | undefined;
        if (!tid) return;
        this.save.theme = tid;
        this.rootEl.dataset.theme = tid;
        const chosen = THEMES.find((t) => t.id === tid) ?? THEMES[0];
        this.rootEl.style.setProperty('--m2-bg-img', `url('${publicAssetUrl(chosen.bgImage)}')`);
        this.audio.setPalette(chosen.palette);
        this.persist();
        this.renderModal();
      });
    } else if (this.modal === 'settings') {
      card.innerHTML = `
        <div class="m2-modal-head"><h2 class="m2-modal-title">Sound &amp; Settings</h2><button class="m2-close" data-close="1">✕</button></div>
        <label style="font-weight:800;font-size:0.86rem;">Background Music<input style="width:100%;" type="range" min="0" max="100" value="${Math.round(this.save.bgmVolume * 100)}" data-s="bgm"/></label>
        <label style="font-weight:800;font-size:0.86rem;">Sound Effects<input style="width:100%;" type="range" min="0" max="100" value="${Math.round(this.save.sfxVolume * 100)}" data-s="sfx"/></label>
        <button class="m2-btn-sec" data-act="mute">${this.save.muted ? 'Unmute All' : 'Mute All'}</button>
        <button class="m2-btn-sec" data-act="themes">Switch Theme</button>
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
        <div class="m2-modal-head"><h2 class="m2-modal-title">How to Play</h2><button class="m2-close" data-close="1">✕</button></div>
        <p style="margin:0;font-weight:700;font-size:0.9rem;line-height:1.45;">Swipe up, down, left, or right (or use Arrow keys / D-Pad) to slide glossy 3D gem blocks. Matching numbers merge and double! Pick <strong>Easy 5×5</strong>, <strong>Classic 4×4</strong>, or <strong>Master 4096</strong>.</p>
        <button class="m2-btn-primary" data-close="1">Got It!</button>
      `;
    } else if (this.modal === 'gameover') {
      const diff = this.getDiff();
      const bestForDiff = this.save.bestByDiff[diff.id] ?? 0;
      const isRecord = this.score > 0 && this.score >= bestForDiff;
      card.classList.add('m2-modal-banner');
      card.innerHTML = `
        <div class="m2-go-hero ${isRecord ? 'is-best' : ''}">
          <div class="m2-go-kicker">${isRecord ? '👑 NEW ROYAL RECORD!' : diff.label.toUpperCase()}</div>
          <h2 class="m2-go-title">${isRecord ? 'PRISM CHAMPION!' : 'NO MOVES LEFT!'}</h2>
        </div>
        <div class="m2-go-body">
          <div class="m2-go-stats">
            <div class="m2-gs"><span>SCORE</span><strong>${this.score.toLocaleString()}</strong></div>
            <div class="m2-gs is-gold"><span>BEST</span><strong>${bestForDiff.toLocaleString()}</strong></div>
          </div>
          <button class="m2-btn-primary" data-act="revive">💥 Clear 2s &amp; 4s to Continue (AD)</button>
          <button class="m2-btn-primary is-green" data-act="retry">↻ Play Again</button>
          <button class="m2-btn-sec" data-act="home">Change Difficulty</button>
        </div>
      `;
      card.addEventListener('click', (e) => {
        const act = (e.target as HTMLElement).closest<HTMLElement>('[data-act]')?.dataset.act;
        if (act === 'revive') void this.clearLowTiles();
        else if (act === 'retry') this.startGame();
        else if (act === 'home') {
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

  private spawnMergedVfx(merged: TileMoveAnim[]): void {
    if (!this.vfxCanvas || !this.vfxCtx || !this.boardEl || merged.length === 0) return;
    const wrap = this.boardEl.parentElement;
    if (!wrap) return;
    const wrapR = wrap.getBoundingClientRect();
    const boardR = this.boardEl.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(10, Math.round(wrapR.width));
    const h = Math.max(10, Math.round(wrapR.height));
    if (this.vfxCanvas.width !== Math.round(w * dpr) || this.vfxCanvas.height !== Math.round(h * dpr)) {
      this.vfxCanvas.width = Math.round(w * dpr);
      this.vfxCanvas.height = Math.round(h * dpr);
    }
    const ox = boardR.left - wrapR.left;
    const oy = boardR.top - wrapR.top;
    const cellW = boardR.width / this.size;
    const cellH = boardR.height / this.size;
    for (const m of merged) {
      const cx = ox + (m.c + 0.5) * cellW;
      const cy = oy + (m.r + 0.5) * cellH;
      const accent = m.val >= 256 ? '#ffd43b' : m.val >= 32 ? '#ff4788' : '#38bdf8';
      if (m.val >= 32) {
        this.clashVfx.spawnBlast(cx, cy, Math.max(36, cellW * 0.72), accent, m.val >= 256 ? 'fire' : 'elixir');
      } else {
        this.clashVfx.spawnHit(cx, cy, accent, 1.15);
      }
    }
    this.ensureVfxLoop();
  }

  private ensureVfxLoop(): void {
    if (this.vfxRaf !== null) return;
    this.vfxLast = performance.now();
    const step = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - this.vfxLast) / 1000));
      this.vfxLast = now;
      this.clashVfx.update(dt);
      if (this.vfxCanvas && this.vfxCtx) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = this.vfxCanvas.width / dpr;
        const h = this.vfxCanvas.height / dpr;
        this.vfxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
        this.vfxCtx.clearRect(0, 0, w, h);
        this.clashVfx.draw(this.vfxCtx);
      }
      if (this.clashVfx.hasActive()) {
        this.vfxRaf = window.requestAnimationFrame(step);
      } else {
        this.vfxRaf = null;
      }
    };
    this.vfxRaf = window.requestAnimationFrame(step);
  }

  destroy(): void {
    if (this.vfxRaf !== null) {
      window.cancelAnimationFrame(this.vfxRaf);
      this.vfxRaf = null;
    }
    window.removeEventListener('keydown', this.onKey);
    this.rootEl.removeEventListener('pointerdown', this.onUnlock);
    this.unsubAd?.();
    this.unsubBack?.();
    this.unsubGamepad?.();
    this.sdk.setBanner?.(false);
    this.audio.dispose();
    this.rootEl.remove();
  }
}
