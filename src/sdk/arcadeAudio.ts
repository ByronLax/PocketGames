export type BgmStyle =
  | 'bouncy'
  | 'lofi'
  | 'synthwave'
  | 'dreamy'
  | 'funky'
  | 'zen'
  | 'clash'
  | 'lagoon'
  | 'vault'
  | 'storybook';

export interface BgmPalette {
  chords: number[][];
  cutoff: number;
  arp: number[];
}

export const COZY_PALETTES: Record<string, BgmPalette> = {
  sunny: {
    chords: [
      [174.61, 220.0, 261.63, 329.63],
      [146.83, 220.0, 261.63, 349.23],
      [233.08, 293.66, 349.23, 440.0],
      [130.81, 196.0, 220.0, 261.63],
    ],
    cutoff: 1850,
    arp: [440.0, 523.25, 587.33, 659.25],
  },
  pastel: {
    chords: [
      [196.0, 246.94, 293.66, 369.99],
      [164.81, 196.0, 246.94, 293.66],
      [130.81, 196.0, 246.94, 329.63],
      [146.83, 220.0, 246.94, 293.66],
    ],
    cutoff: 2050,
    arp: [587.33, 739.99, 659.25, 587.33],
  },
  neon: {
    chords: [
      [146.83, 220.0, 277.18, 369.99],
      [123.47, 185.0, 246.94, 293.66],
      [196.0, 246.94, 293.66, 369.99],
      [220.0, 277.18, 329.63, 369.99],
    ],
    cutoff: 2250,
    arp: [440.0, 554.37, 587.33, 493.88],
  },
  ocean: {
    chords: [
      [155.56, 196.0, 233.08, 293.66],
      [130.81, 155.56, 196.0, 233.08],
      [207.65, 261.63, 311.13, 392.0],
      [233.08, 293.66, 349.23, 392.0],
    ],
    cutoff: 1700,
    arp: [311.13, 392.0, 466.16, 523.25],
  },
};

const STYLE_INTERVAL_MS: Record<BgmStyle, number> = {
  bouncy: 254,     // 118 BPM joyful acoustic marimba + hand drums
  lofi: 300,       // 100 BPM warm tavern Rhodes + plucked bass & snare
  synthwave: 234,  // 128 BPM heroic arcade brass-synth march
  dreamy: 295,     // 102 BPM sparkling fantasy harp & celesta waltz
  funky: 266,      // 113 BPM lively village bass & plucked chords
  zen: 330,        // 91 BPM cozy storybook lute, flute & shaker
  clash: 262,      // 114 BPM Supercell-inspired village lute, pizzicato & bongo march
  lagoon: 250,     // 120 BPM Bubble Pop: sparkling fairy celesta, pizzicato & pop percussion (B major)
  vault: 306,      // 98 BPM Merge 2048: neo-soul golden vibraphone, upright bass & brush snare (Bb minor)
  storybook: 340,  // 88 BPM Word Swipe: cozy Celtic acoustic guitar, ocarina & soft bodhran (E Dorian)
};

