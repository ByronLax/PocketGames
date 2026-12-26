import { publicAssetUrl } from '../../sdk/assetUrl';

export type CrushThemeId = 'farm' | 'pets' | 'candy' | 'ocean' | 'space' | 'gems';
export type PowerUpType = 'none' | 'row' | 'col' | 'bomb' | 'rainbow';

// Preloaded Blender 5.3 Cycles-rendered borderless 3D sculpted sprites across 4 themes (24 models)!
const CRITTER_SPRITE_FILES = ['fox', 'bunny', 'chick', 'frog', 'piggy', 'owl'] as const;
const SPRITE_CACHE: Record<string, (HTMLImageElement | null)[]> = {
  farm: [null, null, null, null, null, null],
  ocean: [null, null, null, null, null, null],
  space: [null, null, null, null, null, null],
  gems: [null, null, null, null, null, null],
};
const spriteLoadCallbacks = new Set<() => void>();
const startedThemes = new Set<string>();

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
        spriteLoadCallbacks.forEach((cb) => cb());
      };
      img.src =
        tid === 'farm'
          ? publicAssetUrl(`models/critter-crush/critters/${CRITTER_SPRITE_FILES[idx]}.png`)
          : publicAssetUrl(`models/critter-crush/${tid}/${idx}.png`);
    }
  }
}

function getThemeSprite(themeId: CrushThemeId, typeId: number): HTMLImageElement | null {
  const arr = SPRITE_CACHE[themeId];
  if (!arr) return null;
  if (!startedThemes.has(themeId)) preloadCritterSprites(undefined, themeId);
  const img = arr[typeId % 6];
  return img && img.complete && img.naturalWidth > 0 ? img : null;
}

