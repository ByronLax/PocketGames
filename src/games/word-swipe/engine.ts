import { ArcadeAudio } from '../../sdk/arcadeAudio';
import { ClashVfxSystem } from '../../sdk/clashVfx';
import type { GameSdk } from '../../sdk/gameSdk';
import { publicAssetUrl } from '../../sdk/assetUrl';
import { TOTAL_WORD_LEVELS, WORD_PUZZLES, type WordPuzzle } from './puzzles';
import './word-swipe.css';

type ThemeId = 'meadow' | 'sunset' | 'starlight';
type ViewMode = 'home' | 'play';
type PlayMode = 'campaign' | 'blitz';
type ModalMode = 'none' | 'levels' | 'themes' | 'settings' | 'how' | 'win' | 'blitz-over';

const STORAGE_KEY = 'pocketgames.word-swipe.v1';

const THEMES: { id: ThemeId; name: string; palette: string; bgImage: string; swatches: string[] }[] = [
  { id: 'meadow', name: 'Storybook Glen', palette: 'sunny', bgImage: 'models/word-swipe/bg.jpg', swatches: ['#166534', '#d97706', '#fef3c7'] },
  { id: 'sunset', name: 'Autumn Library', palette: 'pastel', bgImage: '', swatches: ['#9a3412', '#f59e0b', '#fef3c7'] },
  { id: 'starlight', name: 'Midnight Study', palette: 'neon', bgImage: '', swatches: ['#1e3a5f', '#eab308', '#e0f2fe'] },
];

interface SaveData {
  level: number;
  unlockedLevel: number;
  bonusJar: number;
  letterTokens: number;
  blitzBest: number;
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
  private playMode: PlayMode = 'campaign';
  private modal: ModalMode = 'none';
  private levelPage = 0;
  private puzzle: WordPuzzle = WORD_PUZZLES[0];
  private letters: string[] = [];
  private foundWords = new Set<string>();
  private revealedSlots = new Set<string>();
  private bonusWords = new Set<string>();
  private selectedIndices: number[] = [];
  private swiping = false;
  private freeHints = 1;
  private freeLetters = 1;
  private streak = 0;
  private blitzTime = 60;
  private blitzScore = 0;
  private blitzCleared = 0;
  private blitzInterval: number | null = null;
  private wheelCenterPts: { x: number; y: number }[] = [];
  private wheelRectCache: DOMRect | null = null;
  private lastFoundWord = '';
  private rejectedWord = '';
  private rejectTimer: number | null = null;
  private shakePreview = false;
  private calloutText = '';
  private calloutTimer: number | null = null;
  private clashVfx = new ClashVfxSystem();
  private vfxCanvas: HTMLCanvasElement | null = null;
  private vfxCtx: CanvasRenderingContext2D | null = null;
  private vfxRaf: number | null = null;
  private vfxLast = 0;

  private unsubAd: (() => void) | null = null;
  private unsubBack: (() => void) | null = null;

