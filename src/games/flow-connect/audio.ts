export class FlowConnectAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private sfxEcho: DelayNode | null = null;
  private bgmGain: GainNode | null = null;
  private muted = false;
  private sfxVolume = 0.85;
  private bgmVolume = 0.4;
  private themeId = 'neon-arcade';
  private bgmTimer: number | null = null;
  private bgmStep = 0;
  private disposed = false;

  constructor(muted: boolean, sfxVolume: number, bgmVolume: number) {
    this.muted = muted;
    this.sfxVolume = Math.max(0, Math.min(1, sfxVolume));
    this.bgmVolume = Math.max(0, Math.min(1, bgmVolume));
  }

  private ensureContext(): AudioContext | null {
    if (this.disposed) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this.masterGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.bgmGain = this.ctx.createGain();

      this.sfxGain.connect(this.masterGain);
      this.sfxEcho = this.ctx.createDelay(0.4);
      this.sfxEcho.delayTime.value = 0.17;
      const fb = this.ctx.createGain();
      fb.gain.value = 0.24;
      const wet = this.ctx.createGain();
      wet.gain.value = 0.2;
      this.sfxGain.connect(this.sfxEcho);
      this.sfxEcho.connect(fb);
      fb.connect(this.sfxEcho);
      this.sfxEcho.connect(wet);
      wet.connect(this.masterGain);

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
    this.bgmGain.gain.setTargetAtTime(this.bgmVolume * 0.34, now, 0.06);
  }

  unlock(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') void ctx.resume();
    this.startBgm();
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    this.applyGains();
  }

  setSfxVolume(vol: number): void {
    this.sfxVolume = Math.max(0, Math.min(1, vol));
    this.applyGains();
  }

  setTheme(themeId: string): void {
    this.themeId = themeId;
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
    const palettes: Record<string, { chords: number[][]; cutoff: number; arp: number[] }> = {
      'neon-arcade': {
        chords: [
          [146.83, 220.0, 277.18, 369.99],
          [123.47, 185.0, 246.94, 293.66],
          [196.0, 246.94, 293.66, 369.99],
          [220.0, 277.18, 329.63, 369.99],
        ],
        cutoff: 640,
        arp: [440.0, 554.37, 587.33, 493.88],
      },
      'pastel-candy': {
        chords: [
          [130.81, 196.0, 246.94, 329.63],
          [110.0, 164.81, 196.0, 261.63],
          [174.61, 220.0, 261.63, 329.63],
          [196.0, 246.94, 293.66, 329.63],
        ],
        cutoff: 920,
        arp: [523.25, 659.25, 783.99, 659.25],
      },
      'mint-meadow': {
        chords: [
          [196.0, 246.94, 293.66, 369.99],
          [164.81, 196.0, 246.94, 293.66],
          [130.81, 196.0, 246.94, 329.63],
          [146.83, 220.0, 246.94, 293.66],
        ],
        cutoff: 780,
        arp: [392.0, 493.88, 587.33, 440.0],
      },
    };
    const playPulse = () => {
      if (this.disposed || this.muted || this.bgmVolume <= 0.001) return;
      const ctx = this.ctx;
      if (!ctx || ctx.state !== 'running' || !this.bgmGain) return;
      const pal = palettes[this.themeId] ?? palettes['neon-arcade'];
      const bar = Math.floor(this.bgmStep / 8) % pal.chords.length;
      const beat = this.bgmStep % 8;
      const chord = pal.chords[bar];
      const arpNote = pal.arp[this.bgmStep % pal.arp.length];
      this.bgmStep += 1;
      const now = ctx.currentTime;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(pal.cutoff * 1.9, now);
      filter.connect(this.bgmGain);

      // Warm glowing chord pad on each bar downbeat
      if (beat === 0) {
        chord.forEach((freq, i) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = i === 0 ? 'sine' : 'triangle';
          osc.frequency.setValueAtTime(freq, now);
          const start = now + i * 0.025;
          gain.gain.setValueAtTime(0.0001, start);
          gain.gain.linearRampToValueAtTime(i === 0 ? 0.16 : 0.085, start + 0.12);
          gain.gain.exponentialRampToValueAtTime(0.0008, start + 2.1);
          osc.connect(gain);
          gain.connect(filter);
          osc.start(start);
          osc.stop(start + 2.2);
        });
      }

      // Driving soft synthwave pulse bass every 2 steps
      if (beat % 2 === 0) {
        const bass = ctx.createOscillator();
        const bg = ctx.createGain();
        bass.type = 'triangle';
        bass.frequency.setValueAtTime(chord[0] * (beat % 4 === 0 ? 0.5 : 1), now);
        bg.gain.setValueAtTime(0.0001, now);
        bg.gain.linearRampToValueAtTime(0.14, now + 0.015);
        bg.gain.exponentialRampToValueAtTime(0.0008, now + 0.24);
        bass.connect(bg);
        bg.connect(filter);
        bass.start(now);
        bass.stop(now + 0.26);
      }

      // Sparkling neon arpeggio step
      if (beat % 2 === 1 || beat === 0) {
        const bell = ctx.createOscillator();
        const bellGain = ctx.createGain();
        bell.type = 'sine';
        bell.frequency.setValueAtTime(arpNote * (beat === 7 ? 1.5 : 1), now);
        bellGain.gain.setValueAtTime(0.0001, now);
        bellGain.gain.linearRampToValueAtTime(0.11, now + 0.014);
        bellGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.34);
        bell.connect(bellGain);
        bellGain.connect(filter);
        bell.start(now);
        bell.stop(now + 0.36);
      }
    };
    playPulse();
    this.bgmTimer = window.setInterval(playPulse, 290);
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
      osc.frequency.setValueAtTime(580, now);
      osc.frequency.exponentialRampToValueAtTime(410, now + 0.05);
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.07);
    });
  }

  step(pathLen: number): void {
    this.withSfx((ctx, dest, now) => {
      const pentatonic = [329.63, 369.99, 440.0, 493.88, 554.37, 659.25, 739.99, 880.0];
      const freq = pentatonic[Math.min(pentatonic.length - 1, Math.max(0, pathLen - 1))];
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.08);
    });
  }

  connect(): void {
    this.withSfx((ctx, dest, now) => {
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = i === 3 ? 'sine' : 'triangle';
        const t = now + i * 0.042;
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
      [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = i % 2 === 0 ? 'triangle' : 'sine';
        const t = now + i * 0.07;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.26, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(t);
        osc.stop(t + 0.48);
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
