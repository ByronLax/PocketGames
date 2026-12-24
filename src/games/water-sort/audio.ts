/**
 * Dedicated Web Audio synthesizer for Water Sort.
 * Produces soft water-pour, droplet pop, cork/chime, coin, UI SFX,
 * AND a gentle procedural spa/kalimba background music loop with
 * independent Music (BGM) and Sound Effects (SFX) volume controls.
 */
export class WaterSortAudio {
  private ctx: AudioContext | null = null;
  private sfxGain: GainNode | null = null;
  private bgmGain: GainNode | null = null;
  private activeNodes = new Set<AudioNode>();
  private timers = new Set<number>();
  private bgmTimerId: number | null = null;
  private bgmStep = 0;
  private bgmPaused = false;
  private noiseBuffer: AudioBuffer | null = null;
  private disposed = false;

  private readonly isGlobalMuted: () => boolean;
  private readonly getSfxVolume: () => number;
  private readonly getBgmVolume: () => number;

  // Calm pentatonic kalimba/harp progression (C major / A minor cozy vibe)
  private static readonly BGM_MELODY: readonly (number | null)[] = [
    523.25, null, 659.25, 783.99, null, 659.25, 587.33, null,
    440.0, null, 523.25, 659.25, null, 587.33, 523.25, null,
    349.23, null, 440.0, 523.25, null, 659.25, 587.33, null,
    392.0, null, 493.88, 587.33, null, 523.25, null, null,
  ];
  private static readonly BGM_BASS: readonly (number | null)[] = [
    130.81, null, null, null, null, null, null, null,
    110.0, null, null, null, null, null, null, null,
    174.61, null, null, null, null, null, null, null,
    196.0, null, null, null, null, null, null, null,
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

  /** Eagerly unlocks/resumes AudioContext and starts BGM loop on first user gesture. */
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
      this.bgmGain.gain.setTargetAtTime(bgmVol * 0.32, now, 0.04);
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

      this.bgmGain = this.ctx.createGain();
      this.bgmGain.gain.value = this.isGlobalMuted()
        ? 0
        : Math.max(0, Math.min(1, this.getBgmVolume())) * 0.32;
      this.bgmGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private ensureBgmLoop(): void {
    if (this.disposed || this.bgmTimerId !== null) return;
    const stepMs = 420; // ~71 BPM relaxed ambient pulse
    this.bgmTimerId = window.setInterval(() => {
      if (this.disposed || !this.canPlayBgm()) return;
      const ctx = this.ctx;
      if (!ctx || ctx.state !== 'running' || !this.bgmGain) return;

      const idx = this.bgmStep % WaterSortAudio.BGM_MELODY.length;
      this.bgmStep++;

      const melodyFreq = WaterSortAudio.BGM_MELODY[idx];
      if (melodyFreq !== null) {
        this.playBgmNote(ctx, melodyFreq, 0.72, 'sine', 0.28);
        this.playBgmNote(ctx, melodyFreq * 2, 0.35, 'triangle', 0.06);
      }

      const bassFreq = WaterSortAudio.BGM_BASS[idx];
      if (bassFreq !== null) {
        this.playBgmNote(ctx, bassFreq, 2.4, 'sine', 0.32);
      }
    }, stepMs);
  }

  private playBgmNote(
    ctx: AudioContext,
    freq: number,
    duration: number,
    type: OscillatorType,
    volume: number
  ): void {
    if (!this.bgmGain || this.disposed) return;
    const now = ctx.currentTime;
    const osc = this.trackNode(ctx.createOscillator());
    const gain = this.trackNode(ctx.createGain());

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.bgmGain);

    osc.onended = () => {
      this.untrackAndDisconnect([osc, gain]);
    };

    try {
      osc.start(now);
      osc.stop(now + duration + 0.03);
    } catch {
      this.untrackAndDisconnect([osc, gain]);
    }
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const len = Math.floor(ctx.sampleRate * 1.0);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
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
    if (!this.canPlaySfx()) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const schedule = () => {
      if (this.disposed || !this.ctx || !this.sfxGain) return;
      const now = ctx.currentTime + delay;
      const osc = this.trackNode(ctx.createOscillator());
      const gain = this.trackNode(ctx.createGain());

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
        now + Math.min(0.015, duration * 0.25)
      );
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(this.sfxGain);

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
    this.playTone(360, 680, 0.095, 0, 'sine', 0.28);
    this.playTone(720, 960, 0.055, 0.02, 'triangle', 0.12);
  }

  playDeselect(): void {
    this.playTone(500, 340, 0.075, 0, 'sine', 0.2);
  }

  playPour(durationMs: number): void {
    if (!this.canPlaySfx()) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const durSec = Math.max(0.24, Math.min(0.7, durationMs / 1000));

    const schedulePour = () => {
      if (this.disposed || !this.ctx || !this.sfxGain) return;
      const now = ctx.currentTime + 0.04;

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
      gain.connect(this.sfxGain);

      src.onended = () => {
        this.untrackAndDisconnect([src, filter, gain]);
      };

      try {
        src.start(now);
        src.stop(now + durSec + 0.03);
      } catch {
        this.untrackAndDisconnect([src, filter, gain]);
      }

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

    for (const bus of [this.sfxGain, this.bgmGain]) {
      if (bus) {
        try {
          bus.disconnect();
        } catch {
          // ignore
        }
      }
    }
    this.sfxGain = null;
    this.bgmGain = null;

    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.noiseBuffer = null;
  }
}
