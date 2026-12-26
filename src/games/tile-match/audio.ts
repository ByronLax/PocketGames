/**
 * Reusable warm lo-fi ambient BGM + crisp SFX synthesizer for Tile Match.
 * Features independent Music & SFX sliders, pause/resume for ads/background,
 * and full Web Audio node disposal on unmount.
 */
import {
  clashMortarBlast,
  clashVictoryFanfare,
  clashWhoosh,
  clashWoodenClick,
} from '../../sdk/clashSfx';

export class TileMatchAudio {
  private ctx: AudioContext | null = null;
  private sfxGain: GainNode | null = null;
  private sfxEcho: DelayNode | null = null;
  private bgmGain: GainNode | null = null;
  private bgmFilter: BiquadFilterNode | null = null;
  private activeNodes = new Set<AudioNode>();
  private bgmTimerId: number | null = null;
  private bgmStep = 0;
  private bgmPaused = false;
  private themeId = 'zen-garden';
  private disposed = false;

  setTheme(themeId: string): void {
    this.themeId = themeId;
    if (this.bgmFilter && this.ctx) {
      const cut =
        themeId === 'midnight-zen' ? 640 : themeId === 'sky-meadow' ? 1280 : themeId === 'sweet-bakery' ? 1120 : 960;
      this.bgmFilter.frequency.setTargetAtTime(cut, this.ctx.currentTime, 0.2);
    }
  }

  private readonly isGlobalMuted: () => boolean;
  private readonly getSfxVolume: () => number;
  private readonly getBgmVolume: () => number;

  // 84 BPM Zen Japanese Pentatonic Koto, Shakuhachi Flute & Bamboo Chimes (D Major Pentatonic)
  private static readonly CHORDS: readonly (readonly number[])[] = [
    [146.83, 220.0, 293.66, 369.99], // D5/add9
    [123.47, 185.0, 246.94, 329.63], // Bm11
    [196.0, 246.94, 293.66, 369.99], // Gmaj7
    [220.0, 293.66, 329.63, 440.0],  // Asus4
  ];
  private static readonly MELODY: readonly (number | null)[] = [
    587.33, null, 739.99, 659.25, null, 587.33, 493.88, null,
    440.0, null, 493.88, null, 587.33, null, null, null,
    739.99, null, 880.0, 739.99, 659.25, null, 587.33, null,
    493.88, null, 440.0, null, 587.33, null, null, null,
  ];

  constructor(
    isGlobalMuted: () => boolean,
    getSfxVolume: () => number,
    getBgmVolume: () => number
  ) {
    this.isGlobalMuted = isGlobalMuted;
    this.getSfxVolume = getSfxVolume;
    this.getBgmVolume = getBgmVolume;
  }

