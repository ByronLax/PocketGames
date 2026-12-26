import { publicAssetUrl } from '../../sdk/assetUrl';

export type CrushThemeId = 'farm' | 'pets' | 'candy' | 'ocean' | 'space' | 'gems';
export type PowerUpType = 'none' | 'row' | 'col' | 'bomb' | 'rainbow' | 'propeller';

// Preloaded Blender 5.3 Cycles-rendered borderless 3D sculpted sprites across 4 themes (24 models)!
// Each sprite is baked ONCE on load into a crisp 192x192 offscreen canvas with a color-coded
// jewel medallion base & soft contact shadow so every animal pops off the board at a glance
// with ZERO per-frame ctx.shadowBlur GPU cost!
const CRITTER_SPRITE_FILES = ['fox', 'bunny', 'chick', 'frog', 'piggy', 'owl'] as const;
const SPRITE_CACHE: Record<string, (HTMLImageElement | null)[]> = {
  farm: [null, null, null, null, null, null],
  ocean: [null, null, null, null, null, null],
  space: [null, null, null, null, null, null],
  gems: [null, null, null, null, null, null],
};
const BAKED_SPRITE_CACHE: Record<string, (HTMLCanvasElement | null)[]> = {
  farm: [null, null, null, null, null, null],
  ocean: [null, null, null, null, null, null],
  space: [null, null, null, null, null, null],
  gems: [null, null, null, null, null, null],
};
const spriteLoadCallbacks = new Set<() => void>();
const startedThemes = new Set<string>();

function bakeThemeSprite(themeId: CrushThemeId, idx: number, img: HTMLImageElement): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const size = 192;
  const off = document.createElement('canvas');
  off.width = size;
  off.height = size;
  const octx = off.getContext('2d');
  if (!octx) return null;

  const theme = getCrushTheme(themeId);
  const spec = theme.pieces[idx % theme.pieces.length];
  const cx = size * 0.5;
  const cy = size * 0.5;

  // 1. Soft dark baked ambient contact shadow (replaces expensive per-frame ctx.shadowBlur!)
  const sh = octx.createRadialGradient(cx, cy + 16, 14, cx, cy + 16, 78);
  sh.addColorStop(0, 'rgba(6, 10, 26, 0.56)');
  sh.addColorStop(0.68, 'rgba(6, 10, 26, 0.24)');
  sh.addColorStop(1, 'rgba(6, 10, 26, 0)');
  octx.fillStyle = sh;
  octx.beginPath();
  octx.arc(cx, cy + 16, 78, 0, Math.PI * 2);
  octx.fill();

  // 2. Theme-tailored high-clarity color aura:
  // - Bright/Farm critters get a vivid feathered color cushion so white cheeks pop cleanly off BOTH light & dark boards!
  // - Dark-canvas themes (Ocean/Space/Gems) get a radiant luminous edge rim-glow (zero flat circle sticker!) so every planet, sea pal & gem gleams against deep black/indigo!
  const isDarkTheme = themeId === 'ocean' || themeId === 'space' || themeId === 'gems';
  const cushionR = isDarkTheme ? 76 : 74;
  const halo = octx.createRadialGradient(cx - 12, cy - 14, 10, cx, cy + 2, cushionR);
  if (isDarkTheme) {
    halo.addColorStop(0, `${spec.accent}b0`);
    halo.addColorStop(0.5, `${spec.color}78`);
    halo.addColorStop(0.84, `${spec.color}28`);
    halo.addColorStop(1, `${spec.color}00`);
  } else {
    halo.addColorStop(0, `${spec.accent}cc`);
    halo.addColorStop(0.55, `${spec.color}b8`);
    halo.addColorStop(0.86, `${spec.shade}92`);
    halo.addColorStop(1, `${spec.shade}00`);
  }
  octx.fillStyle = halo;
  octx.beginPath();
  octx.arc(cx, cy + 2, cushionR, 0, Math.PI * 2);
  octx.fill();

  if (!isDarkTheme) {
    // Crisp subtle colored inner jewel cushion rim for Farm critters
    octx.strokeStyle = `${spec.accent}78`;
    octx.lineWidth = 3.5;
    octx.beginPath();
    octx.arc(cx, cy + 2, cushionR - 8, 0, Math.PI * 2);
    octx.stroke();
  }

  // 3. Draw the Blender 3D sculpted sprite with crisp pop baked ONCE (brighter on dark canvases!)
  octx.save();
  try {
    octx.filter = isDarkTheme ? 'brightness(1.09) contrast(1.12) saturate(1.26)' : 'contrast(1.08) saturate(1.22)';
  } catch {
    // ignore unsupported filter
  }
  const pad = themeId === 'gems' ? 16 : 11;
  const drawW = size - pad * 2;
  octx.drawImage(img, pad, pad - 2, drawW, drawW);
  octx.restore();

  return off;
}

export function preloadCritterSprites(onLoad?: () => void, themeId?: CrushThemeId): void {
  if (onLoad) spriteLoadCallbacks.add(onLoad);
  if (typeof Image === 'undefined') return;
  const targets: CrushThemeId[] = themeId ? [themeId, 'farm'] : ['farm', 'ocean', 'space', 'gems'];
  for (const tid of targets) {
    if (!SPRITE_CACHE[tid] || startedThemes.has(tid)) continue;
    startedThemes.add(tid);
    for (let idx = 0; idx < 6; idx++) {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        SPRITE_CACHE[tid][idx] = img;
        BAKED_SPRITE_CACHE[tid][idx] = bakeThemeSprite(tid, idx, img);
        spriteLoadCallbacks.forEach((cb) => cb());
      };
      img.src =
        tid === 'farm'
          ? publicAssetUrl(`models/critter-crush/critters/${CRITTER_SPRITE_FILES[idx]}.png`)
          : publicAssetUrl(`models/critter-crush/${tid}/${idx}.png`);
    }
  }
}

function getThemeSprite(themeId: CrushThemeId, typeId: number): HTMLCanvasElement | HTMLImageElement | null {
  const arr = SPRITE_CACHE[themeId];
  if (!arr) return null;
  if (!startedThemes.has(themeId)) preloadCritterSprites(undefined, themeId);
  const idx = typeId % 6;
  const baked = BAKED_SPRITE_CACHE[themeId]?.[idx];
  if (baked) return baked;
  const img = arr[idx];
  if (img && img.complete && img.naturalWidth > 0) {
    const made = bakeThemeSprite(themeId, idx, img);
    if (made) {
      BAKED_SPRITE_CACHE[themeId][idx] = made;
      return made;
    }
    return img;
  }
  return null;
}

function getCritterSprite(typeId: number): HTMLCanvasElement | HTMLImageElement | null {
  return getThemeSprite('farm', typeId);
}

export interface PieceVisualSpec {
  id: number;
  name: string;
  color: string;
  shade: string;
  accent: string;
  rim: string;
  outline: string;
  iris: string;
  irisGlow: string;
}

export interface CrushThemeDef {
  id: CrushThemeId;
  name: string;
  tagline: string;
  isDark: boolean;
  bgGradient: string;
  bgImage?: string;
  boardFrame: string;
  boardFrameLight: string;
  boardBg: string;
  cellA: string;
  cellB: string;
  accent: string;
  accent2: string;
  swatches: string[];
  pieces: PieceVisualSpec[];
}

// 6-slice maximum-saturation Candy Crush 3D vinyl/jelly color wheel
const JEWEL_RED: Omit<PieceVisualSpec, 'id' | 'name'> = {
  color: '#ff2644',
  shade: '#a80022',
  accent: '#ffadc0',
  rim: '#ff708c',
  outline: '#5c0014',
  iris: '#006644',
  irisGlow: '#4ade80',
};
const JEWEL_BLUE: Omit<PieceVisualSpec, 'id' | 'name'> = {
  color: '#00aeff',
  shade: '#0042c7',
  accent: '#c2f4ff',
  rim: '#6ce0ff',
  outline: '#00226e',
  iris: '#4c1d95',
  irisGlow: '#c084fc',
};
const JEWEL_GOLD: Omit<PieceVisualSpec, 'id' | 'name'> = {
  color: '#ffd400',
  shade: '#d96300',
  accent: '#fffbcc',
  rim: '#ffea66',
  outline: '#702a00',
  iris: '#0369a1',
  irisGlow: '#38bdf8',
};
const JEWEL_GREEN: Omit<PieceVisualSpec, 'id' | 'name'> = {
  color: '#00e668',
  shade: '#007530',
  accent: '#c4ffde',
  rim: '#66ffaa',
  outline: '#004019',
  iris: '#b45309',
  irisGlow: '#fbbf24',
};
const JEWEL_PINK: Omit<PieceVisualSpec, 'id' | 'name'> = {
  color: '#ff2ba6',
  shade: '#9c005b',
  accent: '#ffd1f0',
  rim: '#ff7ad0',
  outline: '#540031',
  iris: '#0f766e',
  irisGlow: '#2dd4bf',
};
const JEWEL_PURPLE: Omit<PieceVisualSpec, 'id' | 'name'> = {
  color: '#a33bff',
  shade: '#4600ad',
  accent: '#ecd6ff',
  rim: '#cc8aff',
  outline: '#25005e',
  iris: '#c2410c',
  irisGlow: '#facc15',
};

export const CRUSH_THEMES: CrushThemeDef[] = [
  {
    id: 'farm',
    name: 'Critter Kingdom',
    tagline: 'Fox, Bunny, Chick, Frog, Piggy & Owl',
    isDark: false,
    bgGradient: 'linear-gradient(180deg, #29b6ff 0%, #6ce0ff 38%, #fff08a 70%, #4ade80 100%)',
    bgImage: 'models/critter-crush/bg_farm.jpg',
    boardFrame: '#fde047',
    boardFrameLight: '#ffffff',
    boardBg: 'rgba(14, 48, 60, 0.80)',
    cellA: 'rgba(20, 66, 82, 0.78)',
    cellB: 'rgba(13, 48, 62, 0.86)',
    accent: '#ff2ba6',
    accent2: '#ff9500',
    swatches: ['#ff2442', '#00aeff', '#ffd400', '#00e064'],
    pieces: [
      { id: 0, name: 'Fox', ...JEWEL_RED },
      { id: 1, name: 'Bunny', ...JEWEL_BLUE },
      { id: 2, name: 'Chick', ...JEWEL_GOLD },
      { id: 3, name: 'Frog', ...JEWEL_GREEN },
      { id: 4, name: 'Piggy', ...JEWEL_PINK },
      { id: 5, name: 'Owl', ...JEWEL_PURPLE },
    ],
  },
  {
    id: 'candy',
    name: 'Candy Wonderland',
    tagline: 'Jelly Bean, Swirl, Lemon, Gumdrop, Heart & Bonbon',
    isDark: false,
    bgGradient: 'linear-gradient(180deg, #ff70bd 0%, #d880ff 50%, #5cd4ff 100%)',
    bgImage: 'models/critter-crush/bg_candy.jpg',
    boardFrame: '#f9a8d4',
    boardFrameLight: '#ffffff',
    boardBg: 'rgba(66, 18, 64, 0.80)',
    cellA: 'rgba(92, 28, 88, 0.76)',
    cellB: 'rgba(66, 18, 66, 0.84)',
    accent: '#ff2ba6',
    accent2: '#ffbe0b',
    swatches: ['#ff2442', '#00aeff', '#ffd400', '#a33bff'],
    pieces: [
      { id: 0, name: 'Ruby Bean', ...JEWEL_RED },
      { id: 1, name: 'Blue Swirl', ...JEWEL_BLUE },
      { id: 2, name: 'Lemon Drop', ...JEWEL_GOLD },
      { id: 3, name: 'Mint Cube', ...JEWEL_GREEN },
      { id: 4, name: 'Berry Heart', ...JEWEL_PINK },
      { id: 5, name: 'Grape Pop', ...JEWEL_PURPLE },
    ],
  },
  {
    id: 'pets',
    name: 'Magic Pets',
    tagline: 'Kitty, Puppy, Hamster, Dino, Bunny & Bear',
    isDark: false,
    bgGradient: 'linear-gradient(180deg, #ff78c4 0%, #c084fc 48%, #5cd4ff 100%)',
    bgImage: 'models/critter-crush/bg_pets.jpg',
    boardFrame: '#c4b5fd',
    boardFrameLight: '#ffffff',
    boardBg: 'rgba(42, 20, 82, 0.80)',
    cellA: 'rgba(64, 34, 118, 0.76)',
    cellB: 'rgba(46, 22, 92, 0.84)',
    accent: '#ec4899',
    accent2: '#8b5cf6',
    swatches: ['#ff2442', '#00aeff', '#00e064', '#ff2ba6'],
    pieces: [
      { id: 0, name: 'Kitty', ...JEWEL_RED },
      { id: 1, name: 'Puppy', ...JEWEL_BLUE },
      { id: 2, name: 'Hamster', ...JEWEL_GOLD },
      { id: 3, name: 'Dino', ...JEWEL_GREEN },
      { id: 4, name: 'Bunny', ...JEWEL_PINK },
      { id: 5, name: 'Bear', ...JEWEL_PURPLE },
    ],
  },
  {
    id: 'ocean',
    name: 'Coral Lagoon',
    tagline: 'Crab, Whale, Starfish, Turtle, Jellyfish & Octopus',
    isDark: true,
    bgGradient: 'linear-gradient(180deg, #00c6ff 0%, #0066cc 48%, #022b66 100%)',
    bgImage: 'models/critter-crush/bg_ocean.jpg',
    boardFrame: '#22d3ee',
    boardFrameLight: '#cffafe',
    boardBg: 'rgba(4, 34, 78, 0.80)',
    cellA: 'rgba(12, 74, 140, 0.68)',
    cellB: 'rgba(6, 52, 106, 0.78)',
    accent: '#00d4ff',
    accent2: '#00e064',
    swatches: ['#ff2442', '#00aeff', '#ffd400', '#00e064'],
    pieces: [
      { id: 0, name: 'Crab', ...JEWEL_RED },
      { id: 1, name: 'Whale', ...JEWEL_BLUE },
      { id: 2, name: 'Starfish', ...JEWEL_GOLD },
      { id: 3, name: 'Turtle', ...JEWEL_GREEN },
      { id: 4, name: 'Jellyfish', ...JEWEL_PINK },
      { id: 5, name: 'Octopus', ...JEWEL_PURPLE },
    ],
  },
  {
    id: 'space',
    name: 'Cosmic Pop',
    tagline: 'Rocket, Saturn, Nova, Alien, UFO & Comet',
    isDark: true,
    bgGradient: 'radial-gradient(circle at 50% 8%, #7b2dff 0%, #2a1285 48%, #090624 100%)',
    bgImage: 'models/critter-crush/bg_cosmic.jpg',
    boardFrame: '#38bdf8',
    boardFrameLight: '#bae6fd',
    boardBg: 'rgba(10, 12, 46, 0.82)',
    cellA: 'rgba(34, 38, 108, 0.72)',
    cellB: 'rgba(20, 22, 76, 0.80)',
    accent: '#38bdf8',
    accent2: '#e879f9',
    swatches: ['#ff2442', '#00aeff', '#ffd400', '#a33bff'],
    pieces: [
      { id: 0, name: 'Rocket', ...JEWEL_RED },
      { id: 1, name: 'Saturn', ...JEWEL_BLUE },
      { id: 2, name: 'Nova', ...JEWEL_GOLD },
      { id: 3, name: 'Alien', ...JEWEL_GREEN },
      { id: 4, name: 'UFO', ...JEWEL_PINK },
      { id: 5, name: 'Comet', ...JEWEL_PURPLE },
    ],
  },
  {
    id: 'gems',
    name: 'Royal Gems',
    tagline: 'Ruby, Sapphire, Topaz, Emerald, Rose & Amethyst',
    isDark: true,
    bgGradient: 'radial-gradient(circle at 50% 8%, #c026ff 0%, #4b109c 48%, #14052e 100%)',
    bgImage: 'models/critter-crush/bg_gems.jpg',
    boardFrame: '#facc15',
    boardFrameLight: '#fef9c3',
    boardBg: 'rgba(22, 8, 52, 0.82)',
    cellA: 'rgba(58, 22, 118, 0.72)',
    cellB: 'rgba(36, 12, 82, 0.80)',
    accent: '#e879f9',
    accent2: '#facc15',
    swatches: ['#ff2442', '#00aeff', '#00e064', '#ffd400'],
    pieces: [
      { id: 0, name: 'Ruby', ...JEWEL_RED },
      { id: 1, name: 'Sapphire', ...JEWEL_BLUE },
      { id: 2, name: 'Topaz', ...JEWEL_GOLD },
      { id: 3, name: 'Emerald', ...JEWEL_GREEN },
      { id: 4, name: 'Rose Gem', ...JEWEL_PINK },
      { id: 5, name: 'Amethyst', ...JEWEL_PURPLE },
    ],
  },
];

