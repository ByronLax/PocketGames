/**
 * Dedicated Web Audio synthesizer for Water Sort.
 * - Warm, aesthetic lo-fi Rhodes & silk-pad background music (low-pass filtered maj7/add9 chords)
 * - Realistic water-pouring acoustics with distinct sound profiles for:
 *   (a) pouring into an EMPTY glass tube (hollow glass resonance + bottom splash)
 *   (b) pouring onto EXISTING liquid (softer liquid-on-liquid trickle + pitch rising with fill level)
 * - Independent Background Music (BGM) and Sound Effects (SFX) volume buses.
 */
export class WaterSortAudio {
  private ctx: AudioContext | null = null;
  private sfxGain: GainNode | null = null;
  private bgmGain: GainNode | null = null;
  private bgmFilter: BiquadFilterNode | null = null;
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

  // Warm aesthetic sunset/spa progression: Fmaj7 -> Em7 -> Dm9 -> Cmaj9
  private static readonly BGM_CHORDS: readonly (readonly number[])[] = [
    [174.61, 220.0, 261.63, 329.63], // Fmaj7 (F3 A3 C4 E4)
    [164.81, 196.0, 246.94, 293.66], // Em7   (E3 G3 B3 D4)
    [146.83, 220.0, 261.63, 329.63], // Dm9   (D3 A3 C4 E4)
    [130.81, 196.0, 246.94, 293.66], // Cmaj9 (C3 G3 B3 D4)
  ];

  // Gentle Rhodes/felt-piano top melody (8 steps per chord = 32-step loop)
  private static readonly BGM_MELODY: readonly (number | null)[] = [
    523.25, null, 659.25, null, 587.33, null, 440.0, null,
    493.88, null, 587.33, null, 493.88, null, 392.0, null,
    523.25, null, 440.0, null, 587.33, null, 523.25, null,
    493.88, null, 440.0, null, 392.0, null, null, null,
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
      this.bgmGain.gain.setTargetAtTime(bgmVol * 0.42, now, 0.05);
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

      // Warm analog low-pass filter on the BGM bus for silky comfort
      this.bgmFilter = this.ctx.createBiquadFilter();
      this.bgmFilter.type = 'lowpass';
      this.bgmFilter.frequency.value = 1050;
      this.bgmFilter.Q.value = 0.65;

      this.bgmGain = this.ctx.createGain();
      this.bgmGain.gain.value = this.isGlobalMuted()
        ? 0
        : Math.max(0, Math.min(1, this.getBgmVolume())) * 0.42;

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
    const stepMs = 460; // ~65 BPM dreamy, warm, unhurried pulse
    this.bgmTimerId = window.setInterval(() => {
      if (this.disposed || !this.canPlayBgm()) return;
      const ctx = this.ctx;
      if (!ctx || ctx.state !== 'running' || !this.bgmFilter) return;

      const idx = this.bgmStep % WaterSortAudio.BGM_MELODY.length;
      this.bgmStep++;

      // Warm lush pad chord every 8 steps (~3.7 seconds)
      if (idx % 8 === 0) {
        const chordIndex = Math.floor(idx / 8) % WaterSortAudio.BGM_CHORDS.length;
        const chord = WaterSortAudio.BGM_CHORDS[chordIndex];
        chord.forEach((freq, nIdx) => {
          // Slight natural strum & warm detuned pad
          this.playWarmPadNote(ctx, freq, 3.85, nIdx * 0.045, nIdx === 0 ? 0.16 : 0.1);
        });
      }

      // Soft Rhodes / felt-piano melody note
      const melodyFreq = WaterSortAudio.BGM_MELODY[idx];
      if (melodyFreq !== null) {
        this.playRhodesNote(ctx, melodyFreq, 1.35, 0.15);
      }
    }, stepMs);
  }

