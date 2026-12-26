import type { BbBlockStyleId } from './themes';
import {
  clashWoodenClick,
  clashWhoosh,
  clashMortarBlast,
  clashWoodblock,
} from '../../sdk/clashSfx';

/**
 * Dedicated Web Audio synthesizer for Block Blast.
 * Synthesizes style-specific tactile pop, place, snap-back, clear chimes,
 * combo fanfares, revive sparkle, game-over SFX, AND a cozy upbeat arcade
 * background music groove with independent Music (BGM) and SFX volume buses.
 */
export class BlockBlastAudio {
  private ctx: AudioContext | null = null;
  private sfxGain: GainNode | null = null;
  private sfxEcho: DelayNode | null = null;
  private sfxEchoFb: GainNode | null = null;
  private bgmGain: GainNode | null = null;
  private bgmFilter: BiquadFilterNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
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

  // 116 BPM Royal Cobalt Calypso & Woody Xylophone Bounce: Ebmaj7 -> Cm9 -> Abmaj7 -> Bb13
  private static readonly BGM_CHORDS: readonly (readonly number[])[] = [
    [155.56, 196.0, 233.08, 293.66], // Ebmaj7
    [130.81, 155.56, 196.0, 293.66], // Cm9
    [207.65, 261.63, 311.13, 392.0], // Abmaj7
    [233.08, 293.66, 349.23, 392.0], // Bb13
  ];
  private static readonly BGM_MELODY: readonly (number | null)[] = [
    622.25, null, 783.99, 698.46, null, 622.25, 587.33, null,
    523.25, null, 622.25, null, 698.46, 587.33, null, null,
    830.61, null, 783.99, 698.46, 622.25, null, 523.25, null,
    587.33, 622.25, null, 698.46, 622.25, null, null, null,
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
        : Math.max(0, Math.min(1, this.getSfxVolume())) * 0.9;
      this.sfxGain.connect(this.ctx.destination);

      // Studio sparkle echo send for rich arcade chimes & blasts
      this.sfxEcho = this.ctx.createDelay(0.45);
      this.sfxEcho.delayTime.value = 0.16;
      this.sfxEchoFb = this.ctx.createGain();
      this.sfxEchoFb.gain.value = 0.22;
      const echoWet = this.ctx.createGain();
      echoWet.gain.value = 0.18;
      this.sfxGain.connect(this.sfxEcho);
      this.sfxEcho.connect(this.sfxEchoFb);
      this.sfxEchoFb.connect(this.sfxEcho);
      this.sfxEcho.connect(echoWet);
      echoWet.connect(this.ctx.destination);

      this.bgmFilter = this.ctx.createBiquadFilter();
      this.bgmFilter.type = 'lowpass';
      this.bgmFilter.frequency.value = 1650;
      this.bgmFilter.Q.value = 0.7;

      this.bgmGain = this.ctx.createGain();
      this.bgmGain.gain.value = this.isGlobalMuted()
        ? 0
        : Math.max(0, Math.min(1, this.getBgmVolume())) * 0.45;

      this.bgmFilter.connect(this.bgmGain);
      this.bgmGain.connect(this.ctx.destination);

      // Shared white-noise burst buffer for crisp hi-hat grooves & blast bursts
      const nLen = Math.floor(this.ctx.sampleRate * 0.25);
      const nb = this.ctx.createBuffer(1, nLen, this.ctx.sampleRate);
      const ch = nb.getChannelData(0);
      for (let i = 0; i < nLen; i++) ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (nLen * 0.3));
      this.noiseBuf = nb;
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private ensureBgmLoop(): void {
    if (this.disposed || this.bgmTimerId !== null) return;
    const stepMs = 258; // 116 BPM Royal Cobalt Calypso Xylophone Groove
    this.bgmTimerId = window.setInterval(() => {
      if (this.disposed || !this.canPlayBgm()) return;
      const ctx = this.ctx;
      if (!ctx || ctx.state !== 'running' || !this.bgmFilter) return;

      const idx = this.bgmStep % BlockBlastAudio.BGM_MELODY.length;
      this.bgmStep++;

      const chord =
        BlockBlastAudio.BGM_CHORDS[
          Math.floor(idx / 8) % BlockBlastAudio.BGM_CHORDS.length
        ];

      // Lush chord pad on bar downbeat
      if (idx % 8 === 0) {
        chord.forEach((freq, nIdx) => {
          this.playBgmNote(
            ctx,
            freq * this.themePitch,
            2.1,
            nIdx === 0 ? 'sine' : 'triangle',
            nIdx === 0 ? 0.16 : 0.085,
            nIdx * 0.025,
            0.14
          );
        });
      }

      // Bouncy bass pulse + soft kick thump on beats 0 & 4
      if (idx % 4 === 0) {
        this.playBgmNote(ctx, chord[0] * 0.5 * this.themePitch, 0.24, 'triangle', 0.17, 0, 0.01);
        this.playBgmKick(ctx, 0.14);
      } else if (idx % 4 === 2) {
        // Off-beat bouncy octave bass + crisp hi-hat shaker
        this.playBgmNote(ctx, chord[1] * 0.5 * this.themePitch, 0.18, 'sine', 0.11, 0, 0.01);
        this.playBgmHat(ctx, 0.045);
      } else if (idx % 2 === 1) {
        this.playBgmHat(ctx, 0.024);
      }

      // Sparkling marimba/bell melody pluck
      const mel = BlockBlastAudio.BGM_MELODY[idx];
      if (mel !== null) {
        this.playBgmNote(ctx, mel * this.themePitch, 0.55, 'triangle', 0.14, 0, 0.012);
        this.playBgmNote(ctx, mel * this.themePitch * 2, 0.18, 'sine', 0.048, 0, 0.008);
      } else if (idx % 4 === 3) {
        // Sparkling arpeggio grace note
        const arp = chord[(idx % 3) + 1] * 2;
        this.playBgmNote(ctx, arp * this.themePitch, 0.2, 'sine', 0.055, 0, 0.01);
      }
    }, stepMs);
  }