  constructor(container: HTMLElement, sdk: GameSdk) {
    this.container = container;
    this.sdk = sdk;
    this.save = this.loadSave();
    const pal = THEMES.find((t) => t.id === this.save.theme)?.palette ?? 'sunny';
    this.audio = new ArcadeAudio(this.save.muted, this.save.sfxVolume, this.save.bgmVolume, pal, 'storybook');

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
        const lvl = typeof p.level === 'number' && p.level >= 1 ? p.level : 1;
        const unlocked =
          typeof p.unlockedLevel === 'number' && p.unlockedLevel >= lvl ? p.unlockedLevel : lvl;
        return {
          level: lvl,
          unlockedLevel: unlocked,
          bonusJar: typeof p.bonusJar === 'number' ? p.bonusJar : 0,
          letterTokens: typeof p.letterTokens === 'number' ? p.letterTokens : 1,
          blitzBest: typeof p.blitzBest === 'number' ? p.blitzBest : 0,
          theme: p.theme && THEMES.some((t) => t.id === p.theme) ? p.theme : 'meadow',
          muted: Boolean(p.muted),
          sfxVolume: typeof p.sfxVolume === 'number' ? p.sfxVolume : 0.85,
          bgmVolume: typeof p.bgmVolume === 'number' ? p.bgmVolume : 0.4,
        };
      }
    } catch {
      // ignore
    }
    return {
      level: 1,
      unlockedLevel: 1,
      bonusJar: 0,
      letterTokens: 1,
      blitzBest: 0,
      theme: 'meadow',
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

  private stopBlitzTimer(): void {
    if (this.blitzInterval !== null) {
      window.clearInterval(this.blitzInterval);
      this.blitzInterval = null;
    }
  }

  private startBlitz(): void {
    this.stopBlitzTimer();
    this.playMode = 'blitz';
    this.blitzTime = 60;
    this.blitzScore = 0;
    this.blitzCleared = 0;
    this.streak = 0;
    this.loadNextBlitzPuzzle();
    this.blitzInterval = window.setInterval(() => {
      if (this.view !== 'play' || this.playMode !== 'blitz' || this.modal !== 'none') return;
      this.blitzTime = Math.max(0, this.blitzTime - 1);
      const tEl = this.rootEl.querySelector<HTMLElement>('[data-ref="blitz-timer"]');
      if (tEl) tEl.textContent = `⏱ ${this.blitzTime}s`;
      if (this.blitzTime <= 0) {
        this.stopBlitzTimer();
        if (this.blitzScore > this.save.blitzBest) {
          this.save.blitzBest = this.blitzScore;
          this.persist();
        }
        this.audio.fanfare();
        this.modal = 'blitz-over';
        this.renderModal();
      }
    }, 1000);
  }

  private loadNextBlitzPuzzle(): void {
    const pool = WORD_PUZZLES.filter((p) => p.letters.length <= 5);
    this.puzzle = pool[Math.floor(Math.random() * pool.length)] ?? WORD_PUZZLES[0];
    this.letters = [...this.puzzle.letters];
    this.foundWords = new Set();
    this.revealedSlots = new Set();
    this.bonusWords = new Set();
    this.selectedIndices = [];
    this.freeHints = 1;
    this.freeLetters = 1;
    this.lastFoundWord = '';
    this.rejectedWord = '';
    this.shakePreview = false;
    this.calloutText = this.blitzCleared > 0 ? `+6s BONUS!` : '60s WORD BLITZ!';
    this.view = 'play';
    this.modal = 'none';
    this.render();
  }

  private startLevel(): void {
    this.stopBlitzTimer();
    this.playMode = 'campaign';
    this.puzzle = WORD_PUZZLES[(this.save.level - 1) % WORD_PUZZLES.length];
    this.letters = [...this.puzzle.letters];
    this.foundWords = new Set();
    this.revealedSlots = new Set();
    this.bonusWords = new Set();
    this.selectedIndices = [];
    this.freeHints = 1;
    this.freeLetters = 1;
    this.streak = 0;
    this.lastFoundWord = '';
    this.rejectedWord = '';
    this.shakePreview = false;
    this.calloutText = '';
    this.view = 'play';
    this.modal = 'none';
    this.render();
  }

  private showCallout(msg: string): void {
    this.calloutText = msg;
    const playEl = this.rootEl.querySelector('.ws2-play');
    if (playEl) {
      playEl.querySelector('.ws2-callout')?.remove();
      const el = document.createElement('div');
      el.className = 'ws2-callout';
      el.textContent = msg;
      playEl.appendChild(el);
    }
    if (this.calloutTimer !== null) window.clearTimeout(this.calloutTimer);
    this.calloutTimer = window.setTimeout(() => {
      this.calloutText = '';
      this.calloutTimer = null;
      this.rootEl.querySelector('.ws2-callout')?.remove();
    }, 1050);
  }

  private clearWheelSelectionDom(): void {
    this.rootEl.querySelectorAll('.ws2-wheel-node.is-picked').forEach((el) => el.classList.remove('is-picked'));
    this.rootEl.querySelector('[data-ref="line"]')?.setAttribute('points', '');
    this.rootEl.querySelector('[data-ref="line-glow"]')?.setAttribute('points', '');
  }

  /** Fast in-place DOM sync — zero innerHTML thrash on swipe/shuffle/hint! */
  private syncPlayDom(): void {
    this.clearWheelSelectionDom();
    const preview = this.rootEl.querySelector<HTMLElement>('[data-ref="preview"]');
    if (preview) {
      preview.textContent =
        this.selectedIndices.length > 0
          ? this.selectedIndices.map((i) => this.letters[i]).join('')
          : this.rejectedWord;
      preview.classList.toggle('is-shake', this.shakePreview);
      preview.classList.toggle('is-error', this.shakePreview);
    }

    // Update word slots in-place
    for (const w of this.puzzle.words) {
      const row = this.rootEl.querySelector<HTMLElement>(`[data-word="${w}"]`);
      if (!row) continue;
      const found = this.foundWords.has(w);
      const just = found && w === this.lastFoundWord;
      const slots = row.querySelectorAll<HTMLElement>('.ws2-letter-slot');
      slots.forEach((slot, idx) => {
        const isHinted = !found && this.revealedSlots.has(`${w}:${idx}`);
        slot.classList.toggle('is-found', found);
        slot.classList.toggle('is-hinted', isHinted);
        slot.classList.toggle('is-just-found', just);
        if (just) slot.style.animationDelay = `${180 + idx * 55}ms`;
        slot.textContent = found || isHinted ? w[idx] ?? '' : '';
      });
    }

    // Update wheel node letters in-place on shuffle
    const wheelNodes = this.rootEl.querySelectorAll<HTMLElement>('.ws2-wheel-node');
    wheelNodes.forEach((node, idx) => {
      node.textContent = this.letters[idx] ?? '';
    });

    // Update dock badges & counters in-place
    const letterBadge = this.rootEl.querySelector<HTMLElement>('[data-ref="letter-badge"]');
    const totalFreeLetters = this.freeLetters + this.save.letterTokens;
    if (letterBadge) {
      letterBadge.textContent = totalFreeLetters > 0 ? String(totalFreeLetters) : 'AD';
      letterBadge.className = `ws2-badge ${totalFreeLetters > 0 ? 'is-free' : 'is-ad'}`;
    }
    const hintBadge = this.rootEl.querySelector<HTMLElement>('[data-ref="hint-badge"]');
    if (hintBadge) {
      hintBadge.textContent = this.freeHints > 0 ? 'FREE' : 'AD';
      hintBadge.className = `ws2-badge ${this.freeHints > 0 ? 'is-free' : 'is-ad'}`;
    }
    const countEl = this.rootEl.querySelector<HTMLElement>('[data-ref="word-count"]');
    if (countEl) {
      countEl.innerHTML = `<span>${this.foundWords.size}/${this.puzzle.words.length}</span>${this.save.bonusJar > 0 ? `<span style="color:#ffd400;">★${this.save.bonusJar}/3</span>` : ''}`;
    }
    const streakEl = this.rootEl.querySelector<HTMLElement>('[data-ref="streak"]');
    if (streakEl) {
      streakEl.hidden = this.streak < 2;
      streakEl.textContent = `🔥 ×${this.streak}`;
    }
    const bScoreEl = this.rootEl.querySelector<HTMLElement>('[data-ref="blitz-score"]');
    if (bScoreEl) bScoreEl.textContent = `Score ${this.blitzScore}`;
  }

  private animateFlyingLetters(word: string, indices: number[]): void {
    const n = this.letters.length;
    const wheelRect = this.rootEl.querySelector('[data-ref="wheel"]')?.getBoundingClientRect();
    window.requestAnimationFrame(() => {
      const wheelEl = this.rootEl.querySelector('[data-ref="wheel"]');
      const wr = wheelEl?.getBoundingClientRect() ?? wheelRect;
      const rowEl = this.rootEl.querySelector<HTMLElement>(`[data-word="${word}"]`);
      const rootRect = this.rootEl.getBoundingClientRect();
      if (!wr || !rowEl) return;

      const slots = Array.from(rowEl.querySelectorAll<HTMLElement>('.ws2-letter-slot'));
      indices.forEach((wheelIdx, k) => {
        const slot = slots[k];
        if (!slot) return;
        const ang = (wheelIdx * Math.PI * 2) / n - Math.PI / 2;
        const sx = wr.left - rootRect.left + 110 + Math.cos(ang) * 67;
        const sy = wr.top - rootRect.top + 110 + Math.sin(ang) * 67;
        const sr = slot.getBoundingClientRect();
        const tx = sr.left - rootRect.left + sr.width / 2;
        const ty = sr.top - rootRect.top + sr.height / 2;

        const flyer = document.createElement('span');
        flyer.className = 'ws2-flying-letter';
        flyer.textContent = word[k] ?? '';
        flyer.style.left = `${sx}px`;
        flyer.style.top = `${sy}px`;
        flyer.style.setProperty('--tx', `${tx - sx}px`);
        flyer.style.setProperty('--ty', `${ty - sy}px`);
        flyer.style.animationDelay = `${k * 45}ms`;
        this.rootEl.appendChild(flyer);
        window.setTimeout(() => flyer.remove(), 460 + k * 45);
      });
    });
  }

  private submitWord(): void {
    const swipedIndices = [...this.selectedIndices];
    const word = swipedIndices.map((i) => this.letters[i]).join('');
    this.selectedIndices = [];
    this.lastFoundWord = '';
    this.rejectedWord = '';
    this.shakePreview = false;
    if (this.rejectTimer !== null) {
      window.clearTimeout(this.rejectTimer);
      this.rejectTimer = null;
    }

    if (this.puzzle.words.includes(word) && !this.foundWords.has(word)) {
      this.foundWords.add(word);
      this.lastFoundWord = word;
      this.streak += 1;
      if (this.playMode === 'blitz') {
        this.blitzScore += word.length * 25 * Math.min(4, this.streak);
      }
      const praise = ['SWEET!', 'BRILLIANT!', 'AWESOME!', 'GENIUS!'];
      const msg = this.streak >= 3 ? `🔥 STREAK ×${this.streak}!` : (praise[Math.min(praise.length - 1, Math.max(0, word.length - 3))] ?? 'SWEET!');
      this.showCallout(msg);
      this.audio.whoosh(true);
      this.audio.pop(word.length);
      if (word.length >= 4) this.audio.blast(word.length >= 6 ? 1.05 : 0.7);
      this.audio.fanfare();
      this.sdk.vibrate?.('medium');
      this.animateFlyingLetters(word, swipedIndices);
      this.spawnWordCelebration(word.length >= 5);
      this.syncPlayDom();
      if (this.foundWords.size >= this.puzzle.words.length) {
        if (this.playMode === 'blitz') {
          this.blitzCleared += 1;
          this.blitzTime = Math.min(99, this.blitzTime + 6);
          this.blitzScore += 150;
          window.setTimeout(() => {
            if (this.view === 'play' && this.playMode === 'blitz' && this.modal === 'none') {
              this.loadNextBlitzPuzzle();
            }
          }, 520);
        } else {
          this.save.level += 1;
          if (this.save.level > this.save.unlockedLevel) {
            this.save.unlockedLevel = this.save.level;
          }
          this.persist();
          this.sdk.reportScore(this.save.unlockedLevel);
          this.sdk.vibrate?.('success');
          this.modal = 'win';
          this.renderModal();
        }
      }
      return;
    } else if (this.puzzle.bonus?.includes(word) && !this.bonusWords.has(word)) {
      this.bonusWords.add(word);
      this.streak += 1;
      this.save.bonusJar += 1;
      if (this.playMode === 'blitz') this.blitzScore += word.length * 15;
      if (this.save.bonusJar >= 3) {
        this.save.bonusJar = 0;
        this.save.letterTokens += 1;
        this.showCallout(`🎁 JAR FULL! +1 LETTER HINT!`);
        this.audio.fanfare();
      } else {
        this.showCallout(`★ BONUS: ${word} (${this.save.bonusJar}/3)`);
        this.audio.noteStep(7);
      }
      this.persist();
      this.sdk.vibrate?.('light');
      this.syncPlayDom();
      return;
    } else if (word.length >= 2) {
      const already = this.foundWords.has(word) || this.bonusWords.has(word);
      if (!already) this.streak = 0;
      this.rejectedWord = already ? `${word} ✓` : word;
      this.shakePreview = true;
      this.audio.tone(220, 170, 0.1, 'triangle', 0.16);
      this.sdk.vibrate?.('light');
      this.rejectTimer = window.setTimeout(() => {
        this.rejectedWord = '';
        this.shakePreview = false;
        this.rejectTimer = null;
        const p = this.rootEl.querySelector<HTMLElement>('[data-ref="preview"]');
        if (p && !this.swiping) {
          p.textContent = '';
          p.classList.remove('is-shake', 'is-error');
        }
      }, 540);
    }
    this.syncPlayDom();
  }

  private async revealLetter(): Promise<void> {
    // Pick the first unrevealed letter slot in any unfound word!
    let chosen: { word: string; idx: number } | null = null;
    for (const w of this.puzzle.words) {
      if (this.foundWords.has(w)) continue;
      for (let i = 0; i < w.length; i++) {
        if (!this.revealedSlots.has(`${w}:${i}`)) {
          chosen = { word: w, idx: i };
          break;
        }
      }
      if (chosen) break;
    }
    if (!chosen) return;
    if (this.freeLetters > 0) {
      this.freeLetters -= 1;
    } else if (this.save.letterTokens > 0) {
      this.save.letterTokens -= 1;
      this.persist();
    } else {
      const res = await this.sdk.requestRewarded('word_swipe_letter');
      if (res === 'dismissed') return;
    }
    this.revealedSlots.add(`${chosen.word}:${chosen.idx}`);
    this.audio.noteStep(6);
    this.sdk.vibrate?.('light');
    this.showCallout(`✨ Revealed "${chosen.word[chosen.idx]}"!`);
    this.syncPlayDom();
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
    this.lastFoundWord = nextWord;
    this.showCallout(`💡 ${nextWord}!`);
    this.audio.fanfare();
    this.sdk.vibrate?.('medium');
    this.syncPlayDom();
    if (this.foundWords.size >= this.puzzle.words.length) {
      if (this.playMode === 'blitz') {
        this.blitzCleared += 1;
        this.blitzTime = Math.min(99, this.blitzTime + 6);
        window.setTimeout(() => this.loadNextBlitzPuzzle(), 450);
      } else {
        this.save.level += 1;
        if (this.save.level > this.save.unlockedLevel) {
          this.save.unlockedLevel = this.save.level;
        }
        this.persist();
        this.sdk.reportScore(this.save.unlockedLevel);
        this.modal = 'win';
        this.renderModal();
      }
    }
  }

  private render(): void {
    this.rootEl.innerHTML = '';
    this.rootEl.dataset.theme = this.save.theme;
    const tDef = THEMES.find((t) => t.id === this.save.theme) ?? THEMES[0];
    this.rootEl.style.setProperty('--ws2-bg-img', tDef.bgImage ? `url('${publicAssetUrl(tDef.bgImage)}')` : 'none');

    if (this.view === 'home') {
      const home = document.createElement('div');
      home.className = 'ws2-home';
      home.innerHTML = `
        <div class="ws2-top">
          <button class="ws2-hub-btn" data-act="hub">${SVG_BACK}<span>PocketGames</span></button>
          <button class="ws2-icon-btn ws2-btn-settings" data-act="settings" aria-label="Settings">${SVG_SETTINGS}</button>
        </div>
        <div class="ws2-hero">
          <div class="ws2-kicker">✨ SCENIC WORD ADVENTURE</div>
          <div class="ws2-logo">
            <svg width="86" height="86" viewBox="0 0 88 88">
              <defs>
                <radialGradient id="ws-g1" cx="32%" cy="28%" r="70%">
                  <stop offset="0%" stop-color="#fff9b3"/>
                  <stop offset="52%" stop-color="#ffd400"/>
                  <stop offset="100%" stop-color="#b85400"/>
                </radialGradient>
                <radialGradient id="ws-g2" cx="32%" cy="28%" r="70%">
                  <stop offset="0%" stop-color="#ffc2e4"/>
                  <stop offset="52%" stop-color="#ff2ba6"/>
                  <stop offset="100%" stop-color="#8a004e"/>
                </radialGradient>
                <radialGradient id="ws-g3" cx="32%" cy="28%" r="70%">
                  <stop offset="0%" stop-color="#b8f3ff"/>
                  <stop offset="52%" stop-color="#00c6ff"/>
                  <stop offset="100%" stop-color="#0052b8"/>
                </radialGradient>
              </defs>
              <circle cx="44" cy="44" r="37" fill="rgba(18,14,62,0.72)" stroke="#ffd43b" stroke-width="3"/>
              <polyline points="44,24 63,56 25,56" fill="none" stroke="#ffd43b" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
              <circle cx="44" cy="24" r="14" fill="url(#ws-g1)" stroke="#fff" stroke-width="2.2"/>
              <circle cx="63" cy="56" r="14" fill="url(#ws-g2)" stroke="#fff" stroke-width="2.2"/>
              <circle cx="25" cy="56" r="14" fill="url(#ws-g3)" stroke="#fff" stroke-width="2.2"/>
              <text x="44" y="29" text-anchor="middle" fill="#2e0e00" font-size="14" font-weight="900">W</text>
              <text x="63" y="61" text-anchor="middle" fill="#fff" font-size="14" font-weight="900">O</text>
              <text x="25" y="61" text-anchor="middle" fill="#fff" font-size="14" font-weight="900">R</text>
            </svg>
          </div>
          <h1 class="ws2-title">WORD SWIPE</h1>
          <p class="ws2-sub">Swipe gleaming jewel letters, unlock golden word tiles, and discover ${TOTAL_WORD_LEVELS} handcrafted puzzles!</p>
          <div class="ws2-pill">🏆 Level ${this.save.level} / ${TOTAL_WORD_LEVELS}${this.save.blitzBest > 0 ? ` • ⚡ Blitz ${this.save.blitzBest}` : ''}</div>
        </div>
        <div class="ws2-actions">
          <button class="ws2-play-cta" data-act="play">▶ PLAY LEVEL ${this.save.level}</button>
          <div class="ws2-home-grid">
            <button class="ws2-sec-btn" data-act="blitz">⚡ 60s Blitz</button>
            <button class="ws2-sec-btn" data-act="levels">🗺️ Levels</button>
            <button class="ws2-sec-btn" data-act="themes">🎨 Themes</button>
            <button class="ws2-sec-btn" data-act="how">❓ How to Play</button>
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
        else if (act === 'blitz') this.startBlitz();
        else if (act === 'levels') {
          this.levelPage = Math.floor((this.save.level - 1) / 40);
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
      play.className = 'ws2-play';
      const n = this.letters.length;
      this.wheelCenterPts = [];
      const wheelNodes = this.letters
        .map((ch, i) => {
          const ang = (i * Math.PI * 2) / n - Math.PI / 2;
          const x = 110 + Math.cos(ang) * 67;
          const y = 110 + Math.sin(ang) * 67;
          this.wheelCenterPts.push({ x, y });
          const picked = this.selectedIndices.includes(i);
          return `<button class="ws2-wheel-node ${picked ? 'is-picked' : ''}" style="left:${x}px;top:${y}px;" data-idx="${i}">${ch}</button>`;
        })
        .join('');
      const totalFreeLetters = this.freeLetters + this.save.letterTokens;

      play.innerHTML = `
        <div class="ws2-top">
          <button class="ws2-icon-btn ws2-btn-home" data-act="home" aria-label="Home">${SVG_HOME}</button>
          ${
            this.playMode === 'blitz'
              ? `<div class="ws2-lvl-pill ws2-blitz-bar"><span data-ref="blitz-timer">⏱ ${this.blitzTime}s</span><span>•</span><span data-ref="blitz-score">Score ${this.blitzScore}</span></div>`
              : `<button class="ws2-lvl-pill" data-act="levels" title="Select Level"><span>Level ${this.save.level}</span><span style="font-size:0.75rem;opacity:0.8;">▾</span></button>`
          }
          <div style="display:flex;gap:6px;align-items:center;">
            <span class="ws2-streak-chip" data-ref="streak" ${this.streak < 2 ? 'hidden' : ''}>🔥 ×${this.streak}</span>
            <button class="ws2-icon-btn ws2-btn-themes" data-act="themes" aria-label="Themes" title="Themes">🎨</button>
            <button class="ws2-icon-btn ws2-btn-settings" data-act="settings" aria-label="Settings">${SVG_SETTINGS}</button>
          </div>
        </div>
        <div class="ws2-words">
          ${this.puzzle.words
            .map((w) => {
              const found = this.foundWords.has(w);
              const just = found && w === this.lastFoundWord;
              return `<div class="ws2-word-row" data-word="${w}">${w
                .split('')
                .map((ch, idx) => {
                  const isHinted = !found && this.revealedSlots.has(`${w}:${idx}`);
                  return `<span class="ws2-letter-slot ${found ? 'is-found' : ''} ${isHinted ? 'is-hinted' : ''} ${just ? 'is-just-found' : ''}" style="${just ? `animation-delay:${180 + idx * 55}ms;` : ''}">${found || isHinted ? ch : ''}</span>`;
                })
                .join('')}</div>`;
            })
            .join('')}
        </div>
        ${this.calloutText ? `<div class="ws2-callout">${this.calloutText}</div>` : ''}
        <div class="ws2-preview ${this.shakePreview ? 'is-shake is-error' : ''}" data-ref="preview">${this.selectedIndices.length > 0 ? this.selectedIndices.map((i) => this.letters[i]).join('') : this.rejectedWord}</div>
        <div class="ws2-wheel-wrap" data-ref="wheel">
          <div class="ws2-wheel-core">✦</div>
          <svg width="220" height="220" style="position:absolute;inset:0;pointer-events:none;filter:drop-shadow(0 4px 10px rgba(0,0,0,0.28));" data-ref="line-svg">
            <defs>
              <linearGradient id="ws2-ribbon" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="var(--ws2-accent)"/>
                <stop offset="100%" stop-color="var(--ws2-accent-2)"/>
              </linearGradient>
            </defs>
            <polyline data-ref="line-glow" fill="none" stroke="rgba(255,255,255,0.65)" stroke-width="15" stroke-linecap="round" stroke-linejoin="round" points=""/>
            <polyline data-ref="line" fill="none" stroke="url(#ws2-ribbon)" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" points=""/>
          </svg>
          ${wheelNodes}
        </div>
        <div class="ws2-dock">
          <button class="ws2-dock-btn ws2-dock-shuffle" data-act="shuffle">🔀 Shuffle</button>
          <button class="ws2-dock-btn ws2-dock-letter" data-act="letter">✨ Letter<span class="ws2-badge ${totalFreeLetters > 0 ? 'is-free' : 'is-ad'}" data-ref="letter-badge">${totalFreeLetters > 0 ? totalFreeLetters : 'AD'}</span></button>
          <button class="ws2-dock-btn ws2-dock-hint" data-act="hint">💡 Word<span class="ws2-badge ${this.freeHints > 0 ? 'is-free' : 'is-ad'}" data-ref="hint-badge">${this.freeHints > 0 ? 'FREE' : 'AD'}</span></button>
          <div class="ws2-dock-btn ws2-dock-count" data-ref="word-count" style="display:flex;align-items:center;justify-content:center;gap:4px;pointer-events:none;"><span>${this.foundWords.size}/${this.puzzle.words.length}</span>${this.save.bonusJar > 0 ? `<span style="color:#ffd400;">★${this.save.bonusJar}/3</span>` : ''}</div>
        </div>
      `;
      this.rootEl.appendChild(play);

      const wheel = play.querySelector<HTMLElement>('[data-ref="wheel"]');
      const previewEl = play.querySelector<HTMLElement>('[data-ref="preview"]');
      const polyEl = play.querySelector<SVGPolylineElement>('[data-ref="line"]');
      const glowEl = play.querySelector<SVGPolylineElement>('[data-ref="line-glow"]');

      const updateLine = (extraX?: number, extraY?: number) => {
        const pts = this.selectedIndices.map((i) => {
          const p = this.wheelCenterPts[i];
          return `${p.x},${p.y}`;
        });
        if (extraX !== undefined && extraY !== undefined) pts.push(`${extraX},${extraY}`);
        const str = pts.join(' ');
        polyEl?.setAttribute('points', str);
        glowEl?.setAttribute('points', str);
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
        this.wheelRectCache = wheel.getBoundingClientRect();
        this.rejectedWord = '';
        this.shakePreview = false;
        previewEl?.classList.remove('is-shake', 'is-error');
        this.selectedIndices = [];
        pickNode(Number(node.dataset.idx));
      });
      wheel?.addEventListener('pointermove', (e) => {
        if (!this.swiping || !wheel) return;
        const wr = this.wheelRectCache ?? wheel.getBoundingClientRect();
        const lx = e.clientX - wr.left;
        const ly = e.clientY - wr.top;
        updateLine(lx, ly);
        // Fast O(N) mathematical wheel hit-test (ZERO layout reflow / elementFromPoint!)
        for (let i = 0; i < this.wheelCenterPts.length; i++) {
          const pt = this.wheelCenterPts[i];
          if (Math.hypot(lx - pt.x, ly - pt.y) <= 29) {
            pickNode(i);
            break;
          }
        }
      });

      play.addEventListener('click', (e) => {
        const act = (e.target as HTMLElement).closest<HTMLElement>('[data-act]')?.dataset.act;
        if (!act) return;
        this.audio.unlock();
        if (act === 'home') {
          this.stopBlitzTimer();
          this.view = 'home';
          this.render();
        } else if (act === 'levels') {
          this.levelPage = Math.floor((this.save.level - 1) / 40);
          this.modal = 'levels';
          this.renderModal();
        } else if (act === 'themes') {
          this.modal = 'themes';
          this.renderModal();
        } else if (act === 'settings') {
          this.modal = 'settings';
          this.renderModal();
        } else if (act === 'shuffle') {
          for (let i = this.letters.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [this.letters[i], this.letters[j]] = [this.letters[j], this.letters[i]];
          }
          this.audio.click();
          this.syncPlayDom();
        } else if (act === 'letter') void this.revealLetter();
        else if (act === 'hint') void this.revealHint();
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

    if (this.modal === 'levels') {
      const pageSize = 40;
      const totalPages = Math.ceil(TOTAL_WORD_LEVELS / pageSize);
      const start = this.levelPage * pageSize + 1;
      const end = Math.min(TOTAL_WORD_LEVELS, start + pageSize - 1);
      const tabs = Array.from({ length: totalPages }, (_, p) => {
        const s = p * pageSize + 1;
        const e = Math.min(TOTAL_WORD_LEVELS, s + pageSize - 1);
        return `<button class="ws2-page-tab ${p === this.levelPage ? 'is-active' : ''}" data-page="${p}">${s}–${e}</button>`;
      }).join('');
      const cells = Array.from({ length: end - start + 1 }, (_, idx) => {
        const lv = start + idx;
        const unlocked = lv <= this.save.unlockedLevel;
        const active = lv === this.save.level;
        return `<button class="ws2-lvl-cell ${active ? 'is-active' : ''}" ${unlocked ? `data-lv="${lv}"` : 'disabled'}>${unlocked ? lv : '🔒'}</button>`;
      }).join('');
      card.innerHTML = `
        <div class="ws2-modal-head"><h2 class="ws2-modal-title">Select Level (${TOTAL_WORD_LEVELS})</h2><button class="ws2-close" data-close="1">✕</button></div>
        <div class="ws2-page-tabs">${tabs}</div>
        <div class="ws2-level-grid">${cells}</div>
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
        if (lvStr) {
          this.audio.click();
          this.save.level = Number(lvStr);
          this.persist();
          this.startLevel();
        }
      });
    } else if (this.modal === 'themes') {
      card.innerHTML = `
        <div class="ws2-modal-head"><h2 class="ws2-modal-title">Themes</h2><button class="ws2-close" data-close="1">✕</button></div>
        ${THEMES.map((t) => `<button class="ws2-theme-opt${this.save.theme === t.id ? ' active' : ''}" style="display:flex;align-items:center;justify-content:space-between;padding:12px 14px;width:100%;font-weight:900;" data-tid="${t.id}"><span>${t.name}</span><span style="display:inline-flex;gap:5px;">${t.swatches.map((s) => `<span style="width:16px;height:16px;border-radius:50%;background:${s};box-shadow:0 2px 4px rgba(0,0,0,0.24);"></span>`).join('')}</span></button>`).join('')}
      `;
      card.addEventListener('click', (e) => {
        const tid = (e.target as HTMLElement).closest<HTMLElement>('[data-tid]')?.dataset.tid as ThemeId | undefined;
        if (!tid) return;
        this.save.theme = tid;
        this.rootEl.dataset.theme = tid;
        const chosen = THEMES.find((t) => t.id === tid) ?? THEMES[0];
        this.rootEl.style.setProperty('--ws2-bg-img', chosen.bgImage ? `url('${publicAssetUrl(chosen.bgImage)}')` : 'none');
        this.audio.setPalette(chosen.palette);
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
        <p style="margin:0;font-weight:700;font-size:0.9rem;line-height:1.45;">Drag across the glossy 3D letter gems to spell hidden words and fill every 3D candy tile row above! Discover extra Bonus Words for sparkle stars across ${TOTAL_WORD_LEVELS} unique levels.</p>
        <button class="ws2-btn-primary" data-close="1">Got It!</button>
      `;
    } else if (this.modal === 'blitz-over') {
      card.classList.add('ws2-modal-banner');
      card.innerHTML = `
        <div class="ws2-win-hero">
          <div class="ws2-win-stars"><span class="ws2-win-star">⚡</span><span class="ws2-win-star">★</span><span class="ws2-win-star">⚡</span></div>
          <h2 class="ws2-win-title">TIME'S UP!</h2>
          <p class="ws2-win-sub">Score: ${this.blitzScore} • Best: ${this.save.blitzBest} • ${this.blitzCleared} Cleared</p>
        </div>
        <div class="ws2-win-body" style="display:flex;flex-direction:column;gap:8px;">
          <button class="ws2-btn-primary" data-act="retry-blitz">⚡ Play Blitz Again</button>
          <button class="ws2-btn-sec" data-act="go-home">Back to Home</button>
        </div>
      `;
      card.addEventListener('click', (e) => {
        const act = (e.target as HTMLElement).closest<HTMLElement>('[data-act]')?.dataset.act;
        if (act === 'retry-blitz') this.startBlitz();
        else if (act === 'go-home') {
          this.view = 'home';
          this.modal = 'none';
          this.render();
        }
      });
    } else if (this.modal === 'win') {
      card.classList.add('ws2-modal-banner');
      card.innerHTML = `
        <div class="ws2-win-hero">
          <div class="ws2-win-stars">${[0, 1, 2].map((i) => `<span class="ws2-win-star" style="--d:${i * 110}ms">★</span>`).join('')}</div>
          <h2 class="ws2-win-title">BRILLIANT CLEAR!</h2>
          <p class="ws2-win-sub">All ${this.puzzle.words.length} words found${this.bonusWords.size > 0 ? ` + ${this.bonusWords.size} bonus!` : '!'}</p>
        </div>
        <div class="ws2-win-body">
          <button class="ws2-btn-primary" data-act="next">Next Level (${this.save.level}) →</button>
        </div>
      `;
      card.addEventListener('click', (e) => {
        if ((e.target as HTMLElement).closest('[data-act="next"]')) {
          void this.sdk.showInterstitial('word_swipe_next_level').then(() => this.startLevel());
        }
      });
    }

    bg.addEventListener('click', (e) => {
      if ((e.target === bg && this.modal !== 'win' && this.modal !== 'blitz-over') || (e.target as HTMLElement).closest('[data-close]')) {
        this.modal = 'none';
        this.renderModal();
      }
    });
    bg.appendChild(card);
    this.rootEl.appendChild(bg);
  }

  private spawnWordCelebration(big: boolean): void {
    if (!this.vfxCanvas || !this.vfxCanvas.isConnected) {
      const c = document.createElement('canvas');
      c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:30;';
      this.rootEl.appendChild(c);
      this.vfxCanvas = c;
      this.vfxCtx = c.getContext('2d');
    }
    const rect = this.rootEl.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(10, Math.round(rect.width));
    const h = Math.max(10, Math.round(rect.height));
    if (this.vfxCanvas.width !== Math.round(w * dpr) || this.vfxCanvas.height !== Math.round(h * dpr)) {
      this.vfxCanvas.width = Math.round(w * dpr);
      this.vfxCanvas.height = Math.round(h * dpr);
    }
    this.clashVfx.spawnBlast(w * 0.5, h * 0.3, big ? 74 : 52, '#ffd43b', big ? 'fire' : 'crystal');
    if (big) {
      this.clashVfx.spawnBlast(w * 0.28, h * 0.32, 46, '#ff54b8', 'elixir');
      this.clashVfx.spawnBlast(w * 0.72, h * 0.32, 46, '#38bdf8', 'crystal');
    }
    if (this.vfxRaf !== null) return;
    this.vfxLast = performance.now();
    const step = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - this.vfxLast) / 1000));
      this.vfxLast = now;
      this.clashVfx.update(dt);
      if (this.vfxCanvas && this.vfxCtx) {
        const d = Math.min(window.devicePixelRatio || 1, 2);
        this.vfxCtx.setTransform(d, 0, 0, d, 0, 0);
        this.vfxCtx.clearRect(0, 0, this.vfxCanvas.width / d, this.vfxCanvas.height / d);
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
    this.stopBlitzTimer();
    if (this.vfxRaf !== null) {
      window.cancelAnimationFrame(this.vfxRaf);
      this.vfxRaf = null;
    }
    if (this.calloutTimer !== null) window.clearTimeout(this.calloutTimer);
    if (this.rejectTimer !== null) window.clearTimeout(this.rejectTimer);
    window.removeEventListener('pointerup', this.onGlobalPointerUp);
    this.rootEl.removeEventListener('pointerdown', this.onUnlock);
    this.unsubAd?.();
    this.unsubBack?.();
    this.sdk.setBanner?.(false);
    this.audio.dispose();
    this.rootEl.remove();
  }
}
