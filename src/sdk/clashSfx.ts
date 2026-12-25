/**
 * Supercell / Clash of Clans Studio Audio Primitives
 * Shared Web Audio synthesis building blocks for authentic wooden tactile UI
 * clicks, animation whooshes, village hand-percussion, Mortar/Bomb explosions,
 * and heroic brass-harp victory fanfares.
 */

const noiseCache = new WeakMap<AudioContext, AudioBuffer>();

export function createStudioNoiseBuffer(ctx: AudioContext, seconds = 0.7): AudioBuffer {
  const existing = noiseCache.get(ctx);
  if (existing) return existing;
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  noiseCache.set(ctx, buf);
  return buf;
}

export function clashWoodblock(
  ctx: AudioContext,
  dest: AudioNode,
  now: number,
  pitch = 780,
  peak = 0.2,
): void {
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(pitch, now);
  osc.frequency.exponentialRampToValueAtTime(pitch * 0.7, now + 0.048);
  g.gain.setValueAtTime(peak, now);
  g.gain.exponentialRampToValueAtTime(0.0008, now + 0.062);
  osc.connect(g);
  g.connect(dest);
  osc.start(now);
  osc.stop(now + 0.075);
}

/** Signature Clash of Clans crisp carved-wood tactile menu/button click */
export function clashWoodenClick(ctx: AudioContext, dest: AudioNode, now: number): void {
  clashWoodblock(ctx, dest, now, 860, 0.24);
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(1320, now + 0.005);
  osc.frequency.exponentialRampToValueAtTime(980, now + 0.045);
  g.gain.setValueAtTime(0.11, now + 0.005);
  g.gain.exponentialRampToValueAtTime(0.0008, now + 0.055);
  osc.connect(g);
  g.connect(dest);
  osc.start(now + 0.005);
  osc.stop(now + 0.065);
}

/** Airy animation swoosh for swaps, drops, slides, card flips & throws */
export function clashWhoosh(
  ctx: AudioContext,
  dest: AudioNode,
  now: number,
  noiseBuf?: AudioBuffer | null,
  ascending = true,
  vol = 0.17,
): void {
  const buf = noiseBuf ?? createStudioNoiseBuffer(ctx);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = 'bandpass';
  f.Q.value = 1.2;
  f.frequency.setValueAtTime(ascending ? 620 : 2100, now);
  f.frequency.exponentialRampToValueAtTime(ascending ? 2400 : 480, now + 0.14);
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, now);
  g.gain.exponentialRampToValueAtTime(0.0008, now + 0.16);
  src.connect(f);
  f.connect(g);
  g.connect(dest);
  src.start(now);
  src.stop(now + 0.18);

  const osc = ctx.createOscillator();
  const og = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(ascending ? 250 : 540, now);
  osc.frequency.exponentialRampToValueAtTime(ascending ? 620 : 210, now + 0.12);
  og.gain.setValueAtTime(vol * 0.65, now);
  og.gain.exponentialRampToValueAtTime(0.0008, now + 0.13);
  osc.connect(og);
  og.connect(dest);
  osc.start(now);
  osc.stop(now + 0.15);
}

