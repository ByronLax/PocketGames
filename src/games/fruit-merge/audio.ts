export class FruitMergeAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private bgmGain: GainNode | null = null;
  private muted = false;
  private sfxVolume = 0.85;
  private bgmVolume = 0.4;
  private themeId = 'sunny-picnic';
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
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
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
    if (this.ctx && this.ctx.state === 'running') {
      void this.ctx.suspend();
    }
  }

  resume(): void {
    if (this.ctx && this.ctx.state === 'suspended' && !this.disposed) {
      void this.ctx.resume();
    }
  }

  private startBgm(): void {
    if (this.bgmTimer !== null || this.disposed) return;
    // Theme-matched warm soundtracks for Fruit Merge
    const palettes: Record<string, { chords: number[][]; cutoff: number; arp: number[] }> = {
      'sunny-picnic': {
        chords: [
          [174.61, 220.0, 261.63, 329.63],
          [146.83, 220.0, 261.63, 349.23],
          [233.08, 293.66, 349.23, 440.0],
          [130.81, 196.0, 220.0, 261.63],
        ],
        cutoff: 720,
        arp: [440.0, 523.25, 587.33, 523.25],
      },
      'berry-cream': {
        chords: [
          [196.0, 246.94, 293.66, 369.99],
          [164.81, 196.0, 246.94, 293.66],
          [130.81, 196.0, 246.94, 329.63],
          [146.83, 220.0, 246.94, 293.66],
        ],
        cutoff: 940,
        arp: [587.33, 739.99, 659.25, 587.33],
      },
      'midnight-neon': {
        chords: [
          [110.0, 164.81, 196.0, 246.94],
          [174.61, 220.0, 261.63, 329.63],
          [130.81, 196.0, 246.94, 329.63],
          [196.0, 246.94, 293.66, 329.63],
        ],
        cutoff: 600,
        arp: [329.63, 392.0, 493.88, 392.0],
      },
    };
    const playChord = () => {
      if (this.disposed || this.muted || this.bgmVolume <= 0.001) return;
      const ctx = this.ctx;
      if (!ctx || ctx.state !== 'running' || !this.bgmGain) return;
      const pal = palettes[this.themeId] ?? palettes['sunny-picnic'];
      const chord = pal.chords[this.bgmStep % pal.chords.length];
      const sparkle = pal.arp[this.bgmStep % pal.arp.length];
      this.bgmStep += 1;
      const now = ctx.currentTime;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(pal.cutoff, now);
      filter.Q.value = 0.7;
      filter.connect(this.bgmGain);

      chord.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = i === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        const start = now + i * 0.055;
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.linearRampToValueAtTime(i === 0 ? 0.24 : 0.14, start + 0.35);
        gain.gain.exponentialRampToValueAtTime(0.0008, start + 3.1);
        osc.connect(gain);
        gain.connect(filter);
        osc.start(start);
        osc.stop(start + 3.2);
      });

      const bell = ctx.createOscillator();
      const bellGain = ctx.createGain();
      bell.type = 'sine';
      bell.frequency.setValueAtTime(sparkle, now + 1.45);
      bellGain.gain.setValueAtTime(0.0001, now + 1.45);
      bellGain.gain.linearRampToValueAtTime(0.085, now + 1.52);
      bellGain.gain.exponentialRampToValueAtTime(0.0008, now + 2.8);
      bell.connect(bellGain);
      bellGain.connect(filter);
      bell.start(now + 1.45);
      bell.stop(now + 2.9);
    };

    playChord();
    this.bgmTimer = window.setInterval(playChord, 3000);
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
      osc.frequency.setValueAtTime(620, now);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.05);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.07);
    });
  }

  drop(): void {
    this.withSfx((ctx, dest, now) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.exponentialRampToValueAtTime(240, now + 0.085);
      gain.gain.setValueAtTime(0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.11);
    });
  }

  bounce(intensity = 0.5): void {
    const vol = Math.min(0.16, Math.max(0.03, intensity * 0.12));
    this.withSfx((ctx, dest, now) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(165, now);
      osc.frequency.exponentialRampToValueAtTime(95, now + 0.055);
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.075);
    });
  }

  merge(tier: number, combo: number): void {
    this.withSfx((ctx, dest, now) => {
      // Juicy ascending pop + harmonic sparkle
      const scale = [293.66, 329.63, 392.0, 440.0, 493.88, 587.33, 659.25, 783.99, 880.0, 987.77, 1174.66];
      const base = scale[Math.min(scale.length - 1, tier)] * (1 + Math.min(combo - 1, 4) * 0.04);

      const pop = ctx.createOscillator();
      const popGain = ctx.createGain();
      pop.type = 'sine';
      pop.frequency.setValueAtTime(base * 0.65, now);
      pop.frequency.exponentialRampToValueAtTime(base * 1.15, now + 0.075);
      pop.frequency.exponentialRampToValueAtTime(base, now + 0.16);
      popGain.gain.setValueAtTime(0.32, now);
      popGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      pop.connect(popGain);
      popGain.connect(dest);
      pop.start(now);
      pop.stop(now + 0.24);

      // High sparkle bell for bigger merges or combos
      if (tier >= 3 || combo >= 2) {
        const bell = ctx.createOscillator();
        const bellGain = ctx.createGain();
        bell.type = 'triangle';
        bell.frequency.setValueAtTime(base * 1.5, now + 0.04);
        bellGain.gain.setValueAtTime(0.18, now + 0.04);
        bellGain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
        bell.connect(bellGain);
        bellGain.connect(dest);
        bell.start(now + 0.04);
        bell.stop(now + 0.36);
      }
    });
  }

  shake(): void {
    this.withSfx((ctx, dest, now) => {
      [0, 0.06, 0.12].forEach((offset, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(190 + idx * 45, now + offset);
        osc.frequency.exponentialRampToValueAtTime(120, now + offset + 0.06);
        gain.gain.setValueAtTime(0.18, now + offset);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.07);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(now + offset);
        osc.stop(now + offset + 0.08);
      });
    });
  }

  popSmall(): void {
    this.withSfx((ctx, dest, now) => {
      [523.25, 659.25, 783.99].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        const t = now + i * 0.05;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.22, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(t);
        osc.stop(t + 0.16);
      });
    });
  }

  gameOver(): void {
    this.withSfx((ctx, dest, now) => {
      [392.0, 349.23, 293.66].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        const t = now + i * 0.13;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.22, t);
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
