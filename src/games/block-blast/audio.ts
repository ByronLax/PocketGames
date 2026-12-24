import type { BbBlockStyleId } from './themes';

/**
 * Dedicated Web Audio SFX synthesizer for Block Blast.
 * Synthesizes style-specific tactile pop, place, snap-back, clear chimes,
 * combo fanfares, revive sparkle, and game-over SFX while respecting mute state.
 */
export class BlockBlastAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private activeNodes = new Set<AudioNode>();
  private disposed = false;

  private readonly isMutedFn: () => boolean;

  constructor(isMutedFn: () => boolean) {
    this.isMutedFn = isMutedFn;
  }

  unlock(): void {
    if (this.disposed) return;
    const ctx = this.getContext();
    if (ctx && ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
  }

  private canPlay(): boolean {
    return !this.disposed && !this.isMutedFn();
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
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.85;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    endFreq: number,
    duration: number,
    delay = 0,
    type: OscillatorType = 'sine',
    volume = 0.22
  ): void {
    if (!this.canPlay()) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const schedule = () => {
      if (this.disposed || !this.ctx) return;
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
      gain.connect(this.masterGain ?? ctx.destination);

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
      // Squishy gummy pop
      this.playTone(300, 740, 0.08, 0, 'sine', 0.24);
      this.playTone(620, 880, 0.05, 0.02, 'sine', 0.12);
    } else if (style === 'neon') {
      // Digital cyber blip
      this.playTone(580, 920, 0.055, 0, 'square', 0.11);
    } else if (style === 'wood') {
      // Hollow woodblock tap
      this.playTone(320, 260, 0.055, 0, 'triangle', 0.28);
      this.playTone(640, 520, 0.03, 0, 'sine', 0.14);
    } else if (style === 'kawaii') {
      // Cute boing-pip
      this.playTone(520, 980, 0.075, 0, 'sine', 0.22);
      this.playTone(1040, 1280, 0.045, 0.02, 'triangle', 0.12);
    } else {
      // Classic glossy gem pickup
      this.playTone(380, 660, 0.07, 0, 'sine', 0.22);
      this.playTone(740, 920, 0.045, 0.015, 'triangle', 0.1);
    }
  }

  playPlace(style: BbBlockStyleId = 'glossy'): void {
    if (style === 'candy') {
      // Bouncy jelly squish thump
      this.playTone(190, 290, 0.07, 0, 'sine', 0.26);
      this.playTone(420, 560, 0.05, 0.025, 'sine', 0.14);
    } else if (style === 'neon') {
      // Crisp synth lock-in
      this.playTone(440, 220, 0.065, 0, 'sawtooth', 0.12);
      this.playTone(880, 660, 0.05, 0.015, 'triangle', 0.12);
    } else if (style === 'wood') {
      // Tactile wooden knock
      this.playTone(260, 150, 0.065, 0, 'triangle', 0.32);
      this.playTone(540, 390, 0.035, 0, 'sine', 0.16);
    } else if (style === 'kawaii') {
      // Soft squeak-plop
      this.playTone(420, 680, 0.065, 0, 'sine', 0.22);
      this.playTone(680, 520, 0.05, 0.03, 'triangle', 0.14);
    } else {
      // Classic glassy block click + thud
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
      // Bubbly pop-pop-pop cascade
      [1, 1.25, 1.5, 1.8].forEach((mult, idx) => {
        this.playTone(root * mult * 0.85, root * mult * 1.25, 0.095, idx * 0.045, 'sine', 0.22);
      });
    } else if (style === 'neon') {
      // Electric retro synth sweep
      [1, 1.25, 1.5].forEach((mult, idx) => {
        this.playTone(root * mult, root * mult * 1.12, 0.16, idx * 0.045, 'square', 0.11);
        this.playTone(root * mult * 2, root * mult * 2, 0.12, idx * 0.045, 'sine', 0.1);
      });
    } else if (style === 'wood') {
      // Warm wooden marimba / xylophone chord
      [1, 1.25, 1.5].forEach((mult, idx) => {
        this.playTone(root * mult * 0.9, root * mult * 0.88, 0.14, idx * 0.04, 'triangle', 0.28);
        this.playTone(root * mult * 1.8, root * mult * 1.75, 0.06, idx * 0.04, 'sine', 0.12);
      });
    } else if (style === 'kawaii') {
      // Sparkling high music-box / kalimba chime
      const hi = root * 1.5;
      [1, 1.2, 1.5, 2].forEach((mult, idx) => {
        this.playTone(hi * mult, hi * mult, 0.24, idx * 0.045, 'sine', 0.18);
      });
    } else {
      // Classic crystalline gem bell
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
    if (this.ctx && this.ctx.state === 'running') {
      void this.ctx.suspend().catch(() => {});
    }
  }

  resume(): void {
    if (this.ctx && this.ctx.state === 'suspended' && this.canPlay()) {
      void this.ctx.resume().catch(() => {});
    }
  }

  dispose(): void {
    this.disposed = true;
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

    if (this.masterGain) {
      try {
        this.masterGain.disconnect();
      } catch {
        // ignore
      }
      this.masterGain = null;
    }

    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
