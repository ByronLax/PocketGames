import {
  clashWoodenClick,
  clashWhoosh,
  clashVictoryFanfare,
} from '../../sdk/clashSfx';

export type ParkingAudioTheme = 'toy-city' | 'harbor' | 'night-drive';

interface CityGrooveSpec {
  stepMs: number;
  chords: readonly (readonly number[])[];
  lead: readonly (number | null)[];
  cutoff: number;
  swing: boolean;
}

const CITY_GROOVES: Record<ParkingAudioTheme, CityGrooveSpec> = {
  'toy-city': {
    // 114 BPM sunny Nintendo-style jazzy city funk!
    stepMs: 263,
    chords: [
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
      [196.0, 246.94, 293.66, 349.23], // G7
      [164.81, 196.0, 246.94, 293.66], // Em7
      [220.0, 261.63, 329.63, 392.0],  // Am7
    ],
    lead: [
      523.25, null, 659.25, 587.33, null, 523.25, 440.0, null,
      587.33, null, 698.46, 659.25, null, 587.33, 493.88, null,
      659.25, null, 783.99, 659.25, 587.33, null, 523.25, null,
      440.0, 523.25, 587.33, null, 659.25, null, null, null,
    ],
    cutoff: 1500,
    swing: true,
  },
  harbor: {
    // 102 BPM breezy coastal bossa-nova marimba groove
    stepMs: 294,
    chords: [
      [155.56, 196.0, 233.08, 293.66], // Ebmaj7
      [130.81, 155.56, 196.0, 233.08], // Cm7
      [174.61, 207.65, 261.63, 311.13], // Fm7
      [233.08, 293.66, 349.23, 415.3],  // Bb7
    ],
    lead: [
      466.16, null, 587.33, null, 523.25, 466.16, 392.0, null,
      523.25, null, 466.16, 392.0, 349.23, null, null, null,
      415.3, null, 523.25, 587.33, 622.25, null, 523.25, null,
      587.33, null, 523.25, 466.16, 466.16, null, null, null,
    ],
    cutoff: 1320,
    swing: false,
  },
  'night-drive': {
    // 116 BPM sleek midnight synth-funk / city-pop groove
    stepMs: 258,
    chords: [
      [146.83, 174.61, 220.0, 261.63], // Dm7
      [196.0, 246.94, 293.66, 349.23], // G7
      [130.81, 164.81, 196.0, 246.94], // Cmaj7
      [110.0, 164.81, 196.0, 246.94],  // Am9
    ],
    lead: [
      440.0, null, 523.25, 587.33, null, 659.25, 587.33, null,
      587.33, null, 659.25, 783.99, null, 659.25, 523.25, null,
      523.25, null, 659.25, 587.33, 523.25, null, 440.0, null,
      392.0, 440.0, 523.25, null, 587.33, null, null, null,
    ],
    cutoff: 1420,
    swing: true,
  },
};

