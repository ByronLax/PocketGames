import { ArcadeAudio } from '../../sdk/arcadeAudio';
import type { GameSdk } from '../../sdk/gameSdk';
import './merge-2048.css';

type ThemeId = 'warm-cream' | 'pastel-pop' | 'neon-dark';
type ViewMode = 'home' | 'play';
type ModalMode = 'none' | 'themes' | 'settings' | 'how' | 'gameover';

const STORAGE_KEY = 'pocketgames.merge-2048.v1';

const THEMES: { id: ThemeId; name: string; palette: string; swatches: string[] }[] = [
  { id: 'warm-cream', name: 'Warm Cream', palette: 'sunny', swatches: ['#fff7e6', '#f59e0b', '#ef4444'] },
  { id: 'pastel-pop', name: 'Pastel Pop', palette: 'pastel', swatches: ['#f3e8ff', '#ec4899', '#8b5cf6'] },
  { id: 'neon-dark', name: 'Neon Dark', palette: 'neon', swatches: ['#1b223a', '#38bdf8', '#a855f7'] },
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

const TILE_COLORS: Record<number, { bg: string; fg: string }> = {
  2: { bg: '#fde68a', fg: '#78350f' },
  4: { bg: '#fdba74', fg: '#7c2d12' },
  8: { bg: '#fb923c', fg: '#ffffff' },
  16: { bg: '#f97316', fg: '#ffffff' },
  32: { bg: '#f43f5e', fg: '#ffffff' },
  64: { bg: '#ec4899', fg: '#ffffff' },
  128: { bg: '#a855f7', fg: '#ffffff' },
  256: { bg: '#6366f1', fg: '#ffffff' },
  512: { bg: '#38bdf8', fg: '#0c4a6e' },
  1024: { bg: '#22c55e', fg: '#ffffff' },
  2048: { bg: '#facc15', fg: '#713f12' },
};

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

export class Merge2048Engine {
  private container: HTMLElement;
  private sdk: GameSdk;
  private rootEl: HTMLDivElement;
  private audio: ArcadeAudio;
  private save: SaveData;

  private view: ViewMode = 'home';
  private modal: ModalMode = 'none';
  private grid: number[][] = [];
  private tileAnims: TileMoveAnim[] = [];
  private prevGrid: number[][] | null = null;
  private prevScore = 0;
  private score = 0;
  private freeSmash = 1;
  private swipeStart: { x: number; y: number } | null = null;

  private boardEl: HTMLElement | null = null;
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
    this.audio = new ArcadeAudio(this.save.muted, this.save.sfxVolume, this.save.bgmVolume, pal, 'lofi');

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

  private loadSave(): SaveData {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const p = JSON.parse(raw) as Partial<SaveData>;
        return {
          bestScore: typeof p.bestScore === 'number' ? p.bestScore : 0,
          theme: p.theme && THEMES.some((t) => t.id === p.theme) ? p.theme : 'warm-cream',
          muted: Boolean(p.muted),
          sfxVolume: typeof p.sfxVolume === 'number' ? p.sfxVolume : 0.85,
          bgmVolume: typeof p.bgmVolume === 'number' ? p.bgmVolume : 0.4,
        };
      }
    } catch {
      // ignore
    }
    return { bestScore: 0, theme: 'warm-cream', muted: false, sfxVolume: 0.85, bgmVolume: 0.4 };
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
    this.score = 0;
    this.prevGrid = null;
    this.freeSmash = 1;
    this.grid = Array.from({ length: 4 }, () => [0, 0, 0, 0]);
    this.tileAnims = [];
    this.spawnTile();
    this.spawnTile();
    this.syncStaticAnims();
    this.render();
  }

  private syncStaticAnims(): void {
    this.tileAnims = [];
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        if (this.grid[r][c] > 0) {
          this.tileAnims.push({ r, c, val: this.grid[r][c], fromR: r, fromC: c });
        }
      }
    }
  }

  private spawnTile(): [number, number] | null {
    const empty: [number, number][] = [];
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) if (this.grid[r][c] === 0) empty.push([r, c]);
    }
    if (empty.length === 0) return null;
    const [r, c] = empty[Math.floor(Math.random() * empty.length)];
    this.grid[r][c] = Math.random() < 0.88 ? 2 : 4;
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
    while (out.length < 4) out.push(0);
    return { out, gained, tracks };
  }

  private move(dir: 'up' | 'down' | 'left' | 'right'): void {
    const snapshot = this.grid.map((row) => [...row]);
    let gained = 0;
    let changed = false;
    const anims: TileMoveAnim[] = [];

    const toCoord = (lineIdx: number, pos: number): [number, number] => {
      if (dir === 'left') return [lineIdx, pos];
      if (dir === 'right') return [lineIdx, 3 - pos];
      if (dir === 'up') return [pos, lineIdx];
      return [3 - pos, lineIdx];
    };

    for (let i = 0; i < 4; i++) {
      const line: { val: number; origIdx: number }[] = [];
      for (let j = 0; j < 4; j++) {
        const [r, c] = toCoord(i, j);
        line.push({ val: this.grid[r][c], origIdx: j });
      }
      const res = this.slideLineWithTracks(line);
      gained += res.gained;
      for (let j = 0; j < 4; j++) {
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
    this.score += gained;
    if (this.score > this.save.bestScore) {
      this.save.bestScore = this.score;
      this.persist();
    }
    this.sdk.reportScore(this.score);
    const spawned = this.spawnTile();
    if (spawned) {
      const [sr, sc] = spawned;
      anims.push({ r: sr, c: sc, val: this.grid[sr][sc], fromR: sr, fromC: sc, spawned: true });
    }
    this.tileAnims = anims;

    if (gained > 0) {
      this.audio.noteStep(Math.min(9, Math.floor(Math.log2(gained))));
      this.sdk.vibrate?.(gained >= 64 ? 'medium' : 'light');
      this.spawnMergePopup(`+${gained}${gained >= 64 ? '!' : ''}`);
    } else {
      this.audio.click();
    }

    this.renderBoard();
    if (!this.hasMoves()) {
      this.audio.fail();
      this.modal = 'gameover';
      this.renderModal();
      void this.sdk.showInterstitial('merge_2048_game_over');
    }
  }

  private spawnMergePopup(text: string): void {
    const wrap = this.boardEl?.parentElement;
    if (!wrap) return;
    const el = document.createElement('div');
    el.className = 'm2-float-pts';
    el.textContent = text;
    wrap.appendChild(el);
    window.setTimeout(() => el.remove(), 760);
  }

  private hasMoves(): boolean {
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        const v = this.grid[r][c];
        if (v === 0) return true;
        if (c < 3 && this.grid[r][c + 1] === v) return true;
        if (r < 3 && this.grid[r + 1][c] === v) return true;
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
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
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

    if (this.view === 'home') {
      const home = document.createElement('div');
      home.className = 'm2-home';
      home.innerHTML = `
        <div class="m2-top">
          <button class="m2-hub-btn" data-act="hub">${SVG_BACK}<span>PocketGames</span></button>
          <button class="m2-icon-btn" data-act="settings" aria-label="Settings">${SVG_SETTINGS}</button>
        </div>
        <div class="m2-hero">
          <div class="m2-logo">2048</div>
          <h1 class="m2-title">2048 Merge</h1>
          <p class="m2-sub">Swipe glossy number tiles to combine matching pairs and reach the golden 2048!</p>
          <div style="font-weight:800;">Best Score: ${this.save.bestScore.toLocaleString()}</div>
        </div>
        <div class="m2-actions">
          <button class="m2-play-cta" data-act="play">PLAY NOW</button>
          <div class="m2-home-grid">
            <button class="m2-sec-btn" data-act="themes">Themes</button>
            <button class="m2-sec-btn" data-act="settings">Sound</button>
            <button class="m2-sec-btn" data-act="how">How to Play</button>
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
      play.className = 'm2-play';
      play.innerHTML = `
        <div class="m2-top">
          <button class="m2-icon-btn" data-act="home" aria-label="Home">${SVG_HOME}</button>
          <div class="m2-scores">
            <div class="m2-score-box"><span class="m2-score-lbl">Score</span><span class="m2-score-val" data-ref="score">${this.score}</span></div>
            <div class="m2-score-box"><span class="m2-score-lbl">Best</span><span class="m2-score-val" data-ref="best">${this.save.bestScore.toLocaleString()}</span></div>
          </div>
          <button class="m2-icon-btn" data-act="settings" aria-label="Settings">${SVG_SETTINGS}</button>
        </div>
        <div class="m2-goal-row"><span class="m2-goal-chip" data-ref="goal">Goal: 2048</span></div>
        <div class="m2-board-wrap"><div class="m2-board" data-ref="board"></div></div>
        <div class="m2-dock">
          <button class="m2-dock-btn" data-act="undo" data-ref="undo" ${!this.prevGrid ? 'disabled style="opacity:0.45;cursor:not-allowed;"' : ''}>Undo</button>
          <button class="m2-dock-btn" data-act="clear">Clear 2s/4s<span class="m2-badge ${this.freeSmash > 0 ? 'is-free' : 'is-ad'}">${this.freeSmash > 0 ? 'FREE' : 'AD'}</span></button>
          <button class="m2-dock-btn" data-act="restart">Restart</button>
        </div>
      `;
      this.rootEl.appendChild(play);
      this.boardEl = play.querySelector('[data-ref="board"]');
      this.scoreEl = play.querySelector('[data-ref="score"]');
      this.bestEl = play.querySelector('[data-ref="best"]');

      play.addEventListener('click', (e) => {
        const act = (e.target as HTMLElement).closest<HTMLElement>('[data-act]')?.dataset.act;
        if (!act) return;
        this.audio.unlock();
        if (act === 'home') {
          this.view = 'home';
          this.render();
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
    if (this.scoreEl) this.scoreEl.textContent = this.score.toLocaleString();
    if (this.bestEl) this.bestEl.textContent = this.save.bestScore.toLocaleString();
    const maxTile = Math.max(0, ...this.grid.flat());
    const goalEl = this.rootEl.querySelector<HTMLElement>('[data-ref="goal"]');
    if (goalEl) {
      goalEl.textContent = maxTile >= 2048 ? `👑 2048 Reached • Next: ${maxTile * 2}` : `Goal: 2048 • Top Tile: ${maxTile || 2}`;
    }
    const undoBtn = this.rootEl.querySelector<HTMLButtonElement>('[data-ref="undo"]');
    if (undoBtn) {
      undoBtn.disabled = !this.prevGrid;
      undoBtn.style.opacity = this.prevGrid ? '1' : '0.45';
      undoBtn.style.cursor = this.prevGrid ? 'pointer' : 'not-allowed';
    }
    const slotsHtml = Array.from({ length: 16 }, () => `<div class="m2-cell"></div>`).join('');
    const list = this.tileAnims.length > 0 ? this.tileAnims : [];
    const tilesHtml = list
      .map((t) => {
        const col = TILE_COLORS[t.val] ?? { bg: '#facc15', fg: '#713f12' };
        const sz = t.val >= 1024 ? '1.32rem' : t.val >= 128 ? '1.52rem' : '1.78rem';
        const dc = t.fromC - t.c;
        const dr = t.fromR - t.r;
        const cls = [
          'm2-tile',
          'has-val',
          dc !== 0 || dr !== 0 ? 'is-sliding' : '',
          t.merged ? 'is-merged' : '',
          t.spawned ? 'is-spawn' : '',
        ]
          .filter(Boolean)
          .join(' ');
        return `<div class="${cls}" style="grid-row:${t.r + 1};grid-column:${t.c + 1};--dc:${dc};--dr:${dr};background:${col.bg};color:${col.fg};font-size:${sz};">${t.val}</div>`;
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
        ${THEMES.map((t) => `<button class="m2-btn-sec" style="display:flex;align-items:center;justify-content:space-between;padding:11px 14px;border:${this.save.theme === t.id ? '2px solid var(--m2-accent)' : '1.5px solid var(--m2-border)'}" data-tid="${t.id}"><span>${t.name}</span><span style="display:inline-flex;gap:5px;">${t.swatches.map((s) => `<span style="width:16px;height:16px;border-radius:50%;background:${s};border:1.5px solid rgba(255,255,255,0.7);"></span>`).join('')}</span></button>`).join('')}
      `;
      card.addEventListener('click', (e) => {
        const tid = (e.target as HTMLElement).closest<HTMLElement>('[data-tid]')?.dataset.tid as ThemeId | undefined;
        if (!tid) return;
        this.save.theme = tid;
        this.rootEl.dataset.theme = tid;
        this.audio.setPalette(THEMES.find((t) => t.id === tid)?.palette ?? 'sunny');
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
        <p style="margin:0;font-weight:700;font-size:0.9rem;line-height:1.45;">Swipe up, down, left, or right (or use Arrow keys / Controller D-Pad) to slide all tiles. Matching numbers merge and double! Reach 2048 and beyond.</p>
        <button class="m2-btn-primary" data-close="1">Got It!</button>
      `;
    } else if (this.modal === 'gameover') {
      card.innerHTML = `
        <div class="m2-modal-head"><h2 class="m2-modal-title">No Moves Left!</h2></div>
        <p style="margin:0;font-weight:800;">Score: ${this.score.toLocaleString()} • Best: ${this.save.bestScore.toLocaleString()}</p>
        <button class="m2-btn-primary" data-act="revive">Clear 2s &amp; 4s to Continue (AD)</button>
        <button class="m2-btn-sec" data-act="retry">Play Again</button>
      `;
      card.addEventListener('click', (e) => {
        const act = (e.target as HTMLElement).closest<HTMLElement>('[data-act]')?.dataset.act;
        if (act === 'revive') void this.clearLowTiles();
        else if (act === 'retry') this.startGame();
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

  destroy(): void {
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
