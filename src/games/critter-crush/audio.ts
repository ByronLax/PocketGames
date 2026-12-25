import type { CrushThemeId } from './themes';

interface Groove {
  stepMs: number;
  chords: number[][];
  bassType: OscillatorType;
  arpType: OscillatorType;
  leadType: OscillatorType;
  cutoff: number;
  arpPattern: number[]; // chord-tone index per 8th step
  leadPattern: number[]; // chord-tone index (+octave) per step, -1 = rest
  drums: 'light' | 'pop' | 'soft';
  echo: boolean;
}

const GROOVES: Record<CrushThemeId, Groove> = {
  farm: {
    // 112 BPM sunny folk-pop: G - Em - C - D
    stepMs: 268,
    chords: [
      [196.0, 246.94, 293.66, 392.0],
      [164.81, 196.0, 246.94, 329.63],
      [130.81, 164.81, 196.0, 261.63],
      [146.83, 185.0, 220.0, 293.66],
    ],
    bassType: 'triangle',
    arpType: 'triangle',
    leadType: 'triangle',
    cutoff: 2200,
    arpPattern: [0, 2, 1, 2, 0, 2, 1, 3],
    leadPattern: [3, -1, 2, 3, -1, 1, 2, -1],
    drums: 'light',
    echo: false,
  },
  pets: {
    // 120 BPM music-box pop: F - Dm - Bb - C
    stepMs: 250,
    chords: [
      [174.61, 220.0, 261.63, 349.23],
      [146.83, 174.61, 220.0, 293.66],
      [116.54, 146.83, 174.61, 233.08],
      [130.81, 164.81, 196.0, 261.63],
    ],
    bassType: 'sine',
    arpType: 'sine',
    leadType: 'triangle',
    cutoff: 3200,
    arpPattern: [0, 1, 2, 3, 2, 1, 2, 3],
    leadPattern: [3, 2, -1, 3, 1, -1, 2, 3],
    drums: 'light',
    echo: true,
  },
  candy: {
    // 128 BPM bouncy arcade pop: C - Am - F - G
    stepMs: 234,
    chords: [
      [130.81, 164.81, 196.0, 261.63],
      [110.0, 130.81, 164.81, 220.0],
      [174.61, 220.0, 261.63, 349.23],
      [196.0, 246.94, 293.66, 392.0],
    ],
    bassType: 'square',
    arpType: 'triangle',
    leadType: 'square',
    cutoff: 2600,
    arpPattern: [0, 2, 3, 2, 0, 2, 3, 1],
    leadPattern: [3, 3, -1, 2, 3, -1, 1, 2],
    drums: 'pop',
    echo: false,
  },
  ocean: {
    // 100 BPM dreamy aquatic arpeggio: Eb - Cm - Ab - Bb
    stepMs: 300,
    chords: [
      [155.56, 196.0, 233.08, 311.13],
      [130.81, 155.56, 196.0, 261.63],
      [103.83, 130.81, 155.56, 207.65],
      [116.54, 146.83, 174.61, 233.08],
    ],
    bassType: 'sine',
    arpType: 'sine',
    leadType: 'triangle',
    cutoff: 1900,
    arpPattern: [0, 1, 2, 3, 2, 1, 0, 1],
    leadPattern: [-1, 3, -1, -1, 2, -1, 3, -1],
    drums: 'soft',
    echo: true,
  },
  space: {
    // 118 BPM cosmic synth-pop: D - Bm - G - A
    stepMs: 254,
    chords: [
      [146.83, 185.0, 220.0, 293.66],
      [123.47, 146.83, 185.0, 246.94],
      [98.0, 123.47, 146.83, 196.0],
      [110.0, 138.59, 164.81, 220.0],
    ],
    bassType: 'sawtooth',
    arpType: 'square',
    leadType: 'sawtooth',
    cutoff: 2000,
    arpPattern: [0, 1, 2, 3, 3, 2, 1, 2],
    leadPattern: [3, -1, 3, 2, -1, 1, 2, 3],
    drums: 'pop',
    echo: true,
  },
  gems: {
    // 124 BPM enchanted harp & bells: A - F#m - D - E
    stepMs: 242,
    chords: [
      [110.0, 138.59, 164.81, 220.0],
      [92.5, 110.0, 138.59, 185.0],
      [73.42, 92.5, 110.0, 146.83],
      [82.41, 103.83, 123.47, 164.81],
    ],
    bassType: 'triangle',
    arpType: 'sine',
    leadType: 'sine',
    cutoff: 3600,
    arpPattern: [0, 1, 2, 3, 2, 1, 3, 2],
    leadPattern: [3, 2, 3, -1, 1, 2, -1, 3],
    drums: 'pop',
    echo: true,
  },
};