export class ParkingJamAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private bgmGain: GainNode | null = null;
  private noiseBuf: AudioBuffer | null = null;

  private muted = false;
  private sfxVolume = 0.85;
  private bgmVolume = 0.45;
  private theme: ParkingAudioTheme = 'toy-city';
  private bgmTimer: number | null = null;
  private bgmStep = 0;
  private disposed = false;

  constructor(muted: boolean, sfxVolume: number, bgmVolume: number, theme: ParkingAudioTheme) {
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

      const len = Math.floor(ctx.sampleRate * 0.5);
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
    this.bgmGain.gain.setTargetAtTime(this.bgmVolume * 0.34, now, 0.05);
  }

  unlock(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') void ctx.resume();
    this.startBgm();
  }

  setTheme(theme: ParkingAudioTheme): void {
    if (this.theme === theme) return;
    this.theme = theme;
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

  private playKick(ctx: AudioContext, dest: AudioNode, start: number, peak = 0.25): void {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(135, start);
    osc.frequency.exponentialRampToValueAtTime(44, start + 0.1);
    g.gain.setValueAtTime(peak, start);
    g.gain.exponentialRampToValueAtTime(0.001, start + 0.13);
    osc.connect(g);
    g.connect(dest);
    osc.start(start);
    osc.stop(start + 0.15);
  }

  private playRimClick(ctx: AudioContext, dest: AudioNode, start: number, peak = 0.1): void {
    this.playVoice(ctx, dest, 1180, 'triangle', start, 0.002, 0.032, peak);
    if (!this.noiseBuf) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 3200;
    bp.Q.value = 2.0;
    const g = ctx.createGain();
    g.gain.setValueAtTime(peak * 0.65, start);
    g.gain.exponentialRampToValueAtTime(0.001, start + 0.035);
    src.connect(bp);
    bp.connect(g);
    g.connect(dest);
    src.start(start);
    src.stop(start + 0.045);
  }

  private playHat(ctx: AudioContext, dest: AudioNode, start: number, peak = 0.05): void {
    if (!this.noiseBuf) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 7200;
    const g = ctx.createGain();
    g.gain.setValueAtTime(peak, start);
    g.gain.exponentialRampToValueAtTime(0.0008, start + 0.038);
    src.connect(hp);
    hp.connect(g);
    g.connect(dest);
    src.start(start);
    src.stop(start + 0.05);
  }

  private startBgm(): void {
    if (this.bgmTimer !== null || this.disposed) return;
    const spec = CITY_GROOVES[this.theme];

    const tick = () => {
      if (this.disposed || this.muted || this.bgmVolume <= 0.005) return;
      const ctx = this.ctx;
      if (!ctx || ctx.state !== 'running' || !this.bgmGain) return;

      const s = CITY_GROOVES[this.theme];
      const step = this.bgmStep;
      this.bgmStep += 1;
      const sub = step % 8;
      const bar = Math.floor(step / 8) % s.chords.length;
      const chord = s.chords[bar];
      const swingOffset = s.swing && sub % 2 === 1 ? 0.028 : 0;
      const now = ctx.currentTime + swingOffset;

      const flt = ctx.createBiquadFilter();
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(s.cutoff, now);
      flt.connect(this.bgmGain);

      // Groovy walking bassline
      if (sub % 2 === 0) {
        const mults = [0.5, 0.5625, 0.625, 0.75];
        const bassF = chord[0] * mults[(sub / 2) % 4];
        this.playVoice(ctx, flt, bassF, this.theme === 'night-drive' ? 'sawtooth' : 'triangle', now, 0.008, 0.28, 0.22);
      }

      // Syncopated electric piano chord stabs
      if (sub === 0 || sub === 3 || sub === 6) {
        chord.slice(1).forEach((f, idx) => {
          this.playVoice(ctx, flt, f, 'triangle', now + idx * 0.008, 0.01, 0.24, 0.095);
        });
      }

      // Playful funky melody line
      const leadNote = s.lead[step % s.lead.length];
      if (leadNote !== null) {
        this.playVoice(ctx, flt, leadNote, this.theme === 'harbor' ? 'sine' : 'triangle', now, 0.008, 0.22, 0.125);
      }

      // Mini studio drum kit groove!
      if (sub === 0 || sub === 4 || (this.theme === 'harbor' && sub === 3)) {
        this.playKick(ctx, this.bgmGain, now, 0.21);
      }
      if (sub === 2 || sub === 6) {
        this.playRimClick(ctx, this.bgmGain, now, 0.085);
      }
      this.playHat(ctx, this.bgmGain, now, sub % 2 === 0 ? 0.042 : 0.022);
    };

    tick();
    this.bgmTimer = window.setInterval(tick, spec.stepMs);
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
      clashWoodenClick(ctx, dest, now);
    });
  }

  undo(): void {
    this.withSfx((ctx, dest, now) => {
      clashWhoosh(ctx, dest, now, this.noiseBuf, false, 0.18);
      this.playVoice(ctx, dest, 540, 'triangle', now, 0.005, 0.07, 0.15);
      this.playVoice(ctx, dest, 410, 'triangle', now + 0.055, 0.005, 0.08, 0.14);
    });
  }

  /**
   * Engine ignition purr when picking up a vehicle (deep diesel for bus, zippy for hero!).
   */
  carGrab(isBus: boolean, isHero: boolean): void {
    this.withSfx((ctx, dest, now) => {
      const osc = ctx.createOscillator();
      const flt = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      const base = isBus ? 72 : isHero ? 145 : 108;
      osc.frequency.setValueAtTime(base, now);
      osc.frequency.exponentialRampToValueAtTime(base * 1.48, now + 0.07);
      osc.frequency.exponentialRampToValueAtTime(base * 1.15, now + 0.13);
      flt.type = 'lowpass';
      flt.frequency.value = isBus ? 340 : 620;
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.16, now + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(flt);
      flt.connect(g);
      g.connect(dest);
      osc.start(now);
      osc.stop(now + 0.16);
    });
  }

  /**
   * Smooth tire roll swish + crisp lane click as a vehicle glides across cells.
   */
  carSlideStep(isBus: boolean): void {
    this.withSfx((ctx, dest, now) => {
      const f = isBus ? 260 : 380;
      this.playVoice(ctx, dest, f, 'triangle', now, 0.004, 0.055, 0.14);
      this.playVoice(ctx, dest, f * 1.25, 'sine', now + 0.012, 0.004, 0.045, 0.08);
      if (this.noiseBuf) {
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuf;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = isBus ? 900 : 1400;
        bp.Q.value = 1.6;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.075, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
        src.connect(bp);
        bp.connect(g);
        g.connect(dest);
        src.start(now);
        src.stop(now + 0.07);
      }
    });
  }

  /**
   * Tactile parking-bay snap settle thump when releasing a vehicle.
   */
  carSnap(): void {
    this.withSfx((ctx, dest, now) => {
      this.playKick(ctx, dest, now, 0.18);
      this.playVoice(ctx, dest, 520, 'sine', now + 0.01, 0.003, 0.05, 0.09);
    });
  }

  /**
   * Expressive dual-tone city car horn + rubber bumper thud!
   */
  carBump(isBus: boolean, isHero: boolean): void {
    this.withSfx((ctx, dest, now) => {
      // Soft bumper thud
      this.playKick(ctx, dest, now, 0.26);

      // Dual-tone horn interval (deep bus airhorn, zippy sports meep, classic cab honk)
      const [f1, f2] = isBus ? [220, 277.18] : isHero ? [523.25, 659.25] : [370, 466.16];
      const dur = isBus ? 0.22 : 0.13;
      const flt = ctx.createBiquadFilter();
      flt.type = 'lowpass';
      flt.frequency.value = isBus ? 900 : 1850;
      flt.connect(dest);

      for (const f of [f1, f2]) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(f, now + 0.01);
        g.gain.setValueAtTime(0.001, now + 0.01);
        g.gain.linearRampToValueAtTime(0.095, now + 0.025);
        g.gain.setValueAtTime(0.09, now + dur * 0.72);
        g.gain.exponentialRampToValueAtTime(0.001, now + dur);
        osc.connect(g);
        g.connect(flt);
        osc.start(now + 0.01);
        osc.stop(now + dur + 0.02);
      }
    });
  }

  /**
   * Sporty Hero turbo rev zoom-out + celebratory brass/marimba victory fanfare!
   */
  heroEscapeFanfare(): void {
    this.withSfx((ctx, dest, now) => {
      // 1. Sporty engine rev-up acceleration sweep
      const rev = ctx.createOscillator();
      const flt = ctx.createBiquadFilter();
      const rg = ctx.createGain();
      rev.type = 'sawtooth';
      rev.frequency.setValueAtTime(115, now);
      rev.frequency.exponentialRampToValueAtTime(360, now + 0.34);
      rev.frequency.exponentialRampToValueAtTime(220, now + 0.52);
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(480, now);
      flt.frequency.exponentialRampToValueAtTime(2200, now + 0.34);
      rg.gain.setValueAtTime(0.001, now);
      rg.gain.linearRampToValueAtTime(0.16, now + 0.04);
      rg.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
      rev.connect(flt);
      flt.connect(rg);
      rg.connect(dest);
      rev.start(now);
      rev.stop(now + 0.58);

      // 2. Celebratory ascending jazz/Clash brass-timpani victory fanfare!
      clashVictoryFanfare(ctx, dest, now + 0.12, this.noiseBuf);
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
      notes.forEach((f, i) => {
        const t = now + 0.14 + i * 0.075;
        this.playVoice(ctx, dest, f, 'triangle', t, 0.008, 0.38, 0.22);
        this.playVoice(ctx, dest, f * 0.5, 'sine', t, 0.01, 0.32, 0.1);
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
    this.noiseBuf = null;
  }
}