export function getCrushTheme(id: CrushThemeId): CrushThemeDef {
  return CRUSH_THEMES.find((t) => t.id === id) ?? CRUSH_THEMES[0];
}

function drawMiniStar(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    const rr = i % 2 === 0 ? r : r * 0.42;
    const px = x + Math.cos(a) * rr;
    const py = y + Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

/**
 * Soft Ambient Occlusion shadow cast beneath 3D snouts, ears, cheeks, wings & beaks!
 */
function draw3DCastAO(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  rot = 0,
  alpha = 0.28,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(1, ry / Math.max(0.001, rx));
  const g = ctx.createRadialGradient(0, 0, rx * 0.1, 0, 0, rx);
  g.addColorStop(0, `rgba(14, 4, 36, ${alpha})`);
  g.addColorStop(0.65, `rgba(14, 4, 36, ${alpha * 0.45})`);
  g.addColorStop(1, 'rgba(14, 4, 36, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * 3D Sculpted Sub-Part renderer (ears, wings, horns, muzzles, snouts, fins, paws)
 * with volumetric radial shading, rim bounce light, subtle bevel edge & specular highlight!
 */
function fill3DSubPart(
  ctx: CanvasRenderingContext2D,
  _r: number,
  drawPath: () => void,
  highlightCol: string,
  midCol: string,
  shadeCol: string,
  _outlineCol: string,
  lightX: number,
  lightY: number,
  gradR: number,
  gloss = true,
): void {
  // Borderless 3D volumetric radial shader (ZERO black 2D borders & ZERO slow ctx.shadowBlur!)
  ctx.save();
  const g = ctx.createRadialGradient(lightX, lightY, gradR * 0.06, lightX + gradR * 0.16, lightY + gradR * 0.24, gradR);
  g.addColorStop(0, highlightCol);
  g.addColorStop(0.38, midCol);
  g.addColorStop(0.86, shadeCol);
  g.addColorStop(1, midCol);
  ctx.fillStyle = g;
  drawPath();
  ctx.fill();
  ctx.restore();

  if (gloss) {
    ctx.save();
    drawPath();
    ctx.clip();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.36)';
    ctx.beginPath();
    ctx.ellipse(lightX, lightY + gradR * 0.04, gradR * 0.32, gradR * 0.15, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

/**
 * Borderless Candy-Crush / Pixar 3D Glossy Toy Body!
 * Uses soft realistic contact shadow, 6-stop volumetric spherical lighting, and Fresnel bounce rim —
 * ZERO 2D black outlines!
 */
function fillCandyShape(
  ctx: CanvasRenderingContext2D,
  spec: PieceVisualSpec,
  r: number,
  drawPath: () => void,
  glossX = -0.26,
  glossY = -0.54,
  glossRx = 0.34,
  glossRy = 0.13,
): void {
  // 1. Fast baked radial ambient contact shadow (ZERO slow ctx.shadowBlur!)
  draw3DCastAO(ctx, 0, r * 0.18, r * 0.96, r * 0.88, 0, 0.34);

  // 2. Main 5-stop volumetric 3D spherical clay/jelly shader
  ctx.save();
  const grad = ctx.createRadialGradient(-r * 0.34, -r * 0.44, r * 0.05, r * 0.06, r * 0.12, r * 1.16);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.16, spec.accent);
  grad.addColorStop(0.46, spec.color);
  grad.addColorStop(0.84, spec.shade);
  grad.addColorStop(1, spec.rim);
  ctx.fillStyle = grad;
  drawPath();
  ctx.fill();
  ctx.restore();

  // 3. Clipped internal 3D studio rim lighting, subsurface bounce light & satin-gloss cap
  ctx.save();
  drawPath();
  ctx.clip();

  const topDome = ctx.createRadialGradient(-r * 0.22, -r * 0.56, r * 0.04, -r * 0.15, -r * 0.46, r * 0.78);
  topDome.addColorStop(0, 'rgba(255, 255, 255, 0.38)');
  topDome.addColorStop(0.55, 'rgba(255, 255, 255, 0.08)');
  topDome.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = topDome;
  ctx.fillRect(-r * 1.3, -r * 1.3, r * 2.6, r * 2.6);

  // Bottom-right luminous subsurface bounce-light crescent
  ctx.save();
  ctx.translate(r * 0.06, -r * 0.08);
  ctx.strokeStyle = spec.accent;
  ctx.globalAlpha = 0.54;
  ctx.lineWidth = Math.max(2.4, r * 0.14);
  drawPath();
  ctx.stroke();
  ctx.restore();

  // Soft translucent white top Fresnel rim
  ctx.save();
  ctx.translate(-r * 0.03, r * 0.05);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.46)';
  ctx.lineWidth = Math.max(1.5, r * 0.08);
  drawPath();
  ctx.stroke();
  ctx.restore();

  // Satin-glossy candy crown highlight + pinpoint micro sparkle dot
  const gloss = ctx.createLinearGradient(-r * 0.62, -r * 0.92, r * 0.08, -r * 0.16);
  gloss.addColorStop(0, 'rgba(255, 255, 255, 0.68)');
  gloss.addColorStop(0.55, 'rgba(255, 255, 255, 0.2)');
  gloss.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = gloss;
  ctx.beginPath();
  ctx.ellipse(r * glossX, r * glossY, r * glossRx, r * glossRy, -0.36, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.beginPath();
  ctx.arc(r * (glossX + glossRx * 0.95), r * (glossY + glossRy * 0.42), r * 0.068, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/**
 * Pixar / Candy-Crush 3D Glossy Marble Eyes + Feathered Rosy Cheeks + Sculpted 3D Nose/Beak/Snout!
 */
function drawBigPixarFace(
  ctx: CanvasRenderingContext2D,
  r: number,
  blink: boolean,
  power: PowerUpType,
  mouthType: 'smile' | 'fox' | 'bunny' | 'beak' | 'snout' | 'owl' | 'frog' | 'o' = 'smile',
  eyeYOff = -0.02,
  eyeSep = 0.34,
  irisCol = '#1d4ed8',
  irisGlow = '#60a5fa',
): void {
  const eyeX = r * eyeSep;
  const eyeY = r * eyeYOff;
  const eyeR = Math.max(2.9, r * 0.195);

  // Soft radial-feathered 3D rosy cheeks (no hard flat ovals!)
  for (const sx of [-eyeX * 1.38, eyeX * 1.38]) {
    const cy = eyeY + r * 0.25;
    const cg = ctx.createRadialGradient(sx, cy, r * 0.02, sx, cy, r * 0.22);
    cg.addColorStop(0, power !== 'none' ? 'rgba(255, 60, 145, 0.8)' : 'rgba(255, 92, 155, 0.62)');
    cg.addColorStop(0.65, 'rgba(255, 92, 155, 0.22)');
    cg.addColorStop(1, 'rgba(255, 92, 155, 0)');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.ellipse(sx, cy, r * 0.22, r * 0.14, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3D Glass Marble Eyes!
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (power === 'row' || power === 'col') {
    for (const sx of [-eyeX, eyeX]) {
      draw3DCastAO(ctx, sx, eyeY + eyeR * 0.24, eyeR * 1.24, eyeR * 1.0, 0, 0.32);
      const sg = ctx.createRadialGradient(sx - eyeR * 0.3, eyeY - eyeR * 0.3, eyeR * 0.1, sx, eyeY, eyeR * 1.2);
      sg.addColorStop(0, '#ffffff');
      sg.addColorStop(0.75, '#eef2ff');
      sg.addColorStop(1, '#c7d2fe');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(sx, eyeY, eyeR * 1.18, 0, Math.PI * 2);
      ctx.fill();
      drawMiniStar(ctx, sx, eyeY, eyeR * 1.16, '#fde047');
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }
  } else if (power === 'bomb') {
    ctx.strokeStyle = '#140c24';
    ctx.lineWidth = Math.max(2.3, r * 0.115);
    ctx.beginPath();
    ctx.moveTo(-eyeX - eyeR * 0.85, eyeY - eyeR * 0.62);
    ctx.lineTo(-eyeX + eyeR * 0.55, eyeY);
    ctx.lineTo(-eyeX - eyeR * 0.85, eyeY + eyeR * 0.62);
    ctx.moveTo(eyeX + eyeR * 0.85, eyeY - eyeR * 0.62);
    ctx.lineTo(eyeX - eyeR * 0.55, eyeY);
    ctx.lineTo(eyeX + eyeR * 0.85, eyeY + eyeR * 0.62);
    ctx.stroke();
  } else if (blink) {
    ctx.strokeStyle = '#140c24';
    ctx.lineWidth = Math.max(2.2, r * 0.105);
    ctx.beginPath();
    ctx.arc(-eyeX, eyeY + 1, eyeR * 0.86, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(eyeX, eyeY + 1, eyeR * 0.86, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
  } else {
    for (const sx of [-eyeX, eyeX]) {
      // Soft recessed eye-socket AO shadow
      draw3DCastAO(ctx, sx, eyeY + eyeR * 0.24, eyeR * 1.24, eyeR * 1.05, 0, 0.34);

      // 3D Spherical glossy white eyeball dome (shaded softly cool at bottom!)
      const scl = ctx.createRadialGradient(sx - eyeR * 0.3, eyeY - eyeR * 0.35, eyeR * 0.1, sx, eyeY + eyeR * 0.1, eyeR * 1.18);
      scl.addColorStop(0, '#ffffff');
      scl.addColorStop(0.72, '#f8fafc');
      scl.addColorStop(1, '#cbd5e1');
      ctx.fillStyle = scl;
      ctx.beginPath();
      ctx.arc(sx, eyeY, eyeR * 1.15, 0, Math.PI * 2);
      ctx.fill();

      // Subtle glossy upper eyelid rim contour
      ctx.strokeStyle = 'rgba(20, 12, 36, 0.55)';
      ctx.lineWidth = Math.max(1.1, r * 0.048);
      ctx.beginPath();
      ctx.arc(sx, eyeY, eyeR * 1.15, Math.PI * 1.08, Math.PI * 1.92);
      ctx.stroke();

      // 3D Colored glossy iris with luminous Pixar lower caustic glow!
      const irisG = ctx.createRadialGradient(sx, eyeY + eyeR * 0.32, eyeR * 0.08, sx, eyeY, eyeR * 0.94);
      irisG.addColorStop(0, irisGlow);
      irisG.addColorStop(0.58, irisCol);
      irisG.addColorStop(1, '#090418');
      ctx.fillStyle = irisG;
      ctx.beginPath();
      ctx.arc(sx, eyeY + eyeR * 0.04, eyeR * 0.9, 0, Math.PI * 2);
      ctx.fill();

      // Deep glossy obsidian pupil
      ctx.fillStyle = '#090418';
      ctx.beginPath();
      ctx.arc(sx, eyeY + eyeR * 0.02, eyeR * 0.56, 0, Math.PI * 2);
      ctx.fill();

      // Curved bright lower caustic crescent in iris
      ctx.strokeStyle = irisGlow;
      ctx.globalAlpha = 0.72;
      ctx.lineWidth = Math.max(1.1, eyeR * 0.18);
      ctx.beginPath();
      ctx.arc(sx, eyeY + eyeR * 0.06, eyeR * 0.68, 0.25 * Math.PI, 0.75 * Math.PI);
      ctx.stroke();
      ctx.globalAlpha = 1;

      // Studio softbox primary top-left catchlight
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(sx - eyeR * 0.3, eyeY - eyeR * 0.32, eyeR * 0.38, eyeR * 0.28, -0.45, 0, Math.PI * 2);
      ctx.fill();

      // Secondary pinpoint glint bottom-right
      ctx.beginPath();
      ctx.arc(sx + eyeR * 0.3, eyeY + eyeR * 0.3, eyeR * 0.16, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Sculpted 3D Nose / Snout / Beak / Mouth
  ctx.strokeStyle = '#1e0b36';
  ctx.lineWidth = Math.max(1.6, r * 0.082);
  if (power === 'row' || power === 'col') {
    draw3DCastAO(ctx, 0, eyeY + r * 0.32, r * 0.28, r * 0.16, 0, 0.28);
    ctx.fillStyle = '#d90429';
    ctx.beginPath();
    ctx.arc(0, eyeY + r * 0.2, r * 0.25, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ff85a1';
    ctx.beginPath();
    ctx.arc(0, eyeY + r * 0.35, r * 0.12, Math.PI, 0);
    ctx.fill();
  } else if (mouthType === 'fox') {
    // 3D glossy berry-black fox nose casting shadow + cute sculpted smile
    draw3DCastAO(ctx, 0, eyeY + r * 0.22, r * 0.19, r * 0.12, 0, 0.3);
    fill3DSubPart(
      ctx,
      r,
      () => {
        ctx.beginPath();
        ctx.ellipse(0, eyeY + r * 0.15, r * 0.15, r * 0.105, 0, 0, Math.PI * 2);
      },
      '#64748b',
      '#1e1b4b',
      '#060312',
      '#060312',
      -r * 0.05,
      eyeY + r * 0.1,
      r * 0.18,
    );
    ctx.beginPath();
    ctx.arc(-r * 0.11, eyeY + r * 0.28, r * 0.11, 0.12, Math.PI - 0.12);
    ctx.arc(r * 0.11, eyeY + r * 0.28, r * 0.11, 0.12, Math.PI - 0.12);
    ctx.stroke();
  } else if (mouthType === 'bunny') {
    // 3D inflated bunny cheek puffs + glossy 3D pink jelly nose + sculpted tooth!
    draw3DCastAO(ctx, 0, eyeY + r * 0.28, r * 0.36, r * 0.18, 0, 0.22);
    for (const sx of [-r * 0.13, r * 0.13]) {
      fill3DSubPart(
        ctx,
        r,
        () => {
          ctx.beginPath();
          ctx.ellipse(sx, eyeY + r * 0.22, r * 0.16, r * 0.13, 0, 0, Math.PI * 2);
        },
        '#ffffff',
        '#f0f9ff',
        '#bae6fd',
        'rgba(0, 66, 199, 0.35)',
        sx - r * 0.04,
        eyeY + r * 0.16,
        r * 0.18,
        false,
      );
    }
    // 3D cute tooth
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = Math.max(1.2, r * 0.06);
    ctx.beginPath();
    ctx.roundRect(-r * 0.085, eyeY + r * 0.29, r * 0.17, r * 0.13, r * 0.04);
    ctx.fill();
    ctx.stroke();
    // 3D glossy pink jelly nose button
    fill3DSubPart(
      ctx,
      r,
      () => {
        ctx.beginPath();
        ctx.ellipse(0, eyeY + r * 0.14, r * 0.13, r * 0.092, 0, 0, Math.PI * 2);
      },
      '#ffd1f0',
      '#ff3b9a',
      '#a30058',
      '#5e0036',
      -r * 0.04,
      eyeY + r * 0.1,
      r * 0.16,
    );
  } else if (mouthType === 'beak' || mouthType === 'owl') {
    // 3D Sculpted two-facet diamond beak casting shadow!
    const tipY = eyeY + r * (mouthType === 'owl' ? 0.39 : 0.35);
    draw3DCastAO(ctx, 0, eyeY + r * 0.28, r * 0.26, r * 0.16, 0, 0.34);
    // Lower beak bevel
    ctx.fillStyle = '#c2410c';
    ctx.beginPath();
    ctx.moveTo(-r * 0.18, eyeY + r * 0.17);
    ctx.lineTo(0, tipY + r * 0.04);
    ctx.lineTo(r * 0.18, eyeY + r * 0.17);
    ctx.closePath();
    ctx.fill();
    // Upper 3D glossy beak ridge
    fill3DSubPart(
      ctx,
      r,
      () => {
        ctx.beginPath();
        ctx.moveTo(-r * 0.21, eyeY + r * 0.16);
        ctx.quadraticCurveTo(0, eyeY + r * 0.02, r * 0.21, eyeY + r * 0.16);
        ctx.lineTo(0, tipY);
        ctx.closePath();
      },
      '#fef08a',
      '#ff8800',
      '#c2410c',
      '#7c2d12',
      -r * 0.06,
      eyeY + r * 0.1,
      r * 0.28,
    );
  } else if (mouthType === 'snout') {
    // 3D Extruded Glossy Oval Piggy Snout casting strong shadow onto chin!
    draw3DCastAO(ctx, 0, eyeY + r * 0.34, r * 0.38, r * 0.24, 0, 0.38);
    fill3DSubPart(
      ctx,
      r,
      () => {
        ctx.beginPath();
        ctx.ellipse(0, eyeY + r * 0.24, r * 0.35, r * 0.24, 0, 0, Math.PI * 2);
      },
      '#ffe8f7',
      '#ff70c4',
      '#c71276',
      '#6b043e',
      -r * 0.1,
      eyeY + r * 0.14,
      r * 0.4,
    );
    // Deep recessed 3D nostrils with rim bounce!
    for (const nx of [-r * 0.11, r * 0.11]) {
      ctx.fillStyle = '#4a0428';
      ctx.beginPath();
      ctx.ellipse(nx, eyeY + r * 0.24, r * 0.062, r * 0.095, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 220, 245, 0.55)';
      ctx.lineWidth = Math.max(1, r * 0.035);
      ctx.beginPath();
      ctx.arc(nx, eyeY + r * 0.25, r * 0.072, 0.2 * Math.PI, 0.8 * Math.PI);
      ctx.stroke();
    }
  } else if (mouthType === 'frog') {
    // Wide smiling 3D frog grin with glossy dimple corners
    ctx.strokeStyle = '#003d18';
    ctx.lineWidth = Math.max(2.1, r * 0.095);
    ctx.beginPath();
    ctx.arc(0, eyeY + r * 0.16, r * 0.36, 0.18 * Math.PI, 0.82 * Math.PI);
    ctx.stroke();
    // Cute pink tongue tip
    ctx.fillStyle = '#ff4d8d';
    ctx.beginPath();
    ctx.ellipse(0, eyeY + r * 0.5, r * 0.12, r * 0.07, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (mouthType === 'o') {
    ctx.fillStyle = '#d90429';
    ctx.beginPath();
    ctx.arc(0, eyeY + r * 0.24, r * 0.135, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ff9eb5';
    ctx.beginPath();
    ctx.arc(0, eyeY + r * 0.29, r * 0.06, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(0, eyeY + r * 0.16, r * 0.2, 0.18, Math.PI - 0.18);
    ctx.stroke();
  }
}

export function drawCrushPiece(
  ctx: CanvasRenderingContext2D,
  themeId: CrushThemeId,
  typeId: number,
  power: PowerUpType,
  cx: number,
  cy: number,
  radius: number,
  timeSec: number,
  phaseSeed: number,
  scaleX = 1,
  selected = false,
  scaleY?: number,
): void {
  const theme = getCrushTheme(themeId);
  const spec = theme.pieces[typeId % theme.pieces.length];

  const sy = scaleY ?? scaleX;
  const isAlive = themeId !== 'gems';
  const breathAmp = power !== 'none' ? 0.055 : 0.03;
  const breath = 1 + Math.sin(timeSec * (power !== 'none' ? 7.2 : 3.4) + phaseSeed) * breathAmp;
  const wiggle = isAlive ? Math.sin(timeSec * 2.6 + phaseSeed * 1.7) * 0.048 : 0;
  const blinkCycle = (timeSec * 0.88 + phaseSeed * 0.73) % 4.0;
  const isBlinking = blinkCycle > 3.84;
  const selBounce = selected ? 1.15 + Math.sin(timeSec * 14) * 0.05 : 1;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scaleX * breath * selBounce, sy * (2 - breath) * selBounce);
  if (wiggle) ctx.rotate(wiggle);

  // Rainbow Color Bomb (Match 5!)
  if (power === 'rainbow') {
    drawRainbowPowerUp(ctx, themeId, radius, timeSec);
    ctx.restore();
    return;
  }

  // Homing Magic Propeller (2x2 Square Match!)
  if (power === 'propeller') {
    drawPropellerVisual(ctx, 0, 0, radius * 0.98, timeSec, spec.color, spec.accent);
    ctx.restore();
    return;
  }

  const r = radius * 0.96;

  // HIGH-IMPACT POWER-UP GLOW / WRAPPER BACKDROP
  if (power === 'bomb') {
    drawWrappedBombBackdrop(ctx, r, spec, timeSec);
  } else if (power === 'row' || power === 'col') {
    drawRocketBackdrop(ctx, r, power, timeSec);
  }

  // Distinct sculpted 3D character / planet / sea creature / gem art per theme!
  // Uses pre-baked offscreen 192x192 sprite bitmaps (ZERO per-frame ctx.shadowBlur = 10x faster!)
  const sprite3D = getThemeSprite(themeId, typeId);
  if (sprite3D) {
    const sSize = r * (themeId === 'gems' ? 2.02 : 2.12);
    ctx.drawImage(sprite3D, -sSize * 0.5, -sSize * 0.5, sSize, sSize);
  } else if (themeId === 'farm') {
    drawCritterKingdom(ctx, typeId, spec, r, isBlinking, power, timeSec + phaseSeed);
  } else if (themeId === 'candy') {
    drawCandyPiece(ctx, typeId, spec, r, power, timeSec + phaseSeed);
  } else if (themeId === 'pets') {
    drawMagicPet(ctx, typeId, spec, r, isBlinking, power, timeSec + phaseSeed);
  } else if (themeId === 'ocean') {
    drawOceanPal(ctx, typeId, spec, r, isBlinking, power, timeSec + phaseSeed);
  } else if (themeId === 'space') {
    drawSpacePal(ctx, typeId, spec, r, isBlinking, power, timeSec + phaseSeed);
  } else {
    drawGemPiece(ctx, typeId, spec, r, power, timeSec + phaseSeed);
  }

  // FOREGROUND POWER-UP OVERLAYS (unique 3D Rocket Boosters, Crystal Fuse Bomb & Prismatic Star!)
  if (power === 'row' || power === 'col') {
    drawRocketForeground(ctx, r, power, timeSec);
  } else if (power === 'bomb') {
    drawWrappedBombForeground(ctx, r, timeSec);
  }

  ctx.restore();
}

function drawWrappedBombBackdrop(
  ctx: CanvasRenderingContext2D,
  r: number,
  spec: PieceVisualSpec,
  t: number,
): void {
  ctx.save();
  const pulse = 1.06 + Math.sin(t * 9.5) * 0.08;
  // Radiant fiery gold-amber energy aura behind the Bomb hero!
  const aura = ctx.createRadialGradient(0, 0, r * 0.28, 0, 0, r * pulse * 1.24);
  aura.addColorStop(0, 'rgba(255, 252, 220, 0.92)');
  aura.addColorStop(0.46, `${spec.color}d8`);
  aura.addColorStop(0.76, 'rgba(255, 145, 0, 0.65)');
  aura.addColorStop(1, 'rgba(255, 60, 0, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, 0, r * pulse * 1.24, 0, Math.PI * 2);
  ctx.fill();

  // Spinning golden royal sunburst corona behind the bomb!
  ctx.rotate(t * 2.2);
  ctx.fillStyle = 'rgba(255, 232, 95, 0.56)';
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8;
    const rad = i % 2 === 0 ? r * 1.16 : r * 0.78;
    if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
    else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawWrappedBombForeground(ctx: CanvasRenderingContext2D, r: number, t: number): void {
  ctx.save();
  const beat = 1 + Math.sin(t * 10) * 0.05;

  // 1. Translucent 3D Golden Crystal Energy Ring cradling the bomb critter
  const ringGrad = ctx.createLinearGradient(-r, -r, r, r);
  ringGrad.addColorStop(0, '#fff7a8');
  ringGrad.addColorStop(0.5, '#ff9d00');
  ringGrad.addColorStop(1, '#ff3d00');
  ctx.strokeStyle = ringGrad;
  ctx.lineWidth = Math.max(2.6, r * 0.13);
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.88 * beat, 0, Math.PI * 2);
  ctx.stroke();

  // Glassy outer specular arc on crystal bomb shell
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
  ctx.lineWidth = Math.max(1.5, r * 0.065);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.84 * beat, Math.PI * 1.15, Math.PI * 1.58);
  ctx.stroke();

  // 2. Curved 3D Metallic Fuse Cap & Sizzling Star Sparkler at Top!
  ctx.fillStyle = '#475569';
  ctx.beginPath();
  ctx.roundRect(-r * 0.18, -r * 1.02, r * 0.36, r * 0.18, r * 0.06);
  ctx.fill();
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = Math.max(2, r * 0.09);
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.98);
  ctx.quadraticCurveTo(r * 0.22, -r * 1.24, r * 0.42, -r * 1.12);
  ctx.stroke();

  // Sizzling glowing star spark at fuse tip!
  const sparkS = 0.82 + 0.35 * Math.sin(t * 24);
  const spx = r * 0.42;
  const spy = -r * 1.12;
  const spGlow = ctx.createRadialGradient(spx, spy, 1, spx, spy, r * 0.4 * sparkS);
  spGlow.addColorStop(0, '#ffffff');
  spGlow.addColorStop(0.45, '#fde047');
  spGlow.addColorStop(1, 'rgba(255, 80, 0, 0)');
  ctx.fillStyle = spGlow;
  ctx.beginPath();
  ctx.arc(spx, spy, r * 0.4 * sparkS, 0, Math.PI * 2);
  ctx.fill();
  drawMiniStar(ctx, spx, spy, r * 0.24 * sparkS, '#ffffff');

  // 3. Orbiting glowing energy firefly gems (3 points)
  for (let i = 0; i < 3; i++) {
    const a = t * 4.4 + (i * Math.PI * 2) / 3;
    const ox = Math.cos(a) * r * 0.96;
    const oy = Math.sin(a) * r * 0.96;
    ctx.fillStyle = i % 2 === 0 ? '#fde047' : '#ffffff';
    ctx.beginPath();
    ctx.arc(ox, oy, r * 0.11, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawRocketBackdrop(ctx: CanvasRenderingContext2D, r: number, power: 'row' | 'col', t: number): void {
  ctx.save();
  if (power === 'col') ctx.rotate(Math.PI / 2);
  const pulse = 0.86 + 0.14 * Math.sin(t * 11);
  const isRow = power === 'row';
  // Sleek directional luminous energy trail behind the twin-jet power-up!
  const grad = ctx.createLinearGradient(-r * 1.32, 0, r * 1.32, 0);
  grad.addColorStop(0, isRow ? 'rgba(255, 140, 0, 0)' : 'rgba(0, 229, 255, 0)');
  grad.addColorStop(0.22, isRow ? `rgba(255, 180, 0, ${0.72 * pulse})` : `rgba(0, 212, 255, ${0.72 * pulse})`);
  grad.addColorStop(0.5, 'rgba(255, 255, 255, 0.92)');
  grad.addColorStop(0.78, isRow ? `rgba(255, 180, 0, ${0.72 * pulse})` : `rgba(0, 212, 255, ${0.72 * pulse})`);
  grad.addColorStop(1, isRow ? 'rgba(255, 140, 0, 0)' : 'rgba(0, 229, 255, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(-r * 1.32, -r * 0.44, r * 2.64, r * 0.88, r * 0.44);
  ctx.fill();
  ctx.restore();
}

function drawRocketForeground(ctx: CanvasRenderingContext2D, r: number, power: 'row' | 'col', t: number): void {
  ctx.save();
  if (power === 'col') ctx.rotate(Math.PI / 2);

  // UNIQUE 3D TWIN PLASMA ROCKET BOOSTERS (ZERO lame arrow triangles!)
  // Row Blaster = Blazing Sunset Gold/Crimson Twin Jet Pods; Col Blaster = Electric Cyan/Cobalt Sky Rockets!
  const isRow = power === 'row';
  const bodyLight = isRow ? '#fff3a1' : '#cffafe';
  const bodyMid = isRow ? '#ff9100' : '#06b6d4';
  const bodyDark = isRow ? '#b91c1c' : '#1d4ed8';
  const flameOuter = isRow ? '#ff3d00' : '#38bdf8';
  const flameInner = '#ffffff';
  const thrust = 0.85 + 0.3 * Math.sin(t * 26);

  // Subtle glowing metallic harness band hugging lower/outer rim without hiding the animal's face!
  ctx.strokeStyle = isRow ? 'rgba(255, 212, 59, 0.82)' : 'rgba(56, 232, 255, 0.85)';
  ctx.lineWidth = Math.max(2, r * 0.095);
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 0.92, r * 0.56, 0, 0.16 * Math.PI, 0.84 * Math.PI);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 0.92, r * 0.56, 0, 1.16 * Math.PI, 1.84 * Math.PI);
  ctx.stroke();

  // Left & Right 3D Sculpted Rocket Warhead Pods + Animated Plasma Jet Exhausts!
  for (const dir of [-1, 1]) {
    ctx.save();
    ctx.translate(dir * r * 0.86, 0);
    if (dir < 0) ctx.scale(-1, 1);

    // Inner exhaust jet flame pulsing smoothly backward into the energy aura
    const fLen = r * 0.38 * thrust;
    ctx.fillStyle = flameOuter;
    ctx.beginPath();
    ctx.moveTo(-r * 0.14, -r * 0.15);
    ctx.lineTo(-r * 0.14 - fLen, 0);
    ctx.lineTo(-r * 0.14, r * 0.15);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = flameInner;
    ctx.beginPath();
    ctx.moveTo(-r * 0.14, -r * 0.08);
    ctx.lineTo(-r * 0.14 - fLen * 0.58, 0);
    ctx.lineTo(-r * 0.14, r * 0.08);
    ctx.closePath();
    ctx.fill();

    // Sculpted 3D metallic rocket pod barrel + aerodynamic nose cone
    const podG = ctx.createLinearGradient(0, -r * 0.24, 0, r * 0.24);
    podG.addColorStop(0, bodyLight);
    podG.addColorStop(0.42, bodyMid);
    podG.addColorStop(1, bodyDark);
    ctx.fillStyle = podG;
    ctx.beginPath();
    ctx.moveTo(-r * 0.18, -r * 0.2);
    ctx.lineTo(r * 0.12, -r * 0.2);
    ctx.quadraticCurveTo(r * 0.36, -r * 0.12, r * 0.44, 0);
    ctx.quadraticCurveTo(r * 0.36, r * 0.12, r * 0.12, r * 0.2);
    ctx.lineTo(-r * 0.18, r * 0.2);
    ctx.closePath();
    ctx.fill();

    // Swept booster fins
    ctx.fillStyle = bodyDark;
    ctx.beginPath();
    ctx.moveTo(-r * 0.18, -r * 0.18);
    ctx.lineTo(-r * 0.28, -r * 0.32);
    ctx.lineTo(-r * 0.04, -r * 0.18);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-r * 0.18, r * 0.18);
    ctx.lineTo(-r * 0.28, r * 0.32);
    ctx.lineTo(-r * 0.04, r * 0.18);
    ctx.closePath();
    ctx.fill();

    // Crisp chrome specular streak on rocket nose
    ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
    ctx.beginPath();
    ctx.ellipse(r * 0.06, -r * 0.08, r * 0.16, r * 0.045, -0.1, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
  ctx.restore();
}

function drawRainbowPowerUp(
  ctx: CanvasRenderingContext2D,
  _themeId: CrushThemeId,
  radius: number,
  t: number,
): void {
  const r = radius * 0.98;
  const haloCols = ['#ff2442', '#ff9500', '#ffd400', '#00e064', '#00aeff', '#a33bff'];

  // 1. Soft glowing prismatic outer aurora (ZERO shadowBlur!)
  const bgGlow = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 1.25);
  bgGlow.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
  bgGlow.addColorStop(0.5, 'rgba(236, 72, 153, 0.55)');
  bgGlow.addColorStop(0.8, 'rgba(56, 189, 248, 0.35)');
  bgGlow.addColorStop(1, 'rgba(168, 85, 247, 0)');
  ctx.fillStyle = bgGlow;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.25, 0, Math.PI * 2);
  ctx.fill();

  // 2. Spinning 3D faceted prismatic diamond-star core!
  ctx.save();
  ctx.rotate(t * 1.6);
  for (let i = 0; i < 6; i++) {
    const a1 = (i * Math.PI) / 3;
    const a2 = ((i + 1) * Math.PI) / 3;
    const mid = (a1 + a2) * 0.5;
    ctx.fillStyle = haloCols[i];
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a1) * r * 0.88, Math.sin(a1) * r * 0.88);
    ctx.lineTo(Math.cos(mid) * r * 0.96, Math.sin(mid) * r * 0.96);
    ctx.lineTo(Math.cos(a2) * r * 0.88, Math.sin(a2) * r * 0.88);
    ctx.closePath();
    ctx.fill();
  }
  // White incandescent inner crystal heart
  const coreG = ctx.createRadialGradient(-r * 0.16, -r * 0.16, r * 0.05, 0, 0, r * 0.58);
  coreG.addColorStop(0, '#ffffff');
  coreG.addColorStop(0.6, '#fef08a');
  coreG.addColorStop(1, 'rgba(255, 255, 255, 0.15)');
  ctx.fillStyle = coreG;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.55, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 3. 6 Orbiting Glossy 3D Rainbow Energy Pearls!
  for (let i = 0; i < 6; i++) {
    const a = t * 3.4 + (i * Math.PI) / 3;
    const ox = Math.cos(a) * r * 0.92;
    const oy = Math.sin(a) * r * 0.92;
    const pg = ctx.createRadialGradient(ox - r * 0.05, oy - r * 0.05, r * 0.02, ox, oy, r * 0.2);
    pg.addColorStop(0, '#ffffff');
    pg.addColorStop(0.45, haloCols[i]);
    pg.addColorStop(1, '#1e1b4b');
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.arc(ox, oy, r * 0.18, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sparkling starlight pulse in center
  const glint = 0.72 + 0.35 * Math.sin(t * 10);
  drawMiniStar(ctx, 0, 0, r * 0.42 * glint, '#ffffff');
}

/**
 * FLAGSHIP THEME: Critter Kingdom — Sculpted Candy-Crush / Pixar 3D Glossy Vinyl Animal Figurines!
 * Every animal has 3D shaded ears/wings/tufts with recessed cups, AO cast shadows onto the head,
 * inflated 3D cheeks/muzzles/snouts, glossy 3D glass marble eyes, and curved candy-glaze highlights!
 */
function drawCritterKingdom(
  ctx: CanvasRenderingContext2D,
  typeId: number,
  spec: PieceVisualSpec,
  r: number,
  blink: boolean,
  power: PowerUpType,
  t: number,
): void {
  // Primary path: Pre-baked Blender 5.3 Cycles-rendered borderless sculpted 3D animal head (ZERO shadowBlur!)
  const sprite = getCritterSprite(typeId);
  if (sprite) {
    const sz = r * 2.12;
    ctx.drawImage(sprite, -sz * 0.5, -sz * 0.5, sz, sz);
    return;
  }

  const twitch = Math.sin(t * 4.5) * 0.07;

  if (typeId === 0) {
    // 0. 3D BLAZE FOX — Sculpted 3D tall fox ears with recessed cream inner cups + 3D cheek puffs + snow muzzle!
    for (const s of [-1, 1]) {
      const tw = s < 0 ? twitch : -twitch;
      fill3DSubPart(
        ctx,
        r,
        () => {
          ctx.beginPath();
          ctx.moveTo(s * r * 0.72, -r * 0.18);
          ctx.quadraticCurveTo(s * r * 0.9, -r * 0.78, s * r * 0.82, -r * (1.06 + tw));
          ctx.quadraticCurveTo(s * r * 0.46, -r * 0.92, s * r * 0.16, -r * 0.7);
          ctx.closePath();
        },
        spec.accent,
        spec.color,
        spec.shade,
        spec.outline,
        s * r * 0.56,
        -r * 0.85,
        r * 0.65,
      );
      // Recessed 3D velvety cream inner ear cup
      const earCup = ctx.createRadialGradient(s * r * 0.55, -r * 0.56, r * 0.04, s * r * 0.55, -r * 0.66, r * 0.36);
      earCup.addColorStop(0, '#ffe4ec');
      earCup.addColorStop(0.6, '#fff5f7');
      earCup.addColorStop(1, '#f43f5e');
      ctx.fillStyle = earCup;
      ctx.beginPath();
      ctx.moveTo(s * r * 0.6, -r * 0.34);
      ctx.lineTo(s * r * 0.68, -r * (0.84 + tw));
      ctx.lineTo(s * r * 0.3, -r * 0.6);
      ctx.closePath();
      ctx.fill();
    }

    // Sculpted 3D fox-head body with fluffy diamond cheek puffs
    fillCandyShape(ctx, spec, r, () => {
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.78);
      ctx.quadraticCurveTo(r * 0.74, -r * 0.74, r * 0.82, -r * 0.12);
      ctx.lineTo(r * 1.0, r * 0.14);
      ctx.quadraticCurveTo(r * 0.82, r * 0.58, r * 0.36, r * 0.8);
      ctx.quadraticCurveTo(0, r * 0.92, -r * 0.36, r * 0.8);
      ctx.quadraticCurveTo(-r * 0.82, r * 0.58, -r * 1.0, r * 0.14);
      ctx.lineTo(-r * 0.82, -r * 0.12);
      ctx.quadraticCurveTo(-r * 0.74, -r * 0.74, 0, -r * 0.78);
      ctx.closePath();
    });

    // 3D Sculpted inflated snowy-cream muzzle cheeks casting soft AO onto chin!
    draw3DCastAO(ctx, 0, r * 0.54, r * 0.72, r * 0.28, 0, 0.28);
    for (const sx of [-r * 0.36, r * 0.36]) {
      fill3DSubPart(
        ctx,
        r,
        () => {
          ctx.beginPath();
          ctx.ellipse(sx, r * 0.38, r * 0.38, r * 0.29, sx < 0 ? 0.22 : -0.22, 0, Math.PI * 2);
        },
        '#ffffff',
        '#fff5f7',
        '#fecdd3',
        'rgba(140, 0, 32, 0.32)',
        sx - r * 0.08,
        r * 0.26,
        r * 0.4,
        false,
      );
    }
    fill3DSubPart(
      ctx,
      r,
      () => {
        ctx.beginPath();
        ctx.ellipse(0, r * 0.42, r * 0.34, r * 0.28, 0, 0, Math.PI * 2);
      },
      '#ffffff',
      '#fff8fa',
      '#fda4af',
      'rgba(140, 0, 32, 0.25)',
      -r * 0.08,
      r * 0.3,
      r * 0.38,
      false,
    );
    drawBigPixarFace(ctx, r * 0.88, blink, power, 'fox', 0.02, 0.34, spec.iris, spec.irisGlow);
  } else if (typeId === 1) {
    // 1. 3D SPLASH BUNNY — Tall sculpted 3D vinyl rabbit ears (left upright, right playful flop!) + 3D chin cheeks
    ctx.save();
    ctx.translate(-r * 0.36, -r * 0.62);
    ctx.rotate(-0.14 + twitch);
    fill3DSubPart(
      ctx,
      r,
      () => {
        ctx.beginPath();
        ctx.ellipse(0, -r * 0.32, r * 0.22, r * 0.49, 0, 0, Math.PI * 2);
      },
      spec.accent,
      spec.color,
      spec.shade,
      spec.outline,
      -r * 0.08,
      -r * 0.48,
      r * 0.55,
    );
    const lCup = ctx.createRadialGradient(-r * 0.04, -r * 0.26, r * 0.03, 0, -r * 0.3, r * 0.32);
    lCup.addColorStop(0, '#ffe4f5');
    lCup.addColorStop(0.55, '#ff8ad4');
    lCup.addColorStop(1, '#db2777');
    ctx.fillStyle = lCup;
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.29, r * 0.105, r * 0.33, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(r * 0.36, -r * 0.62);
    ctx.rotate(0.28 - twitch);
    fill3DSubPart(
      ctx,
      r,
      () => {
        ctx.beginPath();
        ctx.ellipse(0, -r * 0.26, r * 0.22, r * 0.45, 0.2, 0, Math.PI * 2);
      },
      spec.accent,
      spec.color,
      spec.shade,
      spec.outline,
      -r * 0.06,
      -r * 0.42,
      r * 0.52,
    );
    const rCup = ctx.createRadialGradient(-r * 0.02, -r * 0.2, r * 0.03, 0, -r * 0.24, r * 0.28);
    rCup.addColorStop(0, '#ffe4f5');
    rCup.addColorStop(0.55, '#ff8ad4');
    rCup.addColorStop(1, '#db2777');
    ctx.fillStyle = rCup;
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.24, r * 0.105, r * 0.29, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Sculpted 3D pear-shaped chubby bunny body
    fillCandyShape(
      ctx,
      spec,
      r,
      () => {
        ctx.beginPath();
        ctx.moveTo(0, -r * 0.66);
        ctx.bezierCurveTo(r * 0.64, -r * 0.66, r * 0.88, -r * 0.1, r * 0.88, r * 0.28);
        ctx.bezierCurveTo(r * 0.88, r * 0.78, r * 0.42, r * 0.9, 0, r * 0.9);
        ctx.bezierCurveTo(-r * 0.42, r * 0.9, -r * 0.88, r * 0.78, -r * 0.88, r * 0.28);
        ctx.bezierCurveTo(-r * 0.88, -r * 0.1, -r * 0.64, -r * 0.66, 0, -r * 0.66);
        ctx.closePath();
      },
      -0.26,
      -0.32,
      0.35,
      0.16,
    );

    // Subtle 3D forehead tuft
    fill3DSubPart(
      ctx,
      r,
      () => {
        ctx.beginPath();
        ctx.ellipse(0, -r * 0.66, r * 0.18, r * 0.12, -0.15, 0, Math.PI * 2);
      },
      '#ffffff',
      spec.accent,
      spec.color,
      spec.outline,
      -r * 0.05,
      -r * 0.7,
      r * 0.22,
    );

    drawBigPixarFace(ctx, r * 0.86, blink, power, 'bunny', 0.12, 0.35, spec.iris, spec.irisGlow);
  } else if (typeId === 2) {
    // 2. 3D SUNNY CHICK — Sculpted 3D egg-body + 3D wings + 3D bouncy crest + 2-facet 3D beak!
    const flap = Math.sin(t * 7) * 0.18;
    for (const s of [-1, 1]) {
      ctx.save();
      ctx.translate(s * r * 0.78, r * 0.18);
      ctx.rotate(s * (0.35 + flap));
      fill3DSubPart(
        ctx,
        r,
        () => {
          ctx.beginPath();
          ctx.ellipse(0, 0, r * 0.26, r * 0.155, 0, 0, Math.PI * 2);
        },
        spec.accent,
        spec.color,
        spec.shade,
        spec.outline,
        -s * r * 0.05,
        -r * 0.06,
        r * 0.3,
      );
      ctx.restore();
    }
    // 3D Sculpted bouncy crest feathers
    for (const [fx, fy, frx, fry, rot] of [
      [-0.15, -0.84, 0.14, 0.25, -0.32],
      [0.09, -0.92, 0.15, 0.29, 0.16],
    ]) {
      fill3DSubPart(
        ctx,
        r,
        () => {
          ctx.beginPath();
          ctx.ellipse(fx * r, fy * r, frx * r, fry * r, rot, 0, Math.PI * 2);
        },
        '#ffffff',
        spec.color,
        spec.shade,
        spec.outline,
        (fx - 0.05) * r,
        (fy - 0.1) * r,
        r * 0.32,
      );
    }

    // Plump 3D teardrop chick body
    fillCandyShape(ctx, spec, r, () => {
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.84);
      ctx.bezierCurveTo(r * 0.56, -r * 0.82, r * 0.86, -r * 0.22, r * 0.86, r * 0.24);
      ctx.bezierCurveTo(r * 0.86, r * 0.78, r * 0.44, r * 0.9, 0, r * 0.9);
      ctx.bezierCurveTo(-r * 0.44, r * 0.9, -r * 0.86, r * 0.78, -r * 0.86, r * 0.24);
      ctx.bezierCurveTo(-r * 0.86, -r * 0.22, -r * 0.56, -r * 0.82, 0, -r * 0.84);
      ctx.closePath();
    });

    // Warm glowing 3D cream tummy cushion
    const belly = ctx.createRadialGradient(-r * 0.08, r * 0.52, r * 0.04, 0, r * 0.58, r * 0.44);
    belly.addColorStop(0, 'rgba(255, 255, 235, 0.92)');
    belly.addColorStop(0.7, 'rgba(255, 245, 170, 0.55)');
    belly.addColorStop(1, 'rgba(255, 212, 0, 0)');
    ctx.fillStyle = belly;
    ctx.beginPath();
    ctx.ellipse(0, r * 0.56, r * 0.45, r * 0.26, 0, 0, Math.PI * 2);
    ctx.fill();

    drawBigPixarFace(ctx, r * 0.88, blink, power, 'beak', 0.04, 0.34, spec.iris, spec.irisGlow);
  } else if (typeId === 3) {
    // 3. 3D CLOVER FROG — Sculpted 3D wide plush frog + TWO BIG 3D SPHERICAL POP-UP EYE TURRETS!
    fillCandyShape(
      ctx,
      spec,
      r,
      () => {
        ctx.beginPath();
        ctx.ellipse(0, r * 0.22, r * 0.94, r * 0.68, 0, 0, Math.PI * 2);
      },
      -0.26,
      -0.08,
      0.38,
      0.16,
    );

    // 3D inflated glossy lime belly pillow
    const bGrad = ctx.createRadialGradient(-r * 0.1, r * 0.46, r * 0.05, 0, r * 0.56, r * 0.58);
    bGrad.addColorStop(0, '#ecfff0');
    bGrad.addColorStop(0.55, '#a7f3d0');
    bGrad.addColorStop(1, '#34d399');
    ctx.fillStyle = bGrad;
    ctx.beginPath();
    ctx.ellipse(0, r * 0.56, r * 0.6, r * 0.26, 0, 0, Math.PI * 2);
    ctx.fill();

    // TWO BIG 3D SPHERICAL EYE TURRETS casting AO onto brow!
    for (const sx of [-r * 0.44, r * 0.44]) {
      draw3DCastAO(ctx, sx, -r * 0.24, r * 0.42, r * 0.22, 0, 0.34);
      fill3DSubPart(
        ctx,
        r,
        () => {
          ctx.beginPath();
          ctx.arc(sx, -r * 0.48, r * 0.39, 0, Math.PI * 2);
        },
        spec.accent,
        spec.color,
        spec.shade,
        spec.outline,
        sx - r * 0.14,
        -r * 0.64,
        r * 0.48,
      );
    }
    drawBigPixarFace(ctx, r * 0.96, blink, power, 'frog', -0.48, 0.46, spec.iris, spec.irisGlow);
  } else if (typeId === 4) {
    // 4. 3D BERRY PIGGY — Chunky 3D pillow-cube head + 3D folded ears casting shadow + huge glossy extruded snout!
    for (const s of [-1, 1]) {
      fill3DSubPart(
        ctx,
        r,
        () => {
          ctx.beginPath();
          ctx.moveTo(s * r * 0.46, -r * 0.7);
          ctx.quadraticCurveTo(s * r * 0.98, -r * 0.98, s * r * 0.96, -r * 0.36);
          ctx.quadraticCurveTo(s * r * 0.72, -r * 0.4, s * r * 0.46, -r * 0.7);
          ctx.closePath();
        },
        spec.accent,
        spec.color,
        spec.shade,
        spec.outline,
        s * r * 0.72,
        -r * 0.76,
        r * 0.46,
      );
    }

    // Chunky 3D rounded-square plush piggy head
    fillCandyShape(ctx, spec, r, () => {
      ctx.beginPath();
      ctx.roundRect(-r * 0.88, -r * 0.74, r * 1.76, r * 1.58, r * 0.54);
    });

    // Soft cast shadow from folded ear tips onto forehead corners
    draw3DCastAO(ctx, -r * 0.56, -r * 0.52, r * 0.22, r * 0.12, -0.35, 0.22);
    draw3DCastAO(ctx, r * 0.56, -r * 0.52, r * 0.22, r * 0.12, 0.35, 0.22);

    drawBigPixarFace(ctx, r * 0.88, blink, power, 'snout', -0.09, 0.38, spec.iris, spec.irisGlow);
  } else {
    // 5. 3D PLUM OWL — 3D feathered horned ear tufts + acorn plush body + inflated 3D heart face-mask + scalloped feathers!
    for (const s of [-1, 1]) {
      fill3DSubPart(
        ctx,
        r,
        () => {
          ctx.beginPath();
          ctx.moveTo(s * r * 0.24, -r * 0.72);
          ctx.lineTo(s * r * 0.9, -r * 1.02);
          ctx.lineTo(s * r * 0.76, -r * 0.3);
          ctx.closePath();
        },
        spec.accent,
        spec.color,
        spec.shade,
        spec.outline,
        s * r * 0.64,
        -r * 0.84,
        r * 0.52,
      );
    }

    // Sculpted 3D acorn-shield body
    fillCandyShape(ctx, spec, r, () => {
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.82);
      ctx.quadraticCurveTo(r * 0.88, -r * 0.76, r * 0.86, 0);
      ctx.quadraticCurveTo(r * 0.84, r * 0.72, 0, r * 0.92);
      ctx.quadraticCurveTo(-r * 0.84, r * 0.72, -r * 0.86, 0);
      ctx.quadraticCurveTo(-r * 0.88, -r * 0.76, 0, -r * 0.82);
      ctx.closePath();
    });

    // Inflated 3D beveled lavender-cream heart face-mask casting delicate shadow!
    draw3DCastAO(ctx, 0, r * 0.16, r * 0.68, r * 0.44, 0, 0.28);
    fill3DSubPart(
      ctx,
      r,
      () => {
        ctx.beginPath();
        ctx.moveTo(0, -r * 0.22);
        ctx.bezierCurveTo(r * 0.2, -r * 0.5, r * 0.68, -r * 0.42, r * 0.68, r * 0.02);
        ctx.bezierCurveTo(r * 0.68, r * 0.34, r * 0.26, r * 0.52, 0, r * 0.62);
        ctx.bezierCurveTo(-r * 0.26, r * 0.52, -r * 0.68, r * 0.34, -r * 0.68, r * 0.02);
        ctx.bezierCurveTo(-r * 0.68, -r * 0.42, -r * 0.2, -r * 0.5, 0, -r * 0.22);
        ctx.closePath();
      },
      '#ffffff',
      '#f5ecff',
      '#d8b4fe',
      'rgba(70, 0, 173, 0.32)',
      -r * 0.22,
      -r * 0.2,
      r * 0.86,
      false,
    );

    // Subtle 3D scalloped chest feather arcs at lower belly
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.52)';
    ctx.lineWidth = Math.max(1.3, r * 0.06);
    for (const fx of [-r * 0.24, 0, r * 0.24]) {
      ctx.beginPath();
      ctx.arc(fx, r * 0.64, r * 0.12, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    }

    drawBigPixarFace(ctx, r * 0.88, blink, power, 'owl', -0.05, 0.34, spec.iris, spec.irisGlow);
  }
}

/**
 * ICONIC CANDY CRUSH SAGA THEME — 6 Glossy 3D Sculpted Sugar Candies!
 */
function drawCandyPiece(
  ctx: CanvasRenderingContext2D,
  typeId: number,
  spec: PieceVisualSpec,
  r: number,
  power: PowerUpType,
  t: number,
): void {
  if (typeId === 0) {
    ctx.save();
    ctx.rotate(-0.35);
    fillCandyShape(ctx, spec, r, () => {
      ctx.beginPath();
      ctx.moveTo(-r * 0.86, -r * 0.15);
      ctx.bezierCurveTo(-r * 0.92, -r * 0.82, r * 0.92, -r * 0.82, r * 0.86, -r * 0.15);
      ctx.bezierCurveTo(r * 0.84, r * 0.52, r * 0.36, r * 0.65, 0, r * 0.42);
      ctx.bezierCurveTo(-r * 0.36, r * 0.65, -r * 0.84, r * 0.52, -r * 0.86, -r * 0.15);
      ctx.closePath();
    });
    ctx.restore();
  } else if (typeId === 1) {
    fillCandyShape(ctx, spec, r, () => {
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.9, 0, Math.PI * 2);
    });
    ctx.save();
    ctx.rotate(t * 0.9);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.86)';
    ctx.lineWidth = Math.max(2.4, r * 0.14);
    ctx.lineCap = 'round';
    for (let s = 0; s < 3; s++) {
      ctx.rotate((Math.PI * 2) / 3);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(r * 0.38, -r * 0.25, r * 0.62, r * 0.22);
      ctx.stroke();
    }
    ctx.restore();
  } else if (typeId === 2) {
    fillCandyShape(
      ctx,
      spec,
      r,
      () => {
        ctx.beginPath();
        ctx.moveTo(0, -r * 0.98);
        ctx.bezierCurveTo(r * 0.68, -r * 0.38, r * 0.9, r * 0.25, r * 0.72, r * 0.66);
        ctx.bezierCurveTo(r * 0.48, r * 0.96, -r * 0.48, r * 0.96, -r * 0.72, r * 0.66);
        ctx.bezierCurveTo(-r * 0.9, r * 0.25, -r * 0.68, -r * 0.38, 0, -r * 0.98);
        ctx.closePath();
      },
      -0.2,
      -0.05,
      0.26,
      0.34,
    );
  } else if (typeId === 3) {
    fillCandyShape(ctx, spec, r, () => {
      ctx.beginPath();
      ctx.roundRect(-r * 0.84, -r * 0.84, r * 1.68, r * 1.68, r * 0.44);
    });
    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
    for (const [dx, dy] of [
      [0.34, 0.28],
      [-0.36, 0.36],
      [0.22, -0.32],
    ]) {
      ctx.beginPath();
      ctx.arc(dx * r, dy * r, r * 0.08, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (typeId === 4) {
    fillCandyShape(
      ctx,
      spec,
      r,
      () => {
        ctx.beginPath();
        ctx.moveTo(0, r * 0.92);
        ctx.bezierCurveTo(-r * 1.12, r * 0.28, -r * 1.06, -r * 0.78, -r * 0.42, -r * 0.82);
        ctx.bezierCurveTo(-r * 0.12, -r * 0.84, 0, -r * 0.56, 0, -r * 0.48);
        ctx.bezierCurveTo(0, -r * 0.56, r * 0.12, -r * 0.84, r * 0.42, -r * 0.82);
        ctx.bezierCurveTo(r * 1.06, -r * 0.78, r * 1.12, r * 0.28, 0, r * 0.92);
        ctx.closePath();
      },
      -0.36,
      -0.44,
      0.24,
      0.16,
    );
  } else {
    fillCandyShape(ctx, spec, r, () => {
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const a1 = (i * Math.PI * 2) / 5 - Math.PI / 2;
        const a2 = ((i + 0.5) * Math.PI * 2) / 5 - Math.PI / 2;
        const a3 = ((i + 1) * Math.PI * 2) / 5 - Math.PI / 2;
        const x1 = Math.cos(a1) * r * 0.92;
        const y1 = Math.sin(a1) * r * 0.92;
        const cx1 = Math.cos(a2) * r * 0.66;
        const cy1 = Math.sin(a2) * r * 0.66;
        const x2 = Math.cos(a3) * r * 0.92;
        const y2 = Math.sin(a3) * r * 0.92;
        if (i === 0) ctx.moveTo(x1, y1);
        ctx.quadraticCurveTo(cx1, cy1, x2, y2);
      }
      ctx.closePath();
    });
    drawMiniStar(ctx, 0, 0, r * 0.34, 'rgba(255, 255, 255, 0.84)');
  }

  if (power === 'row' || power === 'col') {
    ctx.save();
    if (power === 'col') ctx.rotate(Math.PI / 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
    for (const yOff of [-0.46, 0, 0.46]) {
      ctx.beginPath();
      ctx.roundRect(-r * 0.75, yOff * r - r * 0.1, r * 1.5, r * 0.2, r * 0.1);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawMagicPet(
  ctx: CanvasRenderingContext2D,
  typeId: number,
  spec: PieceVisualSpec,
  r: number,
  blink: boolean,
  power: PowerUpType,
  t: number,
): void {
  if (typeId === 1) {
    // 3D Sapphire Puppy with swinging sculpted floppy ears + 3D cream muzzle!
    const wag = Math.sin(t * 5) * 0.14;
    for (const s of [-1, 1]) {
      fill3DSubPart(
        ctx,
        r,
        () => {
          ctx.beginPath();
          ctx.ellipse(s * r * 0.86, r * 0.08, r * 0.27, r * 0.56, s * (-0.24 - wag), 0, Math.PI * 2);
        },
        spec.color,
        spec.shade,
        spec.outline,
        spec.outline,
        s * r * 0.8,
        -r * 0.14,
        r * 0.58,
      );
    }
    fillCandyShape(ctx, spec, r, () => {
      ctx.beginPath();
      ctx.roundRect(-r * 0.82, -r * 0.76, r * 1.64, r * 1.56, r * 0.62);
    });
    draw3DCastAO(ctx, 0, r * 0.4, r * 0.48, r * 0.22, 0, 0.26);
    fill3DSubPart(
      ctx,
      r,
      () => {
        ctx.beginPath();
        ctx.ellipse(0, r * 0.3, r * 0.45, r * 0.3, 0, 0, Math.PI * 2);
      },
      '#ffffff',
      '#e0f7ff',
      '#bae6fd',
      'rgba(0, 66, 199, 0.32)',
      -r * 0.12,
      r * 0.2,
      r * 0.46,
      false,
    );
    drawBigPixarFace(ctx, r * 0.88, blink, power, 'fox', -0.02, 0.34, spec.iris, spec.irisGlow);
    return;
  }
  if (typeId === 3) {
    // 3D Emerald Spiky Dino with golden 3D sculpted dorsal spikes!
    for (const [ang, sc] of [
      [-0.45, 0.9],
      [0, 1.08],
      [0.45, 0.9],
    ]) {
      ctx.save();
      ctx.rotate(ang);
      fill3DSubPart(
        ctx,
        r,
        () => {
          ctx.beginPath();
          ctx.moveTo(-r * 0.2, -r * 0.7);
          ctx.lineTo(0, -r * (1.06 * sc));
          ctx.lineTo(r * 0.2, -r * 0.7);
          ctx.closePath();
        },
        '#fff9b0',
        '#ffd400',
        '#d96300',
        spec.outline,
        -r * 0.04,
        -r * 0.9,
        r * 0.35,
      );
      ctx.restore();
    }
    fillCandyShape(ctx, spec, r, () => {
      ctx.beginPath();
      ctx.ellipse(0, r * 0.1, r * 0.9, r * 0.78, 0, 0, Math.PI * 2);
    });
    drawBigPixarFace(ctx, r * 0.88, blink, power, 'frog', -0.04, 0.34, spec.iris, spec.irisGlow);
    return;
  }
  drawCritterKingdom(ctx, typeId, spec, r, blink, power, t);
}

function drawOceanPal(
  ctx: CanvasRenderingContext2D,
  typeId: number,
  spec: PieceVisualSpec,
  r: number,
  blink: boolean,
  power: PowerUpType,
  t: number,
): void {
  const swim = Math.sin(t * 5.2) * 0.12;
  if (typeId === 0) {
    for (const s of [-1, 1]) {
      fill3DSubPart(
        ctx,
        r,
        () => {
          ctx.beginPath();
          ctx.arc(
            s * r * 0.74,
            -r * 0.62,
            r * 0.33,
            s > 0 ? 0.2 : Math.PI - 0.2,
            s > 0 ? Math.PI * 1.75 : Math.PI * 2.55,
          );
          ctx.lineTo(s * r * 0.74, -r * 0.62);
          ctx.closePath();
        },
        spec.accent,
        spec.color,
        spec.shade,
        spec.outline,
        s * r * 0.66,
        -r * 0.72,
        r * 0.42,
      );
    }
    fillCandyShape(ctx, spec, r, () => {
      ctx.beginPath();
      ctx.ellipse(0, r * 0.16, r * 0.94, r * 0.66, 0, 0, Math.PI * 2);
    });
    drawBigPixarFace(ctx, r * 0.86, blink, power, 'smile', 0.08, 0.34, spec.iris, spec.irisGlow);
  } else if (typeId === 1) {
    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = 3.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.72);
    ctx.quadraticCurveTo(-r * 0.25, -r * (1.16 + swim * 0.5), -r * 0.44, -r * 0.94);
    ctx.moveTo(0, -r * 0.72);
    ctx.quadraticCurveTo(r * 0.25, -r * (1.16 + swim * 0.5), r * 0.44, -r * 0.94);
    ctx.stroke();
    fillCandyShape(ctx, spec, r, () => {
      ctx.beginPath();
      ctx.roundRect(-r * 0.9, -r * 0.64, r * 1.8, r * 1.4, r * 0.64);
    });
    fill3DSubPart(
      ctx,
      r,
      () => {
        ctx.beginPath();
        ctx.ellipse(0, r * 0.52, r * 0.66, r * 0.22, 0, 0, Math.PI * 2);
      },
      '#ffffff',
      '#e0f7ff',
      '#bae6fd',
      'rgba(0, 66, 199, 0.3)',
      -r * 0.14,
      r * 0.45,
      r * 0.6,
      false,
    );
    drawBigPixarFace(ctx, r * 0.88, blink, power, 'smile', -0.04, 0.36, spec.iris, spec.irisGlow);
  } else if (typeId === 2) {
    fillCandyShape(ctx, spec, r, () => {
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        const rr = i % 2 === 0 ? r * 1.04 : r * 0.54;
        if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
        else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath();
    });
    drawBigPixarFace(ctx, r * 0.76, blink, power, 'smile', 0.04, 0.34, spec.iris, spec.irisGlow);
  } else if (typeId === 3) {
    for (const [x, y, rot] of [
      [-0.82, -0.32, 0.5],
      [0.82, -0.32, -0.5],
      [-0.74, 0.56, -0.4],
      [0.74, 0.56, 0.4],
    ]) {
      fill3DSubPart(
        ctx,
        r,
        () => {
          ctx.beginPath();
          ctx.ellipse(x * r, y * r, r * 0.29, r * 0.165, rot, 0, Math.PI * 2);
        },
        spec.accent,
        spec.color,
        spec.shade,
        spec.outline,
        x * r - r * 0.06,
        y * r - r * 0.06,
        r * 0.34,
      );
    }
    fillCandyShape(ctx, spec, r, () => {
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.84, 0, Math.PI * 2);
    });
    drawBigPixarFace(ctx, r * 0.84, blink, power, 'smile', 0.0, 0.34, spec.iris, spec.irisGlow);
  } else if (typeId === 4) {
    ctx.strokeStyle = spec.accent;
    ctx.lineWidth = Math.max(2.6, r * 0.14);
    ctx.lineCap = 'round';
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(i * r * 0.28, r * 0.45);
      ctx.quadraticCurveTo(i * r * 0.28 + Math.sin(t * 6 + i) * r * 0.14, r * 0.75, i * r * 0.26, r * 0.98);
      ctx.stroke();
    }
    fillCandyShape(ctx, spec, r, () => {
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.86, Math.PI, 0);
      ctx.quadraticCurveTo(r * 0.86, r * 0.56, 0, r * 0.56);
      ctx.quadraticCurveTo(-r * 0.86, r * 0.56, -r * 0.86, 0);
      ctx.closePath();
    });
    drawBigPixarFace(ctx, r * 0.84, blink, power, 'o', -0.06, 0.34, spec.iris, spec.irisGlow);
  } else {
    for (let i = -2; i <= 2; i++) {
      const ty = r * (0.72 + Math.sin(t * 5 + i) * 0.06);
      fill3DSubPart(
        ctx,
        r,
        () => {
          ctx.beginPath();
          ctx.ellipse(i * r * 0.32, ty, r * 0.19, r * 0.28, i * 0.18, 0, Math.PI * 2);
        },
        spec.accent,
        spec.color,
        spec.shade,
        spec.outline,
        i * r * 0.32 - r * 0.05,
        ty - r * 0.1,
        r * 0.32,
      );
    }
    fillCandyShape(ctx, spec, r, () => {
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.08, r * 0.86, r * 0.78, 0, 0, Math.PI * 2);
    });
    drawBigPixarFace(ctx, r * 0.86, blink, power, 'o', -0.08, 0.34, spec.iris, spec.irisGlow);
  }
}

function drawSpacePal(
  ctx: CanvasRenderingContext2D,
  typeId: number,
  spec: PieceVisualSpec,
  r: number,
  blink: boolean,
  power: PowerUpType,
  t: number,
): void {
  if (typeId === 0) {
    ctx.fillStyle = '#ffd400';
    ctx.beginPath();
    ctx.moveTo(-r * 0.25, r * 0.72);
    ctx.lineTo(0, r * (1.06 + Math.sin(t * 16) * 0.1));
    ctx.lineTo(r * 0.25, r * 0.72);
    ctx.closePath();
    ctx.fill();
    fillCandyShape(ctx, spec, r, () => {
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.98);
      ctx.bezierCurveTo(r * 0.65, -r * 0.45, r * 0.72, r * 0.35, r * 0.56, r * 0.76);
      ctx.lineTo(-r * 0.56, r * 0.76);
      ctx.bezierCurveTo(-r * 0.72, r * 0.35, -r * 0.65, -r * 0.45, 0, -r * 0.98);
      ctx.closePath();
    });
    drawBigPixarFace(ctx, r * 0.78, blink, power, 'smile', 0.12, 0.34, spec.iris, spec.irisGlow);
  } else if (typeId === 1) {
    fillCandyShape(ctx, spec, r, () => {
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2);
    });
    ctx.strokeStyle = '#ffd400';
    ctx.lineWidth = Math.max(3.2, r * 0.17);
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.12, r * 0.32, -0.3 + Math.sin(t * 2) * 0.05, 0, Math.PI * 2);
    ctx.stroke();
    drawBigPixarFace(ctx, r * 0.78, blink, power, 'smile', -0.02, 0.34, spec.iris, spec.irisGlow);
  } else if (typeId === 2) {
    fillCandyShape(ctx, spec, r, () => {
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        const rr = i % 2 === 0 ? r * 1.04 : r * 0.52;
        if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
        else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath();
    });
    drawBigPixarFace(ctx, r * 0.72, blink, power, 'smile', 0.04, 0.34, spec.iris, spec.irisGlow);
  } else if (typeId === 3) {
    ctx.strokeStyle = spec.outline;
    ctx.lineWidth = 3;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s * r * 0.32, -r * 0.65);
      ctx.lineTo(s * r * 0.52, -r * 0.98);
      ctx.stroke();
      fill3DSubPart(
        ctx,
        r,
        () => {
          ctx.beginPath();
          ctx.arc(s * r * 0.52, -r * 0.98, r * 0.15, 0, Math.PI * 2);
        },
        '#ffffff',
        '#ffd400',
        '#d96300',
        spec.outline,
        s * r * 0.48,
        -r * 1.02,
        r * 0.2,
      );
    }
    fillCandyShape(ctx, spec, r, () => {
      ctx.beginPath();
      ctx.ellipse(0, r * 0.08, r * 0.92, r * 0.74, 0, 0, Math.PI * 2);
    });
    drawBigPixarFace(ctx, r * 0.86, blink, power, 'o', 0.04, 0.36, spec.iris, spec.irisGlow);
  } else {
    fillCandyShape(ctx, spec, r, () => {
      ctx.beginPath();
      ctx.roundRect(-r * 0.92, -r * 0.58, r * 1.84, r * 1.24, r * 0.54);
    });
    drawBigPixarFace(ctx, r * 0.84, blink, power, 'smile', 0.02, 0.36, spec.iris, spec.irisGlow);
  }
}

function drawGemPiece(
  ctx: CanvasRenderingContext2D,
  typeId: number,
  spec: PieceVisualSpec,
  r: number,
  power: PowerUpType,
  t: number,
): void {
  const sides = [6, 4, 5, 8, 6, 4][typeId % 6];
  const rotOffset = typeId === 1 ? 0 : typeId === 5 ? Math.PI / 4 : -Math.PI / 2;
  const outerPts: [number, number][] = [];
  const innerPts: [number, number][] = [];

  for (let i = 0; i < sides; i++) {
    const a = (i * Math.PI * 2) / sides + rotOffset;
    outerPts.push([Math.cos(a) * r * 0.98, Math.sin(a) * r * 0.98]);
    innerPts.push([Math.cos(a) * r * 0.54, Math.sin(a) * r * 0.54]);
  }

  ctx.fillStyle = 'rgba(10, 4, 30, 0.42)';
  ctx.beginPath();
  outerPts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y + r * 0.14) : ctx.lineTo(x, y + r * 0.14)));
  ctx.closePath();
  ctx.fill();

  for (let i = 0; i < sides; i++) {
    const next = (i + 1) % sides;
    ctx.beginPath();
    ctx.moveTo(outerPts[i][0], outerPts[i][1]);
    ctx.lineTo(outerPts[next][0], outerPts[next][1]);
    ctx.lineTo(innerPts[next][0], innerPts[next][1]);
    ctx.lineTo(innerPts[i][0], innerPts[i][1]);
    ctx.closePath();
    const shadeIdx = i % 3;
    ctx.fillStyle = shadeIdx === 0 ? spec.accent : shadeIdx === 1 ? spec.color : spec.shade;
    ctx.fill();
  }

  const tableGrad = ctx.createLinearGradient(-r * 0.5, -r * 0.5, r * 0.5, r * 0.5);
  tableGrad.addColorStop(0, '#ffffff');
  tableGrad.addColorStop(0.32, spec.color);
  tableGrad.addColorStop(1, spec.shade);
  ctx.fillStyle = tableGrad;
  ctx.beginPath();
  innerPts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = spec.outline;
  ctx.lineWidth = Math.max(1.8, r * 0.1);
  ctx.beginPath();
  outerPts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.closePath();
  ctx.stroke();

  const glint = 0.5 + 0.5 * Math.sin(t * 4.5);
  drawMiniStar(ctx, -r * 0.3, -r * 0.34, r * 0.32 * (0.6 + glint * 0.5), '#ffffff');

  if (power === 'row' || power === 'col') {
    ctx.save();
    if (power === 'col') ctx.rotate(Math.PI / 2);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-r * 0.9, 0);
    ctx.lineTo(r * 0.9, 0);
    ctx.stroke();
    ctx.restore();
  }
}

/**
 * 3D Spinning Homing Magic Propeller (created by 2x2 Square matches!)
 * Also used directly for the live parabolic flying homing projectile in engine.ts!
 * Pure gradients & crisp contours — ZERO ctx.shadowBlur for locked 60 FPS!
 */
export function drawPropellerVisual(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  timeSec: number,
  jewelColor = '#00c4ff',
  jewelAccent = '#a5f3fc',
  spinSpeed = 5.4,
): void {
  ctx.save();
  ctx.translate(cx, cy);

  // 1. Soft radiant sky-gold flying aura + subtle ambient contact shadow
  draw3DCastAO(ctx, 0, r * 0.16, r * 0.92, r * 0.84, 0, 0.34);
  const aura = ctx.createRadialGradient(0, 0, r * 0.15, 0, 0, r * 1.18);
  aura.addColorStop(0, 'rgba(255, 250, 200, 0.92)');
  aura.addColorStop(0.55, `${jewelColor}66`);
  aura.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.18, 0, Math.PI * 2);
  ctx.fill();

  // 2. Subtle high-speed rotor wind-ring streaks
  ctx.save();
  ctx.rotate(timeSec * spinSpeed * 0.8);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.lineWidth = Math.max(1.8, r * 0.085);
  ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.88, a, a + 0.68);
    ctx.stroke();
  }
  ctx.restore();

  // 3. Three 3D Sculpted Aerodynamic Glossy Rotor Blades!
  ctx.save();
  ctx.rotate(timeSec * spinSpeed);
  for (let i = 0; i < 3; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI * 2) / 3);
    const bladeGrad = ctx.createLinearGradient(0, -r * 0.24, r * 0.96, r * 0.24);
    bladeGrad.addColorStop(0, '#fff7cc');
    bladeGrad.addColorStop(0.28, '#ffd400');
    bladeGrad.addColorStop(0.68, '#ff9100');
    bladeGrad.addColorStop(1, '#c2410c');
    ctx.fillStyle = bladeGrad;
    ctx.strokeStyle = '#5c1d00';
    ctx.lineWidth = Math.max(1.5, r * 0.075);
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.12);
    ctx.bezierCurveTo(r * 0.36, -r * 0.44, r * 0.98, -r * 0.36, r * 1.0, 0);
    ctx.bezierCurveTo(r * 0.96, r * 0.28, r * 0.44, r * 0.22, 0, r * 0.12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner bright color-stripe accent on each propeller blade
    ctx.fillStyle = jewelAccent;
    ctx.beginPath();
    ctx.ellipse(r * 0.54, -r * 0.06, r * 0.26, r * 0.085, -0.1, 0, Math.PI * 2);
    ctx.fill();

    // Crisp glossy highlight on blade leading edge
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.beginPath();
    ctx.ellipse(r * 0.56, -r * 0.14, r * 0.24, r * 0.045, -0.06, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  // 4. Sculpted 3D Metallic Spinner Hub with Color-Coded Jewel Center!
  const hubR = r * 0.42;
  const hubG = ctx.createRadialGradient(-hubR * 0.32, -hubR * 0.34, hubR * 0.08, 0, 0, hubR);
  hubG.addColorStop(0, '#ffffff');
  hubG.addColorStop(0.32, jewelAccent);
  hubG.addColorStop(0.7, jewelColor);
  hubG.addColorStop(1, '#1e1b4b');
  ctx.fillStyle = hubG;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = Math.max(1.8, r * 0.09);
  ctx.beginPath();
  ctx.arc(0, 0, hubR, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Twinkling sparkle on center hub
  const glint = 0.72 + 0.28 * Math.sin(timeSec * 12);
  drawMiniStar(ctx, -hubR * 0.25, -hubR * 0.25, hubR * 0.58 * glint, '#ffffff');
  ctx.restore();
}

/**
 * 3D Beveled Wooden Treasure Crate Blocker (HP 1 = cracked oak, HP 2 = iron-banded reinforced crate!).
 * Smashed by adjacent matches or direct power-up blasts. ZERO ctx.shadowBlur!
 */
export function drawWoodCrate(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number,
  hp: number,
  isDark: boolean,
): void {
  ctx.save();
  const rad = Math.max(6, s * 0.16);
  const frameW = Math.max(4.5, s * 0.15);

  // Subtle grounded 3D drop-lip underneath crate
  ctx.fillStyle = 'rgba(18, 8, 2, 0.52)';
  ctx.beginPath();
  ctx.roundRect(x + 1, y + 3.5, s - 2, s - 1.5, rad);
  ctx.fill();

  // Outer carved oak timber bevel body
  const outerG = ctx.createLinearGradient(x, y, x + s, y + s);
  outerG.addColorStop(0, hp >= 2 ? '#f5b95b' : '#eab054');
  outerG.addColorStop(0.5, hp >= 2 ? '#c97a26' : '#b8681f');
  outerG.addColorStop(1, '#78350f');
  ctx.fillStyle = outerG;
  ctx.beginPath();
  ctx.roundRect(x + 1, y + 1, s - 2, s - 2, rad);
  ctx.fill();

  // Recessed interior wood slats
  const ix = x + frameW;
  const iy = y + frameW;
  const is = s - frameW * 2;
  const innerG = ctx.createLinearGradient(ix, iy, ix, iy + is);
  innerG.addColorStop(0, '#9a5218');
  innerG.addColorStop(0.5, '#b96924');
  innerG.addColorStop(1, '#7c3a0f');
  ctx.fillStyle = innerG;
  ctx.beginPath();
  ctx.roundRect(ix, iy, is, is, Math.max(3, rad * 0.45));
  ctx.fill();

  // Plank horizontal slat groove lines
  ctx.strokeStyle = 'rgba(58, 22, 4, 0.65)';
  ctx.lineWidth = Math.max(1.2, s * 0.032);
  ctx.beginPath();
  ctx.moveTo(ix + 1, iy + is * 0.34);
  ctx.lineTo(ix + is - 1, iy + is * 0.34);
  ctx.moveTo(ix + 1, iy + is * 0.67);
  ctx.lineTo(ix + is - 1, iy + is * 0.67);
  ctx.stroke();

  // Diagonal 3D cross-brace plank inside crate
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(ix, iy, is, is, Math.max(3, rad * 0.45));
  ctx.clip();
  ctx.strokeStyle = '#d98a36';
  ctx.lineWidth = Math.max(4.5, s * 0.14);
  ctx.beginPath();
  ctx.moveTo(ix - 2, iy + is + 2);
  ctx.lineTo(ix + is + 2, iy - 2);
  ctx.stroke();
  ctx.strokeStyle = '#fde68a';
  ctx.lineWidth = Math.max(1.2, s * 0.035);
  ctx.beginPath();
  ctx.moveTo(ix - 2, iy + is - 2);
  ctx.lineTo(ix + is - 2, iy - 2);
  ctx.stroke();
  ctx.restore();

  // Inner wood-frame top sheen & crisp outline
  ctx.strokeStyle = isDark ? 'rgba(254, 240, 138, 0.85)' : '#451a03';
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.roundRect(x + 1.5, y + 1.5, s - 3, s - 3, rad);
  ctx.stroke();

  ctx.fillStyle = 'rgba(255, 250, 220, 0.36)';
  ctx.beginPath();
  ctx.roundRect(x + 4, y + 2.5, s - 8, Math.max(3, s * 0.09), 3);
  ctx.fill();

  if (hp >= 2) {
    // Reinforced Iron Corner Brackets + Steel Center Band + Bold "2" Shield Pip!
    const bw = Math.max(6, s * 0.22);
    const steelG = ctx.createLinearGradient(x, y, x + s, y + s);
    steelG.addColorStop(0, '#e2e8f0');
    steelG.addColorStop(0.5, '#64748b');
    steelG.addColorStop(1, '#1e293b');
    ctx.fillStyle = steelG;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.2;

    // Horizontal forged iron strap across center
    const strapH = Math.max(5.5, s * 0.16);
    ctx.beginPath();
    ctx.roundRect(x + 1.5, y + s * 0.5 - strapH * 0.5, s - 3, strapH, 3);
    ctx.fill();
    ctx.stroke();

    // 4 Iron Corner Caps with bright rivets
    const corners: [number, number][] = [
      [x + 2, y + 2],
      [x + s - bw - 2, y + 2],
      [x + 2, y + s - bw - 2],
      [x + s - bw - 2, y + s - bw - 2],
    ];
    for (const [cx, cy] of corners) {
      ctx.fillStyle = steelG;
      ctx.beginPath();
      ctx.roundRect(cx, cy, bw, bw, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(cx + bw * 0.5, cy + bw * 0.5, Math.max(1.4, bw * 0.19), 0, Math.PI * 2);
      ctx.fill();
    }

    // Center metallic "2" Armor Pip so 2-hit crates read instantly!
    const pr = Math.max(7, s * 0.185);
    const px = x + s * 0.5;
    const py = y + s * 0.5;
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(px, py, pr + 1.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.fillStyle = '#fef08a';
    ctx.font = `900 ${Math.round(pr * 1.45)}px Fredoka, Nunito, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('2', px, py + 0.6);
  } else {
    // Cracked HP=1 visual splits so player sees it's 1 hit from shattering!
    ctx.strokeStyle = '#2c1002';
    ctx.lineWidth = Math.max(2, s * 0.055);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x + s * 0.22, y + s * 0.14);
    ctx.lineTo(x + s * 0.44, y + s * 0.42);
    ctx.lineTo(x + s * 0.36, y + s * 0.62);
    ctx.lineTo(x + s * 0.62, y + s * 0.84);
    ctx.moveTo(x + s * 0.44, y + s * 0.42);
    ctx.lineTo(x + s * 0.72, y + s * 0.34);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 232, 168, 0.72)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(x + s * 0.24, y + s * 0.14);
    ctx.lineTo(x + s * 0.46, y + s * 0.42);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * 3D Golden Lattice Cage Lock wrapped OVER a playable critter!
 * Keeps the critter face visible in the center while unmistakably showing golden bars + padlock.
 */
export function drawGoldenLock(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number,
): void {
  ctx.save();
  const rad = Math.max(8, s * 0.2);

  // 1. Metallic Gold Outer Cage Rim (dark bronze outline + bright gold core)
  ctx.strokeStyle = '#451a03';
  ctx.lineWidth = Math.max(4.6, s * 0.115);
  ctx.beginPath();
  ctx.roundRect(x + 2.5, y + 2.5, s - 5, s - 5, rad);
  ctx.stroke();

  const goldG = ctx.createLinearGradient(x, y, x + s, y + s);
  goldG.addColorStop(0, '#fff7b0');
  goldG.addColorStop(0.45, '#facc15');
  goldG.addColorStop(0.8, '#d97706');
  goldG.addColorStop(1, '#fef08a');
  ctx.strokeStyle = goldG;
  ctx.lineWidth = Math.max(2.6, s * 0.068);
  ctx.beginPath();
  ctx.roundRect(x + 2.5, y + 2.5, s - 5, s - 5, rad);
  ctx.stroke();

  // 2. Corner Diagonal Chain Straps (frame corners without obscuring the animal face!)
  const cornerLen = s * 0.28;
  const drawBar = (x1: number, y1: number, x2: number, y2: number) => {
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = Math.max(4.4, s * 0.11);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.strokeStyle = goldG;
    ctx.lineWidth = Math.max(2.4, s * 0.062);
    ctx.stroke();
  };
  drawBar(x + 4, y + cornerLen, x + cornerLen, y + 4);
  drawBar(x + s - cornerLen, y + 4, x + s - 4, y + cornerLen);
  drawBar(x + 4, y + s - cornerLen, x + cornerLen, y + s - 4);
  drawBar(x + s - cornerLen, y + s - 4, x + s - 4, y + s - cornerLen);

  // 3. Gleaming 3D Miniature Golden Padlock at Bottom-Center!
  const lw = Math.max(12, s * 0.34);
  const lh = Math.max(10, s * 0.27);
  const lx = x + s * 0.5 - lw * 0.5;
  const ly = y + s - lh - 2.5;

  // Padlock shackle arch
  ctx.strokeStyle = '#451a03';
  ctx.lineWidth = Math.max(3.6, s * 0.09);
  ctx.beginPath();
  ctx.arc(x + s * 0.5, ly + 1, lw * 0.3, Math.PI, 0);
  ctx.stroke();
  ctx.strokeStyle = '#fef08a';
  ctx.lineWidth = Math.max(2.0, s * 0.05);
  ctx.stroke();

  // Padlock 3D gold body
  ctx.fillStyle = goldG;
  ctx.strokeStyle = '#451a03';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(lx, ly, lw, lh, Math.max(3, lw * 0.22));
  ctx.fill();
  ctx.stroke();

  // Keyhole dot + slot
  ctx.fillStyle = '#451a03';
  ctx.beginPath();
  ctx.arc(x + s * 0.5, ly + lh * 0.44, Math.max(1.6, lw * 0.13), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(x + s * 0.5 - Math.max(0.9, lw * 0.07), ly + lh * 0.46, Math.max(1.8, lw * 0.14), lh * 0.32);

  // Gloss shine on padlock
  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.beginPath();
  ctx.roundRect(lx + 2, ly + 1.5, lw * 0.42, Math.max(2, lh * 0.18), 2);
  ctx.fill();

  ctx.restore();
}

/**
 * 3D Faceted Royal Golden Crown (Drop-Down Collectible!)
 * Unmistakable high-contrast silhouette with ruby/sapphire jewels & twinkling highlight.
 */
export function drawGoldenCrown(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  timeSec: number,
  scaleX = 1,
  scaleY?: number,
): void {
  const sy = scaleY ?? scaleX;
  const bob = Math.sin(timeSec * 4.2) * r * 0.06;
  ctx.save();
  ctx.translate(cx, cy + bob);
  ctx.scale(scaleX, sy);

  // Soft dark contact shadow + warm royal sunburst aura (pops on both white AND black boards!)
  draw3DCastAO(ctx, 0, r * 0.34, r * 0.94, r * 0.52, 0, 0.42);
  const aura = ctx.createRadialGradient(0, 0, r * 0.18, 0, 0, r * 1.15);
  aura.addColorStop(0, 'rgba(255, 248, 175, 0.78)');
  aura.addColorStop(0.55, 'rgba(250, 204, 21, 0.34)');
  aura.addColorStop(1, 'rgba(250, 204, 21, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.15, 0, Math.PI * 2);
  ctx.fill();

  // Royal Crimson Velvet Cushion Dome behind the gold peaks
  const velvetG = ctx.createRadialGradient(-r * 0.15, -r * 0.25, r * 0.06, 0, 0, r * 0.72);
  velvetG.addColorStop(0, '#ff4d6d');
  velvetG.addColorStop(0.55, '#dc2626');
  velvetG.addColorStop(1, '#7f1d1d');
  ctx.fillStyle = velvetG;
  ctx.beginPath();
  ctx.ellipse(0, -r * 0.05, r * 0.64, r * 0.48, 0, Math.PI, 0);
  ctx.lineTo(r * 0.64, r * 0.42);
  ctx.lineTo(-r * 0.64, r * 0.42);
  ctx.closePath();
  ctx.fill();

  // Sculpted 3D Royal Gold Crown Peaks + Base Rim
  const goldG = ctx.createLinearGradient(-r * 0.85, -r * 0.72, r * 0.85, r * 0.68);
  goldG.addColorStop(0, '#fff9c4');
  goldG.addColorStop(0.28, '#ffd400');
  goldG.addColorStop(0.68, '#f59e0b');
  goldG.addColorStop(1, '#b45309');

  ctx.fillStyle = goldG;
  ctx.strokeStyle = '#5c2400';
  ctx.lineWidth = Math.max(2, r * 0.095);
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-r * 0.74, r * 0.56);
  ctx.lineTo(-r * 0.88, -r * 0.44);
  ctx.lineTo(-r * 0.38, -r * 0.04);
  ctx.lineTo(0, -r * 0.76);
  ctx.lineTo(r * 0.38, -r * 0.04);
  ctx.lineTo(r * 0.88, -r * 0.44);
  ctx.lineTo(r * 0.74, r * 0.56);
  ctx.quadraticCurveTo(0, r * 0.74, -r * 0.74, r * 0.56);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 3 Glossy Gold Crown Peak Orbs
  for (const [ox, oy, or] of [
    [-r * 0.88, -r * 0.48, r * 0.14],
    [0, -r * 0.8, r * 0.17],
    [r * 0.88, -r * 0.48, r * 0.14],
  ]) {
    const og = ctx.createRadialGradient(ox - or * 0.3, oy - or * 0.3, or * 0.1, ox, oy, or);
    og.addColorStop(0, '#ffffff');
    og.addColorStop(0.4, '#fde047');
    og.addColorStop(1, '#b45309');
    ctx.fillStyle = og;
    ctx.strokeStyle = '#5c2400';
    ctx.lineWidth = Math.max(1.2, r * 0.06);
    ctx.beginPath();
    ctx.arc(ox, oy, or, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Ornate Beveled Crown Band + Center Ruby + Side Sapphires!
  ctx.strokeStyle = '#fff9c4';
  ctx.lineWidth = Math.max(1.5, r * 0.065);
  ctx.beginPath();
  ctx.moveTo(-r * 0.66, r * 0.28);
  ctx.quadraticCurveTo(0, r * 0.44, r * 0.66, r * 0.28);
  ctx.stroke();

  // Center faceted ruby diamond
  ctx.fillStyle = '#ff1e56';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(0, r * 0.14);
  ctx.lineTo(r * 0.18, r * 0.36);
  ctx.lineTo(0, r * 0.58);
  ctx.lineTo(-r * 0.18, r * 0.36);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Left & Right royal sapphire studs
  for (const sx of [-r * 0.42, r * 0.42]) {
    ctx.fillStyle = '#00aeff';
    ctx.beginPath();
    ctx.arc(sx, r * 0.36, r * 0.105, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Twinkling crown peak glint!
  const glint = 0.62 + 0.42 * Math.sin(timeSec * 8.5);
  drawMiniStar(ctx, -r * 0.04, -r * 0.8, r * 0.26 * glint, '#ffffff');
  ctx.restore();
}

/**
 * Animated Glowing Golden Exit Chevron marking Drop-Down Crown Exits at bottom of active columns!
 */
export function drawCrownExitArrow(
  ctx: CanvasRenderingContext2D,
  cx: number,
  bottomY: number,
  size: number,
  timeSec: number,
): void {
  const pulse = Math.sin(timeSec * 6.2) * (size * 0.12);
  const y = bottomY - size * 0.34 + pulse;
  ctx.save();
  ctx.translate(cx, y);

  // Dark contrast outline + bright royal gold arrow
  ctx.fillStyle = '#fde047';
  ctx.strokeStyle = '#5c2400';
  ctx.lineWidth = Math.max(2, size * 0.11);
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-size * 0.48, -size * 0.24);
  ctx.lineTo(0, size * 0.34);
  ctx.lineTo(size * 0.48, -size * 0.24);
  ctx.lineTo(size * 0.24, -size * 0.24);
  ctx.lineTo(0, size * 0.06);
  ctx.lineTo(-size * 0.24, -size * 0.24);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}
