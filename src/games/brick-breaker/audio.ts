export type BrickAudioTheme = 'neon-arcade' | 'candy-blocks' | 'ocean-glow';

interface GrooveSpec {
  stepMs: number;
  bass: readonly number[];
  arp: readonly (readonly number[])[];
  lead: readonly (number | null)[];
  cutoff: number;
  bassType: OscillatorType;
  arpType: OscillatorType;
  leadType: OscillatorType;
  fourOnFloor: boolean;
}

const GROOVES: Record<BrickAudioTheme, GrooveSpec> = {
  'neon-arcade': {
    // 128 BPM high-energy neon synthwave: Am - F - C - G
    stepMs: 234,
    bass: [55.0, 43.65, 65.41, 49.0],
    arp: [
      [220.0, 261.63, 329.63, 440.0],
      [174.61, 220.0, 261.63, 349.23],
      [261.63, 329.63, 392.0, 523.25],
      [196.0, 246.94, 293.66, 392.0],
    ],
    lead: [
      659.25, null, 659.25, 783.99, null, 880.0, 783.99, 659.25,
      698.46, null, 698.46, 880.0, null, 1046.5, 880.0, null,
      783.99, null, 783.99, 1046.5, null, 1318.51, 1046.5, 783.99,
      987.77, null, 880.0, 783.99, 659.25, null, 587.33, null,
    ],
    cutoff: 2600,
    bassType: 'sawtooth',
    arpType: 'triangle',
    leadType: 'sawtooth',
    fourOnFloor: true,
  },
  'candy-blocks': {
    // 134 BPM hyper-bouncy arcade sugar pop: C - Am - F - G
    stepMs: 224,
    bass: [65.41, 55.0, 43.65, 49.0],
    arp: [
      [261.63, 329.63, 392.0, 523.25],
      [220.0, 261.63, 329.63, 440.0],
      [174.61, 220.0, 261.63, 349.23],
      [196.0, 246.94, 293.66, 392.0],
    ],
    lead: [
      784.0, 880.0, 1046.5, null, 880.0, null, 784.0, 659.25,
      659.25, 784.0, 880.0, null, 784.0, null, 659.25, 523.25,
      698.46, 880.0, 1046.5, null, 880.0, 698.46, 880.0, 1046.5,
      783.99, null, 987.77, 783.99, 587.33, null, 783.99, null,
    ],
    cutoff: 3300,
    bassType: 'triangle',
    arpType: 'sine',
    leadType: 'triangle',
    fourOnFloor: true,
  },
  'ocean-glow': {
    // 110 BPM luminous aquatic electro-trance: Dm9 - Bb - F - C
    stepMs: 272,
    bass: [73.42, 58.27, 87.31, 65.41],
    arp: [
      [293.66, 349.23, 440.0, 523.25],
      [233.08, 293.66, 349.23, 466.16],
      [349.23, 440.0, 523.25, 698.46],
      [261.63, 329.63, 392.0, 523.25],
    ],
    lead: [
      587.33, null, 698.46, 880.0, null, 783.99, null, 698.46,
      698.46, null, 783.99, 932.33, null, 880.0, null, 783.99,
      1046.5, null, 880.0, null, 698.46, 880.0, 1046.5, null,
      783.99, null, 659.25, null, 523.25, null, null, null,
    ],
    cutoff: 2200,
    bassType: 'sine',
    arpType: 'sine',
    leadType: 'triangle',
    fourOnFloor: false,
  },
};