  unlock(): void {
    if (this.disposed) return;
    const ctx = this.getContext();
    if (ctx && ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    this.syncVolumes();
    this.ensureBgmLoop();
  }

  syncVolumes(): void {
    if (this.disposed || !this.ctx) return;
    const now = this.ctx.currentTime;
    const muted = this.isGlobalMuted();
    const sfxVol = muted ? 0 : Math.max(0, Math.min(1, this.getSfxVolume()));
    const bgmVol = muted ? 0 : Math.max(0, Math.min(1, this.getBgmVolume()));
    if (this.sfxGain) this.sfxGain.gain.setTargetAtTime(sfxVol * 0.85, now, 0.02);
    if (this.bgmGain) this.bgmGain.gain.setTargetAtTime(bgmVol * 0.36, now, 0.05);
    if (bgmVol > 0 && !muted && !this.bgmPaused) this.ensureBgmLoop();
  }

  private getContext(): AudioContext | null {
    if (this.disposed || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.isGlobalMuted() ? 0 : this.getSfxVolume() * 0.88;
      this.sfxGain.connect(this.ctx.destination);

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
      wet.connect(this.ctx.destination);

      this.bgmFilter = this.ctx.createBiquadFilter();
      this.bgmFilter.type = 'lowpass';
      this.bgmFilter.frequency.value = 1650;
      this.bgmFilter.Q.value = 0.65;

      this.bgmGain = this.ctx.createGain();
      this.bgmGain.gain.value = this.isGlobalMuted() ? 0 : this.getBgmVolume() * 0.42;
      this.bgmFilter.connect(this.bgmGain);
      this.bgmGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private ensureBgmLoop(): void {
    if (this.disposed || this.bgmTimerId !== null) return;
    this.bgmTimerId = window.setInterval(() => {
      if (
        this.disposed ||
        this.bgmPaused ||
        this.isGlobalMuted() ||
        this.getBgmVolume() <= 0.005
      ) {
        return;
      }
      const ctx = this.ctx;
      if (!ctx || ctx.state !== 'running' || !this.bgmFilter) return;

      const idx = this.bgmStep % TileMatchAudio.MELODY.length;
      this.bgmStep++;

      const chord = TileMatchAudio.CHORDS[Math.floor(idx / 8) % TileMatchAudio.CHORDS.length];
      const pitchShift =
        this.themeId === 'bakery-pastel' ? 1.122 : this.themeId === 'sky-meadow' ? 1.059 : this.themeId === 'midnight-zen' ? 0.891 : 1.0;

      if (idx % 8 === 0) {
        chord.forEach((f, i) => {
          this.playBgmTone(ctx, f * pitchShift, 2.4, i * 0.03, i === 0 ? 0.14 : 0.08, 0.18);
        });
      }
      if (idx % 4 === 0 || idx % 4 === 2) {
        this.playBgmTone(ctx, chord[idx % 4 === 0 ? 0 : 1] * 0.5 * pitchShift, 0.28, 0, 0.12, 0.015);
      }
      const mel = TileMatchAudio.MELODY[idx];
      if (mel !== null) {
        // Plucked Japanese koto transient + airy shakuhachi harmonic tail
        this.playBgmTone(ctx, mel * pitchShift, 0.72, 0, 0.145, 0.006);
        this.playBgmTone(ctx, mel * pitchShift * 2, 0.24, 0, 0.055, 0.003);
      }
    }, 356);
  }

  private playBgmTone(
    ctx: AudioContext,
    freq: number,
    dur: number,
    delay: number,
    vol: number,
    attack: number
  ): void {
    if (!this.bgmFilter || this.disposed) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    this.activeNodes.add(osc);
    this.activeNodes.add(gain);
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(this.bgmFilter);
    osc.onended = () => {
      this.activeNodes.delete(osc);
      this.activeNodes.delete(gain);
      try {
        osc.disconnect();
        gain.disconnect();
      } catch {
        // ignore
      }
    };
    try {
      osc.start(now);
      osc.stop(now + dur + 0.03);
    } catch {
      this.activeNodes.delete(osc);
      this.activeNodes.delete(gain);
    }
  }

  private playTone(
    freq: number,
    endFreq: number,
    duration: number,
    delay = 0,
    type: OscillatorType = 'sine',
    volume = 0.22
  ): void {
    if (this.disposed || this.isGlobalMuted() || this.getSfxVolume() <= 0.005) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const schedule = () => {
      if (this.disposed || !this.ctx || !this.sfxGain) return;
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      this.activeNodes.add(osc);
      this.activeNodes.add(gain);
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(20, freq), now);
      if (endFreq !== freq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(volume, now + Math.min(0.014, duration * 0.25));
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.onended = () => {
        this.activeNodes.delete(osc);
        this.activeNodes.delete(gain);
        try {
          osc.disconnect();
          gain.disconnect();
        } catch {
          // ignore
        }
      };
      try {
        osc.start(now);
        osc.stop(now + duration + 0.02);
      } catch {
        this.activeNodes.delete(osc);
        this.activeNodes.delete(gain);
      }
    };
    if (ctx.state === 'suspended') {
      void ctx.resume().then(schedule).catch(() => {});
    } else {
      schedule();
    }
  }

  playTilePick(): void {
    // Crisp mahjong/ceramic tile clack
    this.playTone(420, 680, 0.065, 0, 'triangle', 0.24);
    this.playTone(980, 1180, 0.035, 0.01, 'sine', 0.1);
  }

  playMatch(combo = 1): void {
    const ctx = this.getContext();
    if (ctx && this.sfxGain && !this.disposed && !this.isGlobalMuted() && this.getSfxVolume() > 0.005) {
      clashMortarBlast(ctx, this.sfxGain, ctx.currentTime, null, 0.65 + Math.min(combo, 4) * 0.08);
    }
    const root = 523.25 * Math.pow(1.06, Math.min(combo - 1, 6));
    this.playTone(root, root * 1.02, 0.18, 0, 'triangle', 0.24);
    this.playTone(root * 1.25, root * 1.26, 0.2, 0.048, 'triangle', 0.22);
    this.playTone(root * 1.5, root * 1.52, 0.26, 0.096, 'sine', 0.24);
  }

  playWin(): void {
    const ctx = this.getContext();
    if (ctx && this.sfxGain && !this.disposed && !this.isGlobalMuted() && this.getSfxVolume() > 0.005) {
      clashVictoryFanfare(ctx, this.sfxGain, ctx.currentTime, null);
    }
  }

  playShuffle(): void {
    const ctx = this.getContext();
    if (ctx && this.sfxGain && !this.disposed && !this.isGlobalMuted() && this.getSfxVolume() > 0.005) {
      clashWhoosh(ctx, this.sfxGain, ctx.currentTime, null, true, 0.16);
    }
  }

  playUndo(): void {
    const ctx = this.getContext();
    if (ctx && this.sfxGain && !this.disposed && !this.isGlobalMuted() && this.getSfxVolume() > 0.005) {
      clashWhoosh(ctx, this.sfxGain, ctx.currentTime, null, false, 0.14);
    }
  }

  playFail(): void {
    this.playTone(300, 210, 0.18, 0, 'triangle', 0.22);
    this.playTone(210, 145, 0.28, 0.16, 'sine', 0.22);
  }

  playTap(): void {
    const ctx = this.getContext();
    if (ctx && this.sfxGain && !this.disposed && !this.isGlobalMuted() && this.getSfxVolume() > 0.005) {
      clashWoodenClick(ctx, this.sfxGain, ctx.currentTime);
    }
  }

  suspend(): void {
    this.bgmPaused = true;
    if (this.ctx && this.ctx.state === 'running') {
      void this.ctx.suspend().catch(() => {});
    }
  }

  resume(): void {
    this.bgmPaused = false;
    if (this.ctx && this.ctx.state === 'suspended' && !this.isGlobalMuted()) {
      void this.ctx.resume().catch(() => {});
    }
    this.syncVolumes();
  }

  dispose(): void {
    this.disposed = true;
    if (this.bgmTimerId !== null) {
      window.clearInterval(this.bgmTimerId);
      this.bgmTimerId = null;
    }
    for (const node of this.activeNodes) {
      try {
        if ('stop' in node && typeof (node as OscillatorNode).stop === 'function') {
          (node as OscillatorNode).stop();
        }
        node.disconnect();
      } catch {
        // ignore
      }
    }
    this.activeNodes.clear();
    for (const b of [this.sfxGain, this.bgmFilter, this.bgmGain]) {
      try {
        b?.disconnect();
      } catch {
        // ignore
      }
    }
    this.sfxGain = null;
    this.bgmFilter = null;
    this.bgmGain = null;
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
