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
    cutoff: 1650,
    arp: [440.0, 523.25, 587.33, 659.25],
  },
  pastel: {
    chords: [
      [196.0, 246.94, 293.66, 369.99],
      [164.81, 196.0, 246.94, 293.66],
      [130.81, 196.0, 246.94, 329.63],
      [146.83, 220.0, 246.94, 293.66],
    ],
    cutoff: 1900,
    arp: [587.33, 739.99, 659.25, 587.33],
  },
  neon: {
    chords: [
      [146.83, 220.0, 277.18, 369.99],
      [123.47, 185.0, 246.94, 293.66],
      [196.0, 246.94, 293.66, 369.99],
      [220.0, 277.18, 329.63, 369.99],
    ],
    cutoff: 2100,
    arp: [440.0, 554.37, 587.33, 493.88],
  },
  ocean: {
    chords: [
      [155.56, 196.0, 233.08, 293.66],
      [130.81, 155.56, 196.0, 233.08],
      [207.65, 261.63, 311.13, 392.0],
      [233.08, 293.66, 349.23, 392.0],
    ],
    cutoff: 1550,
    arp: [311.13, 392.0, 466.16, 523.25],
  },
};

const STYLE_INTERVAL_MS: Record<BgmStyle, number> = {
  bouncy: 254,    // 118 BPM joyful marimba & percussion
  lofi: 315,      // 95 BPM crisp groovy chillhop Rhodes
  synthwave: 234, // 128 BPM punchy neon synthwave
  dreamy: 300,    // 100 BPM shimmering music-box waltz
  funky: 268,     // 112 BPM groovy walking bass & stabs
  zen: 350,       // 86 BPM sparkling harp & kalimba
};