export class CritterCrushAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private bgmGain: GainNode | null = null;
  private delaySend: GainNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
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
      const ctx = new AC();
      this.ctx = ctx;
      this.masterGain = ctx.createGain();
      this.sfxGain = ctx.createGain();
      this.bgmGain = ctx.createGain();
      this.sfxGain.connect(this.masterGain);
      this.bgmGain.connect(this.masterGain);
      this.masterGain.connect(ctx.destination);

      const delay = ctx.createDelay(1.0);
      delay.delayTime.value = 0.34;
      const fb = ctx.createGain();
      fb.gain.value = 0.3;
      const wet = ctx.createGain();
      wet.gain.value = 0.45;
      this.delaySend = ctx.createGain();
      this.delaySend.connect(delay);
      delay.connect(fb);
      fb.connect(delay);
      delay.connect(wet);
      wet.connect(this.bgmGain);

      const len = Math.floor(ctx.sampleRate * 0.6);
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
    this.bgmGain.gain.setTargetAtTime(this.bgmVolume * 0.34, now, 0.06);
  }

  unlock(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') void ctx.resume();
    this.startBgm();
  }

  setTheme(themeId: CrushThemeId): void {
    if (this.themeId === themeId) return;
    this.themeId = themeId;
    this.bgmStep = 0;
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

  private voice(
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
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(30, freq), start);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(peak, start + attack);
    g.gain.exponentialRampToValueAtTime(0.0008, start + dur);
    osc.connect(g);
    g.connect(dest);
    if (echo && this.delaySend) g.connect(this.delaySend);
    osc.start(start);
    osc.stop(start + dur + 0.04);
  }

  private kick(ctx: AudioContext, dest: AudioNode, start: number, peak: number): void {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, start);
    osc.frequency.exponentialRampToValueAtTime(44, start + 0.11);
    g.gain.setValueAtTime(peak, start);
    g.gain.exponentialRampToValueAtTime(0.001, start + 0.15);
    osc.connect(g);
    g.connect(dest);
    osc.start(start);
    osc.stop(start + 0.17);
  }

  private noise(
    ctx: AudioContext,
    dest: AudioNode,
    start: number,
    dur: number,
    peak: number,
    type: BiquadFilterType,
    freq: number,
    q = 1,
  ): void {
    if (!this.noiseBuf) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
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
    const tick = (): void => {
      if (this.disposed || this.muted || this.bgmVolume <= 0.001) return;
      const ctx = this.ctx;
      if (!ctx || ctx.state !== 'running' || !this.bgmGain) return;
      const g = GROOVES[this.themeId] ?? GROOVES.farm;
      const step = this.bgmStep;
      this.bgmStep += 1;
      const sub = step % 8;
      const bar = Math.floor(step / 8) % g.chords.length;
      const chord = g.chords[bar];
      const now = ctx.currentTime;

      const flt = ctx.createBiquadFilter();
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(g.cutoff, now);
      flt.connect(this.bgmGain);

      // Bouncy bass (root / fifth walk)
      if (g.drums === 'soft') {
        if (sub === 0 || sub === 4) this.voice(ctx, flt, chord[0], g.bassType, now, 0.02, 0.55, 0.3);
      } else {
        const walk = [1, 1, 1.5, 1, 1, 2, 1.5, 1];
        this.voice(ctx, flt, chord[0] * walk[sub], g.bassType, now, 0.006, 0.19, 0.18);
      }

      // Rolling arpeggio
      this.voice(ctx, flt, chord[g.arpPattern[sub]] * 2, g.arpType, now, 0.004, 0.17, g.drums === 'soft' ? 0.12 : 0.085, g.echo);

      // Melody hook (chord tones up an octave+, changes with the bar)
      const li = g.leadPattern[(sub + bar * 3) % 8];
      if (li >= 0) {
        this.voice(ctx, flt, chord[li] * 4, g.leadType, now, 0.006, 0.25, 0.085, g.echo);
      }

      // Drums
      if (g.drums !== 'soft') {
        if (sub === 0 || sub === 4 || (g.drums === 'pop' && sub === 6)) this.kick(ctx, this.bgmGain, now, 0.22);
        if (g.drums === 'pop' && (sub === 2 || sub === 6)) {
          this.noise(ctx, this.bgmGain, now, 0.09, 0.08, 'bandpass', 2200, 0.8);
        }
        if (g.drums === 'light' && sub === 4) this.noise(ctx, this.bgmGain, now, 0.05, 0.07, 'bandpass', 2600, 1.2);
        this.noise(ctx, this.bgmGain, now, 0.03, sub % 2 === 1 ? 0.045 : 0.024, 'highpass', 7800);
      } else if (sub === 0) {
        this.kick(ctx, this.bgmGain, now, 0.13);
      }
    };
    tick();
    this.bgmTimer = window.setInterval(tick, (GROOVES[this.themeId] ?? GROOVES.farm).stepMs);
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
      this.voice(ctx, dest, 640, 'sine', now, 0.003, 0.06, 0.16);
      this.voice(ctx, dest, 960, 'triangle', now + 0.012, 0.003, 0.05, 0.08);
    });
  }

  swap(): void {
    this.withSfx((ctx, dest, now) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(560, now + 0.07);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.1);
      this.noise(ctx, dest, now, 0.05, 0.04, 'bandpass', 1600, 1);
    });
  }

  invalid(): void {
    this.withSfx((ctx, dest, now) => {
      this.voice(ctx, dest, 220, 'triangle', now, 0.004, 0.12, 0.18);
      this.voice(ctx, dest, 165, 'triangle', now + 0.07, 0.004, 0.12, 0.16);
    });
  }

  /**
   * Theme-specific match SFX + layered pop & harmonic sparkle that climbs with the combo.
   */
  match(combo: number, pieceType = 0): void {
    const scale = [392.0, 440.0, 493.88, 523.25, 587.33, 659.25, 783.99, 880.0, 987.77, 1046.5];
    const base = scale[Math.min(scale.length - 1, Math.max(0, combo - 1))];

    this.withSfx((ctx, dest, now) => {
      // Universal juicy "pop" transient
      this.noise(ctx, dest, now, 0.04, 0.12, 'highpass', 2800);
      this.voice(ctx, dest, base * 2, 'sine', now, 0.002, 0.12, 0.08);

      if (this.themeId === 'farm' || this.themeId === 'pets') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        if (pieceType === 0) {
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(base * 1.05, now);
          osc.frequency.exponentialRampToValueAtTime(base * 1.45, now + 0.08);
          osc.frequency.exponentialRampToValueAtTime(base * 0.95, now + 0.22);
        } else if (pieceType === 2 && this.themeId === 'farm') {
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
        [1, 2.02].forEach((mult, i) => {
          this.voice(ctx, dest, base * mult * 1.25, 'sine', now, 0.002, 0.34, i === 0 ? 0.22 : 0.1);
        });
      } else {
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

      // Combo harmony: stack a major third + fifth sparkle as the chain grows
      if (combo >= 2) this.voice(ctx, dest, base * 1.26, 'triangle', now + 0.03, 0.003, 0.16, 0.08);
      if (combo >= 3) this.voice(ctx, dest, base * 1.5, 'sine', now + 0.06, 0.003, 0.2, 0.08);
      if (combo >= 5) this.voice(ctx, dest, base * 2, 'sine', now + 0.09, 0.003, 0.26, 0.09);
    });
  }

  /** Power-up detonation: rocket whoosh + boom + rising sparkle. */
  powerBlast(): void {
    this.withSfx((ctx, dest, now) => {
      this.noise(ctx, dest, now, 0.34, 0.2, 'bandpass', 900, 0.6);
      this.kick(ctx, dest, now, 0.3);
      [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((freq, i) => {
        this.voice(ctx, dest, freq, 'triangle', now + 0.03 + i * 0.045, 0.004, 0.3, 0.17);
      });
    });
  }

  /** Level cleared fanfare with harmony and sparkle. */
  win(): void {
    this.withSfx((ctx, dest, now) => {
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
      notes.forEach((freq, i) => {
        const t = now + i * 0.085;
        this.voice(ctx, dest, freq, 'triangle', t, 0.005, 0.42, 0.2);
        this.voice(ctx, dest, freq * 0.5, 'sine', t, 0.008, 0.4, 0.1);
      });
      [1046.5, 1318.51, 1567.98, 2093.0].forEach((f, i) => {
        this.voice(ctx, dest, f, 'sine', now + 0.55 + i * 0.06, 0.003, 0.5, 0.1);
      });
      this.noise(ctx, dest, now + 0.5, 0.6, 0.05, 'highpass', 6000);
    });
  }

  fail(): void {
    this.withSfx((ctx, dest, now) => {
      [392.0, 349.23, 311.13, 261.63].forEach((freq, i) => {
        this.voice(ctx, dest, freq, 'triangle', now + i * 0.13, 0.006, 0.34, 0.2);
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