export class BrickBreakerAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private bgmGain: GainNode | null = null;
  private delaySend: GainNode | null = null;
  private noiseBuf: AudioBuffer | null = null;

  private muted: boolean;
  private sfxVolume: number;
  private bgmVolume: number;
  private theme: BrickAudioTheme;
  private bgmTimer: number | null = null;
  private bgmStep = 0;
  private disposed = false;

  constructor(muted: boolean, sfxVolume: number, bgmVolume: number, theme: BrickAudioTheme) {
    this.muted = muted;
    this.sfxVolume = Math.max(0, Math.min(1, sfxVolume));
    this.bgmVolume = Math.max(0, Math.min(1, bgmVolume));
    this.theme = theme;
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
      wet.gain.value = 0.48;
      this.delaySend = ctx.createGain();
      this.delaySend.gain.value = 1;
      this.delaySend.connect(delay);
      delay.connect(fb);
      fb.connect(delay);
      delay.connect(wet);
      wet.connect(this.bgmGain);

      const len = Math.floor(ctx.sampleRate * 0.65);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      this.noiseBuf = buf;
      this.applyGains();
    }
    return this.ctx;
  }

  private applyGains(): void {
    if (!this.ctx || !this.masterGain || !this.sfxGain || !this.bgmGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 1, now, 0.025);
    this.sfxGain.gain.setTargetAtTime(this.sfxVolume * 0.95, now, 0.025);
    this.bgmGain.gain.setTargetAtTime(this.bgmVolume * 0.36, now, 0.05);
  }

  unlock(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') void ctx.resume();
    this.startBgm();
  }

  setTheme(theme: BrickAudioTheme): void {
    if (this.theme === theme) return;
    this.theme = theme;
    this.bgmStep = 0;
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
      this.startBgm();
    }
  }

  setMuted(m: boolean): void {
    this.muted = m;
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

  private sweep(
    ctx: AudioContext,
    dest: AudioNode,
    f1: number,
    f2: number,
    type: OscillatorType,
    start: number,
    dur: number,
    peak: number,
  ): void {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(30, f1), start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, f2), start + dur);
    g.gain.setValueAtTime(0.001, start);
    g.gain.linearRampToValueAtTime(peak, start + Math.min(0.012, dur * 0.25));
    g.gain.exponentialRampToValueAtTime(0.0008, start + dur);
    osc.connect(g);
    g.connect(dest);
    osc.start(start);
    osc.stop(start + dur + 0.03);
  }

  private kick(ctx: AudioContext, dest: AudioNode, start: number, peak = 0.3): void {
    this.sweep(ctx, dest, 160, 40, 'sine', start, 0.15, peak);
  }

  private noiseHit(
    ctx: AudioContext,
    dest: AudioNode,
    start: number,
    dur: number,
    peak: number,
    filterType: BiquadFilterType,
    freq: number,
    q = 1,
  ): void {
    if (!this.noiseBuf) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = filterType;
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
      if (this.disposed || this.muted || this.bgmVolume <= 0.005) return;
      const ctx = this.ctx;
      if (!ctx || ctx.state !== 'running' || !this.bgmGain) return;
      const s = GROOVES[this.theme];
      const step = this.bgmStep;
      this.bgmStep += 1;
      const sub = step % 8;
      const bar = Math.floor(step / 8) % 4;
      const now = ctx.currentTime;

      const flt = ctx.createBiquadFilter();
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(s.cutoff, now);
      flt.connect(this.bgmGain);

      const root = s.bass[bar];
      const pattern = [1, 1, 2, 1, 1.5, 1, 2, 1];
      this.voice(ctx, flt, root * pattern[sub], s.bassType, now, 0.005, 0.19, 0.21);

      const chord = s.arp[bar];
      const arpNote = chord[(sub * 3 + (sub >> 1)) % chord.length];
      this.voice(ctx, flt, arpNote, s.arpType, now, 0.004, 0.16, 0.085, true);

      const lead = s.lead[step % s.lead.length];
      if (lead !== null) {
        this.voice(ctx, flt, lead, s.leadType, now, 0.007, 0.24, 0.085, true);
      }

      if (s.fourOnFloor ? sub % 2 === 0 : sub === 0 || sub === 3 || sub === 4) {
        this.kick(ctx, this.bgmGain, now, 0.25);
      }
      if (sub === 2 || sub === 6) {
        this.noiseHit(ctx, this.bgmGain, now, 0.1, 0.11, 'bandpass', 2100, 0.8);
      }
      this.noiseHit(ctx, this.bgmGain, now, 0.032, sub % 2 === 1 ? 0.048 : 0.024, 'highpass', 7800);
    };
    tick();
    this.bgmTimer = window.setInterval(tick, GROOVES[this.theme].stepMs);
  }

  private withSfx(fn: (ctx: AudioContext, dest: GainNode, now: number) => void): void {
    if (this.muted || this.sfxVolume <= 0.005 || this.disposed) return;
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
      this.sweep(ctx, dest, 560, 920, 'sine', now, 0.055, 0.16);
      this.voice(ctx, dest, 1200, 'triangle', now + 0.01, 0.002, 0.045, 0.08);
    });
  }

  /** Crisp plasma rail-cannon shot! */
  launch(fire = false): void {
    this.withSfx((ctx, dest, now) => {
      this.sweep(ctx, dest, fire ? 1150 : 940, fire ? 180 : 260, fire ? 'sawtooth' : 'triangle', now, 0.085, 0.12);
      if (fire) this.noiseHit(ctx, dest, now, 0.06, 0.08, 'bandpass', 2400, 0.9);
    });
  }

  /** Crisp wall tick when a ball bounces off neon side rails. */
  wallBounce(): void {
    this.withSfx((ctx, dest, now) => {
      this.voice(ctx, dest, 320, 'sine', now, 0.002, 0.04, 0.06);
    });
  }

  /** Musical ascending crystal ping on every brick hit! */
  ricochet(step: number, fiery = false): void {
    const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98, 1760.0];
    const f = scale[Math.abs(step) % scale.length];
    this.withSfx((ctx, dest, now) => {
      this.voice(ctx, dest, f, fiery ? 'sawtooth' : 'triangle', now, 0.002, 0.15, fiery ? 0.14 : 0.17);
      this.voice(ctx, dest, f * 2, 'sine', now, 0.002, 0.11, 0.07);
      this.noiseHit(ctx, dest, now, 0.022, 0.05, 'highpass', 5800);
    });
  }

  /** Glassy crystal shatter burst + bass pop when a brick breaks! */
  shatter(big: boolean): void {
    this.withSfx((ctx, dest, now) => {
      this.noiseHit(ctx, dest, now, big ? 0.34 : 0.22, big ? 0.28 : 0.2, 'highpass', 3200);
      this.kick(ctx, dest, now, big ? 0.26 : 0.16);
      const base = big ? 1174.66 : 1480.0;
      [0, 0.035, 0.075, 0.115].forEach((d, i) => {
        this.voice(ctx, dest, base * (1 + i * 0.24), 'sine', now + d, 0.002, 0.17, 0.11);
      });
    });
  }

  /** Massive 3x3 TNT Bomb Brick detonation! */
  bombExplosion(): void {
    this.withSfx((ctx, dest, now) => {
      this.kick(ctx, dest, now, 0.48);
      this.sweep(ctx, dest, 185, 36, 'sawtooth', now, 0.34, 0.24);
      this.noiseHit(ctx, dest, now, 0.45, 0.34, 'lowpass', 1600, 0.7);
      [392.0, 523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        this.voice(ctx, dest, f, 'triangle', now + 0.04 + i * 0.04, 0.003, 0.32, 0.14);
      });
    });
  }

  /** High-voltage sci-fi Plasma Laser Beam zap! */
  laserBeam(): void {
    this.withSfx((ctx, dest, now) => {
      this.sweep(ctx, dest, 2200, 320, 'sawtooth', now, 0.22, 0.16);
      this.sweep(ctx, dest, 620, 1850, 'sine', now, 0.16, 0.16);
      this.noiseHit(ctx, dest, now, 0.22, 0.18, 'bandpass', 3400, 1.3);
    });
  }

  /** Golden Splitter Prism clone chime! */
  splitPrism(): void {
    this.withSfx((ctx, dest, now) => {
      [880, 1174.66, 1567.98, 2093.0].forEach((f, i) => {
        this.voice(ctx, dest, f, 'sine', now + i * 0.035, 0.002, 0.22, 0.13);
      });
    });
  }

  /** Super Fireball / Overdrive Fever activation roar + power chord! */
  overdrive(): void {
    this.withSfx((ctx, dest, now) => {
      this.sweep(ctx, dest, 220, 1320, 'sawtooth', now, 0.32, 0.18);
      this.noiseHit(ctx, dest, now, 0.42, 0.22, 'bandpass', 1600, 0.6);
      [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((f, i) => {
        this.voice(ctx, dest, f, 'triangle', now + 0.06 + i * 0.05, 0.004, 0.42, 0.17);
      });
    });
  }

  /** +1 / special orb collected chime. */
  orb(): void {
    this.withSfx((ctx, dest, now) => {
      [740, 988, 1318.51].forEach((f, i) => {
        this.voice(ctx, dest, f, 'triangle', now + i * 0.05, 0.003, 0.22, 0.16);
      });
    });
  }

  /** Orbital Laser Sweep wiping the bottom row! */
  rowClear(): void {
    this.withSfx((ctx, dest, now) => {
      this.kick(ctx, dest, now, 0.44);
      this.sweep(ctx, dest, 1800, 180, 'sawtooth', now, 0.38, 0.2);
      this.noiseHit(ctx, dest, now, 0.52, 0.32, 'lowpass', 2200);
      [392, 523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((f, i) => {
        this.voice(ctx, dest, f, 'triangle', now + 0.05 + i * 0.055, 0.004, 0.34, 0.14);
      });
    });
  }

  /** Board Clear perfect wave fanfare! */
  boardClear(): void {
    this.withSfx((ctx, dest, now) => {
      [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98].forEach((f, i) => {
        this.voice(ctx, dest, f, 'triangle', now + i * 0.07, 0.004, 0.44, 0.2);
        this.voice(ctx, dest, f * 0.5, 'sine', now + i * 0.07, 0.006, 0.38, 0.1);
      });
    });
  }

  waveAdvance(): void {
    this.withSfx((ctx, dest, now) => {
      this.noiseHit(ctx, dest, now, 0.2, 0.08, 'bandpass', 720, 0.7);
      this.voice(ctx, dest, 220, 'triangle', now, 0.008, 0.18, 0.13);
      this.voice(ctx, dest, 330, 'triangle', now + 0.06, 0.008, 0.18, 0.12);
    });
  }

  revive(): void {
    this.withSfx((ctx, dest, now) => {
      [330, 440, 554.37, 659.25, 880, 1108.73].forEach((f, i) => {
        this.voice(ctx, dest, f, 'triangle', now + i * 0.065, 0.005, 0.36, 0.17);
      });
    });
  }

  gameOver(): void {
    this.withSfx((ctx, dest, now) => {
      [523.25, 440, 349.23, 261.63, 174.61].forEach((f, i) => {
        this.voice(ctx, dest, f, 'sawtooth', now + i * 0.13, 0.01, 0.34, 0.12);
      });
      this.kick(ctx, dest, now + 0.62, 0.32);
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
