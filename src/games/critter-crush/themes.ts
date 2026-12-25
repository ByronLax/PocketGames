export type CrushThemeId = 'farm' | 'pets' | 'candy' | 'ocean' | 'space' | 'gems';
export type PowerUpType = 'none' | 'row' | 'col' | 'bomb' | 'rainbow';

export interface PieceVisualSpec {
  id: number;
  name: string;
  color: string;
  shade: string;
  accent: string;
  rim: string;
  outline: string;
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

// 6-slice maximum-saturation Candy Crush jewel color wheel (zero dull gray/brown/white-on-white!)
const JEWEL_RED: Omit<PieceVisualSpec, 'id' | 'name'> = {
  color: '#ff2442',
  shade: '#b50026',
  accent: '#ff9eb0',
  rim: '#ff6b81',
  outline: '#690016',
};
const JEWEL_BLUE: Omit<PieceVisualSpec, 'id' | 'name'> = {
  color: '#00aeff',
  shade: '#0049cc',
  accent: '#b8f2ff',
  rim: '#5cd6ff',
  outline: '#002670',
};
const JEWEL_GOLD: Omit<PieceVisualSpec, 'id' | 'name'> = {
  color: '#ffd400',
  shade: '#e06d00',
  accent: '#fff9b8',
  rim: '#ffe64d',
  outline: '#7c3200',
};
const JEWEL_GREEN: Omit<PieceVisualSpec, 'id' | 'name'> = {
  color: '#00e064',
  shade: '#007d34',
  accent: '#baffd8',
  rim: '#5effa0',
  outline: '#00471c',
};
const JEWEL_PINK: Omit<PieceVisualSpec, 'id' | 'name'> = {
  color: '#ff2ba6',
  shade: '#a30060',
  accent: '#ffc4eb',
  rim: '#ff70c8',
  outline: '#5e0036',
};
const JEWEL_PURPLE: Omit<PieceVisualSpec, 'id' | 'name'> = {
  color: '#a33bff',
  shade: '#4c00b8',
  accent: '#e9ccff',
  rim: '#c780ff',
  outline: '#2b006b',
};

export const CRUSH_THEMES: CrushThemeDef[] = [
  {
    id: 'farm',
    name: 'Critter Kingdom',
    tagline: 'Fox, Bunny, Chick, Frog, Piggy & Owl',
    isDark: false,
    bgGradient: 'linear-gradient(180deg, #0095ff 0%, #38c6ff 36%, #ffe14d 68%, #1fd655 100%)',
    bgImage: 'models/critter-crush/bg_farm.jpg',
    boardFrame: '#f59e0b',
    boardFrameLight: '#fef08a',
    boardBg: 'rgba(18, 26, 74, 0.78)',
    cellA: 'rgba(42, 60, 138, 0.68)',
    cellB: 'rgba(26, 38, 102, 0.78)',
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
    bgGradient: 'linear-gradient(180deg, #ff3b9a 0%, #b842ff 50%, #26b0ff 100%)',
    bgImage: 'models/critter-crush/bg_candy.jpg',
    boardFrame: '#ff3b9a',
    boardFrameLight: '#ffcce8',
    boardBg: 'rgba(54, 10, 74, 0.80)',
    cellA: 'rgba(104, 24, 134, 0.68)',
    cellB: 'rgba(72, 14, 98, 0.78)',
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
    bgGradient: 'linear-gradient(180deg, #ff4fa8 0%, #a855f7 48%, #22b8ff 100%)',
    bgImage: 'models/critter-crush/bg_candy.jpg',
    boardFrame: '#ec4899',
    boardFrameLight: '#fbcfe8',
    boardBg: 'rgba(42, 14, 82, 0.80)',
    cellA: 'rgba(84, 30, 142, 0.68)',
    cellB: 'rgba(58, 18, 106, 0.78)',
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
    tagline: 'Crab, Whale, Starfish, Turtle, Octopus & Fish',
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
    bgImage: 'models/critter-crush/bg_cosmic.jpg',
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
 * Rich candy-coated 3D radial fill + thick cartoon jewel outline + warm bottom bounce light + glass gloss!
 */
function fillCandyShape(
  ctx: CanvasRenderingContext2D,
  spec: PieceVisualSpec,
  r: number,
  drawPath: () => void,
  glossX = -0.26,
  glossY = -0.44,
  glossRx = 0.36,
  glossRy = 0.17,
): void {
  // Grounding ambient shadow
  ctx.save();
  ctx.translate(0, r * 0.12);
  ctx.fillStyle = 'rgba(10, 4, 32, 0.38)';
  drawPath();
  ctx.fill();
  ctx.restore();

  // Main hyper-saturated liquid-gel radial gradient
  const grad = ctx.createRadialGradient(-r * 0.3, -r * 0.4, r * 0.06, 0, r * 0.1, r * 1.12);
  grad.addColorStop(0, spec.accent);
  grad.addColorStop(0.24, spec.color);
  grad.addColorStop(0.84, spec.shade);
  grad.addColorStop(1, spec.rim);
  ctx.fillStyle = grad;
  drawPath();
  ctx.fill();

  // Crisp comic-candy dark outline so the silhouette pops off ANY background
  ctx.lineWidth = Math.max(1.8, r * 0.11);
  ctx.strokeStyle = spec.outline;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  drawPath();
  ctx.stroke();

  // Inner bright specular highlight dome + sparkle dot
  ctx.save();
  drawPath();
  ctx.clip();
  const gloss = ctx.createLinearGradient(-r * 0.6, -r * 0.9, 0, -r * 0.05);
  gloss.addColorStop(0, 'rgba(255, 255, 255, 0.85)');
  gloss.addColorStop(0.6, 'rgba(255, 255, 255, 0.25)');
  gloss.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = gloss;
  ctx.beginPath();
  ctx.ellipse(r * glossX, r * glossY, r * glossRx, r * glossRy, -0.42, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.beginPath();
  ctx.arc(r * (glossX + glossRx * 0.88), r * (glossY + glossRy * 0.5), r * 0.085, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Big, adorable Pixar / Toy-Blast expressive eyes + glossy cheeks + lively mouth!
 */
function drawBigPixarFace(
  ctx: CanvasRenderingContext2D,
  r: number,
  blink: boolean,
  power: PowerUpType,
  mouthType: 'smile' | 'fox' | 'bunny' | 'beak' | 'snout' | 'owl' | 'frog' | 'o' = 'smile',
  eyeYOff = -0.02,
  eyeSep = 0.34,
): void {
  const eyeX = r * eyeSep;
  const eyeY = r * eyeYOff;
  const eyeR = Math.max(2.6, r * 0.175);

  // Glowing rosy cheeks
  ctx.fillStyle = power !== 'none' ? 'rgba(255, 70, 140, 0.72)' : 'rgba(255, 90, 145, 0.48)';
  ctx.beginPath();
  ctx.ellipse(-eyeX * 1.38, eyeY + r * 0.24, r * 0.18, r * 0.1, 0, 0, Math.PI * 2);
  ctx.ellipse(eyeX * 1.38, eyeY + r * 0.24, r * 0.18, r * 0.1, 0, 0, Math.PI * 2);
  ctx.fill();

  // Eyes (huge glossy Pixar/kawaii eyes with white rim & dual catchlights!)
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (power === 'row' || power === 'col') {
    for (const sx of [-eyeX, eyeX]) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(sx, eyeY, eyeR * 1.18, 0, Math.PI * 2);
      ctx.fill();
      drawMiniStar(ctx, sx, eyeY, eyeR * 1.15, '#fde047');
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }
  } else if (power === 'bomb') {
    ctx.strokeStyle = '#140c24';
    ctx.lineWidth = Math.max(2.2, r * 0.11);
    ctx.beginPath();
    ctx.moveTo(-eyeX - eyeR * 0.85, eyeY - eyeR * 0.65);
    ctx.lineTo(-eyeX + eyeR * 0.55, eyeY);
    ctx.lineTo(-eyeX - eyeR * 0.85, eyeY + eyeR * 0.65);
    ctx.moveTo(eyeX + eyeR * 0.85, eyeY - eyeR * 0.65);
    ctx.lineTo(eyeX - eyeR * 0.55, eyeY);
    ctx.lineTo(eyeX + eyeR * 0.85, eyeY + eyeR * 0.65);
    ctx.stroke();
  } else if (blink) {
    ctx.strokeStyle = '#140c24';
    ctx.lineWidth = Math.max(2, r * 0.1);
    ctx.beginPath();
    ctx.arc(-eyeX, eyeY + 1, eyeR * 0.85, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(eyeX, eyeY + 1, eyeR * 0.85, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
  } else {
    for (const sx of [-eyeX, eyeX]) {
      // Crisp bright white sclera halo
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(sx, eyeY, eyeR * 1.12, 0, Math.PI * 2);
      ctx.fill();
      // Deep glossy iris
      ctx.fillStyle = '#140c24';
      ctx.beginPath();
      ctx.arc(sx, eyeY + eyeR * 0.04, eyeR * 0.84, 0, Math.PI * 2);
      ctx.fill();
      // Main bright top-left specular catchlight
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(sx - eyeR * 0.28, eyeY - eyeR * 0.28, eyeR * 0.36, 0, Math.PI * 2);
      ctx.fill();
      // Secondary micro sparkle bottom-right
      ctx.beginPath();
      ctx.arc(sx + eyeR * 0.26, eyeY + eyeR * 0.28, eyeR * 0.17, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Expressive snout / beak / smile
  ctx.strokeStyle = '#1b0d2e';
  ctx.lineWidth = Math.max(1.6, r * 0.085);
  if (power === 'row' || power === 'col') {
    ctx.fillStyle = '#ff2442';
    ctx.beginPath();
    ctx.arc(0, eyeY + r * 0.2, r * 0.24, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ff9eb0';
    ctx.beginPath();
    ctx.arc(0, eyeY + r * 0.34, r * 0.11, Math.PI, 0);
    ctx.fill();
  } else if (mouthType === 'fox') {
    ctx.fillStyle = '#140c24';
    ctx.beginPath();
    ctx.moveTo(-r * 0.13, eyeY + r * 0.12);
    ctx.lineTo(r * 0.13, eyeY + r * 0.12);
    ctx.lineTo(0, eyeY + r * 0.24);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-r * 0.11, eyeY + r * 0.26, r * 0.11, 0.1, Math.PI - 0.1);
    ctx.arc(r * 0.11, eyeY + r * 0.26, r * 0.11, 0.1, Math.PI - 0.1);
    ctx.stroke();
  } else if (mouthType === 'bunny') {
    // Pink heart nose + cute buck tooth
    ctx.fillStyle = '#ff3b9a';
    ctx.beginPath();
    ctx.ellipse(0, eyeY + r * 0.15, r * 0.12, r * 0.085, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-r * 0.09, eyeY + r * 0.26, r * 0.18, r * 0.12);
    ctx.strokeRect(-r * 0.09, eyeY + r * 0.26, r * 0.18, r * 0.12);
    ctx.beginPath();
    ctx.arc(-r * 0.1, eyeY + r * 0.22, r * 0.1, 0.1, Math.PI - 0.1);
    ctx.arc(r * 0.1, eyeY + r * 0.22, r * 0.1, 0.1, Math.PI - 0.1);
    ctx.stroke();
  } else if (mouthType === 'beak' || mouthType === 'owl') {
    ctx.fillStyle = '#ff6d00';
    ctx.beginPath();
    ctx.moveTo(-r * 0.2, eyeY + r * 0.16);
    ctx.lineTo(0, eyeY + r * (mouthType === 'owl' ? 0.36 : 0.32));
    ctx.lineTo(r * 0.2, eyeY + r * 0.16);
    ctx.lineTo(0, eyeY + r * 0.06);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#9a3412';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  } else if (mouthType === 'snout') {
    const sg = ctx.createRadialGradient(-r * 0.08, eyeY + r * 0.16, 1, 0, eyeY + r * 0.24, r * 0.34);
    sg.addColorStop(0, '#ffd4ef');
    sg.addColorStop(0.55, '#ff7ec4');
    sg.addColorStop(1, '#db2777');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.ellipse(0, eyeY + r * 0.24, r * 0.32, r * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#831843';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#500724';
    ctx.beginPath();
    ctx.ellipse(-r * 0.1, eyeY + r * 0.24, r * 0.055, r * 0.085, 0, 0, Math.PI * 2);
    ctx.ellipse(r * 0.1, eyeY + r * 0.24, r * 0.055, r * 0.085, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (mouthType === 'frog') {
    ctx.strokeStyle = '#00471c';
    ctx.lineWidth = Math.max(2, r * 0.1);
    ctx.beginPath();
    ctx.arc(0, eyeY + r * 0.14, r * 0.34, 0.18 * Math.PI, 0.82 * Math.PI);
    ctx.stroke();
  } else if (mouthType === 'o') {
    ctx.fillStyle = '#ff2442';
    ctx.beginPath();
    ctx.arc(0, eyeY + r * 0.24, r * 0.13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(0, eyeY + r * 0.15, r * 0.2, 0.18, Math.PI - 0.18);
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

  const r = radius * 0.92;

  // HIGH-IMPACT POWER-UP GLOW / WRAPPER BACKDROP
  if (power === 'bomb') {
    drawWrappedBombBackdrop(ctx, r, spec, timeSec);
  } else if (power === 'row' || power === 'col') {
    drawRocketBackdrop(ctx, r, power, timeSec);
  }

  // Distinct sculpted character / candy / gem art per theme
  if (themeId === 'farm') {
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
  const pulse = 1.15 + Math.sin(t * 11) * 0.08;
  // Radiant fiery aura
  const aura = ctx.createRadialGradient(0, 0, r * 0.3, 0, 0, r * pulse * 1.24);
  aura.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
  aura.addColorStop(0.5, 'rgba(255, 212, 0, 0.85)');
  aura.addColorStop(0.8, 'rgba(255, 82, 0, 0.45)');
  aura.addColorStop(1, 'rgba(255, 36, 66, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, 0, r * pulse * 1.24, 0, Math.PI * 2);
  ctx.fill();

  // Iconic Candy-Crush crinkled candy wrapper pillow behind piece!
  const wg = ctx.createLinearGradient(-r, -r, r, r);
  wg.addColorStop(0, 'rgba(255, 255, 255, 0.85)');
  wg.addColorStop(0.5, spec.accent);
  wg.addColorStop(1, 'rgba(255, 212, 0, 0.92)');
  ctx.fillStyle = wg;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = Math.max(2.2, r * 0.12);
  ctx.beginPath();
  ctx.roundRect(-r * 1.06, -r * 0.98, r * 2.12, r * 1.96, r * 0.42);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawWrappedBombForeground(ctx: CanvasRenderingContext2D, r: number, t: number): void {
  ctx.save();
  // Glossy translucent wrapper sheen + orbiting electric spark stars!
  ctx.strokeStyle = '#fef08a';
  ctx.lineWidth = Math.max(2, r * 0.1);
  ctx.beginPath();
  ctx.roundRect(-r * 1.02, -r * 0.94, r * 2.04, r * 1.88, r * 0.38);
  ctx.stroke();

  for (let i = 0; i < 4; i++) {
    const a = t * 5.2 + (i * Math.PI) / 2;
    const dist = r * 1.04;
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

  // Candy-Crush gleaming white-gold energy bands across the piece!
  ctx.fillStyle = 'rgba(255, 255, 255, 0.62)';
  ctx.fillRect(-r * 0.72, -r * 0.52, r * 1.44, r * 0.14);
  ctx.fillRect(-r * 0.72, r * 0.38, r * 1.44, r * 0.14);

  // Twin animated pulsing metallic rocket arrow thrusters!
  const kick = Math.sin(t * 15) * r * 0.08;
  const col = power === 'row' ? '#ffea00' : '#00e5ff';
  const dark = power === 'row' ? '#b45309' : '#0049cc';
  for (const dir of [-1, 1]) {
    const px = dir * (r * 0.94 + kick);
    // Bright thruster exhaust flame
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(px + dir * r * 0.34, 0);
    ctx.lineTo(px - dir * r * 0.16, -r * 0.32);
    ctx.lineTo(px - dir * r * 0.04, 0);
    ctx.lineTo(px - dir * r * 0.16, r * 0.32);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = col;
    ctx.strokeStyle = dark;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(px + dir * r * 0.28, 0);
    ctx.lineTo(px - dir * r * 0.14, -r * 0.26);
    ctx.lineTo(px - dir * r * 0.02, 0);
    ctx.lineTo(px - dir * r * 0.14, r * 0.26);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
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

  // Pulsing prismatic starburst halo behind the Color Bomb!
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

  // Iconic Candy Crush Glossy Chocolate Sprinkle Truffle OR Cosmic Disco Prism!
  const isTruffle = themeId === 'candy' || themeId === 'farm' || themeId === 'pets';
  if (isTruffle) {
    const grad = ctx.createRadialGradient(-r * 0.3, -r * 0.34, r * 0.08, 0, 0, r * 0.94);
    grad.addColorStop(0, '#a1622a');
    grad.addColorStop(0.42, '#4d230d');
    grad.addColorStop(1, '#240d03');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 2;
    ctx.stroke();

    // 10 gleaming neon sugar-gem sprinkles!
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5 + t * 1.4;
      const dist = i % 2 === 0 ? r * 0.56 : r * 0.28;
      const sx = Math.cos(a) * dist;
      const sy = Math.sin(a) * dist;
      ctx.fillStyle = haloCols[i % haloCols.length];
      ctx.beginPath();
      ctx.arc(sx, sy, r * 0.16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(sx - r * 0.04, sy - r * 0.05, r * 0.055, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Iridescent Hyper-Star Diamond for Ocean/Space/Gems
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

  // Live crackling white lightning sparkle on top!
  const glint = 0.5 + 0.5 * Math.sin(t * 9);
  drawMiniStar(ctx, -r * 0.35, -r * 0.38, r * 0.32 * (0.65 + glint * 0.45), '#ffffff');
}

/**
 * FLAGSHIP THEME: Critter Kingdom — 6 COMPLETELY DISTINCT SILHOUETTES + 6 MAX-VIBRANCY JEWEL COLORS!
 * 0: Fiery Red Fox (diamond cheek tufts + tall fox ears + white muzzle)
 * 1: Electric Blue Bunny (tall bent + straight rabbit ears!)
 * 2: Sun-Gold Chick (plump teardrop + 3-feather tuft + wings + orange beak)
 * 3: Neon Emerald Frog (DOUBLE POP-UP EYE TURRETS on top + wide grin!)
 * 4: Hot Magenta Piggy (chunky pillow-square head + folded ears + glossy big snout)
 * 5: Royal Violet Owl (horned ear tufts + heart mask + golden beak + chest feathers)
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
  const twitch = Math.sin(t * 4.5) * 0.08;

  if (typeId === 0) {
    // 0. BLAZE FOX — Sharp diamond cheek tufts + tall dark-tipped fox ears!
    ctx.fillStyle = spec.color;
    ctx.strokeStyle = spec.outline;
    ctx.lineWidth = Math.max(1.8, r * 0.1);
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-r * 0.72, -r * 0.2);
    ctx.lineTo(-r * 0.84, -r * (1.06 + twitch));
    ctx.lineTo(-r * 0.18, -r * 0.72);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(r * 0.72, -r * 0.2);
    ctx.lineTo(r * 0.84, -r * (1.06 - twitch));
    ctx.lineTo(r * 0.18, -r * 0.72);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Bright cream inner ears
    ctx.fillStyle = '#fff5f7';
    ctx.beginPath();
    ctx.moveTo(-r * 0.62, -r * 0.35);
    ctx.lineTo(-r * 0.7, -r * (0.84 + twitch));
    ctx.lineTo(-r * 0.32, -r * 0.62);
    ctx.moveTo(r * 0.62, -r * 0.35);
    ctx.lineTo(r * 0.7, -r * (0.84 - twitch));
    ctx.lineTo(r * 0.32, -r * 0.62);
    ctx.fill();

    // Sculpted wide fox-head silhouette with sharp fur cheek tufts
    fillCandyShape(ctx, spec, r, () => {
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.78);
      ctx.quadraticCurveTo(r * 0.74, -r * 0.74, r * 0.82, -r * 0.12);
      ctx.lineTo(r * 1.0, r * 0.14);
      ctx.quadraticCurveTo(r * 0.82, r * 0.56, r * 0.36, r * 0.78);
      ctx.quadraticCurveTo(0, r * 0.92, -r * 0.36, r * 0.78);
      ctx.quadraticCurveTo(-r * 0.82, r * 0.56, -r * 1.0, r * 0.14);
      ctx.lineTo(-r * 0.82, -r * 0.12);
      ctx.quadraticCurveTo(-r * 0.74, -r * 0.74, 0, -r * 0.78);
      ctx.closePath();
    });

    // Bright snowy white fox muzzle cheeks
    ctx.fillStyle = '#fff5f7';
    ctx.beginPath();
    ctx.ellipse(-r * 0.38, r * 0.38, r * 0.36, r * 0.28, 0.25, 0, Math.PI * 2);
    ctx.ellipse(r * 0.38, r * 0.38, r * 0.36, r * 0.28, -0.25, 0, Math.PI * 2);
    ctx.ellipse(0, r * 0.42, r * 0.32, r * 0.28, 0, 0, Math.PI * 2);
    ctx.fill();
    drawBigPixarFace(ctx, r * 0.88, blink, power, 'fox', 0.04, 0.34);
  } else if (typeId === 1) {
    // 1. SPLASH BUNNY — Tall unmistakable rabbit ears (left straight, right playful flop!)
    ctx.fillStyle = spec.color;
    ctx.strokeStyle = spec.outline;
    ctx.lineWidth = Math.max(1.8, r * 0.1);
    // Left tall upright ear
    ctx.save();
    ctx.translate(-r * 0.36, -r * 0.62);
    ctx.rotate(-0.14 + twitch);
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.32, r * 0.21, r * 0.48, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffc4eb';
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.3, r * 0.1, r * 0.32, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // Right playful bent ear!
    ctx.save();
    ctx.translate(r * 0.36, -r * 0.62);
    ctx.rotate(0.28 - twitch);
    ctx.fillStyle = spec.color;
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.26, r * 0.21, r * 0.44, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffc4eb';
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.24, r * 0.1, r * 0.28, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Pear-shaped chubby bunny cheeks!
    fillCandyShape(ctx, spec, r, () => {
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.66);
      ctx.bezierCurveTo(r * 0.64, -r * 0.66, r * 0.88, -r * 0.1, r * 0.88, r * 0.28);
      ctx.bezierCurveTo(r * 0.88, r * 0.78, r * 0.42, r * 0.9, 0, r * 0.9);
      ctx.bezierCurveTo(-r * 0.42, r * 0.9, -r * 0.88, r * 0.78, -r * 0.88, r * 0.28);
      ctx.bezierCurveTo(-r * 0.88, -r * 0.1, -r * 0.64, -r * 0.66, 0, -r * 0.66);
      ctx.closePath();
    }, -0.24, -0.32, 0.34, 0.16);

    drawBigPixarFace(ctx, r * 0.86, blink, power, 'bunny', 0.14, 0.35);
  } else if (typeId === 2) {
    // 2. SUNNY CHICK — Egg/Teardrop body + golden crest + flapping little wings!
    const flap = Math.sin(t * 7) * 0.18;
    ctx.fillStyle = spec.color;
    ctx.strokeStyle = spec.outline;
    ctx.lineWidth = Math.max(1.8, r * 0.1);
    for (const s of [-1, 1]) {
      ctx.save();
      ctx.translate(s * r * 0.78, r * 0.18);
      ctx.rotate(s * (0.35 + flap));
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.24, r * 0.14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    // Bouncy 3-feather crest
    ctx.beginPath();
    ctx.ellipse(-r * 0.14, -r * 0.84, r * 0.13, r * 0.24, -0.32, 0, Math.PI * 2);
    ctx.ellipse(r * 0.08, -r * 0.92, r * 0.14, r * 0.28, 0.16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Plump teardrop chick silhouette!
    fillCandyShape(ctx, spec, r, () => {
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.84);
      ctx.bezierCurveTo(r * 0.56, -r * 0.82, r * 0.86, -r * 0.22, r * 0.86, r * 0.24);
      ctx.bezierCurveTo(r * 0.86, r * 0.78, r * 0.44, r * 0.9, 0, r * 0.9);
      ctx.bezierCurveTo(-r * 0.44, r * 0.9, -r * 0.86, r * 0.78, -r * 0.86, r * 0.24);
      ctx.bezierCurveTo(-r * 0.86, -r * 0.22, -r * 0.56, -r * 0.82, 0, -r * 0.84);
      ctx.closePath();
    });
    drawBigPixarFace(ctx, r * 0.88, blink, power, 'beak', 0.06, 0.34);
  } else if (typeId === 3) {
    // 3. CLOVER FROG — Iconic wide green body with TWO BIG POP-UP EYE BUMPS on top!
    fillCandyShape(ctx, spec, r, () => {
      ctx.beginPath();
      ctx.ellipse(0, r * 0.22, r * 0.94, r * 0.68, 0, 0, Math.PI * 2);
    }, -0.25, -0.1, 0.36, 0.15);

    // Bright lime belly arc
    ctx.fillStyle = '#c8ffd4';
    ctx.beginPath();
    ctx.ellipse(0, r * 0.56, r * 0.58, r * 0.25, 0, 0, Math.PI * 2);
    ctx.fill();

    // TWO GIANT POP-UP EYE TURRETS rising high!
    for (const sx of [-r * 0.44, r * 0.44]) {
      ctx.fillStyle = spec.color;
      ctx.strokeStyle = spec.outline;
      ctx.lineWidth = Math.max(1.8, r * 0.1);
      ctx.beginPath();
      ctx.arc(sx, -r * 0.48, r * 0.38, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    drawBigPixarFace(ctx, r * 0.96, blink, power, 'frog', -0.48, 0.46);
  } else if (typeId === 4) {
    // 4. BERRY PIGGY — Chunky rounded-square pillow head + floppy ears + huge gleaming oval snout!
    ctx.fillStyle = spec.shade;
    ctx.strokeStyle = spec.outline;
    ctx.lineWidth = Math.max(1.8, r * 0.1);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s * r * 0.48, -r * 0.7);
      ctx.quadraticCurveTo(s * r * 0.95, -r * 0.96, s * r * 0.94, -r * 0.38);
      ctx.quadraticCurveTo(s * r * 0.72, -r * 0.42, s * r * 0.48, -r * 0.7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    // Chunky rounded-square silhouette (totally distinct from circles!)
    fillCandyShape(ctx, spec, r, () => {
      ctx.beginPath();
      ctx.roundRect(-r * 0.88, -r * 0.74, r * 1.76, r * 1.58, r * 0.52);
    });
    drawBigPixarFace(ctx, r * 0.88, blink, power, 'snout', -0.08, 0.38);
  } else {
    // 5. PLUM OWL — Crowned horned ear tufts + scalloped shield shape + cream heart mask + golden beak!
    ctx.fillStyle = spec.shade;
    ctx.strokeStyle = spec.outline;
    ctx.lineWidth = Math.max(1.8, r * 0.1);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s * r * 0.25, -r * 0.72);
      ctx.lineTo(s * r * 0.88, -r * 1.0);
      ctx.lineTo(s * r * 0.74, -r * 0.32);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    // Shield / acorn silhouette!
    fillCandyShape(ctx, spec, r, () => {
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.82);
      ctx.quadraticCurveTo(r * 0.88, -r * 0.76, r * 0.86, 0);
      ctx.quadraticCurveTo(r * 0.84, r * 0.72, 0, r * 0.92);
      ctx.quadraticCurveTo(-r * 0.84, r * 0.72, -r * 0.86, 0);
      ctx.quadraticCurveTo(-r * 0.88, -r * 0.76, 0, -r * 0.82);
      ctx.closePath();
    });

    // Bright lavender-cream heart face mask around eyes!
    ctx.fillStyle = '#f3e8ff';
    ctx.beginPath();
    ctx.arc(-r * 0.3, -r * 0.04, r * 0.36, 0, Math.PI * 2);
    ctx.arc(r * 0.3, -r * 0.04, r * 0.36, 0, Math.PI * 2);
    ctx.moveTo(-r * 0.62, r * 0.1);
    ctx.lineTo(0, r * 0.56);
    ctx.lineTo(r * 0.62, r * 0.1);
    ctx.fill();

    drawBigPixarFace(ctx, r * 0.88, blink, power, 'owl', -0.04, 0.34);
  }
}

/**
 * ICONIC CANDY CRUSH SAGA THEME — 6 COMPLETELY DIFFERENT CANDY SILHOUETTES!
 * 0: Ruby Jelly Bean (curved kidney bean!)
 * 1: Sapphire Peppermint Swirl (glossy spiral lollipop!)
 * 2: Sun-Gold Lemon Drop (pointed teardrop!)
 * 3: Emerald Sour Cushion (plump 3D rounded square!)
 * 4: Hot-Pink Candy Heart (sculpted 3D Valentine heart!)
 * 5: Royal Amethyst Flower Cluster (5-lobe berry bonbon!)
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
    // 0. RUBY JELLY BEAN (tilted curved bean!)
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
    // 1. SAPPHIRE PEPPERMINT SWIRL!
    fillCandyShape(ctx, spec, r, () => {
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.9, 0, Math.PI * 2);
    });
    ctx.save();
    ctx.rotate(t * 0.9);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.82)';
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
    // 2. GOLDEN LEMON DROP TEARDROP!
    fillCandyShape(ctx, spec, r, () => {
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.98);
      ctx.bezierCurveTo(r * 0.68, -r * 0.38, r * 0.9, r * 0.25, r * 0.72, r * 0.66);
      ctx.bezierCurveTo(r * 0.48, r * 0.96, -r * 0.48, r * 0.96, -r * 0.72, r * 0.66);
      ctx.bezierCurveTo(-r * 0.9, r * 0.25, -r * 0.68, -r * 0.38, 0, -r * 0.98);
      ctx.closePath();
    }, -0.2, -0.05, 0.26, 0.34);
  } else if (typeId === 3) {
    // 3. EMERALD SOUR GUMDROP CUSHION!
    fillCandyShape(ctx, spec, r, () => {
      ctx.beginPath();
      ctx.roundRect(-r * 0.84, -r * 0.84, r * 1.68, r * 1.68, r * 0.44);
    });
    // Sugar crystal glint dots
    ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
    for (const [dx, dy] of [[0.34, 0.28], [-0.36, 0.36], [0.22, -0.32]]) {
      ctx.beginPath();
      ctx.arc(dx * r, dy * r, r * 0.08, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (typeId === 4) {
    // 4. HOT-PINK CANDY HEART!
    fillCandyShape(ctx, spec, r, () => {
      ctx.beginPath();
      ctx.moveTo(0, r * 0.92);
      ctx.bezierCurveTo(-r * 1.12, r * 0.28, -r * 1.06, -r * 0.78, -r * 0.42, -r * 0.82);
      ctx.bezierCurveTo(-r * 0.12, -r * 0.84, 0, -r * 0.56, 0, -r * 0.48);
      ctx.bezierCurveTo(0, -r * 0.56, r * 0.12, -r * 0.84, r * 0.42, -r * 0.82);
      ctx.bezierCurveTo(r * 1.06, -r * 0.78, r * 1.12, r * 0.28, 0, r * 0.92);
      ctx.closePath();
    }, -0.36, -0.44, 0.24, 0.16);
  } else {
    // 5. AMETHYST FLOWER BONBON CLUSTER!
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
    drawMiniStar(ctx, 0, 0, r * 0.34, 'rgba(255, 255, 255, 0.78)');
  }

  // Striped sugar bars for Row/Col Candy Crush power-up!
  if (power === 'row' || power === 'col') {
    ctx.save();
    if (power === 'col') ctx.rotate(Math.PI / 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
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
  // Reuse distinct high-contrast Critter Kingdom silhouettes with pet-themed accessories!
  if (typeId === 1) {
    // Sapphire Puppy with long swinging floppy ears + cute tongue!
    const wag = Math.sin(t * 5) * 0.14;
    ctx.fillStyle = spec.shade;
    ctx.strokeStyle = spec.outline;
    ctx.lineWidth = Math.max(1.8, r * 0.1);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(s * r * 0.86, r * 0.08, r * 0.26, r * 0.56, s * (-0.24 - wag), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    fillCandyShape(ctx, spec, r, () => {
      ctx.beginPath();
      ctx.roundRect(-r * 0.82, -r * 0.76, r * 1.64, r * 1.56, r * 0.62);
    });
    ctx.fillStyle = '#e0f7ff';
    ctx.beginPath();
    ctx.ellipse(0, r * 0.3, r * 0.44, r * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
    drawBigPixarFace(ctx, r * 0.88, blink, power, 'fox', -0.02, 0.34);
    return;
  }
  if (typeId === 3) {
    // Emerald Spiky Dino!
    ctx.fillStyle = '#ffd400';
    ctx.strokeStyle = spec.outline;
    ctx.lineWidth = Math.max(1.6, r * 0.09);
    for (const [ang, sc] of [[-0.45, 0.9], [0, 1.08], [0.45, 0.9]]) {
      ctx.save();
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.moveTo(-r * 0.2, -r * 0.7);
      ctx.lineTo(0, -r * (1.06 * sc));
      ctx.lineTo(r * 0.2, -r * 0.7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    fillCandyShape(ctx, spec, r, () => {
      ctx.beginPath();
      ctx.ellipse(0, r * 0.1, r * 0.9, r * 0.78, 0, 0, Math.PI * 2);
    });
    drawBigPixarFace(ctx, r * 0.88, blink, power, 'frog', -0.04, 0.34);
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
    // 0. RUBY CRAB with TWO raised pincer claws!
    ctx.fillStyle = spec.color;
    ctx.strokeStyle = spec.outline;
    ctx.lineWidth = Math.max(1.8, r * 0.1);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(s * r * 0.74, -r * 0.62, r * 0.32, s > 0 ? 0.2 : Math.PI - 0.2, s > 0 ? Math.PI * 1.75 : Math.PI * 2.55);
      ctx.lineTo(s * r * 0.74, -r * 0.62);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    fillCandyShape(ctx, spec, r, () => {
      ctx.beginPath();
      ctx.ellipse(0, r * 0.16, r * 0.94, r * 0.66, 0, 0, Math.PI * 2);
    });
    drawBigPixarFace(ctx, r * 0.86, blink, power, 'smile', 0.08, 0.34);
  } else if (typeId === 1) {
    // 1. BLUE WHALE with fountain spout + side fins!
    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = 3.2;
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
    ctx.fillStyle = '#e0f7ff';
    ctx.beginPath();
    ctx.ellipse(0, r * 0.52, r * 0.66, r * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();
    drawBigPixarFace(ctx, r * 0.88, blink, power, 'smile', -0.04, 0.36);
  } else if (typeId === 2) {
    // 2. GOLDEN STARFISH!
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
    drawBigPixarFace(ctx, r * 0.76, blink, power, 'smile', 0.04, 0.34);
  } else if (typeId === 3) {
    // 3. EMERALD SEA TURTLE with 4 flippers!
    ctx.fillStyle = spec.shade;
    ctx.strokeStyle = spec.outline;
    ctx.lineWidth = Math.max(1.8, r * 0.1);
    for (const [x, y, rot] of [[-0.82, -0.32, 0.5], [0.82, -0.32, -0.5], [-0.74, 0.56, -0.4], [0.74, 0.56, 0.4]]) {
      ctx.beginPath();
      ctx.ellipse(x * r, y * r, r * 0.28, r * 0.16, rot, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    fillCandyShape(ctx, spec, r, () => {
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.84, 0, Math.PI * 2);
    });
    drawBigPixarFace(ctx, r * 0.84, blink, power, 'smile', 0.0, 0.34);
  } else if (typeId === 4) {
    // 4. HOT-PINK JELLYFISH with wiggling tentacles!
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
    drawBigPixarFace(ctx, r * 0.84, blink, power, 'o', -0.06, 0.34);
  } else {
    // 5. ROYAL OCTOPUS with dome head + 5 curled arms!
    ctx.fillStyle = spec.shade;
    ctx.strokeStyle = spec.outline;
    ctx.lineWidth = Math.max(1.8, r * 0.1);
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.ellipse(i * r * 0.32, r * (0.72 + Math.sin(t * 5 + i) * 0.06), r * 0.18, r * 0.28, i * 0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    fillCandyShape(ctx, spec, r, () => {
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.08, r * 0.86, r * 0.78, 0, 0, Math.PI * 2);
    });
    drawBigPixarFace(ctx, r * 0.86, blink, power, 'o', -0.08, 0.34);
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
    // 0. CRIMSON ROCKET SHIP!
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
    drawBigPixarFace(ctx, r * 0.78, blink, power, 'smile', 0.12, 0.34);
  } else if (typeId === 1) {
    // 1. ELECTRIC SATURN WITH GOLDEN RING!
    fillCandyShape(ctx, spec, r, () => {
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2);
    });
    ctx.strokeStyle = '#ffd400';
    ctx.lineWidth = Math.max(3.2, r * 0.17);
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.12, r * 0.32, -0.3 + Math.sin(t * 2) * 0.05, 0, Math.PI * 2);
    ctx.stroke();
    drawBigPixarFace(ctx, r * 0.78, blink, power, 'smile', -0.02, 0.34);
  } else if (typeId === 2) {
    // 2. GOLDEN NOVA STAR!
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
    drawBigPixarFace(ctx, r * 0.72, blink, power, 'smile', 0.04, 0.34);
  } else if (typeId === 3) {
    // 3. NEON ALIEN with twin glowing antennae!
    ctx.strokeStyle = spec.outline;
    ctx.lineWidth = 3;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s * r * 0.32, -r * 0.65);
      ctx.lineTo(s * r * 0.52, -r * 0.98);
      ctx.stroke();
      ctx.fillStyle = '#ffd400';
      ctx.beginPath();
      ctx.arc(s * r * 0.52, -r * 0.98, r * 0.14, 0, Math.PI * 2);
      ctx.fill();
    }
    fillCandyShape(ctx, spec, r, () => {
      ctx.beginPath();
      ctx.ellipse(0, r * 0.08, r * 0.92, r * 0.74, 0, 0, Math.PI * 2);
    });
    drawBigPixarFace(ctx, r * 0.86, blink, power, 'o', 0.04, 0.36);
  } else {
    // 4. UFO / 5. COMET CRYSTAL
    fillCandyShape(ctx, spec, r, () => {
      ctx.beginPath();
      ctx.roundRect(-r * 0.92, -r * 0.58, r * 1.84, r * 1.24, r * 0.54);
    });
    drawBigPixarFace(ctx, r * 0.84, blink, power, 'smile', 0.02, 0.36);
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

  // Contact shadow
  ctx.fillStyle = 'rgba(10, 4, 30, 0.4)';
  ctx.beginPath();
  outerPts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y + r * 0.12) : ctx.lineTo(x, y + r * 0.12)));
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
  drawMiniStar(ctx, -r * 0.3, -r * 0.34, r * 0.3 * (0.6 + glint * 0.5), '#ffffff');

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
