export type CrushThemeId = 'farm' | 'pets' | 'candy' | 'ocean' | 'space' | 'gems';

export type PowerUpType = 'none' | 'row' | 'col' | 'bomb' | 'rainbow';

export interface PieceVisualSpec {
  id: number;
  name: string;
  color: string;
  shade: string;
  accent: string;
  rim: string;
}

export interface CrushThemeDef {
  id: CrushThemeId;
  name: string;
  tagline: string;
  isDark: boolean;
  bgGradient: string;
  boardFrame: string;
  boardBg: string;
  cellA: string;
  cellB: string;
  accent: string;
  accent2: string;
  swatches: string[];
  pieces: PieceVisualSpec[];
}

export const CRUSH_THEMES: CrushThemeDef[] = [
  {
    id: 'farm',
    name: 'Farm Friends',
    tagline: 'Cat, Dog, Cow, Sheep, Pig & Duck',
    isDark: false,
    bgGradient: 'linear-gradient(180deg, #87d8ff 0%, #c8f1ff 38%, #fef3b5 72%, #9fe29f 100%)',
    boardFrame: '#b45309',
    boardBg: 'rgba(236, 224, 198, 0.92)',
    cellA: 'rgba(255, 250, 238, 0.88)',
    cellB: 'rgba(218, 236, 206, 0.88)',
    accent: '#22c55e',
    accent2: '#f59e0b',
    swatches: ['#fb923c', '#b47448', '#f8fafc', '#f472b6'],
    pieces: [
      { id: 0, name: 'Cat', color: '#ff9642', shade: '#d9531e', accent: '#ffe4c4', rim: '#ffd29d' },
      { id: 1, name: 'Dog', color: '#c88753', shade: '#7c4516', accent: '#f6d8b5', rim: '#e8b98a' },
      { id: 2, name: 'Cow', color: '#ffffff', shade: '#b8c4d4', accent: '#ffffff', rim: '#e2e8f0' },
      { id: 3, name: 'Sheep', color: '#f8fbff', shade: '#9db7d8', accent: '#ffffff', rim: '#dbeafe' },
      { id: 4, name: 'Pig', color: '#ff9ec8', shade: '#d63b7e', accent: '#ffe3f0', rim: '#fbcfe8' },
      { id: 5, name: 'Duck', color: '#ffe14d', shade: '#d48b06', accent: '#fff8c2', rim: '#fef08a' },
    ],
  },
  {
    id: 'pets',
    name: 'Cute Pets',
    tagline: 'Bunny, Panda, Fox, Frog, Chick & Koala',
    isDark: false,
    bgGradient: 'linear-gradient(180deg, #ffd6ea 0%, #ffeef7 42%, #e9dcff 75%, #c9e8ff 100%)',
    boardFrame: '#db2777',
    boardBg: 'rgba(238, 222, 244, 0.92)',
    cellA: 'rgba(252, 244, 255, 0.88)',
    cellB: 'rgba(232, 214, 245, 0.86)',
    accent: '#ec4899',
    accent2: '#8b5cf6',
    swatches: ['#f472b6', '#4ade80', '#fb923c', '#38bdf8'],
    pieces: [
      { id: 0, name: 'Bunny', color: '#ffb8dc', shade: '#db2777', accent: '#fff0f7', rim: '#fbcfe8' },
      { id: 1, name: 'Panda', color: '#ffffff', shade: '#94a3b8', accent: '#ffffff', rim: '#e2e8f0' },
      { id: 2, name: 'Fox', color: '#ff8a3d', shade: '#b83c0b', accent: '#ffe0c2', rim: '#fed7aa' },
      { id: 3, name: 'Frog', color: '#5be681', shade: '#15803d', accent: '#d8ffe4', rim: '#bbf7d0' },
      { id: 4, name: 'Chick', color: '#ffe14d', shade: '#ca8a04', accent: '#fff8c2', rim: '#fef08a' },
      { id: 5, name: 'Koala', color: '#a3b3c6', shade: '#475569', accent: '#e2e8f0', rim: '#cbd5e1' },
    ],
  },
  {
    id: 'candy',
    name: 'Sweet Candy',
    tagline: 'Striped Drops, Wrapped Bombs & Truffles',
    isDark: false,
    bgGradient: 'linear-gradient(180deg, #ffbadb 0%, #ffe2f0 45%, #d6f0ff 100%)',
    boardFrame: '#e11d48',
    boardBg: 'rgba(255, 245, 250, 0.86)',
    cellA: 'rgba(255, 255, 255, 0.86)',
    cellB: 'rgba(255, 228, 242, 0.8)',
    accent: '#f43f5e',
    accent2: '#ec4899',
    swatches: ['#f43f5e', '#38bdf8', '#facc15', '#a855f7'],
    pieces: [
      { id: 0, name: 'Berry', color: '#ff3b6b', shade: '#9f1239', accent: '#ffc2d1', rim: '#fda4af' },
      { id: 1, name: 'Blue Mint', color: '#29b6f6', shade: '#0369a1', accent: '#ccf0ff', rim: '#7dd3fc' },
      { id: 2, name: 'Lemon', color: '#ffd60a', shade: '#b45309', accent: '#fff8c4', rim: '#fde047' },
      { id: 3, name: 'Apple', color: '#34d369', shade: '#15803d', accent: '#c9ffd9', rim: '#86efac' },
      { id: 4, name: 'Grape', color: '#c06cff', shade: '#6b21a8', accent: '#f0d9ff', rim: '#d8b4fe' },
      { id: 5, name: 'Donut', color: '#ff8e3c', shade: '#b83b0a', accent: '#ffe0c4', rim: '#fdba74' },
    ],
  },
  {
    id: 'ocean',
    name: 'Ocean Pals',
    tagline: 'Whale, Octopus, Turtle, Starfish & Fish',
    isDark: false,
    bgGradient: 'linear-gradient(180deg, #56ccf2 0%, #2fd4e6 46%, #1f9ec4 100%)',
    boardFrame: '#0369a1',
    boardBg: 'rgba(232, 250, 255, 0.78)',
    cellA: 'rgba(255, 255, 255, 0.78)',
    cellB: 'rgba(186, 236, 252, 0.72)',
    accent: '#0284c7',
    accent2: '#06b6d4',
    swatches: ['#0ea5e9', '#a855f7', '#fb923c', '#22c55e'],
    pieces: [
      { id: 0, name: 'Whale', color: '#38bdf8', shade: '#0369a1', accent: '#dcf4ff', rim: '#7dd3fc' },
      { id: 1, name: 'Octopus', color: '#c06cff', shade: '#6b21a8', accent: '#f3d9ff', rim: '#e9d5ff' },
      { id: 2, name: 'Clownfish', color: '#ff8a2b', shade: '#b83b0a', accent: '#ffe0c2', rim: '#fed7aa' },
      { id: 3, name: 'Turtle', color: '#3ee076', shade: '#15803d', accent: '#d2ffe1', rim: '#86efac' },
      { id: 4, name: 'Starfish', color: '#ffd93d', shade: '#b45309', accent: '#fff6c2', rim: '#fef08a' },
      { id: 5, name: 'Crab', color: '#ff5c77', shade: '#9f1239', accent: '#ffd4dc', rim: '#fda4af' },
    ],
  },
  {
    id: 'space',
    name: 'Space Pals',
    tagline: 'Rocket, Saturn, Alien, Star & UFO',
    isDark: true,
    bgGradient: 'radial-gradient(circle at 50% 10%, #3b2f8f 0%, #1d184a 48%, #090b1a 100%)',
    boardFrame: '#6366f1',
    boardBg: 'rgba(15, 20, 46, 0.84)',
    cellA: 'rgba(34, 42, 78, 0.88)',
    cellB: 'rgba(24, 30, 58, 0.88)',
    accent: '#38bdf8',
    accent2: '#a855f7',
    swatches: ['#38bdf8', '#facc15', '#4ade80', '#f43f5e'],
    pieces: [
      { id: 0, name: 'Rocket', color: '#ff4d6d', shade: '#9f1239', accent: '#ffd6de', rim: '#fda4af' },
      { id: 1, name: 'Saturn', color: '#38bdf8', shade: '#0369a1', accent: '#dcf4ff', rim: '#7dd3fc' },
      { id: 2, name: 'Star', color: '#ffd93d', shade: '#b45309', accent: '#fff8c4', rim: '#fef08a' },
      { id: 3, name: 'Alien', color: '#4ade80', shade: '#15803d', accent: '#d6ffe4', rim: '#86efac' },
      { id: 4, name: 'UFO', color: '#c084fc', shade: '#6b21a8', accent: '#f3e8ff', rim: '#d8b4fe' },
      { id: 5, name: 'Comet', color: '#ff923c', shade: '#9a3412', accent: '#ffe4c4', rim: '#fdba74' },
    ],
  },
  {
    id: 'gems',
    name: 'Crystal Gems',
    tagline: '3D Faceted Jewels & Prism Power Gems',
    isDark: true,
    bgGradient: 'radial-gradient(circle at 50% 10%, #431b80 0%, #1c1238 52%, #0a0716 100%)',
    boardFrame: '#9333ea',
    boardBg: 'rgba(18, 12, 38, 0.86)',
    cellA: 'rgba(42, 30, 78, 0.88)',
    cellB: 'rgba(30, 22, 60, 0.88)',
    accent: '#a855f7',
    accent2: '#38bdf8',
    swatches: ['#f43f5e', '#38bdf8', '#22c55e', '#facc15'],
    pieces: [
      { id: 0, name: 'Ruby', color: '#ff2e63', shade: '#880e33', accent: '#ffb3c6', rim: '#fda4af' },
      { id: 1, name: 'Sapphire', color: '#29b6f6', shade: '#075985', accent: '#bae6fd', rim: '#7dd3fc' },
      { id: 2, name: 'Emerald', color: '#22d66b', shade: '#14532d', accent: '#bbf7d0', rim: '#86efac' },
      { id: 3, name: 'Topaz', color: '#ffd000', shade: '#92400e', accent: '#fef9c3', rim: '#fde047' },
      { id: 4, name: 'Amethyst', color: '#c06cff', shade: '#581c87', accent: '#f3e8ff', rim: '#d8b4fe' },
      { id: 5, name: 'Amber', color: '#ff8a2b', shade: '#9a3412', accent: '#ffedd5', rim: '#fdba74' },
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
    const rr = i % 2 === 0 ? r : r * 0.44;
    const px = x + Math.cos(a) * rr;
    const py = y + Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

/**
 * 3D Plush/Glossy sphere base with ambient drop shadow, rim-light bounce, and curved glass highlight.
 */
function drawPlushBody(ctx: CanvasRenderingContext2D, spec: PieceVisualSpec, r: number): void {
  ctx.save();
  // Soft 3D contact shadow underneath
  ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
  ctx.beginPath();
  ctx.ellipse(0, r * 0.84, r * 0.72, r * 0.24, 0, 0, Math.PI * 2);
  ctx.fill();

  // Main 3D spherical gradient
  const grad = ctx.createRadialGradient(-r * 0.32, -r * 0.38, r * 0.08, 0, r * 0.06, r * 1.05);
  grad.addColorStop(0, spec.accent);
  grad.addColorStop(0.28, spec.color);
  grad.addColorStop(0.82, spec.shade);
  grad.addColorStop(1, spec.rim);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();

  // Subtle dark-tinted crisp outer rim for pop against light & dark boards
  ctx.lineWidth = Math.max(1.4, r * 0.075);
  ctx.strokeStyle = 'rgba(30, 20, 45, 0.22)';
  ctx.stroke();

  // Top-left glossy 3D dome highlight
  const gloss = ctx.createLinearGradient(-r * 0.5, -r * 0.85, 0, -r * 0.15);
  gloss.addColorStop(0, 'rgba(255, 255, 255, 0.65)');
  gloss.addColorStop(1, 'rgba(255, 255, 255, 0.0)');
  ctx.fillStyle = gloss;
  ctx.beginPath();
  ctx.ellipse(-r * 0.24, -r * 0.44, r * 0.42, r * 0.22, -0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Expressive animated animal/character face — changes emotion when Powered Up!
 * - 'row' / 'col' -> Sparkling golden Star-Eyes (★ ★) + joyful cheering grin!
 * - 'bomb' -> Super-charged determined/blushing hero face (> <) + glowing cheeks!
 */
function drawExpressiveFace(
  ctx: CanvasRenderingContext2D,
  r: number,
  blink: boolean,
  power: PowerUpType,
  mouthType: 'smile' | 'cat' | 'beak' | 'snout' | 'o' = 'smile',
): void {
  const eyeX = r * 0.3;
  const eyeY = -r * 0.04;
  const eyeR = Math.max(2, r * 0.12);

  // Rosy plush cheeks (brighter when powered up!)
  ctx.fillStyle = power !== 'none' ? 'rgba(255, 80, 130, 0.65)' : 'rgba(255, 105, 145, 0.42)';
  ctx.beginPath();
  ctx.ellipse(-eyeX * 1.42, eyeY + r * 0.21, r * 0.17, r * 0.1, 0, 0, Math.PI * 2);
  ctx.ellipse(eyeX * 1.42, eyeY + r * 0.21, r * 0.17, r * 0.1, 0, 0, Math.PI * 2);
  ctx.fill();

  // Eyes by emotional state!
  ctx.strokeStyle = '#1e293b';
  ctx.fillStyle = '#1e293b';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (power === 'row' || power === 'col') {
    // Excited Star-Eyes (★ ★) for Row/Col Zoomie power-up!
    drawMiniStar(ctx, -eyeX, eyeY, eyeR * 1.55, '#fde047');
    drawMiniStar(ctx, eyeX, eyeY, eyeR * 1.55, '#fde047');
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 1;
    ctx.stroke();
  } else if (power === 'bomb') {
    // Determined puffed-up (> <) hero eyes for Bomb power-up!
    ctx.lineWidth = Math.max(2, r * 0.1);
    ctx.beginPath();
    ctx.moveTo(-eyeX - eyeR, eyeY - eyeR * 0.7);
    ctx.lineTo(-eyeX + eyeR * 0.6, eyeY);
    ctx.lineTo(-eyeX - eyeR, eyeY + eyeR * 0.7);
    ctx.moveTo(eyeX + eyeR, eyeY - eyeR * 0.7);
    ctx.lineTo(eyeX - eyeR * 0.6, eyeY);
    ctx.lineTo(eyeX + eyeR, eyeY + eyeR * 0.7);
    ctx.stroke();
  } else if (blink) {
    ctx.lineWidth = Math.max(1.6, r * 0.085);
    ctx.beginPath();
    ctx.arc(-eyeX, eyeY + 1, eyeR * 0.9, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(eyeX, eyeY + 1, eyeR * 0.9, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(-eyeX, eyeY, eyeR, 0, Math.PI * 2);
    ctx.arc(eyeX, eyeY, eyeR, 0, Math.PI * 2);
    ctx.fill();
    // Double sparkle catchlights
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-eyeX - eyeR * 0.3, eyeY - eyeR * 0.32, eyeR * 0.42, 0, Math.PI * 2);
    ctx.arc(eyeX - eyeR * 0.3, eyeY - eyeR * 0.32, eyeR * 0.42, 0, Math.PI * 2);
    ctx.fill();
  }

  // Mouth / snout / beak
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = Math.max(1.5, r * 0.08);
  if (power === 'row' || power === 'col') {
    // Joyful open cheering smile!
    ctx.fillStyle = '#e11d48';
    ctx.beginPath();
    ctx.arc(0, eyeY + r * 0.16, r * 0.2, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (mouthType === 'cat') {
    ctx.fillStyle = '#f43f5e';
    ctx.beginPath();
    ctx.arc(0, eyeY + r * 0.14, r * 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-r * 0.1, eyeY + r * 0.22, r * 0.1, 0, Math.PI);
    ctx.arc(r * 0.1, eyeY + r * 0.22, r * 0.1, 0, Math.PI);
    ctx.stroke();
  } else if (mouthType === 'beak') {
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.ellipse(0, eyeY + r * 0.22, r * 0.24, r * 0.14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c2410c';
    ctx.lineWidth = 1;
    ctx.stroke();
  } else if (mouthType === 'snout') {
    ctx.fillStyle = '#f472b6';
    ctx.beginPath();
    ctx.ellipse(0, eyeY + r * 0.21, r * 0.28, r * 0.18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#9d174d';
    ctx.beginPath();
    ctx.arc(-r * 0.09, eyeY + r * 0.21, r * 0.055, 0, Math.PI * 2);
    ctx.arc(r * 0.09, eyeY + r * 0.21, r * 0.055, 0, Math.PI * 2);
    ctx.fill();
  } else if (mouthType === 'o') {
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(0, eyeY + r * 0.23, r * 0.1, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(0, eyeY + r * 0.14, r * 0.16, 0.2, Math.PI - 0.2);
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
  scale = 1,
  selected = false,
): void {
  const theme = getCrushTheme(themeId);
  const spec = theme.pieces[typeId % theme.pieces.length];

  const isAnimal = themeId === 'farm' || themeId === 'pets' || themeId === 'ocean';
  const breath = 1 + Math.sin(timeSec * (power !== 'none' ? 6.5 : 3.2) + phaseSeed) * (power !== 'none' ? 0.048 : 0.028);
  const wiggle = Math.sin(timeSec * 2.5 + phaseSeed * 1.7) * 0.05;
  const blinkCycle = (timeSec * 0.85 + phaseSeed * 0.73) % 4.2;
  const isBlinking = blinkCycle > 4.02;
  const selBounce = selected ? 1.13 + Math.sin(timeSec * 12) * 0.04 : 1;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale * breath * selBounce, scale * (2 - breath) * selBounce);
  if (isAnimal) ctx.rotate(wiggle);

  // ==========================================================
  // THEME-SPECIFIC RAINBOW COLOR BOMB (Match 5 in a line!)
  // ==========================================================
  if (power === 'rainbow') {
    drawRainbowPowerUp(ctx, themeId, radius, timeSec);
    ctx.restore();
    return;
  }

  const r = radius * 0.88;

  // Theme-specific HIGH-VISIBILITY Power-Up AURA & FRAME behind the piece
  if (power === 'bomb') {
    ctx.save();
    const pulse = 1.18 + Math.sin(timeSec * 10) * 0.08;
    // Fiery glowing starburst aura
    const aura = ctx.createRadialGradient(0, 0, r * 0.35, 0, 0, r * pulse * 1.15);
    aura.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
    aura.addColorStop(0.55, 'rgba(251, 146, 60, 0.78)');
    aura.addColorStop(1, 'rgba(239, 68, 68, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, r * pulse * 1.15, 0, Math.PI * 2);
    ctx.fill();

    // Thick golden starburst badge ring so Bomb pops out instantly!
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = Math.max(3, r * 0.17);
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.02, 0, Math.PI * 2);
    ctx.stroke();

    // 4 bright orbiting sparks
    for (let i = 0; i < 4; i++) {
      const a = timeSec * 4.2 + (i * Math.PI) / 2;
      drawMiniStar(ctx, Math.cos(a) * r * 1.08, Math.sin(a) * r * 1.08, r * 0.28, '#ffffff');
    }
    ctx.restore();
  } else if (power === 'row' || power === 'col') {
    // High-contrast directional energy ring & glowing twin-flare halo!
    ctx.save();
    if (power === 'col') ctx.rotate(Math.PI / 2);
    const wave = 0.75 + 0.25 * Math.sin(timeSec * 11);
    const tint = power === 'row' ? '#fde047' : '#38bdf8';

    // Bright glowing capsule backdrop
    ctx.fillStyle = power === 'row' ? `rgba(250, 204, 21, ${0.42 * wave})` : `rgba(56, 189, 248, ${0.42 * wave})`;
    ctx.beginPath();
    ctx.roundRect(-r * 1.14, -r * 0.56, r * 2.28, r * 1.12, r * 0.56);
    ctx.fill();

    // Crisp glowing border ring
    ctx.strokeStyle = tint;
    ctx.lineWidth = Math.max(2.6, r * 0.15);
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Draw the 3D piece itself!
  if (themeId === 'farm') {
    drawFarmAnimal(ctx, typeId, spec, r, isBlinking, power, timeSec + phaseSeed);
  } else if (themeId === 'pets') {
    drawCutePet(ctx, typeId, spec, r, isBlinking, power, timeSec + phaseSeed);
  } else if (themeId === 'ocean') {
    drawOceanPal(ctx, typeId, spec, r, isBlinking, power, timeSec + phaseSeed);
  } else if (themeId === 'candy') {
    drawCandyPiece(ctx, typeId, spec, r, power);
  } else if (themeId === 'space') {
    drawSpacePal(ctx, typeId, spec, r, isBlinking, power, timeSec + phaseSeed);
  } else {
    drawGemPiece(ctx, typeId, spec, r, power, timeSec + phaseSeed);
  }

  // Crisp, unmistakable directional flare pips on Row/Col power-ups (works across all themes!)
  if (power === 'row' || power === 'col') {
    ctx.save();
    if (power === 'col') ctx.rotate(Math.PI / 2);
    const pulse = Math.sin(timeSec * 11) * r * 0.08;
    const pipColor = power === 'row' ? '#fde047' : '#38bdf8';
    const pipStroke = power === 'row' ? '#92400e' : '#0369a1';
    for (const dir of [-1, 1]) {
      const px = dir * (r * 0.96 + pulse);
      ctx.fillStyle = pipColor;
      ctx.strokeStyle = pipStroke;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(px + dir * r * 0.28, 0);
      ctx.lineTo(px - dir * r * 0.14, -r * 0.26);
      ctx.lineTo(px - dir * r * 0.04, 0);
      ctx.lineTo(px - dir * r * 0.14, r * 0.26);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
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
  const r = radius * 0.94;
  // Vivid rotating rainbow halo behind EVERY Rainbow Color Bomb!
  ctx.save();
  ctx.rotate(t * 2.2);
  const haloColors = ['#f43f5e', '#fb923c', '#facc15', '#4ade80', '#38bdf8', '#c084fc'];
  for (let i = 0; i < 6; i++) {
    ctx.strokeStyle = haloColors[i];
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.04, (i * Math.PI) / 3, ((i + 0.78) * Math.PI) / 3);
    ctx.stroke();
  }
  ctx.restore();
  if (themeId === 'candy') {
    // Classic Candy Crush Chocolate Sprinkle Truffle Bomb!
    const grad = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
    grad.addColorStop(0, '#8d5524');
    grad.addColorStop(0.5, '#4a2511');
    grad.addColorStop(1, '#261006');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    const colors = ['#f43f5e', '#38bdf8', '#facc15', '#4ade80', '#c084fc', '#fb923c'];
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6 + t * 1.2;
      const dist = i % 2 === 0 ? r * 0.58 : r * 0.28;
      ctx.fillStyle = colors[i % colors.length];
      ctx.beginPath();
      ctx.arc(Math.cos(a) * dist, Math.sin(a) * dist, r * 0.14, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }

  if (themeId === 'gems') {
    // Iridescent Hyper-Diamond!
    ctx.save();
    ctx.rotate(t * 0.8);
    const grad = ctx.createLinearGradient(-r, -r, r, r);
    grad.addColorStop(0, '#38bdf8');
    grad.addColorStop(0.35, '#f472b6');
    grad.addColorStop(0.7, '#fde047');
    grad.addColorStop(1, '#4ade80');
    ctx.fillStyle = grad;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.2;
    ctx.stroke();
    drawMiniStar(ctx, 0, 0, r * 0.62, '#ffffff');
    ctx.restore();
    return;
  }

  // Animals & Space: Cute Golden Rainbow Crown Star with smiling eyes!
  const grad = ctx.createRadialGradient(-r * 0.2, -r * 0.2, r * 0.1, 0, 0, r);
  grad.addColorStop(0, '#fffbeb');
  grad.addColorStop(0.35, '#facc15');
  grad.addColorStop(0.72, '#f472b6');
  grad.addColorStop(1, '#38bdf8');
  ctx.fillStyle = grad;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5 + t * 1.1;
    const rr = i % 2 === 0 ? r * 1.02 : r * 0.56;
    if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
    else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.stroke();
  drawExpressiveFace(ctx, r * 0.58, false, 'none', 'smile');
}

function drawFarmAnimal(
  ctx: CanvasRenderingContext2D,
  typeId: number,
  spec: PieceVisualSpec,
  r: number,
  blink: boolean,
  power: PowerUpType,
  t: number,
): void {
  const earTwitch = Math.sin(t * 4.5) * 0.1;
  if (typeId === 0) {
    // Cat: 3D ears with pink inner triangles + whiskers
    ctx.fillStyle = spec.color;
    ctx.beginPath();
    ctx.moveTo(-r * 0.72, -r * 0.32);
    ctx.lineTo(-r * 0.68, -r * (1.04 + earTwitch));
    ctx.lineTo(-r * 0.16, -r * 0.78);
    ctx.moveTo(r * 0.72, -r * 0.32);
    ctx.lineTo(r * 0.68, -r * (1.04 - earTwitch));
    ctx.lineTo(r * 0.16, -r * 0.78);
    ctx.fill();
    ctx.fillStyle = '#fda4af';
    ctx.beginPath();
    ctx.moveTo(-r * 0.58, -r * 0.45);
    ctx.lineTo(-r * 0.58, -r * (0.84 + earTwitch));
    ctx.lineTo(-r * 0.28, -r * 0.68);
    ctx.moveTo(r * 0.58, -r * 0.45);
    ctx.lineTo(r * 0.58, -r * (0.84 - earTwitch));
    ctx.lineTo(r * 0.28, -r * 0.68);
    ctx.fill();
    drawPlushBody(ctx, spec, r * 0.9);
    drawExpressiveFace(ctx, r * 0.9, blink, power, 'cat');
  } else if (typeId === 1) {
    // Dog: 3D floppy ears + cream snout + cute eye patch
    ctx.fillStyle = spec.shade;
    ctx.beginPath();
    ctx.ellipse(-r * 0.82, -r * 0.04, r * 0.28, r * 0.48, 0.28 + earTwitch, 0, Math.PI * 2);
    ctx.ellipse(r * 0.82, -r * 0.04, r * 0.28, r * 0.48, -0.28 - earTwitch, 0, Math.PI * 2);
    ctx.fill();
    drawPlushBody(ctx, spec, r * 0.88);
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.ellipse(0, r * 0.2, r * 0.38, r * 0.25, 0, 0, Math.PI * 2);
    ctx.fill();
    drawExpressiveFace(ctx, r * 0.88, blink, power, 'cat');
  } else if (typeId === 2) {
    // Cow: golden horns + dark cow spot + pink snout
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.ellipse(-r * 0.52, -r * 0.82, r * 0.16, r * 0.24, -0.35, 0, Math.PI * 2);
    ctx.ellipse(r * 0.52, -r * 0.82, r * 0.16, r * 0.24, 0.35, 0, Math.PI * 2);
    ctx.fill();
    drawPlushBody(ctx, spec, r * 0.9);
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.ellipse(-r * 0.42, -r * 0.42, r * 0.28, r * 0.2, -0.4, 0, Math.PI * 2);
    ctx.fill();
    drawExpressiveFace(ctx, r * 0.88, blink, power, 'snout');
  } else if (typeId === 3) {
    // Sheep: 3D shaded cloud wool puffs + cozy cream face
    ctx.fillStyle = 'rgba(15, 23, 42, 0.2)';
    ctx.beginPath();
    ctx.ellipse(0, r * 0.86, r * 0.72, r * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const px = Math.cos(a) * r * 0.7;
      const py = Math.sin(a) * r * 0.7;
      const wg = ctx.createRadialGradient(px - r * 0.1, py - r * 0.1, 1, px, py, r * 0.38);
      wg.addColorStop(0, '#ffffff');
      wg.addColorStop(1, '#cbd5e1');
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.arc(px, py, r * 0.35, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.7, 0, Math.PI * 2);
    ctx.fill();
    const fg = ctx.createRadialGradient(-r * 0.15, -r * 0.1, 2, 0, r * 0.08, r * 0.6);
    fg.addColorStop(0, '#fef3c7');
    fg.addColorStop(1, '#f5c77e');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.arc(0, r * 0.08, r * 0.58, 0, Math.PI * 2);
    ctx.fill();
    drawExpressiveFace(ctx, r * 0.66, blink, power, 'smile');
  } else if (typeId === 4) {
    // Piggy
    ctx.fillStyle = spec.shade;
    ctx.beginPath();
    ctx.arc(-r * 0.66, -r * 0.62, r * 0.28, 0, Math.PI * 2);
    ctx.arc(r * 0.66, -r * 0.62, r * 0.28, 0, Math.PI * 2);
    ctx.fill();
    drawPlushBody(ctx, spec, r * 0.9);
    drawExpressiveFace(ctx, r * 0.9, blink, power, 'snout');
  } else {
    // Duckling
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.92, r * 0.18, r * 0.26, 0.2, 0, Math.PI * 2);
    ctx.fill();
    drawPlushBody(ctx, spec, r * 0.9);
    drawExpressiveFace(ctx, r * 0.9, blink, power, 'beak');
  }
}

function drawCutePet(
  ctx: CanvasRenderingContext2D,
  typeId: number,
  spec: PieceVisualSpec,
  r: number,
  blink: boolean,
  power: PowerUpType,
  t: number,
): void {
  const wiggle = Math.sin(t * 4) * 0.12;
  if (typeId === 0) {
    ctx.fillStyle = spec.color;
    ctx.beginPath();
    ctx.ellipse(-r * 0.36, -r * 0.85, r * 0.21, r * 0.46, -0.15 + wiggle, 0, Math.PI * 2);
    ctx.ellipse(r * 0.36, -r * 0.85, r * 0.21, r * 0.46, 0.15 - wiggle, 0, Math.PI * 2);
    ctx.fill();
    drawPlushBody(ctx, spec, r * 0.86);
    drawExpressiveFace(ctx, r * 0.86, blink, power, 'cat');
  } else if (typeId === 1) {
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(-r * 0.64, -r * 0.64, r * 0.28, 0, Math.PI * 2);
    ctx.arc(r * 0.64, -r * 0.64, r * 0.28, 0, Math.PI * 2);
    ctx.fill();
    drawPlushBody(ctx, spec, r * 0.88);
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.ellipse(-r * 0.3, -r * 0.04, r * 0.2, r * 0.16, -0.3, 0, Math.PI * 2);
    ctx.ellipse(r * 0.3, -r * 0.04, r * 0.2, r * 0.16, 0.3, 0, Math.PI * 2);
    ctx.fill();
    drawExpressiveFace(ctx, r * 0.88, blink, power, 'smile');
  } else if (typeId === 2) {
    ctx.fillStyle = spec.shade;
    ctx.beginPath();
    ctx.moveTo(-r * 0.72, -r * 0.3);
    ctx.lineTo(-r * 0.65, -r * 1.05);
    ctx.lineTo(-r * 0.16, -r * 0.74);
    ctx.moveTo(r * 0.72, -r * 0.3);
    ctx.lineTo(r * 0.65, -r * 1.05);
    ctx.lineTo(r * 0.16, -r * 0.74);
    ctx.fill();
    drawPlushBody(ctx, spec, r * 0.88);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(0, r * 0.34, r * 0.64, r * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();
    drawExpressiveFace(ctx, r * 0.88, blink, power, 'cat');
  } else if (typeId === 3) {
    ctx.fillStyle = spec.color;
    ctx.beginPath();
    ctx.arc(-r * 0.45, -r * 0.65, r * 0.3, 0, Math.PI * 2);
    ctx.arc(r * 0.45, -r * 0.65, r * 0.3, 0, Math.PI * 2);
    ctx.fill();
    drawPlushBody(ctx, spec, r * 0.86);
    drawExpressiveFace(ctx, r * 0.86, blink, power, 'smile');
  } else if (typeId === 4) {
    drawPlushBody(ctx, spec, r * 0.9);
    drawExpressiveFace(ctx, r * 0.9, blink, power, 'beak');
  } else {
    ctx.fillStyle = spec.color;
    ctx.beginPath();
    ctx.arc(-r * 0.74, -r * 0.46, r * 0.34, 0, Math.PI * 2);
    ctx.arc(r * 0.74, -r * 0.46, r * 0.34, 0, Math.PI * 2);
    ctx.fill();
    drawPlushBody(ctx, spec, r * 0.86);
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.ellipse(0, r * 0.14, r * 0.14, r * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();
    drawExpressiveFace(ctx, r * 0.86, blink, power, 'smile');
  }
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
  const swim = Math.sin(t * 5) * 0.12;
  if (typeId === 4) {
    const grad = ctx.createRadialGradient(-r * 0.2, -r * 0.2, 2, 0, 0, r);
    grad.addColorStop(0, spec.accent);
    grad.addColorStop(0.4, spec.color);
    grad.addColorStop(1, spec.shade);
    ctx.fillStyle = grad;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const rr = i % 2 === 0 ? r * 1.04 : r * 0.54;
      if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
      else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = spec.shade;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    drawExpressiveFace(ctx, r * 0.72, blink, power, 'smile');
    return;
  }
  if (typeId === 5) {
    ctx.fillStyle = spec.shade;
    ctx.beginPath();
    ctx.arc(-r * 0.76, -r * 0.54, r * 0.28, 0, Math.PI * 2);
    ctx.arc(r * 0.76, -r * 0.54, r * 0.28, 0, Math.PI * 2);
    ctx.fill();
  } else if (typeId === 0) {
    ctx.fillStyle = spec.shade;
    ctx.beginPath();
    ctx.ellipse(-r * 0.85, r * 0.22, r * 0.26, r * 0.14, -0.35 + swim, 0, Math.PI * 2);
    ctx.ellipse(r * 0.85, r * 0.22, r * 0.26, r * 0.14, 0.35 - swim, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.8);
    ctx.quadraticCurveTo(-r * 0.22, -r * (1.16 + swim * 0.6), -r * 0.38, -r * 0.96);
    ctx.moveTo(0, -r * 0.8);
    ctx.quadraticCurveTo(r * 0.22, -r * (1.16 + swim * 0.6), r * 0.38, -r * 0.96);
    ctx.stroke();
  } else if (typeId === 1) {
    ctx.fillStyle = spec.shade;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.ellipse(i * r * 0.3, r * (0.78 + Math.sin(t * 5 + i) * 0.06), r * 0.16, r * 0.26, i * 0.15, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (typeId === 2) {
    ctx.fillStyle = spec.shade;
    ctx.beginPath();
    ctx.moveTo(r * 0.72, 0);
    ctx.lineTo(r * 1.12, -r * (0.38 + swim));
    ctx.lineTo(r * 1.12, r * (0.38 - swim));
    ctx.closePath();
    ctx.fill();
  } else if (typeId === 3) {
    ctx.fillStyle = spec.shade;
    ctx.beginPath();
    ctx.ellipse(-r * 0.74, -r * 0.42, r * 0.24, r * 0.14, 0.5, 0, Math.PI * 2);
    ctx.ellipse(r * 0.74, -r * 0.42, r * 0.24, r * 0.14, -0.5, 0, Math.PI * 2);
    ctx.ellipse(-r * 0.68, r * 0.58, r * 0.22, r * 0.14, -0.4, 0, Math.PI * 2);
    ctx.ellipse(r * 0.68, r * 0.58, r * 0.22, r * 0.14, 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  drawPlushBody(ctx, spec, r * 0.86);
  if (typeId === 2) {
    ctx.fillStyle = 'rgba(255,255,255,0.78)';
    ctx.fillRect(r * 0.22, -r * 0.76, r * 0.22, r * 1.52);
  }
  drawExpressiveFace(ctx, r * 0.84, blink, power, typeId === 1 ? 'o' : 'smile');
}

function drawCandyPiece(
  ctx: CanvasRenderingContext2D,
  typeId: number,
  spec: PieceVisualSpec,
  r: number,
  power: PowerUpType,
): void {
  // Wrapped Foil Candy for Bomb power-up!
  if (power === 'bomb') {
    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-r * 1.05, -r * 0.96, r * 2.1, r * 1.92, r * 0.42);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Distinct 3D glossy candy shapes
  if (typeId === 0 || typeId === 3) {
    // 3D Jelly Cushion
    ctx.fillStyle = 'rgba(15, 23, 42, 0.2)';
    ctx.beginPath();
    ctx.ellipse(0, r * 0.86, r * 0.72, r * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();
    const grad = ctx.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.1, 0, 0, r * 1.1);
    grad.addColorStop(0, spec.accent);
    grad.addColorStop(0.32, spec.color);
    grad.addColorStop(1, spec.shade);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(-r * 0.88, -r * 0.88, r * 1.76, r * 1.76, r * 0.52);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  } else if (typeId === 5) {
    drawPlushBody(ctx, spec, r * 0.92);
    ctx.fillStyle = 'rgba(255, 245, 250, 0.92)';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.3, 0, Math.PI * 2);
    ctx.fill();
  } else {
    drawPlushBody(ctx, spec, r * 0.92);
  }

  // Classic Candy Crush Striped Sugar Coating for Row / Col power-ups!
  if (power === 'row' || power === 'col') {
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.88, 0, Math.PI * 2);
    ctx.clip();
    if (power === 'col') ctx.rotate(Math.PI / 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
    for (const yOff of [-0.52, 0, 0.52]) {
      ctx.fillRect(-r, yOff * r - r * 0.13, r * 2, r * 0.26);
    }
    ctx.restore();
  }

  // Curved glass candy shine
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath();
  ctx.ellipse(-r * 0.28, -r * 0.42, r * 0.32, r * 0.15, -0.48, 0, Math.PI * 2);
  ctx.fill();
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
  if (power === 'row' || power === 'col') {
    // Plasma thruster ring!
    ctx.save();
    if (power === 'col') ctx.rotate(Math.PI / 2);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.16, r * 0.42, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  if (typeId === 2) {
    const grad = ctx.createRadialGradient(-r * 0.2, -r * 0.2, 2, 0, 0, r);
    grad.addColorStop(0, spec.accent);
    grad.addColorStop(0.45, spec.color);
    grad.addColorStop(1, spec.shade);
    ctx.fillStyle = grad;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const rr = i % 2 === 0 ? r * 1.04 : r * 0.52;
      if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
      else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
    drawExpressiveFace(ctx, r * 0.65, blink, power, 'smile');
    return;
  }
  if (typeId === 1) {
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.12, r * 0.34, -0.32 + Math.sin(t * 2) * 0.05, 0, Math.PI * 2);
    ctx.stroke();
  }
  drawPlushBody(ctx, spec, r * 0.88);
  drawExpressiveFace(ctx, r * 0.84, blink, power, typeId === 3 ? 'o' : 'smile');
}

/**
 * Multi-faceted 3D Bejeweled / Candy Crush-style Gemstones + Charged Prism Power Gems!
 */
function drawGemPiece(
  ctx: CanvasRenderingContext2D,
  typeId: number,
  spec: PieceVisualSpec,
  r: number,
  power: PowerUpType,
  t: number,
): void {
  const sides = typeId === 0 ? 6 : typeId === 1 ? 4 : typeId === 2 ? 8 : typeId === 3 ? 5 : 6;
  const outerPts: [number, number][] = [];
  const innerPts: [number, number][] = [];
  const rotOffset = typeId === 1 ? Math.PI / 4 : -Math.PI / 2;

  for (let i = 0; i < sides; i++) {
    const a = (i * Math.PI * 2) / sides + rotOffset;
    outerPts.push([Math.cos(a) * r * 0.96, Math.sin(a) * r * 0.96]);
    innerPts.push([Math.cos(a) * r * 0.52, Math.sin(a) * r * 0.52]);
  }

  // Gold bezel for Bomb Power-Up!
  if (power === 'bomb') {
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 4;
    ctx.beginPath();
    outerPts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.closePath();
    ctx.stroke();
  }

  // Individual 3D angled prism facets around the crown
  for (let i = 0; i < sides; i++) {
    const next = (i + 1) % sides;
    ctx.beginPath();
    ctx.moveTo(outerPts[i][0], outerPts[i][1]);
    ctx.lineTo(outerPts[next][0], outerPts[next][1]);
    ctx.lineTo(innerPts[next][0], innerPts[next][1]);
    ctx.lineTo(innerPts[i][0], innerPts[i][1]);
    ctx.closePath();
    // Alternate lit / mid / shaded facets for authentic 3D crystal depth!
    const shadeIdx = i % 3;
    ctx.fillStyle = shadeIdx === 0 ? spec.accent : shadeIdx === 1 ? spec.color : spec.shade;
    ctx.fill();
  }

  // Center table facet
  const tableGrad = ctx.createLinearGradient(-r * 0.5, -r * 0.5, r * 0.5, r * 0.5);
  tableGrad.addColorStop(0, '#ffffff');
  tableGrad.addColorStop(0.35, spec.color);
  tableGrad.addColorStop(1, spec.shade);
  ctx.fillStyle = tableGrad;
  ctx.beginPath();
  innerPts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.closePath();
  ctx.fill();

  // Crisp facet edges
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  outerPts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.closePath();
  ctx.stroke();

  // Charged Lightning Prism core for Row / Col Power Gems!
  if (power === 'row' || power === 'col') {
    ctx.save();
    if (power === 'col') ctx.rotate(Math.PI / 2);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.8;
    ctx.shadowColor = '#38bdf8';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.moveTo(-r * 0.92, 0);
    ctx.lineTo(-r * 0.3, -r * 0.16);
    ctx.lineTo(r * 0.3, r * 0.16);
    ctx.lineTo(r * 0.92, 0);
    ctx.stroke();
    ctx.restore();
  }

  // Animated crystal glint sparkle!
  const glint = 0.5 + 0.5 * Math.sin(t * 3.5);
  if (glint > 0.35) {
    drawMiniStar(ctx, -r * 0.32, -r * 0.34, r * 0.24 * glint, '#ffffff');
  }
}
