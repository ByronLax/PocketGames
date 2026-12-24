import { ArcadeAudio } from '../../sdk/arcadeAudio';
import type { GameSdk } from '../../sdk/gameSdk';
import './word-swipe.css';

type ThemeId = 'meadow' | 'sunset' | 'starlight';
type ViewMode = 'home' | 'play';
type ModalMode = 'none' | 'themes' | 'settings' | 'how' | 'win';

const STORAGE_KEY = 'pocketgames.word-swipe.v1';

const THEMES: { id: ThemeId; name: string; palette: string }[] = [
  { id: 'meadow', name: 'Meadow Breeze', palette: 'sunny' },
  { id: 'sunset', name: 'Pastel Sunset', palette: 'pastel' },
  { id: 'starlight', name: 'Starlight Calm', palette: 'neon' },
];

interface WordPuzzle {
  letters: string[];
  words: string[];
}

const PUZZLES: WordPuzzle[] = [
  { letters: ['C', 'A', 'T', 'S'], words: ['CAT', 'ACT', 'SAT', 'CATS'] },
  { letters: ['S', 'T', 'A', 'R'], words: ['ART', 'RAT', 'TAR', 'STAR'] },
  { letters: ['P', 'L', 'A', 'Y'], words: ['PAL', 'LAP', 'LAY', 'PLAY'] },
  { letters: ['S', 'M', 'I', 'L', 'E'], words: ['LIE', 'MILE', 'LIME', 'SLIM', 'SMILE'] },
  { letters: ['D', 'R', 'E', 'A', 'M'], words: ['RED', 'EAR', 'READ', 'DEAR', 'DREAM'] },
  { letters: ['H', 'E', 'A', 'R', 'T'], words: ['EAR', 'ART', 'HEAT', 'RATE', 'HEART'] },
  { letters: ['C', 'L', 'O', 'U', 'D'], words: ['OLD', 'COLD', 'LOUD', 'CLOUD'] },
  { letters: ['S', 'P', 'A', 'R', 'K'], words: ['ARK', 'PAR', 'PARK', 'SPARK'] },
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

export class WordSwipeEngine {
  private container: HTMLElement;
  private sdk: GameSdk;
  private rootEl: HTMLDivElement;
  private audio: ArcadeAudio;
  private save: SaveData;

  private view: ViewMode = 'home';
  private modal: ModalMode = 'none';
  private puzzle: WordPuzzle = PUZZLES[0];
  private letters: string[] = [];
  private foundWords = new Set<string>();
  private selectedIndices: number[] = [];
  private swiping = false;
  private freeHints = 1;

  private unsubAd: (() => void) | null = null;
  private unsubBack: (() => void) | null = null;

  constructor(container: HTMLElement, sdk: GameSdk) {
    this.container = container;
    this.sdk = sdk;
    this.save = this.loadSave();
    const pal = THEMES.find((t) => t.id === this.save.theme)?.palette ?? 'sunny';
    this.audio = new ArcadeAudio(this.save.muted, this.save.sfxVolume, this.save.bgmVolume, pal);

    this.rootEl = document.createElement('div');
    this.rootEl.className = 'ws2-root';
    this.rootEl.dataset.theme = this.save.theme;
    this.container.appendChild(this.rootEl);
    this.rootEl.addEventListener('pointerdown', this.onUnlock, { passive: true });
    window.addEventListener('pointerup', this.onGlobalPointerUp);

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

    this.render();
  }

  private onUnlock = (): void => this.audio.unlock();

  private onGlobalPointerUp = (): void => {
    if (!this.swiping) return;
    this.swiping = false;
    this.submitWord();
  };

  private loadSave(): SaveData {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const p = JSON.parse(raw) as Partial<SaveData>;
        return {
          level: typeof p.level === 'number' && p.level >= 1 ? p.level : 1,
          theme: p.theme && THEMES.some((t) => t.id === p.theme) ? p.theme : 'meadow',
          muted: Boolean(p.muted),
          sfxVolume: typeof p.sfxVolume === 'number' ? p.sfxVolume : 0.85,
          bgmVolume: typeof p.bgmVolume === 'number' ? p.bgmVolume : 0.4,
        };
      }
    } catch {
      // ignore
    }
    return { level: 1, theme: 'meadow', muted: false, sfxVolume: 0.85, bgmVolume: 0.4 };
  }

  private persist(): void {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.save));
    } catch {
      // ignore
    }
  }

  private startLevel(): void {
    this.puzzle = PUZZLES[(this.save.level - 1) % PUZZLES.length];
    this.letters = [...this.puzzle.letters];
    this.foundWords = new Set();
    this.selectedIndices = [];
    this.freeHints = 1;
    this.view = 'play';
    this.modal = 'none';
    this.render();
  }

  private submitWord(): void {
    const word = this.selectedIndices.map((i) => this.letters[i]).join('');
    this.selectedIndices = [];
    if (this.puzzle.words.includes(word) && !this.foundWords.has(word)) {
      this.foundWords.add(word);
      this.audio.fanfare();
      this.sdk.vibrate?.('medium');
      if (this.foundWords.size >= this.puzzle.words.length) {
        this.save.level += 1;
        this.persist();
        this.sdk.reportScore(this.save.level);
        this.sdk.vibrate?.('success');
        this.modal = 'win';
      }
    } else if (word.length >= 2) {
      this.audio.tone(220, 170, 0.1, 'triangle', 0.16);
    }
    this.render();
  }

  private async revealHint(): Promise<void> {
    const nextWord = this.puzzle.words.find((w) => !this.foundWords.has(w));
    if (!nextWord) return;
    if (this.freeHints <= 0) {
      const res = await this.sdk.requestRewarded('word_swipe_hint');
      if (res === 'dismissed') return;
    } else {
      this.freeHints -= 1;
    }
    this.foundWords.add(nextWord);
    this.audio.fanfare();
    this.sdk.vibrate?.('medium');
    if (this.foundWords.size >= this.puzzle.words.length) {
      this.save.level += 1;
      this.persist();
      this.sdk.reportScore(this.save.level);
      this.modal = 'win';
    }
    this.render();
  }

  private render(): void {
    this.rootEl.innerHTML = '';
    this.rootEl.dataset.theme = this.save.theme;

    if (this.view === 'home') {
      const home = document.createElement('div');
      home.className = 'ws2-home';
      home.innerHTML = `
        <div class="ws2-top">
          <button class="ws2-hub-btn" data-act="hub">${SVG_BACK}<span>PocketGames</span></button>
          <button class="ws2-icon-btn" data-act="settings" aria-label="Settings">${SVG_SETTINGS}</button>
        </div>
        <div class="ws2-hero">
          <div class="ws2-logo">ABC</div>
          <h1 class="ws2-title">Word Swipe</h1>
          <p class="ws2-sub">Connect letters on the cozy wheel to discover hidden words and relax!</p>
          <div style="font-weight:800;">Level ${this.save.level}</div>
        </div>
        <div class="ws2-actions">
          <button class="ws2-play-cta" data-act="play">PLAY LEVEL ${this.save.level}</button>
          <div class="ws2-home-grid">
            <button class="ws2-sec-btn" data-act="themes">Themes</button>
            <button class="ws2-sec-btn" data-act="settings">Sound</button>
            <button class="ws2-sec-btn" data-act="how">How to Play</button>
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
      play.className = 'ws2-play';
      const n = this.letters.length;
      const wheelNodes = this.letters
        .map((ch, i) => {
          const ang = (i * Math.PI * 2) / n - Math.PI / 2;
          const x = 105 + Math.cos(ang) * 70;
          const y = 105 + Math.sin(ang) * 70;
          const picked = this.selectedIndices.includes(i);
          return `<button class="ws2-wheel-node ${picked ? 'is-picked' : ''}" style="left:${x}px;top:${y}px;" data-idx="${i}">${ch}</button>`;
        })
        .join('');

      play.innerHTML = `
        <div class="ws2-top">
          <button class="ws2-icon-btn" data-act="home" aria-label="Home">${SVG_HOME}</button>
          <div style="font-family:var(--pg-font-display,'Fredoka',sans-serif);font-size:1.25rem;">Level ${this.save.level}</div>
          <button class="ws2-icon-btn" data-act="settings" aria-label="Settings">${SVG_SETTINGS}</button>
        </div>
        <div class="ws2-words">
          ${this.puzzle.words
            .map((w) => {
              const found = this.foundWords.has(w);
              return `<div class="ws2-word-row">${w
                .split('')
                .map((ch) => `<span class="ws2-letter-slot ${found ? 'is-found' : ''}">${found ? ch : ''}</span>`)
                .join('')}</div>`;
            })
            .join('')}
        </div>
        <div class="ws2-preview" data-ref="preview">${this.selectedIndices.map((i) => this.letters[i]).join('')}</div>
        <div class="ws2-wheel-wrap" data-ref="wheel">
          <svg width="210" height="210" style="position:absolute;inset:0;pointer-events:none;" data-ref="line-svg"><polyline data-ref="line" fill="none" stroke="var(--ws2-accent)" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" points=""/></svg>
          ${wheelNodes}
        </div>
        <div class="ws2-dock">
          <button class="ws2-dock-btn" data-act="shuffle">Shuffle</button>
          <button class="ws2-dock-btn" data-act="hint">Hint<span class="ws2-badge ${this.freeHints > 0 ? 'is-free' : 'is-ad'}">${this.freeHints > 0 ? 'FREE' : 'AD'}</span></button>
          <div class="ws2-dock-btn" style="display:flex;align-items:center;justify-content:center;pointer-events:none;">${this.foundWords.size}/${this.puzzle.words.length} Words</div>
        </div>
      `;
      this.rootEl.appendChild(play);

      const wheel = play.querySelector<HTMLElement>('[data-ref="wheel"]');
      const previewEl = play.querySelector<HTMLElement>('[data-ref="preview"]');
      const polyEl = play.querySelector<SVGPolylineElement>('[data-ref="line"]');

      const updateLine = (extraX?: number, extraY?: number) => {
        if (!polyEl) return;
        const pts = this.selectedIndices.map((i) => {
          const ang = (i * Math.PI * 2) / n - Math.PI / 2;
          return `${105 + Math.cos(ang) * 70},${105 + Math.sin(ang) * 70}`;
        });
        if (extraX !== undefined && extraY !== undefined) pts.push(`${extraX},${extraY}`);
        polyEl.setAttribute('points', pts.join(' '));
      };

      const pickNode = (idx: number) => {
        if (!this.selectedIndices.includes(idx)) {
          this.selectedIndices.push(idx);
          this.audio.noteStep(this.selectedIndices.length);
          this.sdk.vibrate?.('light');
          const btn = wheel?.querySelector(`[data-idx="${idx}"]`);
          btn?.classList.add('is-picked');
          if (previewEl) previewEl.textContent = this.selectedIndices.map((i) => this.letters[i]).join('');
          updateLine();
        }
      };

      wheel?.addEventListener('pointerdown', (e) => {
        this.audio.unlock();
        const node = (e.target as HTMLElement).closest<HTMLElement>('[data-idx]');
        if (!node) return;
        this.swiping = true;
        this.selectedIndices = [];
        pickNode(Number(node.dataset.idx));
      });
      wheel?.addEventListener('pointermove', (e) => {
        if (!this.swiping || !wheel) return;
        const wr = wheel.getBoundingClientRect();
        updateLine(e.clientX - wr.left, e.clientY - wr.top);
        const el = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null;
        const node = el?.closest<HTMLElement>('[data-idx]');
        if (node) pickNode(Number(node.dataset.idx));
      });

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
        } else if (act === 'shuffle') {
          for (let i = this.letters.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [this.letters[i], this.letters[j]] = [this.letters[j], this.letters[i]];
          }
          this.audio.click();
          this.render();
        } else if (act === 'hint') void this.revealHint();
        else if (act === 'clear') {
          this.selectedIndices = [];
          this.render();
        }
      });
    }
    this.renderModal();
  }

  private renderModal(): void {
    this.rootEl.querySelector('.ws2-modal-backdrop')?.remove();
    if (this.modal === 'none') return;
    const bg = document.createElement('div');
    bg.className = 'ws2-modal-backdrop';
    bg.setAttribute('role', 'dialog');
    bg.setAttribute('aria-modal', 'true');
    const card = document.createElement('div');
    card.className = 'ws2-modal';

    if (this.modal === 'themes') {
      card.innerHTML = `
        <div class="ws2-modal-head"><h2 class="ws2-modal-title">Themes</h2><button class="ws2-close" data-close="1">✕</button></div>
        ${THEMES.map((t) => `<button class="ws2-btn-sec" style="border:${this.save.theme === t.id ? '2px solid var(--ws2-accent)' : 'none'}" data-tid="${t.id}">${t.name}</button>`).join('')}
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
        <div class="ws2-modal-head"><h2 class="ws2-modal-title">Sound &amp; Settings</h2><button class="ws2-close" data-close="1">✕</button></div>
        <label style="font-weight:800;font-size:0.86rem;">Background Music<input style="width:100%;" type="range" min="0" max="100" value="${Math.round(this.save.bgmVolume * 100)}" data-s="bgm"/></label>
        <label style="font-weight:800;font-size:0.86rem;">Sound Effects<input style="width:100%;" type="range" min="0" max="100" value="${Math.round(this.save.sfxVolume * 100)}" data-s="sfx"/></label>
        <button class="ws2-btn-sec" data-act="mute">${this.save.muted ? 'Unmute All' : 'Mute All'}</button>
        <button class="ws2-btn-sec" data-act="themes">Switch Theme</button>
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
        <div class="ws2-modal-head"><h2 class="ws2-modal-title">How to Play</h2><button class="ws2-close" data-close="1">✕</button></div>
        <p style="margin:0;font-weight:700;font-size:0.9rem;line-height:1.45;">Drag your finger across letters on the wheel to connect words and fill every row above! Use <strong>Shuffle</strong> to spot new words or <strong>Hint</strong> to reveal a word.</p>
        <button class="ws2-btn-primary" data-close="1">Got It!</button>
      `;
    } else if (this.modal === 'win') {
      card.innerHTML = `
        <div class="ws2-modal-head"><h2 class="ws2-modal-title">All Words Found!</h2></div>
        <button class="ws2-btn-primary" data-act="next">Next Level →</button>
      `;
      card.addEventListener('click', (e) => {
        if ((e.target as HTMLElement).closest('[data-act="next"]')) {
          void this.sdk.showInterstitial('word_swipe_next_level').then(() => this.startLevel());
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

  destroy(): void {
    window.removeEventListener('pointerup', this.onGlobalPointerUp);
    this.rootEl.removeEventListener('pointerdown', this.onUnlock);
    this.unsubAd?.();
    this.unsubBack?.();
    this.sdk.setBanner?.(false);
    this.audio.dispose();
    this.rootEl.remove();
  }
}
