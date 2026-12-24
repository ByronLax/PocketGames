import type { BbBlockStyleId } from './themes';

/**
 * Dedicated Web Audio synthesizer for Block Blast.
 * Synthesizes style-specific tactile pop, place, snap-back, clear chimes,
 * combo fanfares, revive sparkle, game-over SFX, AND a cozy upbeat arcade
 * background music groove with independent Music (BGM) and SFX volume buses.
 */
export class BlockBlastAudio {
  private ctx: AudioContext | null = null;
  private sfxGain: GainNode | null = null;
  private bgmGain: GainNode | null = null;
  private bgmFilter: BiquadFilterNode | null = null;
  private activeNodes = new Set<AudioNode>();
  private bgmTimerId: number | null = null;
  private bgmStep = 0;
  private themePitch = 1;
  private bgmPaused = false;

  setTheme(themeId: string): void {
    const id = themeId.toLowerCase();
    if (id.includes('candy') || id.includes('pastel') || id.includes('cotton') || id.includes('sunny') || id.includes('sakura')) {
      this.themePitch = 1.122;
      this.bgmFilter?.frequency.setTargetAtTime(1380, this.ctx?.currentTime ?? 0, 0.2);
    } else if (id.includes('midnight') || id.includes('neon') || id.includes('cyber') || id.includes('space')) {
      this.themePitch = 0.891;
      this.bgmFilter?.frequency.setTargetAtTime(860, this.ctx?.currentTime ?? 0, 0.2);
    } else if (id.includes('ocean') || id.includes('mint') || id.includes('forest')) {
      this.themePitch = 1.059;
      this.bgmFilter?.frequency.setTargetAtTime(1180, this.ctx?.currentTime ?? 0, 0.2);
    } else {
      this.themePitch = 1.0;
      this.bgmFilter?.frequency.setTargetAtTime(1150, this.ctx?.currentTime ?? 0, 0.2);
    }
  }
  private disposed = false;

  private readonly isGlobalMuted: () => boolean;
  private readonly getSfxVolume: () => number;
  private readonly getBgmVolume: () => number;

  // Warm aesthetic chillhop Rhodes progression: Cmaj9 -> Am9 -> Fmaj7 -> G6
  private static readonly BGM_CHORDS: readonly (readonly number[])[] = [
    [130.81, 196.0, 246.94, 293.66], // Cmaj9
    [110.0, 164.81, 220.0, 246.94],  // Am9
    [174.61, 220.0, 261.63, 329.63], // Fmaj7
    [196.0, 246.94, 293.66, 329.63], // G6
  ];
  private static readonly BGM_MELODY: readonly (number | null)[] = [
    523.25, null, 587.33, null, 659.25, null, 587.33, null,
    440.0, null, 523.25, null, 493.88, null, null, null,
    523.25, null, 659.25, null, 587.33, null, 440.0, null,
    493.88, null, 587.33, null, 523.25, null, null, null,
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

    if (this.sfxGain) {
      this.sfxGain.gain.setTargetAtTime(sfxVol * 0.85, now, 0.02);
    }
    if (this.bgmGain) {
      this.bgmGain.gain.setTargetAtTime(bgmVol * 0.4, now, 0.05);
    }
    if (bgmVol > 0 && !muted && !this.bgmPaused) {
      this.ensureBgmLoop();
    }
  }

  private canPlaySfx(): boolean {
    return !this.disposed && !this.isGlobalMuted() && this.getSfxVolume() > 0.005;
  }

