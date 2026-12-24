/**
 * Dedicated Web Audio synthesizer for Water Sort.
 * Produces soft water-pour, droplet pop, cork/chime, coin, and UI SFX
 * while respecting both global SDK mute and local SFX toggle.
 */
export class WaterSortAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private activeNodes = new Set<AudioNode>();
  private timers = new Set<number>();
  private noiseBuffer: AudioBuffer | null = null;
  private disposed = false;

  private readonly isGlobalMuted: () => boolean;
  private readonly isSfxEnabled: () => boolean;

  constructor(isGlobalMuted: () => boolean, isSfxEnabled: () => boolean) {
    this.isGlobalMuted = isGlobalMuted;
    this.isSfxEnabled = isSfxEnabled;
  }

  /** Eagerly unlocks/resumes AudioContext on the first user gesture. */
  unlock(): void {
    if (this.disposed) return;
    const ctx = this.getContext();
    if (ctx && ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
  }

  private canPlay(): boolean {
    return !this.disposed && !this.isGlobalMuted() && this.isSfxEnabled();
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

  private getOutput(ctx: AudioContext): AudioNode {
    return this.masterGain ?? ctx.destination;
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const len = Math.floor(ctx.sampleRate * 1.0);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    // Soft pink-ish filtered noise for natural water sound
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.02) * 0.8;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  private trackNode<T extends AudioNode>(node: T): T {
    this.activeNodes.add(node);
    return node;
  }

  private untrackAndDisconnect(nodes: AudioNode[]): void {
    for (const n of nodes) {
      this.activeNodes.delete(n);
      try {
        n.disconnect();
      } catch {
        // ignore
      }
    }
  }

  private playTone(
    freq: number,
    endFreq: number,
    duration: number,
    delay = 0,
    type: OscillatorType = 'sine',
    volume = 0.24
  ): void {
    if (!this.canPlay()) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const schedule = () => {
      if (this.disposed || !this.ctx) return;
      const now = ctx.currentTime + delay;
      const osc = this.trackNode(ctx.createOscillator());
      const gain = this.trackNode(ctx.createGain());

      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(20, freq), now);
      if (endFreq !== freq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
      }

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(volume, now + Math.min(0.015, duration * 0.25));
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(this.getOutput(ctx));

      osc.onended = () => {
        this.untrackAndDisconnect([osc, gain]);
      };

      try {
        osc.start(now);
        osc.stop(now + duration + 0.02);
      } catch {
        this.untrackAndDisconnect([osc, gain]);
      }
    };

    if (ctx.state === 'suspended') {
      void ctx.resume().then(schedule).catch(() => {});
    } else {
      schedule();
    }
  }

  playTap(): void {
    this.playTone(540, 680, 0.06, 0, 'sine', 0.2);
  }

  playSelect(): void {
    // Water droplet pop
    this.playTone(360, 680, 0.095, 0, 'sine', 0.28);
    this.playTone(720, 960, 0.055, 0.02, 'triangle', 0.12);
  }

  playDeselect(): void {
    this.playTone(500, 340, 0.075, 0, 'sine', 0.2);
  }

  playPour(durationMs: number): void {
    if (!this.canPlay()) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const durSec = Math.max(0.24, Math.min(0.7, durationMs / 1000));

    const schedulePour = () => {
      if (this.disposed || !this.ctx) return;
      const now = ctx.currentTime + 0.04;

      // 1. Soft bandpass-filtered liquid stream noise (boosted to stay clear after filtering)
      const src = this.trackNode(ctx.createBufferSource());
      src.buffer = this.getNoiseBuffer(ctx);
      src.loop = true;

      const filter = this.trackNode(ctx.createBiquadFilter());
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(650, now);
      filter.frequency.exponentialRampToValueAtTime(1350, now + durSec * 0.85);
      filter.Q.value = 1.6;

      const gain = this.trackNode(ctx.createGain());
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.45, now + 0.05);
      gain.gain.setValueAtTime(0.4, now + durSec * 0.72);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + durSec);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.getOutput(ctx));

      src.onended = () => {
        this.untrackAndDisconnect([src, filter, gain]);
      };

      try {
        src.start(now);
        src.stop(now + durSec + 0.03);
      } catch {
        this.untrackAndDisconnect([src, filter, gain]);
      }

      // 2. Gentle rising water bubble bloops
      const bloopCount = Math.max(2, Math.min(5, Math.round(durSec * 7)));
      for (let i = 0; i < bloopCount; i++) {
        const ratio = i / bloopCount;
        const delay = 0.06 + ratio * (durSec * 0.72);
        const baseF = 340 + ratio * 280 + (i % 2) * 45;
        this.playTone(baseF, baseF * 1.48, 0.08, delay, 'sine', 0.18);
      }
    };

    if (ctx.state === 'suspended') {
      void ctx.resume().then(schedulePour).catch(() => {});
    } else {
      schedulePour();
    }
  }

  playTubeSolved(): void {
    // Cork pop + glassy harmonic chime
    this.playTone(220, 540, 0.065, 0, 'sine', 0.28);
    this.playTone(587.33, 587.33, 0.24, 0.05, 'triangle', 0.24);
    this.playTone(880, 880, 0.28, 0.11, 'sine', 0.22);
    this.playTone(1174.66, 1174.66, 0.36, 0.17, 'sine', 0.2);
  }

  playWin(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((freq, idx) => {
      this.playTone(freq, freq, 0.28 + idx * 0.04, idx * 0.085, 'triangle', 0.26);
      this.playTone(freq * 2, freq * 2, 0.2, idx * 0.085 + 0.015, 'sine', 0.1);
    });
  }

  playUndo(): void {
    this.playTone(520, 310, 0.1, 0, 'sine', 0.22);
  }

  playError(): void {
    this.playTone(210, 165, 0.095, 0, 'triangle', 0.22);
    this.playTone(165, 140, 0.085, 0.06, 'triangle', 0.18);
  }

  playCoin(): void {
    this.playTone(987.77, 987.77, 0.095, 0, 'sine', 0.22);
    this.playTone(1318.51, 1318.51, 0.22, 0.07, 'sine', 0.24);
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
    for (const id of this.timers) {
      window.clearTimeout(id);
    }
    this.timers.clear();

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
    this.noiseBuffer = null;
  }
}