/** Authentic Clash of Clans Mortar / Bomb / Building Destruction Explosion! */
export function clashMortarBlast(
  ctx: AudioContext,
  dest: AudioNode,
  now: number,
  noiseBuf?: AudioBuffer | null,
  intensity = 1.0,
): void {
  const k = Math.max(0.5, Math.min(1.4, intensity));
  const buf = noiseBuf ?? createStudioNoiseBuffer(ctx);

  // 1. Heavy mortar sub-bass cannon drop
  const sub = ctx.createOscillator();
  const sg = ctx.createGain();
  sub.type = 'sine';
  sub.frequency.setValueAtTime(175 * k, now);
  sub.frequency.exponentialRampToValueAtTime(32, now + 0.3);
  sg.gain.setValueAtTime(0.42 * k, now);
  sg.gain.exponentialRampToValueAtTime(0.0008, now + 0.36);
  sub.connect(sg);
  sg.connect(dest);
  sub.start(now);
  sub.stop(now + 0.38);

  // 2. Punchy cartoon mid-bass punch
  const mid = ctx.createOscillator();
  const mg = ctx.createGain();
  mid.type = 'triangle';
  mid.frequency.setValueAtTime(240, now);
  mid.frequency.exponentialRampToValueAtTime(52, now + 0.22);
  mg.gain.setValueAtTime(0.24 * k, now);
  mg.gain.exponentialRampToValueAtTime(0.0008, now + 0.25);
  mid.connect(mg);
  mg.connect(dest);
  mid.start(now);
  mid.stop(now + 0.27);

  // 3. Sweeping billowing fireball roar!
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const flt = ctx.createBiquadFilter();
  flt.type = 'lowpass';
  flt.Q.value = 1.1;
  flt.frequency.setValueAtTime(2600, now);
  flt.frequency.exponentialRampToValueAtTime(280, now + 0.42);
  const ng = ctx.createGain();
  ng.gain.setValueAtTime(0.32 * k, now);
  ng.gain.exponentialRampToValueAtTime(0.0008, now + 0.44);
  src.connect(flt);
  flt.connect(ng);
  ng.connect(dest);
  src.start(now);
  src.stop(now + 0.46);

  // 4. Flying timber/stone debris clatter ticks
  clashWoodblock(ctx, dest, now + 0.045, 510, 0.16 * k);
  clashWoodblock(ctx, dest, now + 0.105, 760, 0.12 * k);
  clashWoodblock(ctx, dest, now + 0.165, 620, 0.09 * k);

  // 5. Golden Supercell reward chime sparkles
  [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
    const t = now + 0.03 + i * 0.036;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.11 * k, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + 0.24);
    osc.connect(g);
    g.connect(dest);
    osc.start(t);
    osc.stop(t + 0.26);
  });
}

/** Heroic Clash of Clans Brass, Timpani & Harp Victory Fanfare! */
export function clashVictoryFanfare(
  ctx: AudioContext,
  dest: AudioNode,
  now: number,
  noiseBuf?: AudioBuffer | null,
): void {
  const buf = noiseBuf ?? createStudioNoiseBuffer(ctx);
  const melody = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
  melody.forEach((freq, i) => {
    const t = now + i * 0.082;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.22, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0008, t + 0.48);
    osc.connect(g);
    g.connect(dest);
    osc.start(t);
    osc.stop(t + 0.52);

    // Warm horn lower octave harmony
    const horn = ctx.createOscillator();
    const hg = ctx.createGain();
    horn.type = 'sawtooth';
    const hf = ctx.createBiquadFilter();
    hf.type = 'lowpass';
    hf.frequency.value = 1100;
    horn.frequency.setValueAtTime(freq * 0.5, t);
    hg.gain.setValueAtTime(0.0001, t);
    hg.gain.linearRampToValueAtTime(0.09, t + 0.02);
    hg.gain.exponentialRampToValueAtTime(0.0008, t + 0.42);
    horn.connect(hf);
    hf.connect(hg);
    hg.connect(dest);
    horn.start(t);
    horn.stop(t + 0.46);
  });

  // Two triumphant timpani hits
  [0, 0.32].forEach((offset, idx) => {
    const t = now + offset;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140 + idx * 18, t);
    osc.frequency.exponentialRampToValueAtTime(46, t + 0.14);
    g.gain.setValueAtTime(0.26, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + 0.18);
    osc.connect(g);
    g.connect(dest);
    osc.start(t);
    osc.stop(t + 0.2);
  });

  const src = ctx.createBufferSource();
  src.buffer = buf;
  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = 5800;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.06, now + 0.42);
  g.gain.exponentialRampToValueAtTime(0.0008, now + 0.85);
  src.connect(hp);
  hp.connect(g);
  g.connect(dest);
  src.start(now + 0.42);
  src.stop(now + 0.88);
}
