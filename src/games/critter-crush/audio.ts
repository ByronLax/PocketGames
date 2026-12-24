import type { CrushThemeId } from './themes';

export class CritterCrushAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private bgmGain: GainNode | null = null;
  private muted = false;
  private sfxVolume = 0.85;
  private bgmVolume = 0.4;
  private themeId: CrushThemeId = 'farm';
  private bgmTimer: number | null = null;
  private bgmStep = 0;
  private disposed = false;

  constructor(muted: boolean, sfxVolume: number, bgmVolume: number, themeId: CrushThemeId) {
    this.muted = muted;
    this.sfxVolume = Math.max(0, Math.min(1, sfxVolume));
    this.bgmVolume = Math.max(0, Math.min(1, bgmVolume));
    this.themeId = themeId;
  }

  private ensureContext(): AudioContext | null {
    if (this.disposed) return null;
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this.masterGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.bgmGain = this.ctx.createGain();
      this.sfxGain.connect(this.masterGain);
      this.bgmGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
      this.applyGains();
    }
    return this.ctx;
  }

  private applyGains(): void {
    if (!this.ctx || !this.masterGain || !this.sfxGain || !this.bgmGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 1, now, 0.03);
    this.sfxGain.gain.setTargetAtTime(this.sfxVolume, now, 0.03);
    this.bgmGain.gain.setTargetAtTime(this.bgmVolume * 0.22, now, 0.06);
  }

  unlock(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') void ctx.resume();
    this.startBgm();
  }

  setTheme(themeId: CrushThemeId): void {
    this.themeId = themeId;
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    this.applyGains();
  }

  setSfxVolume(vol: number): void {
    this.sfxVolume = Math.max(0, Math.min(1, vol));
    this.applyGains();
  }

  setBgmVolume(vol: number): void {
    this.bgmVolume = Math.max(0, Math.min(1, vol));
    this.applyGains();
  }

  suspend(): void {
    if (this.ctx && this.ctx.state === 'running') void this.ctx.suspend();
  }

  resume(): void {
    if (this.ctx && this.ctx.state === 'suspended' && !this.disposed) void this.ctx.resume();
  }

  private startBgm(): void {
    if (this.bgmTimer !== null || this.disposed) return;
    // Theme-matched warm soundscapes (each theme has its own chord palette, timbre, and accent bell!)
    const themeMusic: Record<
      CrushThemeId,
      { chords: number[][]; cutoff: number; leadWave: OscillatorType; arp: number[] }
    > = {
      farm: {
        // Sunny acoustic folk: Gmaj7 -> Em7 -> Cmaj7 -> D6
        chords: [
          [196.0, 246.94, 293.66, 369.99],
          [164.81, 196.0, 246.94, 293.66],
          [130.81, 196.0, 246.94, 329.63],
          [146.83, 220.0, 246.94, 293.66],
        ],
        cutoff: 780,
        leadWave: 'triangle',
        arp: [392.0, 493.88, 587.33, 440.0],
      },
      pets: {
        // Sweet pastel music-box: Fmaj7 -> Dm7 -> Bbmaj7 -> C6
        chords: [
          [174.61, 220.0, 261.63, 329.63],
          [146.83, 220.0, 261.63, 349.23],
          [233.08, 293.66, 349.23, 440.0],
          [130.81, 196.0, 220.0, 261.63],
        ],
        cutoff: 920,
        leadWave: 'sine',
        arp: [523.25, 659.25, 587.33, 698.46],
      },
      candy: {
        // Playful bright pop chimes: Cmaj7 -> Am7 -> Fmaj7 -> G6
        chords: [
          [130.81, 164.81, 196.0, 246.94],
          [110.0, 130.81, 164.81, 196.0],
          [174.61, 220.0, 261.63, 329.63],
          [196.0, 246.94, 293.66, 329.63],
        ],
        cutoff: 960,
        leadWave: 'triangle',
        arp: [523.25, 659.25, 783.99, 659.25],
      },
      ocean: {
        // Dreamy underwater pad: Ebmaj7 -> Cm7 -> Abmaj7 -> Bb6
        chords: [
          [155.56, 196.0, 233.08, 293.66],
          [130.81, 155.56, 196.0, 233.08],
          [207.65, 261.63, 311.13, 392.0],
          [233.08, 293.66, 349.23, 392.0],
        ],
        cutoff: 580,
        leadWave: 'sine',
        arp: [311.13, 392.0, 466.16, 523.25],
      },
      space: {
        // Lush cosmic synth: Dmaj9 -> Bm9 -> Gmaj7 -> A6
        chords: [
          [146.83, 220.0, 277.18, 329.63],
          [123.47, 185.0, 246.94, 277.18],
          [196.0, 246.94, 293.66, 369.99],
          [220.0, 277.18, 329.63, 369.99],
        ],
        cutoff: 860,
        leadWave: 'sine',
        arp: [587.33, 739.99, 880.0, 659.25],
      },
      gems: {
        // Enchanted crystalline harp: Amaj7 -> F#m7 -> Dmaj7 -> E6
        chords: [
          [220.0, 277.18, 329.63, 415.3],
          [185.0, 220.0, 277.18, 329.63],
          [146.83, 220.0, 277.18, 369.99],
          [164.81, 207.65, 246.94, 277.18],
        ],
        cutoff: 1120,
        leadWave: 'sine',
        arp: [659.25, 830.61, 880.0, 987.77],
      },
    };

    const playChord = () => {
      if (this.disposed || this.muted || this.bgmVolume <= 0.001) return;
      const ctx = this.ctx;
      if (!ctx || ctx.state !== 'running' || !this.bgmGain) return;
      const cfg = themeMusic[this.themeId] ?? themeMusic.farm;
      const chord = cfg.chords[this.bgmStep % cfg.chords.length];
      const accentNote = cfg.arp[this.bgmStep % cfg.arp.length];
      this.bgmStep += 1;
      const now = ctx.currentTime;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(cfg.cutoff, now);
      filter.connect(this.bgmGain);

      chord.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = i === 0 ? 'sine' : cfg.leadWave;
        osc.frequency.setValueAtTime(freq, now);
        const start = now + i * 0.055;
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.linearRampToValueAtTime(i === 0 ? 0.22 : 0.12, start + 0.32);
        gain.gain.exponentialRampToValueAtTime(0.0008, start + 2.95);
        osc.connect(gain);
        gain.connect(filter);
        osc.start(start);
        osc.stop(start + 3.05);
      });

      // Gentle theme-colored melodic sparkle note midway through the bar
      const bell = ctx.createOscillator();
      const bellGain = ctx.createGain();
      bell.type = 'sine';
      bell.frequency.setValueAtTime(accentNote, now + 1.35);
      bellGain.gain.setValueAtTime(0.0001, now + 1.35);
      bellGain.gain.linearRampToValueAtTime(0.09, now + 1.42);
      bellGain.gain.exponentialRampToValueAtTime(0.0008, now + 2.65);
      bell.connect(bellGain);
      bellGain.connect(filter);
      bell.start(now + 1.35);
      bell.stop(now + 2.75);
    };
    playChord();
    this.bgmTimer = window.setInterval(playChord, 2850);
  }

  private withSfx(fn: (ctx: AudioContext, dest: GainNode, now: number) => void): void {
    if (this.muted || this.sfxVolume <= 0.001 || this.disposed) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    if (ctx.state === 'suspended') {
      void ctx.resume().then(() => {
        if (!this.disposed && this.sfxGain) fn(ctx, this.sfxGain, ctx.currentTime);
      });
      return;
    }
    fn(ctx, this.sfxGain, ctx.currentTime);
  }

  click(): void {
    this.withSfx((ctx, dest, now) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(600, now);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.05);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.07);
    });
  }

  swap(): void {
    this.withSfx((ctx, dest, now) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.065);
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.09);
    });
  }

  invalid(): void {
    this.withSfx((ctx, dest, now) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.linearRampToValueAtTime(160, now + 0.11);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.14);
    });
  }

  /**
   * Theme-specific match SFX! Every theme has its own distinct playful sonic signature.
   */
  match(combo: number, pieceType = 0): void {
    const scale = [392.0, 440.0, 493.88, 523.25, 587.33, 659.25, 783.99, 880.0];
    const base = scale[Math.min(scale.length - 1, Math.max(0, combo - 1))];

    this.withSfx((ctx, dest, now) => {
      if (this.themeId === 'farm' || this.themeId === 'pets') {
        // Playful expressive animal-inspired chirps (cat meow glide, puppy yip, cow moo, duck quack!)
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        if (pieceType === 0) {
          // Cat / Bunny: cute upward-then-downward meow glide
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(base * 1.05, now);
          osc.frequency.exponentialRampToValueAtTime(base * 1.45, now + 0.08);
          osc.frequency.exponentialRampToValueAtTime(base * 0.95, now + 0.22);
        } else if (pieceType === 2 && this.themeId === 'farm') {
          // Cow: warm cozy low moo
          osc.type = 'sawtooth';
          const flt = ctx.createBiquadFilter();
          flt.type = 'lowpass';
          flt.frequency.setValueAtTime(520, now);
          osc.frequency.setValueAtTime(175, now);
          osc.frequency.linearRampToValueAtTime(145, now + 0.24);
          gain.gain.setValueAtTime(0.16, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
          osc.connect(flt);
          flt.connect(gain);
          gain.connect(dest);
          osc.start(now);
          osc.stop(now + 0.28);
          return;
        } else {
          // Puppy / Sheep / Duck / Pet: bouncy cheerful double chirp
          osc.type = 'sine';
          osc.frequency.setValueAtTime(base * 0.9, now);
          osc.frequency.exponentialRampToValueAtTime(base * 1.35, now + 0.09);
        }
        gain.gain.setValueAtTime(0.24, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.23);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(now);
        osc.stop(now + 0.25);
      } else if (this.themeId === 'ocean') {
        // Bubbly underwater bloop + harmonic droplet
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(base * 0.55, now);
        osc.frequency.exponentialRampToValueAtTime(base * 1.5, now + 0.14);
        gain.gain.setValueAtTime(0.26, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(now);
        osc.stop(now + 0.2);
      } else if (this.themeId === 'space') {
        // Sci-fi synth laser sparkle
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        const flt = ctx.createBiquadFilter();
        flt.type = 'bandpass';
        flt.frequency.setValueAtTime(base * 2, now);
        osc.frequency.setValueAtTime(base * 1.6, now);
        osc.frequency.exponentialRampToValueAtTime(base * 0.8, now + 0.16);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        osc.connect(flt);
        flt.connect(gain);
        gain.connect(dest);
        osc.start(now);
        osc.stop(now + 0.2);
      } else if (this.themeId === 'gems') {
        // Crystalline bell chime (fundamental + shimmer overtone)
        [1, 2.02].forEach((mult, i) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(base * mult * 1.25, now);
          gain.gain.setValueAtTime(i === 0 ? 0.22 : 0.1, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
          osc.connect(gain);
          gain.connect(dest);
          osc.start(now);
          osc.stop(now + 0.36);
        });
      } else {
        // Sweet Candy: crisp sugar pop + fizz chime
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(base * 0.85, now);
        osc.frequency.exponentialRampToValueAtTime(base * 1.25, now + 0.08);
        gain.gain.setValueAtTime(0.26, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(now);
        osc.stop(now + 0.19);
      }
    });
  }

  powerBlast(): void {
    this.withSfx((ctx, dest, now) => {
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        const t = now + i * 0.04;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.24, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(t);
        osc.stop(t + 0.28);
      });
    });
  }

  win(): void {
    this.withSfx((ctx, dest, now) => {
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        const t = now + i * 0.085;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.25, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(t);
        osc.stop(t + 0.4);
      });
    });
  }

  fail(): void {
    this.withSfx((ctx, dest, now) => {
      [392.0, 349.23, 311.13].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        const t = now + i * 0.12;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.2, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(t);
        osc.stop(t + 0.3);
      });
    });
  }

  dispose(): void {
    this.disposed = true;
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
    this.masterGain = null;
    this.sfxGain = null;
    this.bgmGain = null;
  }
}
