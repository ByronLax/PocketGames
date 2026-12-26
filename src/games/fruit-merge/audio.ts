import {
  clashWoodenClick,
  clashWhoosh,
  clashMortarBlast,
  clashWoodblock,
} from '../../sdk/clashSfx';

export class FruitMergeAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private sfxEcho: DelayNode | null = null;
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
      this.sfxEcho = this.ctx.createDelay(0.4);
      this.sfxEcho.delayTime.value = 0.16;
      const fb = this.ctx.createGain();
      fb.gain.value = 0.22;
      const wet = this.ctx.createGain();
      wet.gain.value = 0.18;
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
    this.bgmGain.gain.setTargetAtTime(this.bgmVolume * 0.36, now, 0.06);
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
    // 112 BPM Sunlit Orchard Bossa-Nova Ukulele & Steel-Pan Groove (Gmaj7 -> E7 -> Am9 -> D13)
    const palettes: Record<string, { chords: number[][]; cutoff: number; arp: number[] }> = {
      'sunny-picnic': {
        chords: [
          [196.0, 246.94, 293.66, 369.99], // Gmaj7
          [164.81, 207.65, 246.94, 329.63], // E7
          [220.0, 261.63, 329.63, 392.0],  // Am9
          [146.83, 220.0, 261.63, 369.99], // D13
        ],
        cutoff: 1320,
        arp: [587.33, 739.99, 783.99, 659.25],
      },
      'berry-cream': {
        chords: [
          [174.61, 220.0, 261.63, 329.63], // Fmaj7
          [146.83, 185.0, 220.0, 293.66],  // D7
          [196.0, 233.08, 293.66, 349.23], // Gm7
          [130.81, 196.0, 233.08, 329.63], // C13
        ],
        cutoff: 1380,
        arp: [523.25, 659.25, 698.46, 587.33],
      },
      'midnight-neon': {
        chords: [
          [146.83, 185.0, 220.0, 277.18],  // Dmaj7
          [123.47, 155.56, 185.0, 246.94], // B7
          [164.81, 196.0, 246.94, 293.66], // Em7
          [220.0, 277.18, 329.63, 392.0],  // A13
        ],
        cutoff: 1180,
        arp: [440.0, 554.37, 587.33, 493.88],
      },
    };
    const playStep = () => {
      if (this.disposed || this.muted || this.bgmVolume <= 0.001) return;
      const ctx = this.ctx;
      if (!ctx || ctx.state !== 'running' || !this.bgmGain) return;
      const pal = palettes[this.themeId] ?? palettes['sunny-picnic'];
      const bar = Math.floor(this.bgmStep / 8) % pal.chords.length;
      const beat = this.bgmStep % 8;
      const chord = pal.chords[bar];
      const mel = pal.arp[this.bgmStep % pal.arp.length];
      this.bgmStep += 1;
      const now = ctx.currentTime;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(pal.cutoff * 2.1, now);
      filter.Q.value = 0.7;
      filter.connect(this.bgmGain);

      if (beat === 0) {
        chord.forEach((freq, i) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = i === 0 ? 'sine' : 'triangle';
          osc.frequency.setValueAtTime(freq, now);
          const start = now + i * 0.025;
          gain.gain.setValueAtTime(0.0001, start);
          gain.gain.linearRampToValueAtTime(i === 0 ? 0.16 : 0.085, start + 0.12);
          gain.gain.exponentialRampToValueAtTime(0.0008, start + 2.0);
          osc.connect(gain);
          gain.connect(filter);
          osc.start(start);
          osc.stop(start + 2.1);
        });
      }

      // Bouncy island marimba bass on beats 0, 3, 4, 6
      if (beat === 0 || beat === 3 || beat === 4 || beat === 6) {
        const bass = ctx.createOscillator();
        const bg = ctx.createGain();
        bass.type = 'triangle';
        bass.frequency.setValueAtTime(chord[beat === 3 || beat === 6 ? 1 : 0] * 0.5, now);
        bg.gain.setValueAtTime(0.0001, now);
        bg.gain.linearRampToValueAtTime(0.15, now + 0.012);
        bg.gain.exponentialRampToValueAtTime(0.0008, now + 0.24);
        bass.connect(bg);
        bg.connect(filter);
        bass.start(now);
        bass.stop(now + 0.26);
      }

      // Cheerful tropical marimba melody pluck
      if (beat % 2 === 0 || beat === 5) {
        const bell = ctx.createOscillator();
        const bellGain = ctx.createGain();
        bell.type = 'triangle';
        bell.frequency.setValueAtTime(mel * (beat === 5 ? 1.25 : 1), now);
        bellGain.gain.setValueAtTime(0.0001, now);
        bellGain.gain.linearRampToValueAtTime(0.12, now + 0.01);
        bellGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.3);
        bell.connect(bellGain);
        bellGain.connect(filter);
        bell.start(now);
        bell.stop(now + 0.32);
      }
    };

    playStep();
    this.bgmTimer = window.setInterval(playStep, 285);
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
      clashWoodenClick(ctx, dest, now);
    });
  }

  drop(): void {
    this.withSfx((ctx, dest, now) => {
      clashWhoosh(ctx, dest, now, null, false, 0.14);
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

      // High sparkle chord for bigger merges or combos
      if (tier >= 2 || combo >= 2) {
        [1.5, 2].forEach((mult, idx) => {
          const bell = ctx.createOscillator();
          const bellGain = ctx.createGain();
          bell.type = idx === 0 ? 'triangle' : 'sine';
          const t = now + 0.035 + idx * 0.04;
          bell.frequency.setValueAtTime(base * mult, t);
          bellGain.gain.setValueAtTime(idx === 0 ? 0.2 : 0.12, t);
          bellGain.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
          bell.connect(bellGain);
          bellGain.connect(dest);
          bell.start(t);
          bell.stop(t + 0.36);
        });
      }
      if (tier >= 4 || combo >= 2) {
        clashMortarBlast(ctx, dest, now, null, Math.min(1.25, 0.55 + tier * 0.08 + combo * 0.12));
      } else {
        clashWoodblock(ctx, dest, now, base * 1.1, 0.15);
      }
      if (tier >= 6) {
        const sub = ctx.createOscillator();
        const sg = ctx.createGain();
        sub.type = 'sine';
        sub.frequency.setValueAtTime(150, now);
        sub.frequency.exponentialRampToValueAtTime(46, now + 0.18);
        sg.gain.setValueAtTime(0.32, now);
        sg.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
        sub.connect(sg);
        sg.connect(dest);
        sub.start(now);
        sub.stop(now + 0.22);
      }
    });
  }

  shake(): void {
    this.withSfx((ctx, dest, now) => {
      clashWhoosh(ctx, dest, now, null, true, 0.22);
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
      clashMortarBlast(ctx, dest, now, null, 0.72);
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