function getCritterSprite(typeId: number): HTMLImageElement | null {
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
    boardFrame: '#7dd3fc',
    boardFrameLight: '#ffffff',
    boardBg: 'rgba(255, 254, 246, 0.56)',
    cellA: 'rgba(255, 255, 255, 0.78)',
    cellB: 'rgba(224, 244, 255, 0.68)',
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
    boardBg: 'rgba(255, 245, 252, 0.58)',
    cellA: 'rgba(255, 255, 255, 0.80)',
    cellB: 'rgba(252, 231, 243, 0.72)',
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
    boardBg: 'rgba(252, 248, 255, 0.58)',
    cellA: 'rgba(255, 255, 255, 0.80)',
    cellB: 'rgba(243, 232, 255, 0.72)',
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
  r: number,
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
  // Borderless 3D volumetric radial shader (ZERO black 2D borders!)
  ctx.save();
  ctx.shadowColor = 'rgba(20, 8, 46, 0.24)';
  ctx.shadowBlur = Math.max(2, r * 0.14);
  ctx.shadowOffsetY = r * 0.05;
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
  // 1. Soft 3D ambient drop shadow (borderless!)
  ctx.save();
  ctx.shadowColor = 'rgba(16, 8, 42, 0.32)';
  ctx.shadowBlur = Math.max(4, r * 0.24);
  ctx.shadowOffsetY = r * 0.11;

  // 2. Main 5-stop volumetric 3D spherical clay/jelly shader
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

  const r = radius * 0.96;

  // HIGH-IMPACT POWER-UP GLOW / WRAPPER BACKDROP
  if (power === 'bomb') {
    drawWrappedBombBackdrop(ctx, r, spec, timeSec);
  } else if (power === 'row' || power === 'col') {
    drawRocketBackdrop(ctx, r, power, timeSec);
  }

  // Distinct sculpted 3D character / planet / sea creature / gem art per theme!
  const sprite3D = getThemeSprite(themeId, typeId);
  if (sprite3D) {
    // Auto-cropped 91%-fill Blender Cycles 3D sprites fill the tile lushly & boldly like Candy Crush!
    const sSize = r * (themeId === 'gems' ? 2.08 : 2.18);
    ctx.save();
    ctx.shadowColor = 'rgba(8, 12, 30, 0.48)';
    ctx.shadowBlur = Math.max(5, r * 0.28);
    ctx.shadowOffsetY = Math.max(2.5, r * 0.14);
    ctx.drawImage(sprite3D, -sSize * 0.5, -sSize * 0.5, sSize, sSize);
    ctx.restore();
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

  // FOREGROUND POWER-UP OVERLAYS (unmistakable Candy-Crush readability!)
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
  const pulse = 1.12 + Math.sin(t * 10) * 0.08;
  const aura = ctx.createRadialGradient(0, 0, r * 0.25, 0, 0, r * pulse * 1.28);
  aura.addColorStop(0, 'rgba(255, 255, 230, 0.96)');
  aura.addColorStop(0.45, `${spec.color}cc`);
  aura.addColorStop(0.75, 'rgba(255, 196, 0, 0.55)');
  aura.addColorStop(1, 'rgba(255, 82, 0, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, 0, r * pulse * 1.28, 0, Math.PI * 2);
  ctx.fill();

  // Spinning golden Clash starburst rays behind powered-up hero!
  ctx.rotate(t * 2.6);
  ctx.fillStyle = 'rgba(255, 238, 120, 0.55)';
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8;
    const rad = i % 2 === 0 ? r * 1.18 : r * 0.72;
    if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
    else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawWrappedBombForeground(ctx: CanvasRenderingContext2D, r: number, t: number): void {
  ctx.save();
  for (let i = 0; i < 4; i++) {
    const a = t * 5.2 + (i * Math.PI) / 2;
    const dist = r * 0.96;
    drawMiniStar(ctx, Math.cos(a) * dist, Math.sin(a) * dist, r * 0.28, i % 2 === 0 ? '#ffffff' : '#fde047');
  }
  ctx.restore();
}

function drawRocketBackdrop(ctx: CanvasRenderingContext2D, r: number, power: 'row' | 'col', t: number): void {
  ctx.save();
  if (power === 'col') ctx.rotate(Math.PI / 2);
  const pulse = 0.85 + 0.15 * Math.sin(t * 14);
  const grad = ctx.createLinearGradient(-r * 1.25, 0, r * 1.25, 0);
  grad.addColorStop(0, 'rgba(255, 230, 0, 0)');
  grad.addColorStop(0.25, `rgba(255, 212, 0, ${0.75 * pulse})`);
  grad.addColorStop(0.5, 'rgba(255, 255, 255, 0.92)');
  grad.addColorStop(0.75, `rgba(255, 212, 0, ${0.75 * pulse})`);
  grad.addColorStop(1, 'rgba(255, 230, 0, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(-r * 1.25, -r * 0.42, r * 2.5, r * 0.84, r * 0.42);
  ctx.fill();
  ctx.restore();
}

function drawRocketForeground(ctx: CanvasRenderingContext2D, r: number, power: 'row' | 'col', t: number): void {
  ctx.save();
  if (power === 'col') ctx.rotate(Math.PI / 2);

  // Clean borderless directional chevron arrows flanking the OUTSIDE of the 3D hero (never covering its face!)
  const kick = Math.sin(t * 15) * r * 0.1;
  const col = power === 'row' ? '#ffea00' : '#00e5ff';
  const dark = power === 'row' ? '#92400e' : '#0369a1';
  for (const dir of [-1, 1]) {
    const px = dir * (r * 0.96 + kick);
    ctx.save();
    ctx.shadowColor = col;
    ctx.shadowBlur = 10;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(px + dir * r * 0.36, 0);
    ctx.lineTo(px - dir * r * 0.14, -r * 0.34);
    ctx.lineTo(px - dir * r * 0.02, 0);
    ctx.lineTo(px - dir * r * 0.14, r * 0.34);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = col;
    ctx.strokeStyle = dark;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(px + dir * r * 0.28, 0);
    ctx.lineTo(px - dir * r * 0.11, -r * 0.25);
    ctx.lineTo(px, 0);
    ctx.lineTo(px - dir * r * 0.11, r * 0.25);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

function drawRainbowPowerUp(
  ctx: CanvasRenderingContext2D,
  themeId: CrushThemeId,
  radius: number,
  t: number,
): void {
  const r = radius * 0.96;

  ctx.save();
  ctx.rotate(t * 2.8);
  const haloCols = ['#ff2442', '#ff9500', '#ffd400', '#00e064', '#00aeff', '#a33bff'];
  for (let i = 0; i < 6; i++) {
    ctx.strokeStyle = haloCols[i];
    ctx.lineWidth = Math.max(3, r * 0.16);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.02, (i * Math.PI) / 3, ((i + 0.7) * Math.PI) / 3);
    ctx.stroke();
  }
  ctx.restore();

  const isTruffle = themeId === 'candy' || themeId === 'farm' || themeId === 'pets';
  if (isTruffle) {
    // 3D glossy chocolate truffle bomb with cast shadow & 3D sugar spheres!
    draw3DCastAO(ctx, 0, r * 0.14, r * 0.94, r * 0.88, 0, 0.42);
    const grad = ctx.createRadialGradient(-r * 0.34, -r * 0.38, r * 0.08, 0, r * 0.06, r * 0.96);
    grad.addColorStop(0, '#c27b3c');
    grad.addColorStop(0.35, '#59280e');
    grad.addColorStop(0.84, '#240c02');
    grad.addColorStop(1, '#7a3b14');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5 + t * 1.4;
      const dist = i % 2 === 0 ? r * 0.56 : r * 0.28;
      const sx = Math.cos(a) * dist;
      const sy = Math.sin(a) * dist;
      draw3DCastAO(ctx, sx, sy + r * 0.05, r * 0.17, r * 0.14, 0, 0.35);
      const sg = ctx.createRadialGradient(sx - r * 0.05, sy - r * 0.06, r * 0.02, sx, sy, r * 0.17);
      sg.addColorStop(0, '#ffffff');
      sg.addColorStop(0.35, haloCols[i % haloCols.length]);
      sg.addColorStop(1, '#1e0b36');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(sx, sy, r * 0.165, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.save();
    ctx.rotate(t * 1.1);
    const grad = ctx.createLinearGradient(-r, -r, r, r);
    grad.addColorStop(0, '#00aeff');
    grad.addColorStop(0.35, '#ff2ba6');
    grad.addColorStop(0.7, '#ffd400');
    grad.addColorStop(1, '#00e064');
    ctx.fillStyle = grad;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5;
      const rr = i % 2 === 0 ? r * 0.98 : r * 0.56;
      if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
      else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.2;
    ctx.stroke();
    drawMiniStar(ctx, 0, 0, r * 0.48, '#ffffff');
    ctx.restore();
  }

  const glint = 0.5 + 0.5 * Math.sin(t * 9);
  drawMiniStar(ctx, -r * 0.35, -r * 0.38, r * 0.34 * (0.65 + glint * 0.45), '#ffffff');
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
  // Primary path: Genuine Blender 5.3 Cycles-rendered borderless sculpted 3D animal head!
  const sprite = getCritterSprite(typeId);
  if (sprite) {
    // Soft ambient contact drop shadow grounding the 3D figurine on the crystal tile
    draw3DCastAO(ctx, 0, r * 0.78, r * 0.76, r * 0.22, 0, 0.28);

    // Draw crisp 3D Cycles sculpted animal head with soft studio drop shadow (zero black borders!)
    const sz = r * 2.52;
    ctx.save();
    ctx.shadowColor = 'rgba(24, 14, 54, 0.26)';
    ctx.shadowBlur = Math.max(3, r * 0.18);
    ctx.shadowOffsetY = r * 0.08;
    ctx.drawImage(sprite, -sz * 0.5, -sz * 0.51, sz, sz);
    ctx.restore();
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