  private canPlayBgm(): boolean {
    return (
      !this.disposed &&
      !this.bgmPaused &&
      !this.isGlobalMuted() &&
      this.getBgmVolume() > 0.005
    );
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
      this.sfxGain.gain.value = this.isGlobalMuted()
        ? 0
        : Math.max(0, Math.min(1, this.getSfxVolume())) * 0.85;
      this.sfxGain.connect(this.ctx.destination);

      this.bgmFilter = this.ctx.createBiquadFilter();
      this.bgmFilter.type = 'lowpass';
      this.bgmFilter.frequency.value = 1150;
      this.bgmFilter.Q.value = 0.65;

      this.bgmGain = this.ctx.createGain();
      this.bgmGain.gain.value = this.isGlobalMuted()
        ? 0
        : Math.max(0, Math.min(1, this.getBgmVolume())) * 0.4;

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
    const stepMs = 365; // ~82 BPM warm cozy chillhop feel
    this.bgmTimerId = window.setInterval(() => {
      if (this.disposed || !this.canPlayBgm()) return;
      const ctx = this.ctx;
      if (!ctx || ctx.state !== 'running' || !this.bgmFilter) return;

      const idx = this.bgmStep % BlockBlastAudio.BGM_MELODY.length;
      this.bgmStep++;

      // Warm strummed Rhodes pad chord every 8 steps
      if (idx % 8 === 0) {
        const chord =
          BlockBlastAudio.BGM_CHORDS[
            Math.floor(idx / 8) % BlockBlastAudio.BGM_CHORDS.length
          ];
        chord.forEach((freq, nIdx) => {
          this.playBgmNote(
            ctx,
            freq * this.themePitch,
            2.9,
            nIdx === 0 ? 'sine' : 'triangle',
            nIdx === 0 ? 0.18 : 0.09,
            nIdx * 0.035,
            0.35
          );
        });
      }

      // Soft warm felt-piano melody pluck
      const mel = BlockBlastAudio.BGM_MELODY[idx];
      if (mel !== null) {
        this.playBgmNote(ctx, mel * this.themePitch, 0.95, 'sine', 0.15, 0, 0.025);
        this.playBgmNote(ctx, mel * this.themePitch * 2, 0.22, 'triangle', 0.035, 0, 0.012);
      }
    }, stepMs);
  }

  private playBgmNote(
    ctx: AudioContext,
    freq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    delay = 0,
    attack = 0.025
  ): void {
    if (!this.bgmFilter || this.disposed) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    this.activeNodes.add(osc);
    this.activeNodes.add(gain);

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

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
      osc.stop(now + duration + 0.02);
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
    if (!this.canPlaySfx()) return;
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
        osc.frequency.exponentialRampToValueAtTime(
          Math.max(20, endFreq),
          now + duration
        );
      }

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(
        volume,
        now + Math.min(0.012, duration * 0.25)
      );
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

  playPop(style: BbBlockStyleId = 'glossy'): void {
    if (style === 'candy') {
      this.playTone(300, 740, 0.08, 0, 'sine', 0.24);
      this.playTone(620, 880, 0.05, 0.02, 'sine', 0.12);
    } else if (style === 'neon') {
      this.playTone(580, 920, 0.055, 0, 'square', 0.11);
    } else if (style === 'wood') {
      this.playTone(320, 260, 0.055, 0, 'triangle', 0.28);
      this.playTone(640, 520, 0.03, 0, 'sine', 0.14);
    } else if (style === 'kawaii') {
      this.playTone(520, 980, 0.075, 0, 'sine', 0.22);
      this.playTone(1040, 1280, 0.045, 0.02, 'triangle', 0.12);
    } else {
      this.playTone(380, 660, 0.07, 0, 'sine', 0.22);
      this.playTone(740, 920, 0.045, 0.015, 'triangle', 0.1);
    }
  }

  playPlace(style: BbBlockStyleId = 'glossy'): void {
    if (style === 'candy') {
      this.playTone(190, 290, 0.07, 0, 'sine', 0.26);
      this.playTone(420, 560, 0.05, 0.025, 'sine', 0.14);
    } else if (style === 'neon') {
      this.playTone(440, 220, 0.065, 0, 'sawtooth', 0.12);
      this.playTone(880, 660, 0.05, 0.015, 'triangle', 0.12);
    } else if (style === 'wood') {
      this.playTone(260, 150, 0.065, 0, 'triangle', 0.32);
      this.playTone(540, 390, 0.035, 0, 'sine', 0.16);
    } else if (style === 'kawaii') {
      this.playTone(420, 680, 0.065, 0, 'sine', 0.22);
      this.playTone(680, 520, 0.05, 0.03, 'triangle', 0.14);
    } else {
      this.playTone(210, 115, 0.085, 0, 'triangle', 0.28);
      this.playTone(460, 320, 0.045, 0, 'sine', 0.14);
    }
  }

  playSlideBack(): void {
    this.playTone(320, 175, 0.11, 0, 'sine', 0.18);
  }

