import type { GameAudio, SfxPreset, ToneOptions } from './types';

class SharedAudioContextManager {
  private ctx: AudioContext | null = null;

  getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  suspend(): void {
    if (this.ctx && this.ctx.state === 'running') {
      void this.ctx.suspend().catch(() => {});
    }
  }

  resume(): void {
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
  }
}

const sharedAudio = new SharedAudioContextManager();

export function createGameAudio(isMutedFn: () => boolean): GameAudio {
  const activeOscillators = new Set<OscillatorNode>();
  let disposed = false;

  const playTone = (options: ToneOptions): void => {
    if (disposed || isMutedFn()) return;
    const ctx = sharedAudio.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + (options.delay ?? 0);
    const duration = options.duration ?? 0.12;
    const volume = Math.min(Math.max(options.volume ?? 0.16, 0.001), 0.5);

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = options.type ?? 'sine';
    osc.frequency.setValueAtTime(options.frequency, now);
    if (options.endFrequency !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(20, options.endFrequency),
        now + duration
      );
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + Math.min(0.015, duration * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    activeOscillators.add(osc);
    osc.onended = () => {
      activeOscillators.delete(osc);
      osc.disconnect();
      gain.disconnect();
    };

    try {
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch {
      activeOscillators.delete(osc);
    }
  };

  const playChord = (
    frequencies: number[],
    options: Partial<ToneOptions> = {}
  ): void => {
    if (disposed || isMutedFn()) return;
    const perNoteVol = (options.volume ?? 0.14) / Math.max(1, frequencies.length * 0.7);
    frequencies.forEach((freq, idx) => {
      playTone({
        frequency: freq,
        duration: options.duration ?? 0.22,
        delay: (options.delay ?? 0) + idx * 0.025,
        type: options.type ?? 'triangle',
        volume: perNoteVol,
      });
    });
  };

  const playSfx = (preset: SfxPreset, intensity = 1): void => {
    if (disposed || isMutedFn()) return;
    switch (preset) {
      case 'tap':
        playTone({ frequency: 520, endFrequency: 620, duration: 0.06, type: 'sine', volume: 0.1 });
        break;
      case 'select':
        playTone({ frequency: 440, endFrequency: 660, duration: 0.08, type: 'triangle', volume: 0.12 });
        break;
      case 'pour':
        playTone({ frequency: 320, endFrequency: 560, duration: 0.16, type: 'sine', volume: 0.13 });
        playTone({ frequency: 460, endFrequency: 740, duration: 0.14, delay: 0.08, type: 'sine', volume: 0.1 });
        break;
      case 'place':
        playTone({ frequency: 240, endFrequency: 340, duration: 0.08, type: 'triangle', volume: 0.15 });
        break;
      case 'clear': {
        const boost = Math.min(intensity, 5);
        const base = 440 + boost * 55;
        playChord([base, base * 1.25, base * 1.5], { duration: 0.2, type: 'triangle', volume: 0.18 });
        break;
      }
      case 'combo': {
        const boost = Math.min(intensity, 6);
        const base = 523.25 + boost * 40;
        playChord([base, base * 1.25, base * 1.5, base * 2], { duration: 0.28, type: 'triangle', volume: 0.22 });
        break;
      }
      case 'win':
        playTone({ frequency: 523.25, duration: 0.14, delay: 0, type: 'triangle', volume: 0.16 });
        playTone({ frequency: 659.25, duration: 0.14, delay: 0.1, type: 'triangle', volume: 0.16 });
        playTone({ frequency: 783.99, duration: 0.16, delay: 0.2, type: 'triangle', volume: 0.17 });
        playTone({ frequency: 1046.5, duration: 0.34, delay: 0.32, type: 'triangle', volume: 0.19 });
        break;
      case 'lose':
        playTone({ frequency: 340, endFrequency: 240, duration: 0.18, delay: 0, type: 'sawtooth', volume: 0.11 });
        playTone({ frequency: 240, endFrequency: 150, duration: 0.28, delay: 0.16, type: 'sawtooth', volume: 0.11 });
        break;
      case 'undo':
        playTone({ frequency: 460, endFrequency: 310, duration: 0.09, type: 'sine', volume: 0.11 });
        break;
      case 'error':
        playTone({ frequency: 190, endFrequency: 150, duration: 0.11, type: 'square', volume: 0.08 });
        break;
    }
  };

  return {
    isMuted: isMutedFn,
    playTone,
    playChord,
    playSfx,
    suspend: () => sharedAudio.suspend(),
    resume: () => {
      if (!isMutedFn()) sharedAudio.resume();
    },
    dispose: () => {
      disposed = true;
      for (const osc of activeOscillators) {
        try {
          osc.stop();
          osc.disconnect();
        } catch {
          // Ignore already stopped oscillators
        }
      }
      activeOscillators.clear();
    },
  };
}
