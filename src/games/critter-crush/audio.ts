import type { CrushThemeId } from './themes';
import { publicAssetUrl } from '../../sdk/assetUrl';
import {
  clashMortarBlast,
  clashVictoryFanfare,
  clashWhoosh,
  clashWoodblock,
  clashWoodenClick,
} from '../../sdk/clashSfx';

const CORE_VOICE_KEYS = [
  'sweet',
  'tasty',
  'delicious',
  'divine',
  'sugar_crush',
  'mega_blast',
  'sweet_victory',
  'propeller',
  'crown_drop',
  'crate_smash',
  'color_zap',
] as const;
const THEME_VOICE_KEYS: Record<CrushThemeId, readonly string[]> = {
  farm: ['fox_dash', 'bunny_carrot', 'chick_cyclone', 'frog_tongue', 'piggy_wreck', 'owl_beams'],
  space: ['rocket_barrage', 'saturn_saw', 'supernova', 'tractor_beam', 'plasma_cannon', 'meteor_shower'],
  ocean: ['crab_claws', 'whale_wave', 'starfish_shuriken', 'turtle_shell', 'jelly_lightning', 'octopus_whip'],
  pets: ['kitty_slash', 'puppy_bone', 'hamster_ball', 'dino_fire', 'hyper_carrot', 'bear_honey'],
  gems: ['ruby_laser', 'sapphire_icicles', 'topaz_volt', 'emerald_vines', 'prism_refract', 'void_implode'],
  candy: ['soda_geyser', 'sugar_tornado', 'citrus_wheel', 'mint_frost', 'heart_shower', 'pop_rocks'],
};

interface Groove {
  stepMs: number;
  chords: number[][];
  bassType: OscillatorType;
  arpType: OscillatorType;
  leadType: OscillatorType;
  cutoff: number;
  arpPattern: number[];
  leadPattern: number[];
  drums: 'light' | 'pop' | 'soft';
  echo: boolean;
}

// Bright, joyful Candy-Crush / Royal-Match xylophone, marimba, celesta & pizzicato grooves!
const GROOVES: Record<CrushThemeId, Groove> = {
  farm: {
    // 116 BPM sunny marimba + pizzicato storybook kingdom: G - Em - C - D
    stepMs: 258,
    chords: [
      [196.0, 246.94, 293.66, 392.0],
      [164.81, 196.0, 246.94, 329.63],
      [130.81, 164.81, 196.0, 261.63],
      [146.83, 185.0, 220.0, 293.66],
    ],
    bassType: 'triangle',
    arpType: 'sine',
    leadType: 'triangle',
    cutoff: 2900,
    arpPattern: [0, 2, 1, 3, 2, 1, 3, 2],
    leadPattern: [3, -1, 2, 3, -1, 1, 2, 3],
    drums: 'light',
    echo: true,
  },
  candy: {
    // 128 BPM sparkly Candy Wonderland glockenspiel & bounce pop: C - Am - F - G
    stepMs: 234,
    chords: [
      [130.81, 164.81, 196.0, 261.63],
      [110.0, 130.81, 164.81, 220.0],
      [174.61, 220.0, 261.63, 349.23],
      [196.0, 246.94, 293.66, 392.0],
    ],
    bassType: 'triangle',
    arpType: 'sine',
    leadType: 'triangle',
    cutoff: 3400,
    arpPattern: [0, 2, 3, 2, 1, 2, 3, 1],
    leadPattern: [3, 3, -1, 2, 3, -1, 1, 2],
    drums: 'pop',
    echo: true,
  },
  pets: {
    // 122 BPM cheerful celesta & bouncy woodblock pop: F - Dm - Bb - C
    stepMs: 246,
    chords: [
      [174.61, 220.0, 261.63, 349.23],
      [146.83, 174.61, 220.0, 293.66],
      [116.54, 146.83, 174.61, 233.08],
      [130.81, 164.81, 196.0, 261.63],
    ],
    bassType: 'sine',
    arpType: 'sine',
    leadType: 'triangle',
    cutoff: 3300,
    arpPattern: [0, 1, 2, 3, 2, 1, 2, 3],
    leadPattern: [3, 2, -1, 3, 1, -1, 2, 3],
    drums: 'light',
    echo: true,
  },
  ocean: {
    // 104 BPM tropical steel-drum & dreamy lagoon arpeggio: Eb - Cm - Ab - Bb
    stepMs: 288,
    chords: [
      [155.56, 196.0, 233.08, 311.13],
      [130.81, 155.56, 196.0, 261.63],
      [103.83, 130.81, 155.56, 207.65],
      [116.54, 146.83, 174.61, 233.08],
    ],
    bassType: 'sine',
    arpType: 'sine',
    leadType: 'triangle',
    cutoff: 2200,
    arpPattern: [0, 1, 2, 3, 2, 1, 0, 2],
    leadPattern: [-1, 3, -1, 2, 3, -1, 1, -1],
    drums: 'soft',
    echo: true,
  },
  space: {
    // 120 BPM cosmic crystal synth-pop: D - Bm - G - A
    stepMs: 250,
    chords: [
      [146.83, 185.0, 220.0, 293.66],
      [123.47, 146.83, 185.0, 246.94],
      [98.0, 123.47, 146.83, 196.0],
      [110.0, 138.59, 164.81, 220.0],
    ],
    bassType: 'triangle',
    arpType: 'triangle',
    leadType: 'sine',
    cutoff: 2600,
    arpPattern: [0, 1, 2, 3, 3, 2, 1, 2],
    leadPattern: [3, -1, 3, 2, -1, 1, 2, 3],
    drums: 'pop',
    echo: true,
  },
  gems: {
    // 126 BPM enchanted harp & crystal bells: A - F#m - D - E
    stepMs: 238,
    chords: [
      [110.0, 138.59, 164.81, 220.0],
      [92.5, 110.0, 138.59, 185.0],
      [73.42, 92.5, 110.0, 146.83],
      [82.41, 103.83, 123.47, 164.81],
    ],
    bassType: 'triangle',
    arpType: 'sine',
    leadType: 'sine',
    cutoff: 3800,
    arpPattern: [0, 1, 2, 3, 2, 1, 3, 2],
    leadPattern: [3, 2, 3, -1, 1, 2, -1, 3],
    drums: 'pop',
    echo: true,
  },
};

