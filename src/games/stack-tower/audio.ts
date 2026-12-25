import {
  clashWoodenClick,
  clashWhoosh,
  clashWoodblock,
  clashVictoryFanfare,
} from '../../sdk/clashSfx';

export type StackAudioTheme = 'pastel-sky' | 'neon-cyber' | 'sweet-cake';

interface ThemeMusicSpec {
  stepMs: number;
  chords: readonly (readonly number[])[];
  melody: readonly (number | null)[];
  bassWave: OscillatorType;
  leadWave: OscillatorType;
  cutoff: number;
  hasKick: boolean;
}

const THEME_MUSIC: Record<StackAudioTheme, ThemeMusicSpec> = {
  'pastel-sky': {
    // 104 BPM dreamy upbeat sky kalimba + warm pad groove
    stepMs: 288,
    chords: [
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
      [196.0, 246.94, 293.66, 329.63], // G6
      [164.81, 196.0, 246.94, 293.66], // Em7
      [146.83, 220.0, 261.63, 329.63], // Am9/D
    ],
    melody: [
      523.25, null, 659.25, 587.33, 523.25, null, 440.0, null,
      587.33, null, 659.25, 783.99, 659.25, null, 587.33, null,
      493.88, null, 587.33, 659.25, 783.99, null, 659.25, null,
      523.25, 587.33, 659.25, null, 523.25, null, null, null,
    ],
    bassWave: 'sine',
    leadWave: 'triangle',
    cutoff: 1450,
    hasKick: true,
  },
  'neon-cyber': {
    // 120 BPM vibrant synthwave arpeggio + driving bass
    stepMs: 250,
    chords: [
      [146.83, 220.0, 277.18, 329.63], // Dm/A synth
      [116.54, 174.61, 220.0, 293.66], // Bbmaj7
      [130.81, 196.0, 246.94, 329.63], // Cmaj7
      [110.0, 164.81, 220.0, 277.18],  // A7sus
    ],
    melody: [
      587.33, 440.0, 523.25, 659.25, 587.33, 440.0, 698.46, 659.25,
      587.33, 349.23, 440.0, 523.25, 587.33, null, 523.25, 440.0,
      523.25, 392.0, 493.88, 587.33, 659.25, 587.33, 523.25, 493.88,
      440.0, 523.25, 587.33, 659.25, 880.0, null, 659.25, null,
    ],
    bassWave: 'sawtooth',
    leadWave: 'triangle',
    cutoff: 1650,
    hasKick: true,
  },
  'sweet-cake': {
    // 98 BPM playful bakery music-box & marimba bounce
    stepMs: 306,
    chords: [
      [196.0, 246.94, 293.66, 369.99], // Gmaj7
      [164.81, 196.0, 246.94, 329.63], // Em7
      [130.81, 196.0, 246.94, 329.63], // Cmaj7
      [146.83, 220.0, 293.66, 369.99], // D6
    ],
    melody: [
      587.33, null, 739.99, null, 783.99, 739.99, 587.33, null,
      659.25, null, 587.33, 493.88, 587.33, null, null, null,
      523.25, null, 587.33, 659.25, 783.99, null, 659.25, 587.33,
      739.99, null, 659.25, 587.33, 587.33, null, null, null,
    ],
    bassWave: 'triangle',
    leadWave: 'sine',
    cutoff: 1550,
    hasKick: false,
  },
};

const PERFECT_SCALE = [
  523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98, 1760.0,
];