  private playBgmKick(ctx: AudioContext, vol: number): void {
    if (!this.bgmGain || this.disposed) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(115, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.09);
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
    osc.connect(g);
    g.connect(this.bgmGain);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  private playBgmHat(ctx: AudioContext, vol: number): void {
    if (!this.bgmGain || !this.noiseBuf || this.disposed) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 6200;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
    src.connect(hp);
    hp.connect(g);
    g.connect(this.bgmGain);
    src.start(now);
    src.stop(now + 0.05);
  }

  private playBlastNoise(vol = 0.26, dur = 0.18): void {
    if (!this.canPlaySfx()) return;
    const ctx = this.getContext();
    if (!ctx || !this.sfxGain || !this.noiseBuf) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1800, now);
    bp.frequency.exponentialRampToValueAtTime(420, now + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.sfxGain);
    src.start(now);
    src.stop(now + dur + 0.02);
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
    if (this.canPlaySfx()) {
      const ctx = this.getContext();
      if (ctx && this.sfxGain) clashWoodblock(ctx, this.sfxGain, ctx.currentTime, 310, 0.16);
    }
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
    if (this.canPlaySfx()) {
      const ctx = this.getContext();
      if (ctx && this.sfxGain) clashWhoosh(ctx, this.sfxGain, ctx.currentTime, this.noiseBuf, false, 0.16);
    }
    this.playTone(320, 175, 0.11, 0, 'sine', 0.18);
  }

