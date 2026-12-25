import {
  clashWoodenClick,
  clashWhoosh,
  clashWoodblock,
  clashVictoryFanfare,
} from '../../sdk/clashSfx';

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
  private sfxEcho: DelayNode | null = null;
  private bgmGain: GainNode | null = null;
  private bgmFilter: BiquadFilterNode | null = null;
  private activeNodes = new Set<AudioNode>();
  private timers = new Set<number>();
  private bgmTimerId: number | null = null;
  private bgmStep = 0;
  private themePitch = 1;
  private bgmPaused = false;

  setTheme(themeId: string): void {
    const id = themeId.toLowerCase();
    if (id.includes('candy') || id.includes('cotton') || id.includes('pastel') || id.includes('rainbow') || id.includes('unicorn')) {
      this.themePitch = 1.122; // bright playful major +2 semitones
      this.bgmFilter?.frequency.setTargetAtTime(1320, this.ctx?.currentTime ?? 0, 0.2);
    } else if (id.includes('midnight') || id.includes('neon') || id.includes('galaxy') || id.includes('space') || id.includes('night')) {
      this.themePitch = 0.891; // deep dreamy chill -2 semitones
      this.bgmFilter?.frequency.setTargetAtTime(760, this.ctx?.currentTime ?? 0, 0.2);
    } else if (id.includes('ocean') || id.includes('sea') || id.includes('aqua') || id.includes('meadow') || id.includes('sakura')) {
      this.themePitch = 1.059; // serene +1 semitone
      this.bgmFilter?.frequency.setTargetAtTime(1120, this.ctx?.currentTime ?? 0, 0.2);
    } else {
      this.themePitch = 1.0;
      this.bgmFilter?.frequency.setTargetAtTime(1050, this.ctx?.currentTime ?? 0, 0.2);
    }
  }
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
        : Math.max(0, Math.min(1, this.getSfxVolume())) * 0.88;
      this.sfxGain.connect(this.ctx.destination);

      this.sfxEcho = this.ctx.createDelay(0.4);
      this.sfxEcho.delayTime.value = 0.17;
      const fb = this.ctx.createGain();
      fb.gain.value = 0.22;
      const wet = this.ctx.createGain();
      wet.gain.value = 0.16;
      this.sfxGain.connect(this.sfxEcho);
      this.sfxEcho.connect(fb);
      fb.connect(this.sfxEcho);
      this.sfxEcho.connect(wet);
      wet.connect(this.ctx.destination);

      // Warm analog low-pass filter on the BGM bus for silky comfort
      this.bgmFilter = this.ctx.createBiquadFilter();
      this.bgmFilter.type = 'lowpass';
      this.bgmFilter.frequency.value = 1550;
      this.bgmFilter.Q.value = 0.65;

      this.bgmGain = this.ctx.createGain();
      this.bgmGain.gain.value = this.isGlobalMuted()
        ? 0
        : Math.max(0, Math.min(1, this.getBgmVolume())) * 0.45;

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
    const stepMs = 315; // Sparkling rhythmic alchemy Rhodes & harp pulse
    this.bgmTimerId = window.setInterval(() => {
      if (this.disposed || !this.canPlayBgm()) return;
      const ctx = this.ctx;
      if (!ctx || ctx.state !== 'running' || !this.bgmFilter) return;

      const idx = this.bgmStep % WaterSortAudio.BGM_MELODY.length;
      this.bgmStep++;

      const chordIndex = Math.floor(idx / 8) % WaterSortAudio.BGM_CHORDS.length;
      const chord = WaterSortAudio.BGM_CHORDS[chordIndex];

      if (idx % 8 === 0) {
        chord.forEach((freq, nIdx) => {
          this.playWarmPadNote(ctx, freq * this.themePitch, 2.65, nIdx * 0.035, nIdx === 0 ? 0.15 : 0.09);
        });
      }

      if (idx % 4 === 0 || idx % 4 === 2) {
        this.playRhodesNote(ctx, chord[idx % 4 === 0 ? 0 : 1] * 0.5 * this.themePitch, 0.34, 0.13);
      }

      const melodyFreq = WaterSortAudio.BGM_MELODY[idx];
      if (melodyFreq !== null) {
        this.playRhodesNote(ctx, melodyFreq * this.themePitch, 0.85, 0.16);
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
    const sr = ctx.sampleRate;
    const len = Math.floor(sr * 1.4);
    const buffer = ctx.createBuffer(1, len, sr);
    const data = buffer.getChannelData(0);

    // Generate wet, droplet-textured water turbulence (modulated micro-bursts,
    // NOT flat static hiss) so the filtered stream sounds genuinely liquid.
    let lp = 0;
    let env = 0.25;
    let targetEnv = 0.25;
    let nextChange = 0;

    for (let i = 0; i < len; i++) {
      if (i >= nextChange) {
        // Rapid organic liquid turbulence fluctuations every 6–22ms
        targetEnv = 0.15 + Math.random() * Math.random() * 0.85;
        nextChange = i + Math.floor(sr * (0.006 + Math.random() * 0.016));
      }
      env += (targetEnv - env) * 0.015;

      const white = Math.random() * 2 - 1;
      lp = lp * 0.72 + white * 0.28;
      // High-pass difference emphasizes wet splash texture over muddy rumble
      const splash = white - lp * 0.65;
      data[i] = splash * env * 1.1;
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
    if (this.canPlaySfx()) {
      const ctx = this.getContext();
      if (ctx && this.sfxGain) {
        clashWoodenClick(ctx, this.sfxGain, ctx.currentTime);
        return;
      }
    }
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
   * Realistic ASMR water-pouring SFX inspired by top Water Sort puzzle games:
   * Combines a droplet-textured liquid stream with a dense cloud of organic
   * Minnaert-resonance micro-bubbles (14–26 irregular upward-chirping droplets).
   *
   * - `targetStartLen === 0` (Empty glass tube): starts with hollow glass-cavity
   *   resonance + deeper echoing glugs + subtle glass-bottom splash contact.
   * - `targetStartLen > 0` (Existing liquid): silky liquid-on-liquid splash with
   *   higher starting pitch proportional to fill level + sparkling surface bubbles.
   */
  playPour(durationMs: number, targetStartLen = 0, capacity = 4): void {
    if (!this.canPlaySfx()) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const durSec = Math.max(0.3, Math.min(0.8, durationMs / 1000));
    const isEmpty = targetStartLen <= 0;
    const fillRatio = Math.max(0, Math.min(0.95, targetStartLen / Math.max(1, capacity)));

    const schedulePour = () => {
      if (this.disposed || !this.ctx || !this.sfxGain) return;
      const now = ctx.currentTime + 0.035;

      // 1. Droplet-textured water stream through sweeping glass-cavity filter
      const src = this.trackNode(ctx.createBufferSource());
      src.buffer = this.getNoiseBuffer(ctx);
      src.loop = true;

      // Randomize start offset so every single pour sounds subtly unique
      const offset = Math.random() * 0.5;

      const hpFilter = this.trackNode(ctx.createBiquadFilter());
      hpFilter.type = 'highpass';
      hpFilter.frequency.value = isEmpty ? 260 : 420;

      const cavityFilter = this.trackNode(ctx.createBiquadFilter());
      cavityFilter.type = 'bandpass';
      if (isEmpty) {
        // Hollow empty glass cylinder resonance climbing as bottom fills
        cavityFilter.frequency.setValueAtTime(380, now);
        cavityFilter.frequency.exponentialRampToValueAtTime(860, now + durSec * 0.92);
        cavityFilter.Q.value = 3.8;
      } else {
        // Shorter air column above existing liquid -> higher, smoother water resonance
        const startF = 680 + fillRatio * 580;
        const endF = Math.min(2400, startF + 620);
        cavityFilter.frequency.setValueAtTime(startF, now);
        cavityFilter.frequency.exponentialRampToValueAtTime(endF, now + durSec * 0.92);
        cavityFilter.Q.value = 2.2;
      }

      const streamGain = this.trackNode(ctx.createGain());
      streamGain.gain.setValueAtTime(0.0001, now);
      streamGain.gain.linearRampToValueAtTime(isEmpty ? 0.34 : 0.28, now + 0.05);
      streamGain.gain.setValueAtTime(isEmpty ? 0.3 : 0.26, now + durSec * 0.72);
      streamGain.gain.exponentialRampToValueAtTime(0.0001, now + durSec);

      src.connect(hpFilter);
      hpFilter.connect(cavityFilter);
      cavityFilter.connect(streamGain);
      streamGain.connect(this.sfxGain);

      src.onended = () => {
        this.untrackAndDisconnect([src, hpFilter, cavityFilter, streamGain]);
      };

      try {
        src.start(now, offset);
        src.stop(now + durSec + 0.04);
      } catch {
        this.untrackAndDisconnect([src, hpFilter, cavityFilter, streamGain]);
      }

      // 2. Dense Minnaert Micro-Bubble Cloud (what makes pouring sound truly like WATER!)
      const bubbleCount = Math.max(14, Math.min(26, Math.round(durSec * 34)));
      let cursor = 0.025;
      const usableDur = durSec * 0.86;

      for (let i = 0; i < bubbleCount; i++) {
        // Organic irregular spacing (clusters + tiny natural pauses)
        const avgStep = usableDur / bubbleCount;
        const step = avgStep * (0.45 + Math.random() * 1.15);
        cursor = Math.min(usableDur, cursor + step);
        const progress = cursor / usableDur;

        // Bell-curve loudness envelope across the pour
        const envShape = Math.sin(progress * Math.PI);
        const vol = (0.045 + envShape * 0.085) * (0.7 + Math.random() * 0.55);

        if (isEmpty) {
          // Empty glass tube: deeper hollow glugs at start -> climbing liquid bubbles
          const centerFreq = 310 + progress * 480;
          const scatter = 0.8 + Math.random() * 0.45;
          const f0 = centerFreq * scatter;
          const f1 = f0 * (1.28 + Math.random() * 0.28);
          const bDur = 0.022 + Math.random() * 0.026;
          this.playTone(f0, f1, bDur, cursor, 'sine', vol);
        } else {
          // Existing liquid: higher, rounder, sparkling water-on-water droplets
          const baseStart = 540 + fillRatio * 520;
          const centerFreq = baseStart + progress * (520 + fillRatio * 240);
          const scatter = 0.82 + Math.random() * 0.42;
          const f0 = centerFreq * scatter;
          const f1 = f0 * (1.22 + Math.random() * 0.24);
          const bDur = 0.015 + Math.random() * 0.02;
          this.playTone(f0, f1, bDur, cursor, 'sine', vol * 0.92);
        }
      }

      // 3. Distinctive start/end character
      if (isEmpty) {
        // Subtle hollow glass-bottom first splash contact
        this.playTone(420, 290, 0.045, 0.03, 'sine', 0.12);
        this.playTone(1180, 960, 0.024, 0.03, 'triangle', 0.045);
      } else {
        // Delicate final liquid surface drip at end of pour
        const finalF = 920 + fillRatio * 550;
        this.playTone(finalF, finalF * 1.32, 0.028, usableDur + 0.03, 'sine', 0.09);
      }
    };

    if (ctx.state === 'suspended') {
      void ctx.resume().then(schedulePour).catch(() => {});
    } else {
      schedulePour();
    }
  }

  playTubeSolved(): void {
    if (this.canPlaySfx()) {
      const ctx = this.getContext();
      if (ctx && this.sfxGain) clashWoodblock(ctx, this.sfxGain, ctx.currentTime, 620, 0.22);
    }
    this.playTone(220, 540, 0.065, 0, 'sine', 0.28);
    this.playTone(587.33, 587.33, 0.24, 0.05, 'triangle', 0.24);
    this.playTone(880, 880, 0.28, 0.11, 'sine', 0.22);
    this.playTone(1174.66, 1174.66, 0.36, 0.17, 'sine', 0.2);
  }

  playWin(): void {
    if (this.canPlaySfx()) {
      const ctx = this.getContext();
      if (ctx && this.sfxGain) clashVictoryFanfare(ctx, this.sfxGain, ctx.currentTime, this.noiseBuffer);
    }
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((freq, idx) => {
      this.playTone(freq, freq, 0.28 + idx * 0.04, idx * 0.085, 'triangle', 0.26);
      this.playTone(freq * 2, freq * 2, 0.2, idx * 0.085 + 0.015, 'sine', 0.1);
    });
  }

  playUndo(): void {
    if (this.canPlaySfx()) {
      const ctx = this.getContext();
      if (ctx && this.sfxGain) clashWhoosh(ctx, this.sfxGain, ctx.currentTime, this.noiseBuffer, false, 0.18);
    }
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
