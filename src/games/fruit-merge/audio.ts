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
  private lastBounceMs = 0;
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

  drop(tier = 1): void {
    this.withSfx((ctx, dest, now) => {
      // Soft falling breeze whoosh + cute pitch-scaled plump release pop!
      const pitchScale = Math.max(0.68, 1.18 - tier * 0.08);
      clashWhoosh(ctx, dest, now, null, false, 0.13);

      // Gentle descending falling whistle (gives weight to the drop!)
      const fall = ctx.createOscillator();
      const fallGain = ctx.createGain();
      fall.type = 'sine';
      fall.frequency.setValueAtTime(520 * pitchScale, now);
      fall.frequency.exponentialRampToValueAtTime(215 * pitchScale, now + 0.14);
      fallGain.gain.setValueAtTime(0.0001, now);
      fallGain.gain.linearRampToValueAtTime(0.14, now + 0.018);
      fallGain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      fall.connect(fallGain);
      fallGain.connect(dest);
      fall.start(now);
      fall.stop(now + 0.16);

      // Tiny bubble-release pluck right at launch
      const pluck = ctx.createOscillator();
      const pg = ctx.createGain();
      pluck.type = 'triangle';
      pluck.frequency.setValueAtTime(340 * pitchScale, now);
      pluck.frequency.exponentialRampToValueAtTime(610 * pitchScale, now + 0.042);
      pg.gain.setValueAtTime(0.16, now);
      pg.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
      pluck.connect(pg);
      pg.connect(dest);
      pluck.start(now);
      pluck.stop(now + 0.065);
    });
  }

  bounce(intensity = 0.5, tier = 2, surface: 'floor' | 'fruit' | 'wall' = 'fruit'): void {
    const perfNow = performance.now();
    if (perfNow - this.lastBounceMs < 36) return;
    this.lastBounceMs = perfNow;

    const clamped = Math.min(1, Math.max(0.12, intensity));
    const sizePitch = Math.max(0.56, 1.28 - tier * 0.075);

    this.withSfx((ctx, dest, now) => {
      if (surface === 'wall') {
        // Delicate crystal glass-jar clink + soft fruit brush
        const glass = ctx.createOscillator();
        const gg = ctx.createGain();
        glass.type = 'sine';
        glass.frequency.setValueAtTime(1480 * (0.9 + sizePitch * 0.18), now);
        glass.frequency.exponentialRampToValueAtTime(1920 * (0.9 + sizePitch * 0.15), now + 0.045);
        gg.gain.setValueAtTime(clamped * 0.085, now);
        gg.gain.exponentialRampToValueAtTime(0.0008, now + 0.075);
        glass.connect(gg);
        gg.connect(dest);
        glass.start(now);
        glass.stop(now + 0.085);
      }

      // Juicy plump rubbery fruit bonk (pitch dips on squash, bounces up on rebound!)
      const baseF = (surface === 'floor' ? 148 : 205) * sizePitch;
      const body = ctx.createOscillator();
      const bg = ctx.createGain();
      body.type = surface === 'fruit' ? 'sine' : 'triangle';
      body.frequency.setValueAtTime(baseF * 1.12, now);
      body.frequency.exponentialRampToValueAtTime(baseF * 0.68, now + 0.032);
      body.frequency.exponentialRampToValueAtTime(baseF * 1.04, now + 0.078);
      bg.gain.setValueAtTime(0.0001, now);
      bg.gain.linearRampToValueAtTime(clamped * (surface === 'fruit' ? 0.24 : 0.21), now + 0.008);
      bg.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
      body.connect(bg);
      bg.connect(dest);
      body.start(now);
      body.stop(now + 0.105);

      // Soft watery squish-pop harmonic for juicy tactile fruit contact!
      if (surface === 'fruit' && clamped > 0.22) {
        const pop = ctx.createOscillator();
        const pg = ctx.createGain();
        pop.type = 'sine';
        pop.frequency.setValueAtTime(baseF * 2.1, now + 0.006);
        pop.frequency.exponentialRampToValueAtTime(baseF * 3.1, now + 0.048);
        pg.gain.setValueAtTime(clamped * 0.11, now + 0.006);
        pg.gain.exponentialRampToValueAtTime(0.0008, now + 0.056);
        pop.connect(pg);
        pg.connect(dest);
        pop.start(now + 0.006);
        pop.stop(now + 0.062);
      }
    });
  }

  mergeZip(tier: number): void {
    this.withSfx((ctx, dest, now) => {
      // Quick magnetic pull-in suction zip right before the juicy pop!
      const startF = 240 + Math.min(tier, 9) * 34;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(startF, now);
      osc.frequency.exponentialRampToValueAtTime(startF * 2.15, now + 0.095);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.16, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.105);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.115);
    });
  }

  merge(tier: number, combo: number): void {
    this.withSfx((ctx, dest, now) => {
      // Juicy wet-pop + sparkling ascending marimba/kalimba chord!
      const scale = [329.63, 369.99, 440.0, 493.88, 554.37, 659.25, 739.99, 880.0, 987.77, 1108.73, 1318.51];
      const base = scale[Math.min(scale.length - 1, tier)] * (1 + Math.min(combo - 1, 5) * 0.055);

      // 1. Elastic juicy fruit-pop transient
      const pop = ctx.createOscillator();
      const popGain = ctx.createGain();
      pop.type = 'sine';
      pop.frequency.setValueAtTime(base * 0.52, now);
      pop.frequency.exponentialRampToValueAtTime(base * 1.28, now + 0.055);
      pop.frequency.exponentialRampToValueAtTime(base, now + 0.16);
      popGain.gain.setValueAtTime(0.36, now);
      popGain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      pop.connect(popGain);
      popGain.connect(dest);
      pop.start(now);
      pop.stop(now + 0.26);

      // 2. Crisp sparkling harmonic arpeggio (bright joyful kid celebration!)
      const intervals = tier >= 4 || combo >= 2 ? [1.25, 1.5, 2.0] : [1.5, 2.0];
      intervals.forEach((mult, idx) => {
        const bell = ctx.createOscillator();
        const bellGain = ctx.createGain();
        bell.type = idx === 0 ? 'triangle' : 'sine';
        const t = now + 0.028 + idx * 0.036;
        bell.frequency.setValueAtTime(base * mult, t);
        bellGain.gain.setValueAtTime(idx === 0 ? 0.22 : 0.14, t);
        bellGain.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
        bell.connect(bellGain);
        bellGain.connect(dest);
        bell.start(t);
        bell.stop(t + 0.36);
      });

      if (tier >= 4 || combo >= 2) {
        clashMortarBlast(ctx, dest, now, null, Math.min(1.15, 0.45 + tier * 0.075 + combo * 0.1));
      } else {
        clashWoodblock(ctx, dest, now, base * 1.12, 0.18);
      }
      if (tier >= 5) {
        const sub = ctx.createOscillator();
        const sg = ctx.createGain();
        sub.type = 'sine';
        sub.frequency.setValueAtTime(160, now);
        sub.frequency.exponentialRampToValueAtTime(48, now + 0.18);
        sg.gain.setValueAtTime(0.30, now);
        sg.gain.exponentialRampToValueAtTime(0.001, now + 0.21);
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
