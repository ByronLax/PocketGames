export type BgmStyle = 'bouncy' | 'lofi' | 'synthwave' | 'dreamy' | 'funky' | 'zen';

export interface BgmPalette {
  chords: number[][];
  cutoff: number;
  arp: number[];
}

export const COZY_PALETTES: Record<string, BgmPalette> = {
  sunny: {
    chords: [
      [174.61, 220.0, 261.63, 329.63],
      [146.83, 220.0, 261.63, 349.23],
      [233.08, 293.66, 349.23, 440.0],
      [130.81, 196.0, 220.0, 261.63],
    ],
    cutoff: 880,
    arp: [440.0, 523.25, 587.33, 659.25],
  },
  pastel: {
    chords: [
      [196.0, 246.94, 293.66, 369.99],
      [164.81, 196.0, 246.94, 293.66],
      [130.81, 196.0, 246.94, 329.63],
      [146.83, 220.0, 246.94, 293.66],
    ],
    cutoff: 1020,
    arp: [587.33, 739.99, 659.25, 587.33],
  },
  neon: {
    chords: [
      [146.83, 220.0, 277.18, 369.99],
      [123.47, 185.0, 246.94, 293.66],
      [196.0, 246.94, 293.66, 369.99],
      [220.0, 277.18, 329.63, 369.99],
    ],
    cutoff: 760,
    arp: [440.0, 554.37, 587.33, 493.88],
  },
  ocean: {
    chords: [
      [155.56, 196.0, 233.08, 293.66],
      [130.81, 155.56, 196.0, 233.08],
      [207.65, 261.63, 311.13, 392.0],
      [233.08, 293.66, 349.23, 392.0],
    ],
    cutoff: 680,
    arp: [311.13, 392.0, 466.16, 523.25],
  },
};

const STYLE_INTERVAL_MS: Record<BgmStyle, number> = {
  bouncy: 268,    // ~112 BPM 8th notes
  lofi: 375,      // ~80 BPM 8th notes
  synthwave: 242, // ~124 BPM 8th notes
  dreamy: 326,    // ~92 BPM waltz 8th notes
  funky: 278,     // ~108 BPM 8th notes
  zen: 440,       // ~68 BPM peaceful harp
};

