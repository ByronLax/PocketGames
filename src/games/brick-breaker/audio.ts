export type BrickAudioTheme = 'neon-arcade' | 'candy-blocks' | 'ocean-glow';

interface GrooveSpec {
  stepMs: number;
  bass: readonly number[]; // root per bar (Hz)
  arp: readonly (readonly number[])[]; // chord tones per bar
  lead: readonly (number | null)[]; // 32 steps (4 bars of 8 steps)
  cutoff: number;
  bassType: OscillatorType;
  arpType: OscillatorType;
  leadType: OscillatorType;
  fourOnFloor: boolean;
}

const GROOVES: Record<BrickAudioTheme, GrooveSpec> = {
  'neon-arcade': {
    // 124 BPM driving synthwave: Am - F - C - G
    stepMs: 242,
    bass: [55.0, 43.65, 65.41, 49.0],
    arp: [
      [220.0, 261.63, 329.63, 440.0],
      [174.61, 220.0, 261.63, 349.23],
      [261.63, 329.63, 392.0, 523.25],
      [196.0, 246.94, 293.66, 392.0],
    ],
    lead: [
      659.25, null, 659.25, 783.99, null, 880.0, 783.99, null,
      698.46, null, 698.46, 880.0, null, 1046.5, 880.0, null,
      783.99, null, 783.99, 1046.5, null, 1318.51, 1046.5, null,
      987.77, null, 880.0, 783.99, 659.25, null, null, null,
    ],
    cutoff: 2300,
    bassType: 'sawtooth',
    arpType: 'square',
    leadType: 'sawtooth',
    fourOnFloor: true,
  },
  'candy-blocks': {
    // 132 BPM bouncy arcade pop: C - Am - F - G
    stepMs: 227,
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
      698.46, 880.0, 1046.5, null, 880.0, 698.46, 880.0, null,
      783.99, null, 987.77, 783.99, 587.33, null, 783.99, null,
    ],
    cutoff: 3000,
    bassType: 'triangle',
    arpType: 'triangle',
    leadType: 'square',
    fourOnFloor: false,
  },
  'ocean-glow': {
    // 96 BPM dreamy aquatic arpeggio: Dm9 - Bb - F - C
    stepMs: 312,
    bass: [73.42, 58.27, 87.31, 65.41],
    arp: [
      [293.66, 349.23, 440.0, 523.25],
      [233.08, 293.66, 349.23, 466.16],
      [349.23, 440.0, 523.25, 698.46],
      [261.63, 329.63, 392.0, 523.25],
    ],
    lead: [
      587.33, null, null, 698.46, null, 880.0, null, 783.99,
      698.46, null, null, 783.99, null, 932.33, null, 880.0,
      1046.5, null, 880.0, null, 698.46, null, 880.0, null,
      783.99, null, 659.25, null, 523.25, null, null, null,
    ],
    cutoff: 1700,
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

      // Echo bus (feedback delay) for spacey lead / arp tails
      const delay = ctx.createDelay(1.0);
      delay.delayTime.value = 0.36;
      const fb = ctx.createGain();
      fb.gain.value = 0.32;
      const wet = ctx.createGain();
      wet.gain.value = 0.5;
      this.delaySend = ctx.createGain();
      this.delaySend.gain.value = 1;
      this.delaySend.connect(delay);
      delay.connect(fb);
      fb.connect(delay);
      delay.connect(wet);
      wet.connect(this.bgmGain);

      const len = Math.floor(ctx.sampleRate * 0.6);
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

  private kick(ctx: AudioContext, dest: AudioNode, start: number, peak = 0.3): void {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(150, start);
    osc.frequency.exponentialRampToValueAtTime(42, start + 0.12);
    g.gain.setValueAtTime(peak, start);
    g.gain.exponentialRampToValueAtTime(0.001, start + 0.16);
    osc.connect(g);
    g.connect(dest);
    osc.start(start);
    osc.stop(start + 0.18);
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

      // Driving offbeat bass
      const root = s.bass[bar];
      if (this.theme === 'ocean-glow') {
        if (sub === 0 || sub === 4) this.voice(ctx, flt, root, s.bassType, now, 0.02, 0.5, 0.3);
      } else {
        const pattern = [1, 0.5, 1, 1, 1.5, 1, 2, 1];
        this.voice(ctx, flt, root * pattern[sub], s.bassType, now, 0.006, 0.2, 0.2);
      }

      // Rolling arpeggio
      const chord = s.arp[bar];
      const arpNote = chord[(sub * 3 + (sub >> 1)) % chord.length];
      this.voice(ctx, flt, arpNote, s.arpType, now, 0.004, 0.16, this.theme === 'ocean-glow' ? 0.11 : 0.07, true);

      // Lead hook
      const lead = s.lead[step % s.lead.length];
      if (lead !== null) {
        this.voice(ctx, flt, lead, s.leadType, now, 0.008, 0.26, 0.085, true);
      }

      // Drums
      if (s.fourOnFloor ? sub % 2 === 0 : sub === 0 || sub === 3 || sub === 4) {
        this.kick(ctx, this.bgmGain, now, 0.24);
      }
      if (sub === 2 || sub === 6) {
        this.noiseHit(ctx, this.bgmGain, now, 0.11, 0.1, 'bandpass', 2000, 0.8);
      }
      this.noiseHit(ctx, this.bgmGain, now, 0.035, sub % 2 === 1 ? 0.05 : 0.026, 'highpass', 7600);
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
      this.voice(ctx, dest, 660, 'square', now, 0.003, 0.05, 0.09);
      this.voice(ctx, dest, 990, 'triangle', now + 0.012, 0.003, 0.05, 0.09);
    });
  }

  /** Plasma pew when each ball leaves the turret. */
  launch(): void {
    this.withSfx((ctx, dest, now) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(980, now);
      osc.frequency.exponentialRampToValueAtTime(240, now + 0.09);
      g.gain.setValueAtTime(0.1, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.connect(g);
      g.connect(dest);
      osc.start(now);
      osc.stop(now + 0.12);
    });
  }

  /** Glassy chime that climbs a pentatonic scale on consecutive hits. */
  ricochet(step: number): void {
    const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98, 1760.0];
    const f = scale[Math.abs(step) % scale.length];
    this.withSfx((ctx, dest, now) => {
      this.voice(ctx, dest, f, 'triangle', now, 0.003, 0.16, 0.17);
      this.voice(ctx, dest, f * 2, 'sine', now, 0.003, 0.1, 0.06);
      this.noiseHit(ctx, dest, now, 0.02, 0.04, 'highpass', 6000);
    });
  }

  /** Crystal shatter burst when a brick breaks. */
  shatter(big: boolean): void {
    this.withSfx((ctx, dest, now) => {
      this.noiseHit(ctx, dest, now, big ? 0.32 : 0.22, big ? 0.28 : 0.2, 'highpass', 3000);
      this.kick(ctx, dest, now, 0.14);
      const base = big ? 1318.51 : 1567.98;
      [0, 0.04, 0.085, 0.13].forEach((d, i) => {
        this.voice(ctx, dest, base * (1 + i * 0.26), 'sine', now + d, 0.002, 0.16, 0.1);
      });
    });
  }

  /** +1 orb collected: bright rising sparkle. */
  orb(): void {
    this.withSfx((ctx, dest, now) => {
      [740, 988, 1318.51].forEach((f, i) => {
        this.voice(ctx, dest, f, 'triangle', now + i * 0.055, 0.004, 0.2, 0.15);
      });
    });
  }

  /** Mega blast for row clear. */
  rowClear(): void {
    this.withSfx((ctx, dest, now) => {
      this.kick(ctx, dest, now, 0.4);
      this.noiseHit(ctx, dest, now, 0.5, 0.3, 'lowpass', 1800);
      [392, 523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        this.voice(ctx, dest, f, 'square', now + 0.05 + i * 0.06, 0.005, 0.3, 0.1);
      });
    });
  }

  /** Wave survived whoosh (rows slide down). */
  waveAdvance(): void {
    this.withSfx((ctx, dest, now) => {
      this.noiseHit(ctx, dest, now, 0.22, 0.09, 'bandpass', 700, 0.7);
      this.voice(ctx, dest, 196, 'triangle', now, 0.01, 0.2, 0.14);
      this.voice(ctx, dest, 294, 'triangle', now + 0.07, 0.01, 0.2, 0.12);
    });
  }

  revive(): void {
    this.withSfx((ctx, dest, now) => {
      [330, 440, 554.37, 659.25, 880, 1108.73].forEach((f, i) => {
        this.voice(ctx, dest, f, 'triangle', now + i * 0.07, 0.006, 0.34, 0.16);
      });
    });
  }

  gameOver(): void {
    this.withSfx((ctx, dest, now) => {
      [523.25, 440, 349.23, 261.63, 174.61].forEach((f, i) => {
        this.voice(ctx, dest, f, 'sawtooth', now + i * 0.13, 0.01, 0.34, 0.12);
      });
      this.kick(ctx, dest, now + 0.62, 0.3);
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