  playClear(streak = 1, style: BbBlockStyleId = 'glossy'): void {
    const boost = Math.min(streak - 1, 6);
    const root = 440 * Math.pow(1.06, boost);
    if (this.canPlaySfx()) {
      const ctx = this.getContext();
      if (ctx && this.sfxGain) clashMortarBlast(ctx, this.sfxGain, ctx.currentTime, this.noiseBuf, Math.min(1.2, 0.72 + boost * 0.09));
    }
    this.playBlastNoise(0.22, 0.16);
    this.playTone(140, 52, 0.12, 0, 'sine', 0.28); // sub punch!

    if (style === 'candy') {
      [1, 1.25, 1.5, 1.8].forEach((mult, idx) => {
        this.playTone(root * mult * 0.85, root * mult * 1.25, 0.11, idx * 0.042, 'sine', 0.24);
      });
    } else if (style === 'neon') {
      [1, 1.25, 1.5].forEach((mult, idx) => {
        this.playTone(root * mult, root * mult * 1.12, 0.17, idx * 0.042, 'square', 0.12);
        this.playTone(root * mult * 2, root * mult * 2, 0.14, idx * 0.042, 'sine', 0.12);
      });
    } else if (style === 'wood') {
      [1, 1.25, 1.5].forEach((mult, idx) => {
        this.playTone(root * mult * 0.9, root * mult * 0.88, 0.15, idx * 0.04, 'triangle', 0.3);
        this.playTone(root * mult * 1.8, root * mult * 1.75, 0.07, idx * 0.04, 'sine', 0.14);
      });
    } else if (style === 'kawaii') {
      const hi = root * 1.5;
      [1, 1.2, 1.5, 2].forEach((mult, idx) => {
        this.playTone(hi * mult, hi * mult, 0.26, idx * 0.042, 'sine', 0.2);
      });
    } else {
      this.playTone(root, root * 1.02, 0.2, 0, 'triangle', 0.26);
      this.playTone(root * 1.25, root * 1.26, 0.22, 0.042, 'triangle', 0.24);
      this.playTone(root * 1.5, root * 1.52, 0.28, 0.084, 'sine', 0.26);
      this.playTone(root * 2, root * 2.02, 0.22, 0.12, 'sine', 0.14);
    }
  }

  playCombo(intensity = 2, style: BbBlockStyleId = 'glossy'): void {
    const boost = Math.min(intensity, 7);
    const root = 523.25 * Math.pow(1.055, boost);
    const notes = [root, root * 1.25, root * 1.5, root * 2, root * 2.5];
    if (this.canPlaySfx()) {
      const ctx = this.getContext();
      if (ctx && this.sfxGain) clashMortarBlast(ctx, this.sfxGain, ctx.currentTime, this.noiseBuf, Math.min(1.35, 0.9 + boost * 0.08));
    }
    this.playBlastNoise(0.32, 0.24);
    this.playTone(165, 45, 0.18, 0, 'sine', 0.34);

    if (style === 'candy') {
      notes.forEach((f, idx) => {
        this.playTone(f * 0.85, f * 1.25, 0.15, idx * 0.045, 'sine', 0.24);
      });
    } else if (style === 'neon') {
      notes.forEach((f, idx) => {
        this.playTone(f, f * 1.08, 0.19, idx * 0.045, 'square', 0.12);
        this.playTone(f * 2, f * 2.04, 0.15, idx * 0.045 + 0.015, 'sawtooth', 0.07);
      });
    } else if (style === 'wood') {
      notes.forEach((f, idx) => {
        this.playTone(f * 0.9, f * 0.88, 0.19, idx * 0.045, 'triangle', 0.3);
        this.playTone(f * 1.8, f * 1.75, 0.09, idx * 0.045, 'sine', 0.14);
      });
    } else if (style === 'kawaii') {
      notes.forEach((f, idx) => {
        this.playTone(f * 1.5, f * 1.52, 0.26, idx * 0.045, 'sine', 0.21);
        this.playTone(f * 3, f * 3, 0.14, idx * 0.045 + 0.015, 'sine', 0.08);
      });
    } else {
      notes.forEach((f, idx) => {
        this.playTone(f, f * 1.01, 0.26, idx * 0.048, 'triangle', 0.25);
        this.playTone(f * 2, f * 2, 0.18, idx * 0.048 + 0.012, 'sine', 0.11);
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
    if (!this.canPlaySfx()) return;
    const ctx = this.getContext();
    if (ctx && this.sfxGain) {
      clashWoodenClick(ctx, this.sfxGain, ctx.currentTime);
      return;
    }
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

    for (const bus of [this.sfxGain, this.sfxEcho, this.sfxEchoFb, this.bgmFilter, this.bgmGain]) {
      if (bus) {
        try {
          bus.disconnect();
        } catch {
          // ignore
        }
      }
    }
    this.sfxGain = null;
    this.sfxEcho = null;
    this.sfxEchoFb = null;
    this.bgmFilter = null;
    this.bgmGain = null;
    this.noiseBuf = null;

    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