export class ArcadeAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private bgmGain: GainNode | null = null;
  private muted = false;
  private sfxVolume = 0.85;
  private bgmVolume = 0.4;
  private paletteKey = 'sunny';
  private style: BgmStyle = 'lofi';
  private bgmTimer: number | null = null;
  private bgmStep = 0;
  private disposed = false;

  constructor(
    muted: boolean,
    sfxVolume: number,
    bgmVolume: number,
    paletteKey = 'sunny',
    style: BgmStyle = 'lofi',
  ) {
    this.muted = muted;
    this.sfxVolume = Math.max(0, Math.min(1, sfxVolume));
    this.bgmVolume = Math.max(0, Math.min(1, bgmVolume));
    this.paletteKey = COZY_PALETTES[paletteKey] ? paletteKey : 'sunny';
    this.style = style;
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
    this.bgmGain.gain.setTargetAtTime(this.bgmVolume * 0.24, now, 0.06);
  }

  unlock(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') void ctx.resume();
    this.startBgm();
  }

  setPalette(key: string): void {
    this.paletteKey = COZY_PALETTES[key] ? key : 'sunny';
  }

  setStyle(style: BgmStyle): void {
    if (this.style === style) return;
    this.style = style;
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
      this.startBgm();
    }
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    this.applyGains();
  }

  setSfxVolume(v: number): void {
    this.sfxVolume = Math.max(0, Math.min(1, v));
    this.applyGains();
  }

  setBgmVolume(v: number): void {
    this.bgmVolume = Math.max(0, Math.min(1, v));
    this.applyGains();
  }

  suspend(): void {
    if (this.ctx && this.ctx.state === 'running') void this.ctx.suspend();
  }

  resume(): void {
    if (this.ctx && this.ctx.state === 'suspended' && !this.disposed) void this.ctx.resume();
  }

  private playVoice(
    ctx: AudioContext,
    dest: AudioNode,
    freq: number,
    type: OscillatorType,
    start: number,
    attack: number,
    dur: number,
    peak: number,
  ): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(40, freq), start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(peak, start + attack);
    gain.gain.exponentialRampToValueAtTime(0.0008, start + dur);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(start);
    osc.stop(start + dur + 0.04);
  }

  private startBgm(): void {
    if (this.bgmTimer !== null || this.disposed) return;
    const intervalMs = STYLE_INTERVAL_MS[this.style] ?? 320;

    const tickStep = () => {
      if (this.disposed || this.muted || this.bgmVolume <= 0.001) return;
      const ctx = this.ctx;
      if (!ctx || ctx.state !== 'running' || !this.bgmGain) return;

      const pal = COZY_PALETTES[this.paletteKey] ?? COZY_PALETTES.sunny;
      const step = this.bgmStep;
      this.bgmStep += 1;
      const now = ctx.currentTime;

      const flt = ctx.createBiquadFilter();
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(pal.cutoff, now);
      flt.connect(this.bgmGain);

      if (this.style === 'bouncy') {
        // Bubble Pop: 112 BPM playful marimba/kalimba bounce
        const bar = Math.floor(step / 8) % pal.chords.length;
        const sub = step % 8;
        const chord = pal.chords[bar];
        flt.frequency.setValueAtTime(pal.cutoff * 1.35, now);

        if (sub === 0 || sub === 4) {
          this.playVoice(ctx, flt, chord[0] * 0.5, 'sine', now, 0.012, 0.28, 0.24);
        }
        if (sub === 0) {
          chord.slice(1).forEach((f, i) => {
            this.playVoice(ctx, flt, f, 'triangle', now + i * 0.02, 0.02, 0.48, 0.08);
          });
        }
        const hopMap: Record<number, number> = { 0: 0, 2: 2, 3: 1, 5: 3, 6: 2, 7: 1 };
        if (hopMap[sub] !== undefined) {
          const note = pal.arp[(hopMap[sub] + bar) % pal.arp.length];
          this.playVoice(ctx, flt, note, 'triangle', now, 0.008, 0.19, 0.14);
        }
      } else if (this.style === 'lofi') {
        // 2048 Merge: 80 BPM cozy warm lo-fi Rhodes chillhop
        const bar = Math.floor(step / 8) % pal.chords.length;
        const sub = step % 8;
        const chord = pal.chords[bar];
        flt.frequency.setValueAtTime(pal.cutoff * 0.9, now);

        if (sub === 0) {
          chord.forEach((f, i) => {
            this.playVoice(ctx, flt, f, i === 0 ? 'sine' : 'triangle', now + i * 0.035, 0.08, 2.4, i === 0 ? 0.2 : 0.1);
          });
        }
        if (sub === 0 || sub === 5) {
          this.playVoice(ctx, flt, chord[0] * 0.5, 'sine', now, 0.03, 0.55, 0.2);
        }
        if (sub === 2 || sub === 4 || sub === 7) {
          const note = pal.arp[(sub + bar) % pal.arp.length];
          this.playVoice(ctx, flt, note, 'sine', now, 0.025, 0.45, 0.09);
        }
      } else if (this.style === 'synthwave') {
        // Brick Breaker: 124 BPM retro-arcade pulsing synthwave bass + arpeggio
        const bar = Math.floor(step / 8) % pal.chords.length;
        const sub = step % 8;
        const chord = pal.chords[bar];
        flt.frequency.setValueAtTime(pal.cutoff * 1.45, now);

        // Driving 8th-note octave bassline
        const bassFreq = sub % 2 === 0 ? chord[0] * 0.5 : chord[0];
        this.playVoice(ctx, flt, bassFreq, 'sawtooth', now, 0.006, 0.17, 0.13);

        // Shimmering neon arpeggio
        const arpNote = chord[sub % chord.length] * 2;
        this.playVoice(ctx, flt, arpNote, 'triangle', now, 0.01, 0.18, 0.095);

        if (sub === 0) {
          this.playVoice(ctx, flt, pal.arp[bar % pal.arp.length], 'sine', now, 0.04, 0.9, 0.08);
        }
      } else if (this.style === 'dreamy') {
        // Stack Tower: 92 BPM floating celesta/music-box waltz (3/4 feel)
        const bar = Math.floor(step / 6) % pal.chords.length;
        const sub = step % 6;
        const chord = pal.chords[bar];
        flt.frequency.setValueAtTime(pal.cutoff * 1.5, now);

        if (sub === 0) {
          this.playVoice(ctx, flt, chord[0] * 0.5, 'sine', now, 0.05, 1.5, 0.18);
          this.playVoice(ctx, flt, pal.arp[bar % pal.arp.length] * 1.5, 'sine', now, 0.012, 0.72, 0.085);
        } else if (sub === 2 || sub === 4) {
          chord.slice(1, 3).forEach((f) => {
            this.playVoice(ctx, flt, f * 1.5, 'sine', now, 0.02, 0.55, 0.065);
          });
        } else if (sub === 3 || sub === 5) {
          const sparkle = pal.arp[(bar + sub) % pal.arp.length] * 2;
          this.playVoice(ctx, flt, sparkle, 'sine', now, 0.008, 0.42, 0.055);
        }
      } else if (this.style === 'funky') {
        // Parking Jam: 108 BPM playful jazzy walking bass + Rhodes stabs
        const bar = Math.floor(step / 8) % pal.chords.length;
        const sub = step % 8;
        const chord = pal.chords[bar];
        flt.frequency.setValueAtTime(pal.cutoff * 1.25, now);

        // Walking bass on quarter beats
        if (sub % 2 === 0) {
          const walkMult = [0.5, 0.5625, 0.625, 0.75][(sub / 2) % 4];
          this.playVoice(ctx, flt, chord[0] * walkMult, 'triangle', now, 0.01, 0.34, 0.22);
        }
        // Crisp syncopated Rhodes stabs
        if (sub === 0 || sub === 3 || sub === 6) {
          chord.slice(1).forEach((f) => {
            this.playVoice(ctx, flt, f, 'triangle', now, 0.01, 0.22, 0.09);
          });
        }
        if (sub === 5) {
          this.playVoice(ctx, flt, pal.arp[bar % pal.arp.length], 'sine', now, 0.01, 0.2, 0.1);
        }
      } else {
        // Word Swipe ('zen'): 68 BPM peaceful harp/flute pentatonic arpeggio
        const bar = Math.floor(step / 8) % pal.chords.length;
        const sub = step % 8;
        const chord = pal.chords[bar];
        flt.frequency.setValueAtTime(pal.cutoff * 1.05, now);

        if (sub === 0) {
          chord.slice(0, 3).forEach((f, i) => {
            this.playVoice(ctx, flt, f, 'sine', now + i * 0.06, 0.24, 3.0, i === 0 ? 0.16 : 0.08);
          });
        }
        if (sub === 0 || sub === 2 || sub === 4 || sub === 6) {
          const harpNote = chord[(sub / 2) % chord.length] * 2;
          this.playVoice(ctx, flt, harpNote, 'sine', now, 0.015, 0.85, 0.075);
        }
        if (sub === 5) {
          this.playVoice(ctx, flt, pal.arp[bar % pal.arp.length], 'triangle', now, 0.08, 1.1, 0.065);
        }
      }
    };

    tickStep();
    this.bgmTimer = window.setInterval(tickStep, intervalMs);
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
    this.tone(580, 400, 0.055, 'sine', 0.15);
  }

  tone(
    startFreq: number,
    endFreq: number,
    dur = 0.1,
    type: OscillatorType = 'sine',
    vol = 0.22,
  ): void {
    this.withSfx((ctx, dest, now) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(40, startFreq), now);
      if (endFreq !== startFreq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + dur);
      }
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur + 0.015);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + dur + 0.03);
    });
  }

  noteStep(step: number, type: OscillatorType = 'triangle'): void {
    const scale = [329.63, 369.99, 440.0, 493.88, 554.37, 659.25, 739.99, 880.0, 987.77, 1174.66];
    const f = scale[Math.min(scale.length - 1, Math.max(0, step))];
    this.tone(f, f * 1.04, 0.12, type, 0.22);
  }

  fanfare(): void {
    this.withSfx((ctx, dest, now) => {
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        const t = now + i * 0.08;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.24, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(t);
        osc.stop(t + 0.36);
      });
    });
  }

  fail(): void {
    this.withSfx((ctx, dest, now) => {
      [392.0, 349.23, 293.66].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        const t = now + i * 0.12;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.2, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(t);
        osc.stop(t + 0.28);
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