export class ArcadeAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private bgmGain: GainNode | null = null;
  private delaySend: GainNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private muted = false;
  private sfxVolume = 0.85;
  private bgmVolume = 0.44;
  private paletteKey = 'sunny';
  private style: BgmStyle = 'clash';
  private bgmTimer: number | null = null;
  private bgmStep = 0;
  private disposed = false;

  constructor(
    muted: boolean,
    sfxVolume: number,
    bgmVolume: number,
    paletteKey = 'sunny',
    style: BgmStyle = 'clash',
  ) {
    this.muted = muted;
    this.sfxVolume = Math.max(0, Math.min(1, sfxVolume));
    this.bgmVolume = Math.max(0, Math.min(1, bgmVolume));
    this.paletteKey = COZY_PALETTES[paletteKey] ? paletteKey : 'sunny';
    this.style = style;
  }

  private ensureContext(): AudioContext | null {
    if (this.disposed) return null;
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      const ctx = new AC();
      this.ctx = ctx;

      // Studio glue compressor so blasts punch hard without ever clipping!
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.knee.value = 18;
      comp.ratio.value = 4;
      comp.attack.value = 0.004;
      comp.release.value = 0.16;

      this.masterGain = ctx.createGain();
      this.sfxGain = ctx.createGain();
      this.bgmGain = ctx.createGain();
      this.sfxGain.connect(this.masterGain);
      this.bgmGain.connect(this.masterGain);
      this.masterGain.connect(comp);
      comp.connect(ctx.destination);

      // Warm studio room echo bus for acoustic harp/lute/bell tails!
      const delay = ctx.createDelay(1.0);
      delay.delayTime.value = 0.31;
      const fb = ctx.createGain();
      fb.gain.value = 0.26;
      const wet = ctx.createGain();
      wet.gain.value = 0.38;
      this.delaySend = ctx.createGain();
      this.delaySend.connect(delay);
      delay.connect(fb);
      fb.connect(delay);
      delay.connect(wet);
      wet.connect(this.bgmGain);

      // Rich filtered transient noise buffer for hand drums, whooshes & blasts
      const len = Math.floor(ctx.sampleRate * 0.7);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.noiseBuf = buf;

      this.applyGains();
    }
    return this.ctx;
  }

  private applyGains(): void {
    if (!this.ctx || !this.masterGain || !this.sfxGain || !this.bgmGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 1, now, 0.025);
    this.sfxGain.gain.setTargetAtTime(this.sfxVolume * 1.05, now, 0.025);
    this.bgmGain.gain.setTargetAtTime(this.bgmVolume * 0.36, now, 0.05);
  }

  unlock(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') void ctx.resume();
    this.startBgm();
  }

  setPalette(key: string): void {
    this.paletteKey = COZY_PALETTES[key] ? key : 'sunny';
  }

  setStyle(style: BgmStyle): void {
    if (this.style === style) return;
    this.style = style;
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
      this.startBgm();
    }
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    this.applyGains();
  }

  setSfxVolume(v: number): void {
    this.sfxVolume = Math.max(0, Math.min(1, v));
    this.applyGains();
  }

  setBgmVolume(v: number): void {
    this.bgmVolume = Math.max(0, Math.min(1, v));
    this.applyGains();
  }

  suspend(): void {
    if (this.ctx && this.ctx.state === 'running') void this.ctx.suspend();
  }

  resume(): void {
    if (this.ctx && this.ctx.state === 'suspended' && !this.disposed) void this.ctx.resume();
  }

  private playVoice(
    ctx: AudioContext,
    dest: AudioNode,
    freq: number,
    type: OscillatorType,
    start: number,
    attack: number,
    dur: number,
    peak: number,
    echo = false,
  ): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(40, freq), start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(peak, start + attack);
    gain.gain.exponentialRampToValueAtTime(0.0008, start + dur);
    osc.connect(gain);
    gain.connect(dest);
    if (echo && this.delaySend) gain.connect(this.delaySend);
    osc.start(start);
    osc.stop(start + dur + 0.04);
  }

  /** Warm acoustic plucked lute / marimba / pizzicato voice (Supercell signature!) */
  private playPluck(
    ctx: AudioContext,
    dest: AudioNode,
    freq: number,
    start: number,
    dur: number,
    peak: number,
    echo = true,
  ): void {
    this.playVoice(ctx, dest, freq, 'triangle', start, 0.004, dur, peak, echo);
    this.playVoice(ctx, dest, freq * 2, 'sine', start, 0.002, dur * 0.45, peak * 0.34, false);
  }

  /** Warm hand-drum / bongo / woodblock percussion hit */
  private playWoodblock(ctx: AudioContext, dest: AudioNode, start: number, pitch = 680, peak = 0.14): void {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(pitch, start);
    osc.frequency.exponentialRampToValueAtTime(pitch * 0.72, start + 0.045);
    g.gain.setValueAtTime(peak, start);
    g.gain.exponentialRampToValueAtTime(0.0008, start + 0.06);
    osc.connect(g);
    g.connect(dest);
    osc.start(start);
    osc.stop(start + 0.07);
  }

  private kick(ctx: AudioContext, dest: AudioNode, start: number, peak = 0.22): void {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(155, start);
    osc.frequency.exponentialRampToValueAtTime(42, start + 0.11);
    g.gain.setValueAtTime(peak, start);
    g.gain.exponentialRampToValueAtTime(0.001, start + 0.15);
    osc.connect(g);
    g.connect(dest);
    osc.start(start);
    osc.stop(start + 0.17);
  }

  private noise(
    ctx: AudioContext,
    dest: AudioNode,
    start: number,
    dur: number,
    peak: number,
    type: BiquadFilterType,
    freq: number,
    endFreq?: number,
  ): void {
    if (!this.noiseBuf) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(freq, start);
    if (endFreq && endFreq !== freq) {
      f.frequency.exponentialRampToValueAtTime(Math.max(60, endFreq), start + dur);
    }
    const g = ctx.createGain();
    g.gain.setValueAtTime(peak, start);
    g.gain.exponentialRampToValueAtTime(0.0008, start + dur);
    src.connect(f);
    f.connect(g);
    g.connect(dest);
    src.start(start);
    src.stop(start + dur + 0.03);
  }

  private startBgm(): void {
    if (this.bgmTimer !== null || this.disposed) return;
    const intervalMs = STYLE_INTERVAL_MS[this.style] ?? 275;

    const tickStep = () => {
      if (this.disposed || this.muted || this.bgmVolume <= 0.001) return;
      const ctx = this.ctx;
      if (!ctx || ctx.state !== 'running' || !this.bgmGain) return;

      const pal = COZY_PALETTES[this.paletteKey] ?? COZY_PALETTES.sunny;
      const step = this.bgmStep;
      this.bgmStep += 1;
      const now = ctx.currentTime;

      const flt = ctx.createBiquadFilter();
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(pal.cutoff, now);
      flt.connect(this.bgmGain);

      const bar = Math.floor(step / 8) % pal.chords.length;
      const sub = step % 8;
      const chord = pal.chords[bar];

      if (this.style === 'clash') {
        // Supercell Village Adventure Groove: acoustic lute + pizzicato bass + bongo/woodblock + horn swell!
        if (sub === 0 || sub === 4) {
          this.playPluck(ctx, flt, chord[0] * 0.5, now, 0.36, 0.24, false);
          this.kick(ctx, this.bgmGain, now, 0.18);
        }
        if (sub === 0) {
          // Warm acoustic brass/pad chord foundation
          chord.slice(1, 3).forEach((f) => this.playVoice(ctx, flt, f, 'triangle', now, 0.08, 1.5, 0.065, true));
        }
        // Bouncy plucked lute melody pattern
        const melMap: Record<number, number> = { 0: 0, 2: 2, 3: 1, 5: 3, 6: 2 };
        if (melMap[sub] !== undefined) {
          const note = pal.arp[(melMap[sub] + bar) % pal.arp.length];
          this.playPluck(ctx, flt, note, now, 0.24, 0.125, true);
        }
        // Crisp woodblock & shaker off-beats
        if (sub === 2 || sub === 6) this.playWoodblock(ctx, this.bgmGain, now, sub === 2 ? 720 : 880, 0.085);
        this.noise(ctx, this.bgmGain, now, 0.024, sub % 2 === 1 ? 0.032 : 0.015, 'highpass', 7600);
      } else if (this.style === 'bouncy') {
        // Bubble Pop: 118 BPM joyful acoustic marimba + bongo & woodblock groove!
        if (sub === 0 || sub === 4) {
          this.playPluck(ctx, flt, chord[0] * 0.5, now, 0.28, 0.24, false);
          this.kick(ctx, this.bgmGain, now, 0.2);
        }
        if (sub === 0 || sub === 3) {
          chord.slice(1).forEach((f, i) => {
            this.playPluck(ctx, flt, f, now + i * 0.018, 0.32, 0.085, true);
          });
        }
        const hopMap: Record<number, number> = { 0: 0, 2: 2, 3: 1, 5: 3, 6: 2, 7: 1 };
        if (hopMap[sub] !== undefined) {
          const note = pal.arp[(hopMap[sub] + bar) % pal.arp.length];
          this.playPluck(ctx, flt, note, now, 0.2, 0.13, true);
        }
        if (sub === 2 || sub === 6) this.playWoodblock(ctx, this.bgmGain, now, sub === 2 ? 780 : 940, 0.08);
        this.noise(ctx, this.bgmGain, now, 0.025, sub % 2 === 1 ? 0.036 : 0.018, 'highpass', 7800);
      } else if (this.style === 'lofi') {
        // Merge 2048: 100 BPM warm tavern Rhodes + plucked cello bass + crisp wood-snare groove
        if (sub === 0) {
          chord.forEach((f, i) => {
            this.playVoice(ctx, flt, f, i === 0 ? 'sine' : 'triangle', now + i * 0.028, 0.04, 1.7, i === 0 ? 0.2 : 0.095, true);
          });
        }
        if (sub === 0 || sub === 5) {
          this.playPluck(ctx, flt, chord[0] * 0.5, now, 0.42, 0.22, false);
          this.kick(ctx, this.bgmGain, now, 0.18);
        }
        if (sub === 2 || sub === 6) {
          this.playWoodblock(ctx, this.bgmGain, now, 620, 0.08);
          this.noise(ctx, this.bgmGain, now, 0.055, 0.05, 'bandpass', 2000);
        }
        if (sub === 2 || sub === 4 || sub === 7) {
          const note = pal.arp[(sub + bar) % pal.arp.length];
          this.playPluck(ctx, flt, note, now, 0.34, 0.105, true);
        }
        this.noise(ctx, this.bgmGain, now, 0.025, 0.022, 'highpass', 8200);
      } else if (this.style === 'synthwave') {
        const bassFreq = sub % 2 === 0 ? chord[0] * 0.5 : chord[0];
        this.playVoice(ctx, flt, bassFreq, 'sawtooth', now, 0.005, 0.16, 0.14);
        this.playPluck(ctx, flt, chord[sub % chord.length] * 2, now, 0.18, 0.095, true);
        if (sub % 2 === 0) this.kick(ctx, this.bgmGain, now, 0.2);
        if (sub === 2 || sub === 6) this.noise(ctx, this.bgmGain, now, 0.09, 0.08, 'bandpass', 2100);
      } else if (this.style === 'dreamy') {
        const b6 = Math.floor(step / 6) % pal.chords.length;
        const s6 = step % 6;
        const c6 = pal.chords[b6];
        if (s6 === 0) {
          this.playVoice(ctx, flt, c6[0] * 0.5, 'sine', now, 0.03, 1.3, 0.18);
          this.playPluck(ctx, flt, pal.arp[b6 % pal.arp.length] * 1.5, now, 0.65, 0.1, true);
        } else if (s6 === 2 || s6 === 4) {
          c6.slice(1, 3).forEach((f) => this.playPluck(ctx, flt, f * 1.5, now, 0.5, 0.075, true));
        } else if (s6 === 3 || s6 === 5) {
          this.playPluck(ctx, flt, pal.arp[(b6 + s6) % pal.arp.length] * 2, now, 0.38, 0.065, true);
        }
      } else if (this.style === 'funky') {
        if (sub % 2 === 0) {
          const walkMult = [0.5, 0.5625, 0.625, 0.75][(sub / 2) % 4];
          this.playPluck(ctx, flt, chord[0] * walkMult, now, 0.28, 0.22, false);
        }
        if (sub === 0 || sub === 3 || sub === 6) {
          chord.slice(1).forEach((f) => this.playPluck(ctx, flt, f, now, 0.22, 0.095, true));
        }
        if (sub === 0 || sub === 4) this.kick(ctx, this.bgmGain, now, 0.19);
        if (sub === 2 || sub === 6) this.playWoodblock(ctx, this.bgmGain, now, 760, 0.085);
        if (sub === 5) this.playPluck(ctx, flt, pal.arp[bar % pal.arp.length], now, 0.24, 0.115, true);
      } else if (this.style === 'lagoon') {
        // BUBBLE POP: 120 BPM Fairy Lagoon Celesta, Pizzicato Strings & Pop Percussion (B - G#m - E - F#)
        const chords = [
          [246.94, 311.13, 369.99, 493.88], // Bmaj7
          [207.65, 246.94, 311.13, 369.99], // G#m7
          [164.81, 207.65, 246.94, 311.13], // Emaj7
          [185.0, 233.08, 277.18, 369.99],  // F#6
        ];
        const celesta = [739.99, null, 987.77, 932.33, 739.99, null, 622.25, null];
        const ch = chords[bar % chords.length];
        if (sub === 0 || sub === 4) {
          this.playPluck(ctx, flt, ch[0] * 0.5, now, 0.24, 0.2, false);
          this.kick(ctx, this.bgmGain, now, 0.16);
        }
        if (sub === 2 || sub === 6) {
          this.playWoodblock(ctx, this.bgmGain, now, sub === 2 ? 960 : 1180, 0.085);
          this.playPluck(ctx, flt, ch[2], now, 0.18, 0.08, true);
        }
        const cn = celesta[sub];
        if (cn) {
          this.playVoice(ctx, flt, cn * (bar % 2 === 1 ? 0.891 : 1), 'sine', now, 0.004, 0.36, 0.125, true);
          this.playVoice(ctx, flt, cn * 2 * (bar % 2 === 1 ? 0.891 : 1), 'sine', now, 0.002, 0.16, 0.045, false);
        }
        if (sub % 2 === 1) this.noise(ctx, this.bgmGain, now, 0.022, 0.024, 'highpass', 8800);
      } else if (this.style === 'vault') {
        // MERGE 2048: 98 BPM Golden Vault Neo-Soul Vibraphone, Deep Upright Bass & Brush Snare (Bb minor)
        const chords = [
          [116.54, 174.61, 207.65, 261.63], // Bbm9
          [185.0, 233.08, 277.18, 349.23],  // Gbmaj7
          [138.59, 207.65, 261.63, 311.13], // Dbmaj9
          [174.61, 220.0, 261.63, 311.13],  // F7
        ];
        const vibe = [523.25, null, 622.25, null, 698.46, 622.25, null, 466.16];
        const ch = chords[bar % chords.length];
        if (sub === 0) {
          ch.forEach((f, i) => this.playVoice(ctx, flt, f, 'sine', now + i * 0.032, 0.05, 1.9, i === 0 ? 0.19 : 0.095, true));
        }
        if (sub === 0 || sub === 3 || sub === 5) {
          this.playPluck(ctx, flt, ch[0] * 0.5, now, 0.45, 0.23, false);
        }
        if (sub === 0 || sub === 5) this.kick(ctx, this.bgmGain, now, 0.17);
        if (sub === 2 || sub === 6) this.noise(ctx, this.bgmGain, now, 0.09, 0.06, 'bandpass', 2400);
        const vn = vibe[sub];
        if (vn) {
          this.playVoice(ctx, flt, vn, 'sine', now, 0.008, 0.65, 0.115, true);
          this.playVoice(ctx, flt, vn * 3, 'sine', now, 0.004, 0.18, 0.025, false);
        }
      } else if (this.style === 'storybook') {
        // WORD SWIPE: 88 BPM Cozy Celtic Acoustic Guitar, Warm Ocarina & Soft Bodhran (E Dorian)
        const chords = [
          [164.81, 196.0, 246.94, 329.63],  // Em7
          [196.0, 246.94, 293.66, 392.0],   // G6
          [146.83, 220.0, 293.66, 369.99],  // Dadd9
          [220.0, 277.18, 329.63, 440.0],   // A6
        ];
        const ocarina = [659.25, null, 587.33, 493.88, null, 587.33, 659.25, null];
        const ch = chords[bar % chords.length];
        // Gentle fingerpicked Celtic acoustic guitar arpeggio
        const gNote = ch[sub % ch.length] * (sub >= 4 ? 2 : 1);
        this.playPluck(ctx, flt, gNote, now, 0.52, 0.095, true);
        if (sub === 0 || sub === 5) this.kick(ctx, this.bgmGain, now, 0.13);
        const fn = ocarina[sub];
        if (fn && (bar % 2 === 0 || sub < 4)) {
          // Warm breathy ocarina flute voice
          this.playVoice(ctx, flt, fn, 'sine', now, 0.055, 0.58, 0.105, true);
          this.noise(ctx, flt, now, 0.12, 0.014, 'bandpass', 2600);
        }
      } else {
        // Word Swipe fallback ('zen'): 91 BPM sparkling storybook acoustic harp, flute & soft shaker!
        if (sub === 0) {
          chord.slice(0, 3).forEach((f, i) => {
            this.playVoice(ctx, flt, f, 'sine', now + i * 0.045, 0.07, 2.0, i === 0 ? 0.18 : 0.09, true);
          });
        }
        if (sub % 2 === 0) {
          const harpNote = chord[(sub / 2) % chord.length] * 2;
          this.playPluck(ctx, flt, harpNote, now, 0.62, 0.095, true);
        }
        if (sub === 3 || sub === 7) {
          this.playPluck(ctx, flt, pal.arp[(bar + sub) % pal.arp.length] * 1.5, now, 0.52, 0.07, true);
        }
        if (sub === 2 || sub === 6) this.noise(ctx, this.bgmGain, now, 0.03, 0.02, 'highpass', 7200);
      }
    };

    tickStep();
    this.bgmTimer = window.setInterval(tickStep, intervalMs);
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

  /** Signature Supercell tactile wooden-stone UI tap! */
  click(): void {
    this.withSfx((ctx, dest, now) => {
      this.playWoodblock(ctx, dest, now, 840, 0.22);
      this.playVoice(ctx, dest, 1260, 'triangle', now + 0.006, 0.002, 0.045, 0.09);
    });
  }

  /** Crisp animation whoosh for swaps, slides, launches & modal transitions! */
  whoosh(up = true): void {
    this.withSfx((ctx, dest, now) => {
      this.noise(ctx, dest, now, 0.14, 0.16, 'bandpass', up ? 650 : 1850, up ? 2400 : 520);
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(up ? 260 : 540, now);
      osc.frequency.exponentialRampToValueAtTime(up ? 640 : 210, now + 0.12);
      g.gain.setValueAtTime(0.11, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      osc.connect(g);
      g.connect(dest);
      osc.start(now);
      osc.stop(now + 0.15);
    });
  }

  /** Solid carved-stone / timber landing thud! */
  thud(pitch = 120): void {
    this.withSfx((ctx, dest, now) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(pitch * 1.4, now);
      osc.frequency.exponentialRampToValueAtTime(pitch * 0.45, now + 0.09);
      g.gain.setValueAtTime(0.28, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      osc.connect(g);
      g.connect(dest);
      osc.start(now);
      osc.stop(now + 0.13);
      this.noise(ctx, dest, now, 0.04, 0.11, 'lowpass', 900);
    });
  }

  tone(
    startFreq: number,
    endFreq: number,
    dur = 0.1,
    type: OscillatorType = 'sine',
    vol = 0.22,
  ): void {
    this.withSfx((ctx, dest, now) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(40, startFreq), now);
      if (endFreq !== startFreq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + dur);
      }
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur + 0.02);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + dur + 0.04);
      this.playVoice(ctx, dest, Math.max(40, endFreq) * 2, 'sine', now, 0.003, dur * 0.72, vol * 0.24);
    });
  }

  /** Juicy bubble / tile / gem pop with crisp acoustic overtone! */
  pop(step = 0): void {
    const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98];
    const f = scale[Math.min(scale.length - 1, Math.max(0, step))];
    this.withSfx((ctx, dest, now) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f * 0.58, now);
      osc.frequency.exponentialRampToValueAtTime(f * 1.38, now + 0.072);
      g.gain.setValueAtTime(0.25, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.connect(g);
      g.connect(dest);
      osc.start(now);
      osc.stop(now + 0.14);
      this.playPluck(ctx, dest, f, now, 0.2, 0.17, false);
      this.noise(ctx, dest, now, 0.032, 0.11, 'highpass', 3600);
    });
  }

  /** Authentic Clash of Clans Mortar / Bomb Explosion (Sub-boom + Crackle + Debris + Sparkle!) */
  blast(intensity = 1): void {
    this.withSfx((ctx, dest, now) => {
      // 1. Deep cannon/mortar sub-bass impact drop
      const sub = ctx.createOscillator();
      const sg = ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(160 * Math.min(1.2, intensity), now);
      sub.frequency.exponentialRampToValueAtTime(34, now + 0.28);
      sg.gain.setValueAtTime(0.44 * Math.min(1.25, intensity), now);
      sg.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
      sub.connect(sg);
      sg.connect(dest);
      sub.start(now);
      sub.stop(now + 0.36);

      // 2. Crunchy cartoon explosion roar (sweeping low-pass noise!)
      this.noise(ctx, dest, now, 0.38, 0.32, 'lowpass', 2400, 320);
      // 3. Flying timber/stone debris crackle pops
      this.playWoodblock(ctx, dest, now + 0.05, 520, 0.16);
      this.playWoodblock(ctx, dest, now + 0.11, 740, 0.12);
      // 4. Supercell magical elixir/gold victory chime tail
      [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((f, i) => {
        this.playPluck(ctx, dest, f, now + 0.035 + i * 0.038, 0.28, 0.14, false);
      });
    });
  }

  /** Iconic Clash of Clans staggered Star-Slam victory chime (index 0, 1, 2) */
  starSlam(index = 0): void {
    const freqs = [587.33, 739.99, 880.0];
    const f = freqs[Math.min(2, Math.max(0, index))];
    this.withSfx((ctx, dest, now) => {
      this.thud(140 + index * 25);
      this.playPluck(ctx, dest, f, now + 0.015, 0.45, 0.24, false);
      this.playVoice(ctx, dest, f * 1.5, 'sine', now + 0.02, 0.004, 0.35, 0.14);
    });
  }

  noteStep(step: number, type: OscillatorType = 'triangle'): void {
    const scale = [392.0, 440.0, 493.88, 523.25, 587.33, 659.25, 783.99, 880.0, 987.77, 1046.5, 1174.66, 1318.51];
    const f = scale[Math.min(scale.length - 1, Math.max(0, step))];
    this.withSfx((ctx, dest, now) => {
      this.playVoice(ctx, dest, f, type, now, 0.003, 0.19, 0.22);
      this.playVoice(ctx, dest, f * 2, 'sine', now + 0.008, 0.002, 0.14, 0.09);
      this.playWoodblock(ctx, dest, now, 920 + step * 35, 0.075);
    });
  }

  /** Heroic Clash of Clans Brass & Harp Victory Fanfare! */
  fanfare(): void {
    this.withSfx((ctx, dest, now) => {
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
      notes.forEach((freq, i) => {
        const t = now + i * 0.082;
        this.playPluck(ctx, dest, freq, t, 0.48, 0.22, false);
        this.playVoice(ctx, dest, freq * 0.5, 'triangle', t, 0.012, 0.44, 0.13);
      });
      this.kick(ctx, dest, now, 0.24);
      this.kick(ctx, dest, now + 0.32, 0.28);
      this.noise(ctx, dest, now + 0.42, 0.45, 0.06, 'highpass', 6200);
    });
  }

  fail(): void {
    this.withSfx((ctx, dest, now) => {
      [392.0, 349.23, 311.13, 261.63].forEach((freq, i) => {
        const t = now + i * 0.13;
        this.playVoice(ctx, dest, freq, 'triangle', t, 0.008, 0.34, 0.2);
        this.playVoice(ctx, dest, freq * 0.5, 'sine', t, 0.01, 0.3, 0.1);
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
    this.delaySend = null;
    this.noiseBuf = null;
  }
}