export class StackTowerAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private bgmGain: GainNode | null = null;
  private delayIn: GainNode | null = null;
  private noiseBuf: AudioBuffer | null = null;

  private muted = false;
  private sfxVolume = 0.85;
  private bgmVolume = 0.45;
  private theme: StackAudioTheme = 'pastel-sky';
  private heightBoost = 0;
  private bgmTimer: number | null = null;
  private bgmStep = 0;
  private disposed = false;

  constructor(muted: boolean, sfxVolume: number, bgmVolume: number, theme: StackAudioTheme) {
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

      // Lush filtered echo-delay bus for dreamy chimes & pads
      this.delayIn = ctx.createGain();
      this.delayIn.gain.value = 0.28;
      const delay = ctx.createDelay(0.6);
      delay.delayTime.value = 0.24;
      const fb = ctx.createGain();
      fb.gain.value = 0.32;
      const dFilter = ctx.createBiquadFilter();
      dFilter.type = 'lowpass';
      dFilter.frequency.value = 2200;

      this.delayIn.connect(delay);
      delay.connect(dFilter);
      dFilter.connect(fb);
      fb.connect(delay);
      dFilter.connect(this.masterGain);

      this.sfxGain.connect(this.masterGain);
      this.bgmGain.connect(this.masterGain);
      this.masterGain.connect(ctx.destination);

      // Shared white-noise buffer for brushed shakers & shear swishes
      const len = Math.floor(ctx.sampleRate * 0.4);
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

  setTheme(theme: StackAudioTheme): void {
    if (this.theme === theme) return;
    this.theme = theme;
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
      this.startBgm();
    }
  }

  setTowerHeight(height: number): void {
    this.heightBoost = Math.min(1, Math.max(0, height / 28));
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

  private playTone(
    ctx: AudioContext,
    dest: AudioNode,
    freq: number,
    type: OscillatorType,
    start: number,
    attack: number,
    dur: number,
    peak: number,
    sendEcho = false,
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
    if (sendEcho && this.delayIn) gain.connect(this.delayIn);
    osc.start(start);
    osc.stop(start + dur + 0.04);
  }

  private playSoftKick(ctx: AudioContext, dest: AudioNode, start: number, peak = 0.24): void {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(125, start);
    osc.frequency.exponentialRampToValueAtTime(42, start + 0.11);
    g.gain.setValueAtTime(peak, start);
    g.gain.exponentialRampToValueAtTime(0.001, start + 0.14);
    osc.connect(g);
    g.connect(dest);
    osc.start(start);
    osc.stop(start + 0.16);
  }

  private playShaker(ctx: AudioContext, dest: AudioNode, start: number, peak = 0.055): void {
    if (!this.noiseBuf) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 6200;
    const g = ctx.createGain();
    g.gain.setValueAtTime(peak, start);
    g.gain.exponentialRampToValueAtTime(0.0008, start + 0.045);
    src.connect(hp);
    hp.connect(g);
    g.connect(dest);
    src.start(start);
    src.stop(start + 0.055);
  }

  private startBgm(): void {
    if (this.bgmTimer !== null || this.disposed) return;
    const spec = THEME_MUSIC[this.theme];

    const tick = () => {
      if (this.disposed || this.muted || this.bgmVolume <= 0.005) return;
      const ctx = this.ctx;
      if (!ctx || ctx.state !== 'running' || !this.bgmGain) return;

      const s = THEME_MUSIC[this.theme];
      const step = this.bgmStep;
      this.bgmStep += 1;
      const now = ctx.currentTime;
      const bar = Math.floor(step / 8) % s.chords.length;
      const sub = step % 8;
      const chord = s.chords[bar];

      const flt = ctx.createBiquadFilter();
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(s.cutoff + this.heightBoost * 750, now);
      flt.connect(this.bgmGain);

      // Warm lush chord pad on beat 0
      if (sub === 0) {
        chord.forEach((f, idx) => {
          this.playTone(ctx, flt, f, idx === 0 ? 'sine' : 'triangle', now + idx * 0.025, 0.07, 1.9, idx === 0 ? 0.17 : 0.085);
        });
      }

      // Groove bass pulse
      if (this.theme === 'neon-cyber') {
        const bf = sub % 2 === 0 ? chord[0] * 0.5 : chord[0];
        this.playTone(ctx, flt, bf, s.bassWave, now, 0.008, 0.18, 0.13);
      } else if (sub === 0 || sub === 3 || sub === 6) {
        this.playTone(ctx, flt, chord[0] * 0.5, s.bassWave, now, 0.015, 0.36, 0.2);
      }

      // Catchy kalimba / celesta / synth melody
      const melNote = s.melody[step % s.melody.length];
      if (melNote !== null) {
        this.playTone(ctx, flt, melNote, s.leadWave, now, 0.008, 0.34, 0.13, true);
        // Subtle octave crystal harmonic shimmer as tower climbs!
        if (this.heightBoost > 0.25 && sub % 2 === 0) {
          this.playTone(ctx, flt, melNote * 2, 'sine', now + 0.01, 0.008, 0.22, 0.04 * this.heightBoost, true);
        }
      }

      // Subtle cozy percussion groove
      if (s.hasKick && (sub === 0 || sub === 4)) {
        this.playSoftKick(ctx, this.bgmGain, now, this.theme === 'neon-cyber' ? 0.24 : 0.16);
      }
      if (sub === 2 || sub === 6 || (this.theme === 'neon-cyber' && sub % 2 === 1)) {
        this.playShaker(ctx, this.bgmGain, now, sub === 2 || sub === 6 ? 0.05 : 0.025);
      }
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

  /**
   * Tactile candy/wood block drop + crisp glassy slice shear swish!
   */
  placeSlice(score: number): void {
    this.withSfx((ctx, dest, now) => {
      clashWoodblock(ctx, dest, now, 320 + Math.min(280, score * 8), 0.16);
      clashWhoosh(ctx, dest, now + 0.015, this.noiseBuf, false, 0.14);
      // Warm pitched marimba thock climbing softly with score
      const baseF = 240 + Math.min(340, score * 9);
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(baseF * 1.18, now);
      osc.frequency.exponentialRampToValueAtTime(baseF, now + 0.07);
      g.gain.setValueAtTime(0.28, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(g);
      g.connect(dest);
      osc.start(now);
      osc.stop(now + 0.16);

      // Punchy sub-body landing tap
      this.playSoftKick(ctx, dest, now, 0.22);

      // Crisp shear swish for the falling sliced overhang
      if (this.noiseBuf) {
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuf;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(3400, now);
        bp.frequency.exponentialRampToValueAtTime(1100, now + 0.12);
        bp.Q.value = 2.2;
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.14, now);
        ng.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
        src.connect(bp);
        bp.connect(ng);
        ng.connect(dest);
        src.start(now);
        src.stop(now + 0.15);
      }
    });
  }

  /**
   * Lush ascending harmonic crystal bell + chord bloom on Perfect streaks!
   */
  perfectSnap(streak: number, isGrowth = false): void {
    this.withSfx((ctx, dest, now) => {
      const idx = Math.min(PERFECT_SCALE.length - 1, Math.max(0, streak - 1));
      const root = PERFECT_SCALE[idx];

      // Crisp warm impact pop
      this.playSoftKick(ctx, dest, now, 0.24);
      // Primary bell + harmonic fifth + octave sparkle through delay send
      this.playTone(ctx, dest, root, 'triangle', now, 0.004, 0.32, 0.28, true);
      this.playTone(ctx, dest, root * 1.5, 'sine', now + 0.012, 0.006, 0.28, 0.14, true);
      this.playTone(ctx, dest, root * 2, 'sine', now + 0.028, 0.005, 0.24, 0.1, true);

      // Magical sparkling harp + Clash brass flourish when streak >= 4 grows the block!
      if (isGrowth) {
        clashVictoryFanfare(ctx, dest, now + 0.02, this.noiseBuf);
        [1, 1.25, 1.5, 2.0].forEach((mult, i) => {
          this.playTone(ctx, dest, root * mult, 'sine', now + 0.04 + i * 0.045, 0.006, 0.34, 0.14, true);
        });
      }
    });
  }

  revive(): void {
    this.withSfx((ctx, dest, now) => {
      [440, 554.37, 659.25, 880].forEach((f, i) => {
        this.playTone(ctx, dest, f, 'triangle', now + i * 0.06, 0.008, 0.32, 0.2, true);
      });
    });
  }

  gameOver(): void {
    this.withSfx((ctx, dest, now) => {
      [440, 392, 329.63, 261.63].forEach((f, i) => {
        this.playTone(ctx, dest, f, 'triangle', now + i * 0.095, 0.01, 0.34, 0.2, true);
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
    this.delayIn = null;
    this.noiseBuf = null;
  }
}