export class ArcadeAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private bgmGain: GainNode | null = null;
  private delaySend: GainNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private muted = false;
  private sfxVolume = 0.85;
  private bgmVolume = 0.42;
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
      const ctx = new AC();
      this.ctx = ctx;
      this.masterGain = ctx.createGain();
      this.sfxGain = ctx.createGain();
      this.bgmGain = ctx.createGain();
      this.sfxGain.connect(this.masterGain);
      this.bgmGain.connect(this.masterGain);
      this.masterGain.connect(ctx.destination);

      // Warm studio echo delay bus for lush musical tails!
      const delay = ctx.createDelay(1.0);
      delay.delayTime.value = 0.34;
      const fb = ctx.createGain();
      fb.gain.value = 0.28;
      const wet = ctx.createGain();
      wet.gain.value = 0.42;
      this.delaySend = ctx.createGain();
      this.delaySend.connect(delay);
      delay.connect(fb);
      fb.connect(delay);
      delay.connect(wet);
      wet.connect(this.bgmGain);

      // Percussion & pop transient noise buffer
      const len = Math.floor(ctx.sampleRate * 0.5);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.noiseBuf = buf;

      this.applyGains();
    }
    return this.ctx;
  }

  private applyGains(): void {
    if (!this.ctx || !this.masterGain || !this.sfxGain || !this.bgmGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 1, now, 0.03);
    this.sfxGain.gain.setTargetAtTime(this.sfxVolume, now, 0.03);
    this.bgmGain.gain.setTargetAtTime(this.bgmVolume * 0.32, now, 0.06);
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
    echo = false,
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
    if (echo && this.delaySend) gain.connect(this.delaySend);
    osc.start(start);
    osc.stop(start + dur + 0.04);
  }

  private kick(ctx: AudioContext, dest: AudioNode, start: number, peak = 0.2): void {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145, start);
    osc.frequency.exponentialRampToValueAtTime(42, start + 0.11);
    g.gain.setValueAtTime(peak, start);
    g.gain.exponentialRampToValueAtTime(0.001, start + 0.14);
    osc.connect(g);
    g.connect(dest);
    osc.start(start);
    osc.stop(start + 0.16);
  }

  private noise(
    ctx: AudioContext,
    dest: AudioNode,
    start: number,
    dur: number,
    peak: number,
    type: BiquadFilterType,
    freq: number,
  ): void {
    if (!this.noiseBuf) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(peak, start);
    g.gain.exponentialRampToValueAtTime(0.0008, start + dur);
    src.connect(f);
    f.connect(g);
    g.connect(dest);
    src.start(start);
    src.stop(start + dur + 0.02);
  }

  private startBgm(): void {
    if (this.bgmTimer !== null || this.disposed) return;
    const intervalMs = STYLE_INTERVAL_MS[this.style] ?? 300;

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

      const bar = Math.floor(step / 8) % pal.chords.length;
      const sub = step % 8;
      const chord = pal.chords[bar];

      if (this.style === 'bouncy') {
        // Bubble Pop: 118 BPM joyful tropical marimba + shaker groove
        if (sub === 0 || sub === 4) {
          this.playVoice(ctx, flt, chord[0] * 0.5, 'sine', now, 0.008, 0.25, 0.24);
          this.kick(ctx, this.bgmGain, now, 0.19);
        }
        if (sub === 0 || sub === 3) {
          chord.slice(1).forEach((f, i) => {
            this.playVoice(ctx, flt, f, 'triangle', now + i * 0.015, 0.012, 0.34, 0.085);
          });
        }
        const hopMap: Record<number, number> = { 0: 0, 2: 2, 3: 1, 5: 3, 6: 2, 7: 1 };
        if (hopMap[sub] !== undefined) {
          const note = pal.arp[(hopMap[sub] + bar) % pal.arp.length];
          this.playVoice(ctx, flt, note, 'triangle', now, 0.005, 0.19, 0.13, true);
        }
        if (sub === 2 || sub === 6) this.noise(ctx, this.bgmGain, now, 0.06, 0.055, 'bandpass', 2400);
        this.noise(ctx, this.bgmGain, now, 0.025, sub % 2 === 1 ? 0.036 : 0.018, 'highpass', 7800);
      } else if (this.style === 'lofi') {
        // Merge 2048: 95 BPM warm groovy Rhodes + soft chillhop beat
        if (sub === 0) {
          chord.forEach((f, i) => {
            this.playVoice(ctx, flt, f, i === 0 ? 'sine' : 'triangle', now + i * 0.03, 0.04, 1.8, i === 0 ? 0.2 : 0.095, true);
          });
        }
        if (sub === 0 || sub === 5) {
          this.playVoice(ctx, flt, chord[0] * 0.5, 'sine', now, 0.015, 0.42, 0.22);
          this.kick(ctx, this.bgmGain, now, 0.17);
        }
        if (sub === 2 || sub === 6) this.noise(ctx, this.bgmGain, now, 0.055, 0.05, 'bandpass', 2000);
        if (sub === 2 || sub === 4 || sub === 7) {
          const note = pal.arp[(sub + bar) % pal.arp.length];
          this.playVoice(ctx, flt, note, 'sine', now, 0.012, 0.36, 0.1, true);
        }
        this.noise(ctx, this.bgmGain, now, 0.025, 0.022, 'highpass', 8200);
      } else if (this.style === 'synthwave') {
        const bassFreq = sub % 2 === 0 ? chord[0] * 0.5 : chord[0];
        this.playVoice(ctx, flt, bassFreq, 'sawtooth', now, 0.005, 0.16, 0.14);
        this.playVoice(ctx, flt, chord[sub % chord.length] * 2, 'triangle', now, 0.008, 0.16, 0.09, true);
        if (sub % 2 === 0) this.kick(ctx, this.bgmGain, now, 0.2);
        if (sub === 2 || sub === 6) this.noise(ctx, this.bgmGain, now, 0.09, 0.08, 'bandpass', 2100);
      } else if (this.style === 'dreamy') {
        const b6 = Math.floor(step / 6) % pal.chords.length;
        const s6 = step % 6;
        const c6 = pal.chords[b6];
        if (s6 === 0) {
          this.playVoice(ctx, flt, c6[0] * 0.5, 'sine', now, 0.03, 1.3, 0.18);
          this.playVoice(ctx, flt, pal.arp[b6 % pal.arp.length] * 1.5, 'sine', now, 0.01, 0.65, 0.095, true);
        } else if (s6 === 2 || s6 === 4) {
          c6.slice(1, 3).forEach((f) => this.playVoice(ctx, flt, f * 1.5, 'sine', now, 0.015, 0.5, 0.07, true));
        } else if (s6 === 3 || s6 === 5) {
          this.playVoice(ctx, flt, pal.arp[(b6 + s6) % pal.arp.length] * 2, 'sine', now, 0.008, 0.38, 0.06, true);
        }
      } else if (this.style === 'funky') {
        if (sub % 2 === 0) {
          const walkMult = [0.5, 0.5625, 0.625, 0.75][(sub / 2) % 4];
          this.playVoice(ctx, flt, chord[0] * walkMult, 'triangle', now, 0.008, 0.28, 0.22);
        }
        if (sub === 0 || sub === 3 || sub === 6) {
          chord.slice(1).forEach((f) => this.playVoice(ctx, flt, f, 'triangle', now, 0.008, 0.22, 0.095));
        }
        if (sub === 0 || sub === 4) this.kick(ctx, this.bgmGain, now, 0.19);
        if (sub === 2 || sub === 6) this.noise(ctx, this.bgmGain, now, 0.06, 0.06, 'bandpass', 2500);
        if (sub === 5) this.playVoice(ctx, flt, pal.arp[bar % pal.arp.length], 'sine', now, 0.008, 0.22, 0.11, true);
      } else {
        // Word Swipe ('zen'): 86 BPM sparkling storybook harp & kalimba!
        if (sub === 0) {
          chord.slice(0, 3).forEach((f, i) => {
            this.playVoice(ctx, flt, f, 'sine', now + i * 0.05, 0.08, 2.2, i === 0 ? 0.17 : 0.085, true);
          });
        }
        if (sub % 2 === 0) {
          const harpNote = chord[(sub / 2) % chord.length] * 2;
          this.playVoice(ctx, flt, harpNote, 'triangle', now, 0.008, 0.62, 0.085, true);
        }
        if (sub === 3 || sub === 7) {
          this.playVoice(ctx, flt, pal.arp[(bar + sub) % pal.arp.length] * 1.5, 'sine', now, 0.01, 0.55, 0.065, true);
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
    this.withSfx((ctx, dest, now) => {
      this.playVoice(ctx, dest, 620, 'sine', now, 0.003, 0.055, 0.16);
      this.playVoice(ctx, dest, 930, 'triangle', now + 0.01, 0.002, 0.045, 0.08);
    });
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
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur + 0.02);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + dur + 0.04);
      // Subtle sparkle overtone
      this.playVoice(ctx, dest, Math.max(40, endFreq) * 2, 'sine', now, 0.003, dur * 0.75, vol * 0.26);
    });
  }

  /** Juicy bubble/tile pop with crisp harmonic sparkle! */
  pop(step = 0): void {
    const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98];
    const f = scale[Math.min(scale.length - 1, Math.max(0, step))];
    this.withSfx((ctx, dest, now) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f * 0.6, now);
      osc.frequency.exponentialRampToValueAtTime(f * 1.35, now + 0.075);
      g.gain.setValueAtTime(0.24, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.connect(g);
      g.connect(dest);
      osc.start(now);
      osc.stop(now + 0.14);
      this.playVoice(ctx, dest, f, 'triangle', now, 0.003, 0.18, 0.16);
      this.noise(ctx, dest, now, 0.032, 0.1, 'highpass', 3600);
    });
  }

  /** Explosive bass + sparkle blast for bombs, big merges & combo clears! */
  blast(): void {
    this.withSfx((ctx, dest, now) => {
      this.kick(ctx, dest, now, 0.36);
      this.noise(ctx, dest, now, 0.34, 0.24, 'lowpass', 1900);
      [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((f, i) => {
        this.playVoice(ctx, dest, f, 'triangle', now + 0.03 + i * 0.04, 0.003, 0.28, 0.15);
      });
    });
  }

  noteStep(step: number, type: OscillatorType = 'triangle'): void {
    const scale = [392.0, 440.0, 493.88, 523.25, 587.33, 659.25, 783.99, 880.0, 987.77, 1046.5, 1174.66, 1318.51];
    const f = scale[Math.min(scale.length - 1, Math.max(0, step))];
    this.withSfx((ctx, dest, now) => {
      this.playVoice(ctx, dest, f, type, now, 0.003, 0.18, 0.22);
      this.playVoice(ctx, dest, f * 2, 'sine', now + 0.008, 0.002, 0.14, 0.08);
      this.noise(ctx, dest, now, 0.025, 0.06, 'highpass', 3800);
    });
  }

  fanfare(): void {
    this.withSfx((ctx, dest, now) => {
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
      notes.forEach((freq, i) => {
        const t = now + i * 0.075;
        this.playVoice(ctx, dest, freq, 'triangle', t, 0.004, 0.42, 0.22);
        this.playVoice(ctx, dest, freq * 0.5, 'sine', t, 0.008, 0.36, 0.1);
      });
      this.noise(ctx, dest, now + 0.42, 0.45, 0.05, 'highpass', 6000);
    });
  }

  fail(): void {
    this.withSfx((ctx, dest, now) => {
      [392.0, 349.23, 311.13, 261.63].forEach((freq, i) => {
        const t = now + i * 0.12;
        this.playVoice(ctx, dest, freq, 'triangle', t, 0.005, 0.3, 0.2);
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
    this.delaySend = null;
    this.noiseBuf = null;
  }
}