  playClear(streak = 1, style: BbBlockStyleId = 'glossy'): void {
    const boost = Math.min(streak - 1, 6);
    const root = 440 * Math.pow(1.06, boost);

    if (style === 'candy') {
      [1, 1.25, 1.5, 1.8].forEach((mult, idx) => {
        this.playTone(root * mult * 0.85, root * mult * 1.25, 0.095, idx * 0.045, 'sine', 0.22);
      });
    } else if (style === 'neon') {
      [1, 1.25, 1.5].forEach((mult, idx) => {
        this.playTone(root * mult, root * mult * 1.12, 0.16, idx * 0.045, 'square', 0.11);
        this.playTone(root * mult * 2, root * mult * 2, 0.12, idx * 0.045, 'sine', 0.1);
      });
    } else if (style === 'wood') {
      [1, 1.25, 1.5].forEach((mult, idx) => {
        this.playTone(root * mult * 0.9, root * mult * 0.88, 0.14, idx * 0.04, 'triangle', 0.28);
        this.playTone(root * mult * 1.8, root * mult * 1.75, 0.06, idx * 0.04, 'sine', 0.12);
      });
    } else if (style === 'kawaii') {
      const hi = root * 1.5;
      [1, 1.2, 1.5, 2].forEach((mult, idx) => {
        this.playTone(hi * mult, hi * mult, 0.24, idx * 0.045, 'sine', 0.18);
      });
    } else {
      this.playTone(root, root * 1.02, 0.18, 0, 'triangle', 0.24);
      this.playTone(root * 1.25, root * 1.26, 0.2, 0.045, 'triangle', 0.22);
      this.playTone(root * 1.5, root * 1.52, 0.26, 0.09, 'sine', 0.24);
    }
  }

  playCombo(intensity = 2, style: BbBlockStyleId = 'glossy'): void {
    const boost = Math.min(intensity, 7);
    const root = 493.88 * Math.pow(1.055, boost);
    const notes = [root, root * 1.25, root * 1.5, root * 2];

    if (style === 'candy') {
      notes.forEach((f, idx) => {
        this.playTone(f * 0.85, f * 1.25, 0.14, idx * 0.05, 'sine', 0.24);
      });
    } else if (style === 'neon') {
      notes.forEach((f, idx) => {
        this.playTone(f, f * 1.08, 0.18, idx * 0.05, 'square', 0.12);
        this.playTone(f * 2, f * 2.04, 0.14, idx * 0.05 + 0.015, 'sawtooth', 0.06);
      });
    } else if (style === 'wood') {
      notes.forEach((f, idx) => {
        this.playTone(f * 0.9, f * 0.88, 0.18, idx * 0.05, 'triangle', 0.3);
        this.playTone(f * 1.8, f * 1.75, 0.08, idx * 0.05, 'sine', 0.12);
      });
    } else if (style === 'kawaii') {
      notes.forEach((f, idx) => {
        this.playTone(f * 1.5, f * 1.52, 0.26, idx * 0.05, 'sine', 0.2);
        this.playTone(f * 3, f * 3, 0.14, idx * 0.05 + 0.015, 'sine', 0.07);
      });
    } else {
      notes.forEach((f, idx) => {
        this.playTone(f, f * 1.01, 0.24, idx * 0.055, 'triangle', 0.24);
        this.playTone(f * 2, f * 2, 0.16, idx * 0.055 + 0.015, 'sine', 0.09);
      });
    }
  }

  playRevive(): void {
    const notes = [392, 523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      this.playTone(f, f, 0.22, idx * 0.06, 'triangle', 0.22);
    });
  }

  playGameOver(): void {
    this.playTone(330, 240, 0.18, 0, 'triangle', 0.22);
    this.playTone(240, 175, 0.22, 0.15, 'triangle', 0.22);
    this.playTone(175, 115, 0.34, 0.32, 'sine', 0.22);
  }

  playTap(): void {
    this.playTone(520, 640, 0.055, 0, 'sine', 0.16);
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

    for (const bus of [this.sfxGain, this.bgmFilter, this.bgmGain]) {
      if (bus) {
        try {
          bus.disconnect();
        } catch {
          // ignore
        }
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
