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
    cutoff: 780,
    arp: [440.0, 523.25, 587.33, 523.25],
  },
  pastel: {
    chords: [
      [196.0, 246.94, 293.66, 369.99],
      [164.81, 196.0, 246.94, 293.66],
      [130.81, 196.0, 246.94, 329.63],
      [146.83, 220.0, 246.94, 293.66],
    ],
    cutoff: 940,
    arp: [587.33, 739.99, 659.25, 587.33],
  },
  neon: {
    chords: [
      [146.83, 220.0, 277.18, 369.99],
      [123.47, 185.0, 246.94, 293.66],
      [196.0, 246.94, 293.66, 369.99],
      [220.0, 277.18, 329.63, 369.99],
    ],
    cutoff: 660,
    arp: [440.0, 554.37, 587.33, 493.88],
  },
  ocean: {
    chords: [
      [155.56, 196.0, 233.08, 293.66],
      [130.81, 155.56, 196.0, 233.08],
      [207.65, 261.63, 311.13, 392.0],
      [233.08, 293.66, 349.23, 392.0],
    ],
    cutoff: 600,
    arp: [311.13, 392.0, 466.16, 523.25],
  },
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
  private bgmTimer: number | null = null;
  private bgmStep = 0;
  private disposed = false;

  constructor(muted: boolean, sfxVolume: number, bgmVolume: number, paletteKey = 'sunny') {
    this.muted = muted;
    this.sfxVolume = Math.max(0, Math.min(1, sfxVolume));
    this.bgmVolume = Math.max(0, Math.min(1, bgmVolume));
    this.paletteKey = paletteKey;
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

  setPalette(key: string): void {
    this.paletteKey = COZY_PALETTES[key] ? key : 'sunny';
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

  private startBgm(): void {
    if (this.bgmTimer !== null || this.disposed) return;
    const playBar = () => {
      if (this.disposed || this.muted || this.bgmVolume <= 0.001) return;
      const ctx = this.ctx;
      if (!ctx || ctx.state !== 'running' || !this.bgmGain) return;
      const pal = COZY_PALETTES[this.paletteKey] ?? COZY_PALETTES.sunny;
      const chord = pal.chords[this.bgmStep % pal.chords.length];
      const sparkle = pal.arp[this.bgmStep % pal.arp.length];
      this.bgmStep += 1;
      const now = ctx.currentTime;

      const flt = ctx.createBiquadFilter();
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(pal.cutoff, now);
      flt.connect(this.bgmGain);

      chord.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = i === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        const start = now + i * 0.055;
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.linearRampToValueAtTime(i === 0 ? 0.22 : 0.12, start + 0.34);
        gain.gain.exponentialRampToValueAtTime(0.0008, start + 2.95);
        osc.connect(gain);
        gain.connect(flt);
        osc.start(start);
        osc.stop(start + 3.05);
      });

      const bell = ctx.createOscillator();
      const bellGain = ctx.createGain();
      bell.type = 'sine';
      bell.frequency.setValueAtTime(sparkle, now + 1.4);
      bellGain.gain.setValueAtTime(0.0001, now + 1.4);
      bellGain.gain.linearRampToValueAtTime(0.08, now + 1.48);
      bellGain.gain.exponentialRampToValueAtTime(0.0008, now + 2.75);
      bell.connect(bellGain);
      bellGain.connect(flt);
      bell.start(now + 1.4);
      bell.stop(now + 2.85);
    };
    playBar();
    this.bgmTimer = window.setInterval(playBar, 2950);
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