export class CritterCrushAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private bgmGain: GainNode | null = null;
  private delaySend: GainNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private muted = false;
  private sfxVolume = 0.88;
  private bgmVolume = 0.42;
  private themeId: CrushThemeId = 'farm';
  private bgmTimer: number | null = null;
  private bgmStep = 0;
  private disposed = false;
  private voiceCache = new Map<string, AudioBuffer>();
  private voiceLoading = new Map<string, Promise<AudioBuffer | null>>();
  private activeVoiceNode: AudioBufferSourceNode | null = null;
  private activeVoiceGain: GainNode | null = null;

  constructor(muted: boolean, sfxVolume: number, bgmVolume: number, themeId: CrushThemeId) {
    this.muted = muted;
    this.sfxVolume = Math.max(0, Math.min(1, sfxVolume));
    this.bgmVolume = Math.max(0, Math.min(1, bgmVolume));
    this.themeId = themeId;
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
      this.masterGain = ctx.createGain();
      this.sfxGain = ctx.createGain();
      this.bgmGain = ctx.createGain();
      this.sfxGain.connect(this.masterGain);
      this.bgmGain.connect(this.masterGain);
      this.masterGain.connect(ctx.destination);

      const delay = ctx.createDelay(1.0);
      delay.delayTime.value = 0.32;
      const fb = ctx.createGain();
      fb.gain.value = 0.28;
      const wet = ctx.createGain();
      wet.gain.value = 0.42;
      this.delaySend = ctx.createGain();
      this.delaySend.connect(delay);
      delay.connect(fb);
      fb.connect(delay);
      delay.connect(wet);
      wet.connect(this.bgmGain);

      const len = Math.floor(ctx.sampleRate * 0.6);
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
    this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 1, now, 0.03);
    this.sfxGain.gain.setTargetAtTime(this.sfxVolume, now, 0.03);
    this.bgmGain.gain.setTargetAtTime(this.bgmVolume * 0.34, now, 0.06);
  }

  unlock(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') void ctx.resume();
    this.startBgm();
    this.preloadThemeVoices(this.themeId);
  }

  setTheme(themeId: CrushThemeId): void {
    if (this.themeId === themeId) return;
    this.themeId = themeId;
    this.bgmStep = 0;
    if (this.ctx) this.preloadThemeVoices(themeId);
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
      this.startBgm();
    }
  }

  private loadVoiceBuffer(key: string): Promise<AudioBuffer | null> {
    if (this.voiceCache.has(key)) return Promise.resolve(this.voiceCache.get(key)!);
    const pending = this.voiceLoading.get(key);
    if (pending) return pending;
    const ctx = this.ensureContext();
    if (!ctx) return Promise.resolve(null);

    const url = publicAssetUrl(`audio/critter-crush/${key}.mp3`);
    const p = fetch(url)
      .then((res) => (res.ok ? res.arrayBuffer() : null))
      .then((arr) => (arr && !this.disposed ? ctx.decodeAudioData(arr) : null))
      .then((buf) => {
        if (buf) this.voiceCache.set(key, buf);
        this.voiceLoading.delete(key);
        return buf;
      })
      .catch(() => {
        this.voiceLoading.delete(key);
        return null;
      });
    this.voiceLoading.set(key, p);
    return p;
  }

  preloadThemeVoices(themeId: CrushThemeId): void {
    for (const k of CORE_VOICE_KEYS) void this.loadVoiceBuffer(k);
    for (const k of THEME_VOICE_KEYS[themeId] ?? []) void this.loadVoiceBuffer(k);
  }

  /**
   * Plays a studio-mastered Candy-Crush-style spoken voice announcer clip
   * ("Divine!", "Bunny Carrot Blast!", "Saturn Ring Saw!", "Tongue Chomp!", etc.)
   * with smooth anti-overlap fading and brief BGM ducking for crystal clarity!
   */
  playVoice(voiceKey: string, delaySec = 0): void {
    if (this.muted || this.sfxVolume <= 0.001 || this.disposed || !voiceKey) return;
    const playBuf = (buf: AudioBuffer) => {
      this.withSfx((ctx, dest, now) => {
        const startAt = now + Math.max(0, delaySec);
        // Cleanly fade out any previous announcer voice so rapid cascades never sound garbled!
        if (this.activeVoiceNode && this.activeVoiceGain) {
          try {
            this.activeVoiceGain.gain.cancelScheduledValues(now);
            this.activeVoiceGain.gain.setTargetAtTime(0.0001, now, 0.012);
            this.activeVoiceNode.stop(now + 0.04);
          } catch {
            // ignore already stopped
          }
        }

        const src = ctx.createBufferSource();
        src.buffer = buf;
        const vg = ctx.createGain();
        vg.gain.setValueAtTime(1.24, startAt);
        src.connect(vg);
        vg.connect(dest);
        src.start(startAt);
        this.activeVoiceNode = src;
        this.activeVoiceGain = vg;

        // Subtle BGM ducking so the booming Candy Crush announcer punches right through the music!
        if (this.bgmGain && !this.muted && this.bgmVolume > 0.001) {
          const baseBgm = this.bgmVolume * 0.34;
          this.bgmGain.gain.setTargetAtTime(baseBgm * 0.44, startAt, 0.03);
          this.bgmGain.gain.setTargetAtTime(baseBgm, startAt + Math.min(1.85, buf.duration + 0.14), 0.14);
        }
      });
    };

    const cached = this.voiceCache.get(voiceKey);
    if (cached) {
      playBuf(cached);
    } else {
      void this.loadVoiceBuffer(voiceKey).then((buf) => {
        if (buf && !this.disposed) playBuf(buf);
      });
    }
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    this.applyGains();
  }

  setSfxVolume(vol: number): void {
    this.sfxVolume = Math.max(0, Math.min(1, vol));
    this.applyGains();
  }

  setBgmVolume(vol: number): void {
    this.bgmVolume = Math.max(0, Math.min(1, vol));
    this.applyGains();
  }

  suspend(): void {
    if (this.ctx && this.ctx.state === 'running') void this.ctx.suspend();
  }

  resume(): void {
    if (this.ctx && this.ctx.state === 'suspended' && !this.disposed) void this.ctx.resume();
  }

  private voice(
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
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(30, freq), start);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(peak, start + attack);
    g.gain.exponentialRampToValueAtTime(0.0008, start + dur);
    osc.connect(g);
    g.connect(dest);
    if (echo && this.delaySend) g.connect(this.delaySend);
    osc.start(start);
    osc.stop(start + dur + 0.04);
  }

  private sweep(
    ctx: AudioContext,
    dest: AudioNode,
    f1: number,
    f2: number,
    type: OscillatorType,
    start: number,
    dur: number,
    peak: number,
  ): void {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(30, f1), start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, f2), start + dur);
    g.gain.setValueAtTime(0.001, start);
    g.gain.linearRampToValueAtTime(peak, start + Math.min(0.015, dur * 0.25));
    g.gain.exponentialRampToValueAtTime(0.0008, start + dur);
    osc.connect(g);
    g.connect(dest);
    osc.start(start);
    osc.stop(start + dur + 0.03);
  }

  private kick(ctx: AudioContext, dest: AudioNode, start: number, peak: number): void {
    this.sweep(ctx, dest, 155, 42, 'sine', start, 0.14, peak);
  }

  private noise(
    ctx: AudioContext,
    dest: AudioNode,
    start: number,
    dur: number,
    peak: number,
    type: BiquadFilterType,
    freq: number,
    q = 1,
  ): void {
    if (!this.noiseBuf) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(peak, start);
    g.gain.exponentialRampToValueAtTime(0.0008, start + dur);
    src.connect(f);
    f.connect(g);
    g.connect(dest);
    src.start(start);
    src.stop(start + dur + 0.02);
  }

  private startBgm(): void {
    if (this.bgmTimer !== null || this.disposed) return;
    const tick = (): void => {
      if (this.disposed || this.muted || this.bgmVolume <= 0.001) return;
      const ctx = this.ctx;
      if (!ctx || ctx.state !== 'running' || !this.bgmGain) return;
      const g = GROOVES[this.themeId] ?? GROOVES.farm;
      const step = this.bgmStep;
      this.bgmStep += 1;
      const sub = step % 8;
      const bar = Math.floor(step / 8) % g.chords.length;
      const chord = g.chords[bar];
      const now = ctx.currentTime;

      const flt = ctx.createBiquadFilter();
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(g.cutoff, now);
      flt.connect(this.bgmGain);

      // Bouncy pizzicato bass walk
      if (g.drums === 'soft') {
        if (sub === 0 || sub === 4) this.voice(ctx, flt, chord[0], g.bassType, now, 0.02, 0.52, 0.28);
      } else {
        const walk = [1, 1, 1.5, 1, 1, 2, 1.5, 1];
        this.voice(ctx, flt, chord[0] * walk[sub], g.bassType, now, 0.006, 0.19, 0.19);
      }

      // Crisp marimba / glockenspiel arpeggio
      this.voice(ctx, flt, chord[g.arpPattern[sub]] * 2, g.arpType, now, 0.004, 0.16, 0.095, g.echo);

      // Playful celesta lead hook
      const li = g.leadPattern[(sub + bar * 3) % 8];
      if (li >= 0) {
        this.voice(ctx, flt, chord[li] * 4, g.leadType, now, 0.005, 0.22, 0.08, g.echo);
      }

      // Soft studio shaker, Clash woodblock & kick groove
      if (g.drums !== 'soft') {
        if (sub === 0 || sub === 4 || (g.drums === 'pop' && sub === 6)) this.kick(ctx, this.bgmGain, now, 0.2);
        if (sub === 2 || sub === 6) {
          clashWoodblock(ctx, this.bgmGain, now, sub === 2 ? 740 : 900, 0.085);
          this.noise(ctx, this.bgmGain, now, 0.07, 0.055, 'bandpass', 2400, 1.0);
        }
        this.noise(ctx, this.bgmGain, now, 0.028, sub % 2 === 1 ? 0.036 : 0.018, 'highpass', 8200);
      } else if (sub === 0) {
        this.kick(ctx, this.bgmGain, now, 0.12);
      }
    };
    tick();
    this.bgmTimer = window.setInterval(tick, (GROOVES[this.themeId] ?? GROOVES.farm).stepMs);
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

  click(): void {
    this.withSfx((ctx, dest, now) => {
      clashWoodenClick(ctx, dest, now);
    });
  }

  swap(): void {
    this.withSfx((ctx, dest, now) => {
      clashWhoosh(ctx, dest, now, this.noiseBuf, true, 0.16);
    });
  }

  invalid(): void {
    this.withSfx((ctx, dest, now) => {
      this.sweep(ctx, dest, 250, 170, 'triangle', now, 0.1, 0.19);
      this.sweep(ctx, dest, 190, 130, 'triangle', now + 0.07, 0.11, 0.17);
    });
  }

  /**
   * Iconic Candy-Crush juicy wet bubble-pop + ascending xylophone cascade!
   */
  match(combo: number, _pieceType = 0): void {
    // Bright C-major pentatonic climb across 2+ octaves (just like Candy Crush!)
    const scale = [
      523.25, 587.33, 659.25, 783.99, 880.0,
      1046.5, 1174.66, 1318.51, 1567.98, 1760.0,
    ];
    const base = scale[Math.min(scale.length - 1, Math.max(0, combo - 1))];

    this.withSfx((ctx, dest, now) => {
      // 1. Juicy wet bubble-bloop transient
      this.sweep(ctx, dest, base * 0.55, base * 1.35, 'sine', now, 0.08, 0.24);
      // 2. Crisp sparkling marimba/xylophone chime
      this.voice(ctx, dest, base, 'triangle', now, 0.002, 0.22, 0.22);
      this.voice(ctx, dest, base * 2, 'sine', now + 0.008, 0.002, 0.18, 0.1);
      // 3. Sugar-pop crunch sparkle
      this.noise(ctx, dest, now, 0.035, 0.11, 'highpass', 3600);

      // Climbing harmonic chord sparkles on multi-combos!
      if (combo >= 2) this.voice(ctx, dest, base * 1.25, 'sine', now + 0.035, 0.003, 0.22, 0.11);
      if (combo >= 3) {
        this.voice(ctx, dest, base * 1.5, 'triangle', now + 0.07, 0.003, 0.28, 0.12);
        this.voice(ctx, dest, base * 2, 'sine', now + 0.1, 0.003, 0.3, 0.1);
      }
    });
  }

  /**
   * Staged 2-phase bespoke signature sound effect (340ms character anticipation wind-up -> synced 3D strike)
   * paired with its iconic booming Candy Crush announcer voice clip!
   */
  playSignature(soundKind: string, voiceKey?: string): void {
    if (voiceKey) this.playVoice(voiceKey, 0.06);
    this.withSfx((ctx, dest, now) => {
      // Phase 1 (0..0.34s): Expressive musical power-up swell synced to hero wind-up!
      this.sweep(ctx, dest, 240, 820, 'sine', now, 0.31, 0.15);
      this.voice(ctx, dest, 523.25, 'triangle', now + 0.04, 0.015, 0.24, 0.09);
      this.voice(ctx, dest, 659.25, 'sine', now + 0.14, 0.015, 0.22, 0.08);
      const hit = now + 0.34;

      switch (soundKind) {
        case 'tongue': {
          // Ribbit swell -> elastic rubbery tongue whip THWIP -> crunchy CHOMP!
          this.sweep(ctx, dest, 155, 290, 'triangle', now + 0.05, 0.14, 0.22);
          this.sweep(ctx, dest, 260, 1380, 'sine', hit, 0.12, 0.3);
          this.sweep(ctx, dest, 1280, 210, 'sine', hit + 0.2, 0.16, 0.24);
          this.kick(ctx, dest, hit + 0.36, 0.34);
          this.noise(ctx, dest, hit + 0.34, 0.09, 0.22, 'bandpass', 1800, 1.4);
          break;
        }
        case 'jump_carrot': {
          // Springy BOING jump -> whistling spinning carrot/bone boomerang throws + juicy pops!
          this.sweep(ctx, dest, 210, 880, 'sine', now + 0.04, 0.2, 0.24);
          [0, 0.09, 0.18, 0.27].forEach((off, i) => {
            this.sweep(ctx, dest, 680 + i * 110, 1220 + i * 90, 'triangle', hit + off, 0.09, 0.18);
          });
          this.kick(ctx, dest, hit, 0.26);
          break;
        }
        case 'fire_breath': {
          // Deep dino inhale -> roaring billowing volumetric flame cone!
          this.noise(ctx, dest, now, 0.22, 0.15, 'bandpass', 620, 1.2);
          this.sweep(ctx, dest, 140, 280, 'sawtooth', now + 0.04, 0.18, 0.12);
          this.noise(ctx, dest, hit, 0.44, 0.34, 'lowpass', 1100);
          this.sweep(ctx, dest, 240, 75, 'sawtooth', hit, 0.38, 0.18);
          this.kick(ctx, dest, hit, 0.34);
          break;
        }
        case 'honey_splash': {
          // Warm low rumble -> rich glossy honey SPLAT & golden droplet chimes!
          this.sweep(ctx, dest, 160, 420, 'triangle', now + 0.04, 0.18, 0.2);
          this.kick(ctx, dest, hit, 0.34);
          this.noise(ctx, dest, hit, 0.24, 0.22, 'lowpass', 950);
          [587.33, 739.99, 880, 1174.66].forEach((f, i) => {
            this.voice(ctx, dest, f, 'sine', hit + 0.06 + i * 0.05, 0.004, 0.24, 0.14);
          });
          break;
        }
        case 'dash': {
          // Coil rev -> blazing fire-dash / hydro-shell / hamster-ball turbo whoosh!
          this.sweep(ctx, dest, 280, 1550, 'sawtooth', hit, 0.22, 0.13);
          this.noise(ctx, dest, hit, 0.32, 0.26, 'bandpass', 1900, 0.8);
          this.kick(ctx, dest, hit, 0.28);
          break;
        }
        case 'slam': {
          // Balloon inflate boing -> booming belly-slam + piggy gold coin jingles!
          this.sweep(ctx, dest, 180, 640, 'sine', now + 0.03, 0.2, 0.24);
          clashMortarBlast(ctx, dest, hit, this.noiseBuf, 1.15);
          [1318.5, 1760, 2093].forEach((f, i) => {
            this.voice(ctx, dest, f, 'sine', hit + 0.08 + i * 0.055, 0.002, 0.22, 0.11);
          });
          break;
        }
        case 'cyclone': {
          // Whirling tornado cyclone flute spin!
          [420, 630, 880, 1180, 740].forEach((f, i) => {
            this.sweep(ctx, dest, f, f * 1.45, 'triangle', hit + i * 0.045, 0.09, 0.17);
          });
          this.noise(ctx, dest, hit, 0.36, 0.22, 'bandpass', 2400, 1.8);
          break;
        }
        case 'laser': {
          // Eye/core charge -> Owl twin lunar optic beams / Orbital plasma railgun!
          this.sweep(ctx, dest, 1680, 420, 'sawtooth', hit, 0.26, 0.13);
          this.sweep(ctx, dest, 2400, 880, 'sine', hit + 0.02, 0.24, 0.18);
          this.kick(ctx, dest, hit, 0.26);
          break;
        }
        case 'rocket': {
          // Ignition -> Orbital micro-rocket salvo!
          this.noise(ctx, dest, hit, 0.38, 0.26, 'bandpass', 1500, 0.7);
          [0.06, 0.16, 0.26].forEach((off, i) => {
            this.sweep(ctx, dest, 540 + i * 120, 180, 'triangle', hit + off, 0.12, 0.22);
            this.kick(ctx, dest, hit + off, 0.24);
          });
          break;
        }
        case 'saw': {
          // Spin rev -> Saturn spinning golden asteroid ring-saw / Starfish ninja shuriken!
          [0, 0.07, 0.14, 0.21].forEach((off, i) => {
            this.sweep(ctx, dest, 920 + i * 140, 1880 + i * 160, 'triangle', hit + off, 0.09, 0.17);
          });
          this.noise(ctx, dest, hit, 0.28, 0.2, 'highpass', 3800);
          break;
        }
        case 'nova': {
          // Dramatic gravitational collapse -> booming star chord!
          this.sweep(ctx, dest, 520, 140, 'sine', now + 0.04, 0.2, 0.22);
          clashMortarBlast(ctx, dest, hit, this.noiseBuf, 1.15);
          [659.25, 987.77, 1318.51].forEach((f, i) => {
            this.voice(ctx, dest, f, 'sine', hit + 0.05 + i * 0.035, 0.004, 0.36, 0.15);
          });
          break;
        }
        case 'ufo': {
          // Hover warble -> sci-fi tractor beam abduction!
          [0, 0.06, 0.12, 0.18, 0.24].forEach((off, i) => {
            this.sweep(ctx, dest, i % 2 === 0 ? 520 : 860, i % 2 === 0 ? 940 : 480, 'sine', hit + off, 0.07, 0.19);
          });
          this.voice(ctx, dest, 1320, 'triangle', hit + 0.24, 0.005, 0.28, 0.16);
          break;
        }
        case 'meteor': {
          // Descending whistling comets + icy glass shatters!
          [0, 0.08, 0.16].forEach((off) => {
            this.sweep(ctx, dest, 1750, 340, 'sine', hit + off, 0.15, 0.18);
            this.noise(ctx, dest, hit + off + 0.08, 0.08, 0.18, 'highpass', 4800);
          });
          break;
        }
        case 'snap': {
          // Warning clack -> Giant Crab Pincer SLAM / Kitty rose claw rip!
          this.sweep(ctx, dest, 720, 340, 'triangle', now + 0.08, 0.05, 0.18);
          [0, 0.1].forEach((off) => {
            this.sweep(ctx, dest, 980, 240, 'triangle', hit + off, 0.06, 0.32);
            this.noise(ctx, dest, hit + off, 0.05, 0.24, 'bandpass', 2800, 1.6);
          });
          this.noise(ctx, dest, hit + 0.12, 0.22, 0.18, 'lowpass', 1400);
          break;
        }
        case 'wave': {
          // Whale breach call -> crashing tidal geyser roar!
          this.sweep(ctx, dest, 220, 420, 'sine', now + 0.03, 0.22, 0.24);
          this.sweep(ctx, dest, 410, 240, 'sine', hit, 0.22, 0.2);
          this.noise(ctx, dest, hit, 0.4, 0.3, 'lowpass', 1200);
          break;
        }
        case 'zap':
        default: {
          // Plasma swell -> Jellyfish bio-electric chain lightning crackle!
          [0, 0.055, 0.11, 0.165].forEach((off, i) => {
            this.sweep(ctx, dest, 1800 - i * 220, 420 + i * 260, 'sawtooth', hit + off, 0.06, 0.14);
            this.noise(ctx, dest, hit + off, 0.05, 0.18, 'highpass', 4200);
          });
          this.kick(ctx, dest, hit + 0.04, 0.26);
          break;
        }
      }
    });
  }

  /** Crisp firework whistle + plasma laser swoosh for Row/Col rockets! */
  rocketBlast(): void {
    this.withSfx((ctx, dest, now) => {
      this.sweep(ctx, dest, 480, 1950, 'sine', now, 0.18, 0.22);
      this.sweep(ctx, dest, 1200, 320, 'triangle', now + 0.06, 0.24, 0.18);
      this.noise(ctx, dest, now, 0.3, 0.24, 'bandpass', 2200, 0.7);
      this.kick(ctx, dest, now, 0.25);
    });
  }

  /** Deep Clash of Clans Mortar/Bomb explosion + debris clatter + sparkle burst! */
  bombBlast(): void {
    this.withSfx((ctx, dest, now) => {
      clashMortarBlast(ctx, dest, now, this.noiseBuf, 1.15);
    });
  }

  /** Shimmering rainbow harp glissando + electric zap for Color Bomb! */
  rainbowZap(): void {
    this.withSfx((ctx, dest, now) => {
      const notes = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.51, 1567.98, 2093.0];
      notes.forEach((f, i) => {
        this.voice(ctx, dest, f, 'sine', now + i * 0.038, 0.002, 0.36, 0.15);
        this.voice(ctx, dest, f * 1.5, 'triangle', now + i * 0.038 + 0.01, 0.002, 0.22, 0.06);
      });
      this.noise(ctx, dest, now, 0.45, 0.16, 'bandpass', 4200, 1.4);
      this.kick(ctx, dest, now + 0.18, 0.32);
    });
  }

  /** Glassy high-frequency crystal shatter clink when clearing Ice/Jelly! */
  iceCrack(): void {
    this.withSfx((ctx, dest, now) => {
      this.voice(ctx, dest, 2240, 'sine', now, 0.002, 0.12, 0.14);
      this.voice(ctx, dest, 3180, 'triangle', now + 0.02, 0.002, 0.1, 0.1);
      this.noise(ctx, dest, now, 0.07, 0.13, 'highpass', 5400);
    });
  }

  /** Chunky 3D oak crate thwack & splinter shatter! */
  woodCrack(destroyed: boolean): void {
    this.withSfx((ctx, dest, now) => {
      clashWoodblock(ctx, dest, now, destroyed ? 520 : 380, 0.22);
      this.noise(ctx, dest, now, destroyed ? 0.14 : 0.08, destroyed ? 0.24 : 0.16, 'bandpass', 1400, 1.2);
      this.kick(ctx, dest, now, destroyed ? 0.28 : 0.18);
      if (destroyed) {
        this.voice(ctx, dest, 659.25, 'triangle', now + 0.03, 0.004, 0.18, 0.14);
        this.voice(ctx, dest, 987.77, 'sine', now + 0.06, 0.004, 0.2, 0.12);
      }
    });
  }

  /** Metallic golden cage lock snap & sparkle unlock! */
  lockSnap(): void {
    this.withSfx((ctx, dest, now) => {
      this.sweep(ctx, dest, 1480, 620, 'triangle', now, 0.06, 0.22);
      this.noise(ctx, dest, now, 0.06, 0.16, 'highpass', 4200);
      this.voice(ctx, dest, 1174.66, 'sine', now + 0.03, 0.003, 0.22, 0.16);
      this.voice(ctx, dest, 1567.98, 'sine', now + 0.065, 0.003, 0.24, 0.14);
    });
  }

  /** Playful spinning Magic Propeller whirring takeoff & homing pop! */
  propellerFly(): void {
    this.withSfx((ctx, dest, now) => {
      for (let i = 0; i < 5; i++) {
        this.sweep(ctx, dest, 460 + i * 110, 740 + i * 130, 'triangle', now + i * 0.055, 0.065, 0.16);
      }
      this.noise(ctx, dest, now, 0.28, 0.12, 'bandpass', 2600, 1.5);
    });
  }

  /** Triumphant Royal Golden Crown collected harp chime! */
  crownDrop(): void {
    this.withSfx((ctx, dest, now) => {
      const notes = [587.33, 739.99, 880.0, 1174.66, 1479.98];
      notes.forEach((f, i) => {
        this.voice(ctx, dest, f, 'sine', now + i * 0.04, 0.003, 0.32, 0.17);
      });
    });
  }

  /** Triumphant rising sparkle chime + Candy Crush announcer voice for combo banners ("SWEET!", "TASTY!", "DELICIOUS!", "DIVINE!") */
  comboStinger(level: number, voiceKey?: string): void {
    if (voiceKey) this.playVoice(voiceKey, 0.03);
    this.withSfx((ctx, dest, now) => {
      const chord =
        level >= 4
          ? [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98, 2093.0]
          : level >= 3
            ? [659.25, 830.61, 987.77, 1318.51, 1661.22]
            : [523.25, 659.25, 783.99, 1046.5];
      chord.forEach((f, i) => {
        this.voice(ctx, dest, f, level >= 4 ? 'sine' : 'triangle', now + i * 0.038, 0.004, 0.42, 0.16);
      });
    });
  }

  powerBlast(): void {
    this.bombBlast();
  }

  /** Heroic Clash of Clans Brass & Harp Victory Fanfare + "Sweet Victory!" announcer call! */
  win(): void {
    this.playVoice('sweet_victory', 0.12);
    this.withSfx((ctx, dest, now) => {
      clashVictoryFanfare(ctx, dest, now, this.noiseBuf);
    });
  }

  fail(): void {
    this.withSfx((ctx, dest, now) => {
      [392.0, 349.23, 311.13, 261.63].forEach((freq, i) => {
        this.voice(ctx, dest, freq, 'triangle', now + i * 0.13, 0.006, 0.34, 0.2);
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