  private playWarmPadNote(
    ctx: AudioContext,
    freq: number,
    duration: number,
    delay: number,
    volume: number
  ): void {
    if (!this.bgmFilter || this.disposed) return;
    const now = ctx.currentTime + delay;

    const osc1 = this.trackNode(ctx.createOscillator());
    const osc2 = this.trackNode(ctx.createOscillator());
    const gain = this.trackNode(ctx.createGain());

    osc1.type = 'sine';
    osc2.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, now);
    // Subtle warm chorus detune (+3 cents)
    osc2.frequency.setValueAtTime(freq * 1.0018, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.55);
    gain.gain.setValueAtTime(volume * 0.85, now + duration * 0.6);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(this.bgmFilter);

    osc1.onended = () => {
      this.untrackAndDisconnect([osc1, osc2, gain]);
    };

    try {
      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + duration + 0.04);
      osc2.stop(now + duration + 0.04);
    } catch {
      this.untrackAndDisconnect([osc1, osc2, gain]);
    }
  }

  private playRhodesNote(
    ctx: AudioContext,
    freq: number,
    duration: number,
    volume: number
  ): void {
    if (!this.bgmFilter || this.disposed) return;
    const now = ctx.currentTime;

    const body = this.trackNode(ctx.createOscillator());
    const tine = this.trackNode(ctx.createOscillator());
    const bodyGain = this.trackNode(ctx.createGain());
    const tineGain = this.trackNode(ctx.createGain());

    body.type = 'sine';
    body.frequency.setValueAtTime(freq, now);
    tine.type = 'triangle';
    tine.frequency.setValueAtTime(freq * 2, now);

    bodyGain.gain.setValueAtTime(0.0001, now);
    bodyGain.gain.linearRampToValueAtTime(volume, now + 0.025);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    tineGain.gain.setValueAtTime(0.0001, now);
    tineGain.gain.linearRampToValueAtTime(volume * 0.24, now + 0.012);
    tineGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);

    body.connect(bodyGain);
    tine.connect(tineGain);
    bodyGain.connect(this.bgmFilter);
    tineGain.connect(this.bgmFilter);

    body.onended = () => {
      this.untrackAndDisconnect([body, tine, bodyGain, tineGain]);
    };

    try {
      body.start(now);
      tine.start(now);
      body.stop(now + duration + 0.03);
      tine.stop(now + 0.26);
    } catch {
      this.untrackAndDisconnect([body, tine, bodyGain, tineGain]);
    }
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const len = Math.floor(ctx.sampleRate * 1.2);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    // Natural pink-ish water turbulence noise
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.045) * 0.95;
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

  /**
   * Realistic water pouring SFX:
   * - `targetStartLen === 0` (Empty glass tube): hollow glass-cavity resonance,
   *   initial glass-bottom splash tap, and deeper echoing glug bubbles.
   * - `targetStartLen > 0` (Existing liquid): silky liquid-on-liquid trickle with
   *   higher starting pitch proportional to fill ratio + rapid surface water bubbles.
   */
  playPour(durationMs: number, targetStartLen = 0, capacity = 4): void {
    if (!this.canPlaySfx()) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const durSec = Math.max(0.28, Math.min(0.75, durationMs / 1000));
    const isEmpty = targetStartLen <= 0;
    const fillRatio = Math.max(0, Math.min(0.95, targetStartLen / Math.max(1, capacity)));

    const schedulePour = () => {
      if (this.disposed || !this.ctx || !this.sfxGain) return;
      const now = ctx.currentTime + 0.04;

      // Primary water stream noise source
      const src = this.trackNode(ctx.createBufferSource());
      src.buffer = this.getNoiseBuffer(ctx);
      src.loop = true;

      // 1. Resonant tube-cavity filter (pitch rises as tube fills!)
      const cavityFilter = this.trackNode(ctx.createBiquadFilter());
      cavityFilter.type = 'bandpass';
      if (isEmpty) {
        // Hollow glass cylinder resonance starting deep & echoing
        cavityFilter.frequency.setValueAtTime(340, now);
        cavityFilter.frequency.exponentialRampToValueAtTime(760, now + durSec * 0.9);
        cavityFilter.Q.value = 4.6;
      } else {
        // Shorter air column above existing liquid -> higher, smoother water resonance
        const startF = 580 + fillRatio * 520;
        const endF = Math.min(2200, startF + 560);
        cavityFilter.frequency.setValueAtTime(startF, now);
        cavityFilter.frequency.exponentialRampToValueAtTime(endF, now + durSec * 0.9);
        cavityFilter.Q.value = 2.6;
      }

      const cavityGain = this.trackNode(ctx.createGain());
      cavityGain.gain.setValueAtTime(0.0001, now);
      cavityGain.gain.linearRampToValueAtTime(isEmpty ? 0.62 : 0.46, now + 0.045);
      cavityGain.gain.setValueAtTime(isEmpty ? 0.54 : 0.42, now + durSec * 0.72);
      cavityGain.gain.exponentialRampToValueAtTime(0.0001, now + durSec);

      // 2. High-frequency water trickle / splash shimmer layer
      const trickleFilter = this.trackNode(ctx.createBiquadFilter());
      trickleFilter.type = 'bandpass';
      if (isEmpty) {
        trickleFilter.frequency.setValueAtTime(1450, now);
        trickleFilter.frequency.exponentialRampToValueAtTime(2150, now + durSec * 0.85);
        trickleFilter.Q.value = 1.5;
      } else {
        trickleFilter.frequency.setValueAtTime(1750 + fillRatio * 500, now);
        trickleFilter.frequency.exponentialRampToValueAtTime(
          2650 + fillRatio * 450,
          now + durSec * 0.85
        );
        trickleFilter.Q.value = 1.1;
      }

      const trickleGain = this.trackNode(ctx.createGain());
      trickleGain.gain.setValueAtTime(0.0001, now);
      trickleGain.gain.linearRampToValueAtTime(isEmpty ? 0.24 : 0.34, now + 0.04);
      trickleGain.gain.exponentialRampToValueAtTime(0.0001, now + durSec);

      src.connect(cavityFilter);
      cavityFilter.connect(cavityGain);
      cavityGain.connect(this.sfxGain);

      src.connect(trickleFilter);
      trickleFilter.connect(trickleGain);
      trickleGain.connect(this.sfxGain);

      src.onended = () => {
        this.untrackAndDisconnect([
          src,
          cavityFilter,
          cavityGain,
          trickleFilter,
          trickleGain,
        ]);
      };

      try {
        src.start(now);
        src.stop(now + durSec + 0.04);
      } catch {
        this.untrackAndDisconnect([
          src,
          cavityFilter,
          cavityGain,
          trickleFilter,
          trickleGain,
        ]);
      }

      // 3. Initial impact & realistic water bubble/glug droplets
      if (isEmpty) {
        // Subtle hollow glass-bottom contact tap on first splash
        this.playTone(460, 320, 0.055, 0.045, 'sine', 0.14);
        this.playTone(920, 740, 0.035, 0.045, 'triangle', 0.06);

        // Deeper echoing glug droplets inside the empty glass tube
        const glugCount = Math.max(3, Math.min(6, Math.round(durSec * 8)));
        for (let i = 0; i < glugCount; i++) {
          const ratio = i / glugCount;
          const jitter = (i % 2 === 0 ? 0.01 : -0.008);
          const delay = 0.07 + ratio * (durSec * 0.72) + jitter;
          const baseF = 240 + ratio * 230 + (i % 3) * 28;
          this.playTone(baseF, baseF * 1.65, 0.075, delay, 'sine', 0.16);
        }
      } else {
        // Soft liquid-on-liquid surface splash & sparkling higher water bubbles
        const bubbleCount = Math.max(4, Math.min(8, Math.round(durSec * 11)));
        for (let i = 0; i < bubbleCount; i++) {
          const ratio = i / bubbleCount;
          const jitter = (i % 2 === 0 ? 0.008 : -0.006);
          const delay = 0.055 + ratio * (durSec * 0.76) + jitter;
          const baseF = 480 + fillRatio * 340 + ratio * 310 + (i % 3) * 42;
          this.playTone(baseF, baseF * 1.42, 0.058, delay, 'sine', 0.13);
        }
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
    this.noiseBuffer = null;
  }
}
