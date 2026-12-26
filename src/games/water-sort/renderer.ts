import { isTubeFullSolved } from './levels';
import { getBgTheme, getLiquidColor } from './themes';
import type {
  BgThemeId,
  BottleShapeId,
  CorkAnim,
  Particle,
  PourAnimation,
  ShakeState,
  SplashRipple,
  Tube,
  TubeRect,
} from './types';

export interface RenderState {
  width: number;
  height: number;
  dpr: number;
  timeSec: number;
  tubes: readonly Tube[];
  tubeRects: readonly TubeRect[];
  capacity: number;
  selectedIndex: number | null;
  selectAnimProgress: number; // 0..1 smooth lift
  hintMove: { from: number; to: number } | null;
  pourAnim: PourAnimation | null;
  shake: ShakeState | null;
  particles: readonly Particle[];
  ripples: readonly SplashRipple[];
  corkAnims: ReadonlyMap<number, CorkAnim>;
  bottleShape: BottleShapeId;
  bgTheme: BgThemeId;
  colorblind: boolean;
  revealedFrom: readonly number[] | null; // per-tube lowest revealed index for Mystery levels
  lockedTubeIndex?: number | null; // Padlocked bonus tube unlocked by sealing first bottle!
}

interface AmbientMote {
  nx: number; // 0..1
  ny: number; // 0..1
  size: number;
  speed: number;
  phase: number;
  drift: number;
}

const AMBIENT_MOTES: readonly AmbientMote[] = Array.from({ length: 22 }, (_, i) => ({
  nx: ((i * 73 + 19) % 100) / 100,
  ny: ((i * 41 + 7) % 100) / 100,
  size: 2.5 + (i % 5) * 2.2,
  speed: 0.012 + (i % 4) * 0.008,
  phase: i * 1.17,
  drift: 8 + (i % 4) * 6,
}));

function easeInOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

function easeOutBack(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(c - 1, 3) + c1 * Math.pow(c - 1, 2);
}

/**
 * Traces the outer or inner silhouette of a bottle shape.
 */
export function traceBottlePath(
  ctx: CanvasRenderingContext2D,
  shape: BottleShapeId,
  x: number,
  y: number,
  w: number,
  h: number,
  inset = 0
): void {
  const ix = x + inset;
  const iy = y + inset;
  const iw = Math.max(8, w - inset * 2);
  const ih = Math.max(16, h - inset * 2);
  const cx = ix + iw / 2;

  ctx.beginPath();

  if (shape === 'classic') {
    const r = Math.min(iw * 0.48, ih * 0.25);
    ctx.moveTo(ix, iy);
    ctx.lineTo(ix, iy + ih - r);
    ctx.quadraticCurveTo(ix, iy + ih, ix + r, iy + ih);
    ctx.lineTo(ix + iw - r, iy + ih);
    ctx.quadraticCurveTo(ix + iw, iy + ih, ix + iw, iy + ih - r);
    ctx.lineTo(ix + iw, iy);
    ctx.closePath();
    return;
  }

  if (shape === 'heart') {
    // Cute rounded heart-charm bottle with narrow neck and soft tapered bottom
    const neckW = iw * 0.48;
    const neckHalf = neckW / 2;
    const neckH = ih * 0.16;
    const lobeY = iy + ih * 0.34;
    const midY = iy + ih * 0.62;
    const tipY = iy + ih;

    ctx.moveTo(cx - neckHalf, iy);
    ctx.lineTo(cx - neckHalf, iy + neckH);
    ctx.bezierCurveTo(
      ix - iw * 0.04,
      iy + neckH - 2,
      ix - iw * 0.04,
      lobeY + ih * 0.14,
      ix,
      midY
    );
    ctx.bezierCurveTo(
      ix + iw * 0.04,
      iy + ih * 0.84,
      cx - iw * 0.18,
      tipY - 2,
      cx,
      tipY
    );
    ctx.bezierCurveTo(
      cx + iw * 0.18,
      tipY - 2,
      ix + iw - iw * 0.04,
      iy + ih * 0.84,
      ix + iw,
      midY
    );
    ctx.bezierCurveTo(
      ix + iw + iw * 0.04,
      lobeY + ih * 0.14,
      ix + iw + iw * 0.04,
      iy + neckH - 2,
      cx + neckHalf,
      iy + neckH
    );
    ctx.lineTo(cx + neckHalf, iy);
    ctx.closePath();
    return;
  }

  if (shape === 'flask') {
    // Narrow neck tapering out into a wide conical flask with rounded base
    const neckW = iw * 0.54;
    const neckHalf = neckW / 2;
    const neckH = ih * 0.24;
    const baseR = Math.min(iw * 0.28, ih * 0.16);
    const bodyBottom = iy + ih;

    ctx.moveTo(cx - neckHalf, iy);
    ctx.lineTo(cx - neckHalf, iy + neckH);
    ctx.bezierCurveTo(
      cx - neckHalf,
      iy + neckH + ih * 0.14,
      ix,
      iy + ih * 0.52,
      ix,
      bodyBottom - baseR
    );
    ctx.quadraticCurveTo(ix, bodyBottom, ix + baseR, bodyBottom);
    ctx.lineTo(ix + iw - baseR, bodyBottom);
    ctx.quadraticCurveTo(ix + iw, bodyBottom, ix + iw, bodyBottom - baseR);
    ctx.bezierCurveTo(
      ix + iw,
      iy + ih * 0.52,
      cx + neckHalf,
      iy + neckH + ih * 0.14,
      cx + neckHalf,
      iy + neckH
    );
    ctx.lineTo(cx + neckHalf, iy);
    ctx.closePath();
    return;
  }

  if (shape === 'potion') {
    // Apothecary round-shouldered potion bottle
    const neckW = iw * 0.5;
    const neckHalf = neckW / 2;
    const neckH = ih * 0.18;
    const shoulderY = iy + ih * 0.34;
    const bodyR = Math.min(iw * 0.46, ih * 0.26);

    ctx.moveTo(cx - neckHalf, iy);
    ctx.lineTo(cx - neckHalf, iy + neckH);
    ctx.quadraticCurveTo(ix, iy + neckH + 2, ix, shoulderY);
    ctx.lineTo(ix, iy + ih - bodyR);
    ctx.quadraticCurveTo(ix, iy + ih, ix + bodyR, iy + ih);
    ctx.lineTo(ix + iw - bodyR, iy + ih);
    ctx.quadraticCurveTo(ix + iw, iy + ih, ix + iw, iy + ih - bodyR);
    ctx.lineTo(ix + iw, shoulderY);
    ctx.quadraticCurveTo(ix + iw, iy + neckH + 2, cx + neckHalf, iy + neckH);
    ctx.lineTo(cx + neckHalf, iy);
    ctx.closePath();
    return;
  }

  // 'crystal' — faceted luxury prism vial
  const neckW = iw * 0.58;
  const neckHalf = neckW / 2;
  const neckH = ih * 0.15;
  const shoulderY = iy + ih * 0.26;
  const chamferY = iy + ih * 0.86;
  const bottomHalf = iw * 0.28;

  ctx.moveTo(cx - neckHalf, iy);
  ctx.lineTo(cx - neckHalf, iy + neckH);
  ctx.lineTo(ix, shoulderY);
  ctx.lineTo(ix, chamferY);
  ctx.lineTo(cx - bottomHalf, iy + ih);
  ctx.lineTo(cx + bottomHalf, iy + ih);
  ctx.lineTo(ix + iw, chamferY);
  ctx.lineTo(ix + iw, shoulderY);
  ctx.lineTo(cx + neckHalf, iy + neckH);
  ctx.lineTo(cx + neckHalf, iy);
  ctx.closePath();
}

function getMouthWidth(shape: BottleShapeId, w: number): number {
  switch (shape) {
    case 'classic':
      return w;
    case 'heart':
      return w * 0.48;
    case 'flask':
      return w * 0.54;
    case 'potion':
      return w * 0.5;
    case 'crystal':
      return w * 0.58;
  }
}

function drawTinyHeart(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color: string
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, size * 0.35);
  ctx.bezierCurveTo(-size, -size * 0.35, -size * 0.55, -size * 1.1, 0, -size * 0.42);
  ctx.bezierCurveTo(size * 0.55, -size * 1.1, size, -size * 0.35, 0, size * 0.35);
  ctx.fill();
  ctx.restore();
}

function drawPlayfulScene(
  ctx: CanvasRenderingContext2D,
  scene: 'rainbow' | 'candy' | 'mermaid' | 'garden' | 'strawberry',
  width: number,
  height: number,
  timeSec: number
): void {
  ctx.save();

  if (scene === 'rainbow') {
    // Big cheerful pastel rainbow arc across the upper sky
    const rx = width * 0.5;
    const ry = height * 0.42;
    const baseR = Math.min(width * 0.52, height * 0.36);
    const bandW = Math.max(7, baseR * 0.085);
    const bands = [
      'rgba(251, 113, 133, 0.45)', // pink-red
      'rgba(251, 146, 60, 0.45)',  // peach-orange
      'rgba(250, 204, 21, 0.45)',  // sunny yellow
      'rgba(74, 222, 128, 0.42)',  // mint green
      'rgba(56, 189, 248, 0.42)',  // sky blue
      'rgba(192, 132, 252, 0.44)', // lilac
    ];
    bands.forEach((col, i) => {
      ctx.strokeStyle = col;
      ctx.lineWidth = bandW;
      ctx.beginPath();
      ctx.arc(rx, ry, Math.max(12, baseR - i * bandW), Math.PI, 0, false);
      ctx.stroke();
    });

    // Fluffy clouds tucking the ends of the rainbow
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    const ends = [
      { cx: rx - baseR * 0.85, cy: ry + 4, r: Math.max(20, baseR * 0.22) },
      { cx: rx + baseR * 0.85, cy: ry + 4, r: Math.max(20, baseR * 0.22) },
    ];
    for (const c of ends) {
      ctx.beginPath();
      ctx.arc(c.cx, c.cy, c.r, 0, Math.PI * 2);
      ctx.arc(c.cx - c.r * 0.65, c.cy + c.r * 0.2, c.r * 0.72, 0, Math.PI * 2);
      ctx.arc(c.cx + c.r * 0.65, c.cy + c.r * 0.2, c.r * 0.7, 0, Math.PI * 2);
      ctx.fill();
    }

    // Floating pastel hearts
    const hearts = [
      { x: 0.14, y: 0.22, s: 7, c: 'rgba(244, 114, 182, 0.55)' },
      { x: 0.86, y: 0.28, s: 8, c: 'rgba(192, 132, 252, 0.55)' },
      { x: 0.2, y: 0.78, s: 6.5, c: 'rgba(251, 113, 133, 0.5)' },
      { x: 0.82, y: 0.74, s: 7, c: 'rgba(56, 189, 248, 0.45)' },
    ];
    for (const h of hearts) {
      const bob = Math.sin(timeSec * 1.4 + h.x * 10) * 6;
      drawTinyHeart(ctx, h.x * width, h.y * height + bob, h.s, h.c);
    }
  } else if (scene === 'candy') {
    // Rolling pastel frosting hills at bottom
    ctx.fillStyle = 'rgba(249, 168, 212, 0.45)';
    ctx.beginPath();
    ctx.moveTo(0, height);
    ctx.lineTo(0, height * 0.83);
    ctx.quadraticCurveTo(width * 0.28, height * 0.74, width * 0.58, height * 0.84);
    ctx.quadraticCurveTo(width * 0.82, height * 0.91, width, height * 0.82);
    ctx.lineTo(width, height);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(167, 243, 208, 0.55)';
    ctx.beginPath();
    ctx.moveTo(0, height);
    ctx.lineTo(0, height * 0.89);
    ctx.quadraticCurveTo(width * 0.35, height * 0.82, width * 0.7, height * 0.89);
    ctx.quadraticCurveTo(width * 0.9, height * 0.93, width, height * 0.87);
    ctx.lineTo(width, height);
    ctx.closePath();
    ctx.fill();

    // Cute swirl lollipops on left & right
    const pops = [
      { x: width * 0.12, y: height * 0.78, r: Math.max(12, Math.min(22, width * 0.055)), c1: '#f472b6', c2: '#ffffff' },
      { x: width * 0.88, y: height * 0.76, r: Math.max(14, Math.min(24, width * 0.06)), c1: '#38bdf8', c2: '#fef08a' },
    ];
    for (const pop of pops) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(pop.x, pop.y);
      ctx.lineTo(pop.x, height * 0.95);
      ctx.stroke();

      ctx.fillStyle = pop.c1;
      ctx.beginPath();
      ctx.arc(pop.x, pop.y, pop.r, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = pop.c2;
      ctx.lineWidth = Math.max(2, pop.r * 0.16);
      ctx.beginPath();
      for (let a = 0; a < Math.PI * 3.2; a += 0.25) {
        const sr = (a / (Math.PI * 3.2)) * (pop.r * 0.8);
        const sx = pop.x + Math.cos(a) * sr;
        const sy = pop.y + Math.sin(a) * sr;
        if (a === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();
    }

    // Colorful floating candy sprinkles
    const sprinkleColors = ['#f472b6', '#38bdf8', '#facc15', '#34d399', '#a78bfa'];
    for (let i = 0; i < 16; i++) {
      const sx = ((i * 61 + 17) % 94 + 3) / 100 * width;
      const sy = ((i * 37 + 11) % 72 + 8) / 100 * height + Math.sin(timeSec + i) * 4;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(i * 0.9 + Math.sin(timeSec * 0.5 + i) * 0.2);
      ctx.fillStyle = sprinkleColors[i % sprinkleColors.length];
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.roundRect(-5, -2, 10, 4, 2);
      ctx.fill();
      ctx.restore();
    }
  } else if (scene === 'mermaid') {
    // Sunbeams from top water surface
    ctx.save();
    for (let i = 0; i < 3; i++) {
      const rayGrad = ctx.createLinearGradient(width * (0.2 + i * 0.3), 0, width * (0.1 + i * 0.3), height * 0.7);
      rayGrad.addColorStop(0, 'rgba(255, 255, 255, 0.42)');
      rayGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = rayGrad;
      ctx.beginPath();
      ctx.moveTo(width * (0.14 + i * 0.3), 0);
      ctx.lineTo(width * (0.26 + i * 0.3), 0);
      ctx.lineTo(width * (0.18 + i * 0.3), height * 0.72);
      ctx.lineTo(width * (0.04 + i * 0.3), height * 0.72);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Soft pastel sandy seabed
    ctx.fillStyle = 'rgba(253, 230, 138, 0.65)';
    ctx.beginPath();
    ctx.moveTo(0, height);
    ctx.lineTo(0, height * 0.87);
    ctx.quadraticCurveTo(width * 0.5, height * 0.81, width, height * 0.88);
    ctx.lineTo(width, height);
    ctx.closePath();
    ctx.fill();

    // Cute pastel coral branches
    ctx.strokeStyle = 'rgba(244, 114, 182, 0.58)';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(width * 0.1, height * 0.92);
    ctx.quadraticCurveTo(width * 0.08, height * 0.82, width * 0.13, height * 0.76);
    ctx.moveTo(width * 0.1, height * 0.84);
    ctx.lineTo(width * 0.05, height * 0.79);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(167, 139, 250, 0.55)';
    ctx.beginPath();
    ctx.moveTo(width * 0.9, height * 0.92);
    ctx.quadraticCurveTo(width * 0.92, height * 0.82, width * 0.87, height * 0.76);
    ctx.moveTo(width * 0.9, height * 0.84);
    ctx.lineTo(width * 0.95, height * 0.79);
    ctx.stroke();

    // Little coral starfish on seabed
    const sx = width * 0.22;
    const sy = height * 0.9;
    ctx.fillStyle = 'rgba(251, 113, 133, 0.72)';
    ctx.beginPath();
    for (let k = 0; k < 5; k++) {
      const a = (k * Math.PI * 2) / 5 - Math.PI / 2;
      const rOuter = 9;
      const rInner = 4;
      ctx.lineTo(sx + Math.cos(a) * rOuter, sy + Math.sin(a) * rOuter);
      ctx.lineTo(sx + Math.cos(a + Math.PI / 5) * rInner, sy + Math.sin(a + Math.PI / 5) * rInner);
    }
    ctx.closePath();
    ctx.fill();
  } else if (scene === 'garden') {
    // Warm cheerful corner sun
    const sunX = width * 0.86;
    const sunY = height * 0.13;
    const sunGlow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 54);
    sunGlow.addColorStop(0, 'rgba(253, 224, 71, 0.85)');
    sunGlow.addColorStop(0.5, 'rgba(253, 224, 71, 0.35)');
    sunGlow.addColorStop(1, 'rgba(253, 224, 71, 0)');
    ctx.fillStyle = sunGlow;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 54, 0, Math.PI * 2);
    ctx.fill();

    // Rolling green meadow hills
    ctx.fillStyle = 'rgba(134, 239, 172, 0.58)';
    ctx.beginPath();
    ctx.moveTo(0, height);
    ctx.lineTo(0, height * 0.85);
    ctx.quadraticCurveTo(width * 0.32, height * 0.77, width * 0.65, height * 0.86);
    ctx.quadraticCurveTo(width * 0.86, height * 0.91, width, height * 0.84);
    ctx.lineTo(width, height);
    ctx.closePath();
    ctx.fill();

    // Little blooming daisies along the hill
    const flowers = [
      { x: 0.12, y: 0.88, c: '#f472b6' },
      { x: 0.24, y: 0.91, c: '#ffffff' },
      { x: 0.78, y: 0.9, c: '#c084fc' },
      { x: 0.9, y: 0.87, c: '#fb7185' },
    ];
    for (const fl of flowers) {
      const fx = fl.x * width;
      const fy = fl.y * height;
      ctx.fillStyle = fl.c;
      for (let p = 0; p < 5; p++) {
        const a = (p * Math.PI * 2) / 5;
        ctx.beginPath();
        ctx.arc(fx + Math.cos(a) * 5, fy + Math.sin(a) * 5, 3.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(fx, fy, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Two cute animated fluttering butterflies
    const butterflies = [
      { bx: 0.16, by: 0.28, c: 'rgba(244, 114, 182, 0.72)', phase: 0 },
      { bx: 0.84, by: 0.42, c: 'rgba(167, 139, 250, 0.72)', phase: 2.1 },
    ];
    for (const b of butterflies) {
      const x = b.bx * width + Math.sin(timeSec * 0.9 + b.phase) * 14;
      const y = b.by * height + Math.cos(timeSec * 1.3 + b.phase) * 10;
      const flap = 0.55 + 0.45 * Math.abs(Math.sin(timeSec * 7 + b.phase));
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = b.c;
      ctx.beginPath();
      ctx.ellipse(-5 * flap, -2, 6 * flap, 4.5, -0.3, 0, Math.PI * 2);
      ctx.ellipse(5 * flap, -2, 6 * flap, 4.5, 0.3, 0, Math.PI * 2);
      ctx.ellipse(-4 * flap, 4, 4.5 * flap, 3.2, 0.3, 0, Math.PI * 2);
      ctx.ellipse(4 * flap, 4, 4.5 * flap, 3.2, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else if (scene === 'strawberry') {
    // Cute soft polka dots
    ctx.fillStyle = 'rgba(255, 255, 255, 0.46)';
    const step = 46;
    for (let gx = 20; gx < width; gx += step) {
      for (let gy = 20; gy < height; gy += step) {
        const offset = (Math.floor(gy / step) % 2) * (step / 2);
        ctx.beginPath();
        ctx.arc(gx + offset, gy, 5.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Floating cute strawberries & hearts
    const berries = [
      { x: 0.14, y: 0.24 },
      { x: 0.86, y: 0.26 },
      { x: 0.15, y: 0.78 },
      { x: 0.85, y: 0.76 },
    ];
    for (const b of berries) {
      const bx = b.x * width;
      const by = b.y * height + Math.sin(timeSec * 1.2 + b.x * 12) * 5;
      ctx.save();
      ctx.translate(bx, by);
      // Red berry body
      ctx.fillStyle = 'rgba(244, 63, 94, 0.65)';
      ctx.beginPath();
      ctx.moveTo(0, 10);
      ctx.bezierCurveTo(-10, 4, -9, -7, 0, -6);
      ctx.bezierCurveTo(9, -7, 10, 4, 0, 10);
      ctx.fill();
      // Cute green leafy top
      ctx.fillStyle = 'rgba(34, 197, 94, 0.75)';
      ctx.beginPath();
      ctx.ellipse(-3.5, -6.5, 4, 2, -0.4, 0, Math.PI * 2);
      ctx.ellipse(3.5, -6.5, 4, 2, 0.4, 0, Math.PI * 2);
      ctx.fill();
      // Tiny seeds
      ctx.fillStyle = 'rgba(254, 240, 138, 0.85)';
      ctx.beginPath();
      ctx.arc(-2.5, 0, 1, 0, Math.PI * 2);
      ctx.arc(2.5, 0.5, 1, 0, Math.PI * 2);
      ctx.arc(0, 4.5, 1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  ctx.restore();
}

export function drawBackground(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  bgThemeId: BgThemeId,
  timeSec: number,
  transparentBase = false
): void {
  const theme = getBgTheme(bgThemeId);

  if (transparentBase) {
    ctx.clearRect(0, 0, width, height);
  } else {
    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, theme.topColor);
    grad.addColorStop(0.55, theme.midColor);
    grad.addColorStop(1, theme.bottomColor);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  }

  // Soft radial ambient glow behind the board
  const glow = ctx.createRadialGradient(
    width * 0.5,
    height * 0.42,
    10,
    width * 0.5,
    height * 0.42,
    Math.max(width, height) * 0.65
  );
  glow.addColorStop(0, theme.accentGlow);
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  // Soft fluffy pastel clouds on light themes without a full illustrated backdrop
  if (theme.isLight && !theme.bgImage && theme.scene !== 'strawberry') {
    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
    const clouds = [
      { cx: width * 0.18 + Math.sin(timeSec * 0.15) * 14, cy: height * 0.16, r: 44 },
      { cx: width * 0.82 + Math.cos(timeSec * 0.12) * 16, cy: height * 0.22, r: 52 },
      { cx: width * 0.5 + Math.sin(timeSec * 0.1 + 1.5) * 18, cy: height * 0.86, r: 64 },
    ];
    for (const c of clouds) {
      ctx.beginPath();
      ctx.arc(c.cx, c.cy, c.r, 0, Math.PI * 2);
      ctx.arc(c.cx - c.r * 0.65, c.cy + c.r * 0.16, c.r * 0.72, 0, Math.PI * 2);
      ctx.arc(c.cx + c.r * 0.68, c.cy + c.r * 0.18, c.r * 0.68, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Playful illustrated scenery for themed worlds
  if (theme.scene) {
    drawPlayfulScene(ctx, theme.scene, width, height, timeSec);
  }

  // Animated ambient particles
  ctx.save();
  for (const m of AMBIENT_MOTES) {
    let x = m.nx * width + Math.sin(timeSec * 0.7 + m.phase) * m.drift;
    let y: number;
    if (theme.particleType === 'bubbles') {
      y = ((m.ny - timeSec * m.speed * 1.6) % 1 + 1) % 1 * height;
    } else if (theme.particleType === 'petals') {
      y = ((m.ny + timeSec * m.speed * 1.4) % 1) * height;
      x = ((m.nx + timeSec * m.speed * 0.4) % 1) * width + Math.sin(timeSec + m.phase) * 14;
    } else {
      y = m.ny * height + Math.cos(timeSec * 0.5 + m.phase) * 14;
    }

    const pulse = 0.55 + 0.45 * Math.sin(timeSec * 1.4 + m.phase);
    ctx.globalAlpha = pulse * 0.85;
    ctx.fillStyle = theme.particleColor;

    if (theme.particleType === 'bubbles') {
      ctx.strokeStyle = theme.particleColor;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(x, y, m.size, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.beginPath();
      ctx.arc(x - m.size * 0.3, y - m.size * 0.3, m.size * 0.25, 0, Math.PI * 2);
      ctx.fill();
    } else if (theme.particleType === 'petals') {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(timeSec * 0.8 + m.phase);
      ctx.beginPath();
      ctx.ellipse(0, 0, m.size * 1.1, m.size * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (theme.particleType === 'fireflies') {
      ctx.fillStyle = `${theme.particleColor}44`;
      ctx.beginPath();
      ctx.arc(x, y, m.size * 1.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = theme.particleColor;
      ctx.beginPath();
      ctx.arc(x, y, m.size * 0.55, 0, Math.PI * 2);
      ctx.fill();
    } else if (theme.particleType === 'sparkles') {
      // Twinkling 4-point pastel fairy stars
      const r = m.size * 1.15;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.sin(timeSec * 0.6 + m.phase) * 0.35);
      ctx.fillStyle = m.size > 6 ? 'rgba(255, 255, 255, 0.82)' : theme.particleColor;
      ctx.beginPath();
      for (let k = 0; k < 4; k++) {
        const a = (k * Math.PI) / 2;
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        ctx.lineTo(
          Math.cos(a + Math.PI / 4) * (r * 0.28),
          Math.sin(a + Math.PI / 4) * (r * 0.28)
        );
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else {
      // Soft radial-gradient bokeh orbs & twinkling starlight
      const orbR = m.size * (theme.particleType === 'bokeh' ? 3.4 : 1.4);
      const orb = ctx.createRadialGradient(x, y, 0, x, y, orbR);
      orb.addColorStop(0, theme.particleColor);
      orb.addColorStop(0.55, theme.particleColor);
      orb.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = orb;
      ctx.beginPath();
      ctx.arc(x, y, orbR, 0, Math.PI * 2);
      ctx.fill();

      // Subtle starlight pinpoint on half the motes
      if (theme.particleType === 'bokeh' && m.size < 6) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
        ctx.beginPath();
        ctx.arc(x, y, 1.1, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.restore();
}

function drawLiquidSegments(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  tube: readonly number[],
  capacity: number,
  extraColor: number | null,
  extraUnits: number,
  waveAmp: number,
  timeSec: number,
  colorblind: boolean,
  tiltAngleRad = 0,
  hiddenBelowIndex = 0
): void {
  const pad = 4;
  const innerW = w - pad * 2;
  const topMargin = h * 0.14;
  const innerH = h - pad * 2 - topMargin;
  const unitH = innerH / capacity;
  const baseBottom = y + h - pad;

  const totalUnits = tube.length + extraUnits;
  if (totalUnits <= 0.001) return;

  // When tilted during pour, expand draw width & apply subtle counter-tilt so liquid stays level with gravity
  ctx.save();
  if (Math.abs(tiltAngleRad) > 0.01) {
    const surfaceY = baseBottom - totalUnits * unitH;
    const pivotX = x + w / 2;
    ctx.translate(pivotX, surfaceY);
    ctx.rotate(-tiltAngleRad * 0.65);
    ctx.translate(-pivotX, -surfaceY);
  }

  const expandX = Math.abs(tiltAngleRad) > 0.01 ? w * 0.9 : 0;
  const drawX = x + pad - expandX;
  const drawW = innerW + expandX * 2;

  const drawBand = (colorId: number, bottomUnits: number, heightUnits: number, isTop: boolean) => {
    const def = getLiquidColor(colorId);
    const segBottom = baseBottom - bottomUnits * unitH;
    const segTop = baseBottom - (bottomUnits + heightUnits) * unitH;
    const segH = segBottom - segTop + 1.5;

    // Soft translucent cylindrical depth gradient (juicy liquid, not harsh metallic stripe)
    const hGrad = ctx.createLinearGradient(x + pad, 0, x + pad + innerW, 0);
    hGrad.addColorStop(0, def.dark);
    hGrad.addColorStop(0.18, def.base);
    hGrad.addColorStop(0.45, def.base);
    hGrad.addColorStop(0.72, def.light);
    hGrad.addColorStop(0.88, def.base);
    hGrad.addColorStop(1, def.dark);

    ctx.fillStyle = hGrad;

    if (isTop) {
      // Draw wavy meniscus at top surface
      ctx.beginPath();
      ctx.moveTo(drawX, segBottom + 1);
      ctx.lineTo(drawX, segTop);
      const steps = 12;
      for (let s = 0; s <= steps; s++) {
        const sx = drawX + (drawW * s) / steps;
        const wave =
          Math.sin((s / steps) * Math.PI * 2 + timeSec * 5.2) * waveAmp +
          Math.cos((s / steps) * Math.PI * 3 - timeSec * 3.4) * (waveAmp * 0.4);
        ctx.lineTo(sx, segTop + wave);
      }
      ctx.lineTo(drawX + drawW, segBottom + 1);
      ctx.closePath();
      ctx.fill();

      // Subtle 3D oval meniscus top surface when upright
      if (Math.abs(tiltAngleRad) < 0.08) {
        ctx.save();
        ctx.fillStyle = def.light;
        ctx.globalAlpha = 0.45;
        ctx.beginPath();
        ctx.ellipse(x + w / 2, segTop + 1, innerW * 0.48, 3.6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Bright top surface meniscus highlight
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.48)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      for (let s = 0; s <= steps; s++) {
        const sx = drawX + (drawW * s) / steps;
        const wave =
          Math.sin((s / steps) * Math.PI * 2 + timeSec * 5.2) * waveAmp +
          Math.cos((s / steps) * Math.PI * 3 - timeSec * 3.4) * (waveAmp * 0.4);
        if (s === 0) ctx.moveTo(sx, segTop + wave + 0.5);
        else ctx.lineTo(sx, segTop + wave + 0.5);
      }
      ctx.stroke();
    } else {
      ctx.fillRect(drawX, segTop, drawW, segH);
      // Soft liquid-to-liquid boundary highlight
      ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.fillRect(drawX, segTop, drawW, 1.2);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.1)';
      ctx.fillRect(drawX, segTop + 1.2, drawW, 1);
    }

    // Colorblind / Symbol Assist badge
    if (colorblind && heightUnits >= 0.6 && Math.abs(tiltAngleRad) < 0.15) {
      const centerY = segTop + (segBottom - segTop) * 0.5;
      const centerX = x + w / 2;
      const fontSize = Math.max(10, Math.min(15, Math.min(innerW * 0.4, unitH * 0.55)));
      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.48)';
      ctx.beginPath();
      ctx.arc(centerX, centerY, fontSize * 0.62, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.font = `700 ${fontSize}px 'Fredoka', 'Nunito', ui-rounded, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(def.symbol, centerX, centerY + 0.5);
      ctx.restore();
    }
  };

  const drawMysteryBand = (bottomUnits: number) => {
    const segBottom = baseBottom - bottomUnits * unitH;
    const segTop = baseBottom - (bottomUnits + 1) * unitH;
    const segH = segBottom - segTop + 1.5;

    const mGrad = ctx.createLinearGradient(x + pad, 0, x + pad + innerW, 0);
    mGrad.addColorStop(0, '#334155');
    mGrad.addColorStop(0.5, '#475569');
    mGrad.addColorStop(1, '#1e293b');
    ctx.fillStyle = mGrad;
    ctx.fillRect(drawX, segTop, drawW, segH);

    // Subtle divider line
    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.fillRect(drawX, segTop, drawW, 1.2);

    if (Math.abs(tiltAngleRad) < 0.25) {
      const centerY = segTop + (segBottom - segTop) * 0.5;
      const centerX = x + w / 2;
      const fontSize = Math.max(11, Math.min(16, Math.min(innerW * 0.44, unitH * 0.58)));
      ctx.save();
      ctx.fillStyle = 'rgba(226, 232, 240, 0.88)';
      ctx.font = `700 ${fontSize}px 'Fredoka', 'Nunito', ui-rounded, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('?', centerX, centerY + 0.5);
      ctx.restore();
    }
  };

  // Merge contiguous colors for cleaner segments (and per-unit symbols if colorblind)
  for (let u = 0; u < tube.length; u++) {
    if (u < hiddenBelowIndex) {
      drawMysteryBand(u);
      continue;
    }
    const isTopSegment = u === tube.length - 1 && (extraColor === null || extraUnits <= 0);
    drawBand(tube[u], u, 1, isTopSegment);
  }

  if (extraColor !== null && extraUnits > 0.001) {
    drawBand(extraColor, tube.length, extraUnits, true);
  }

  ctx.restore();
}

function drawBottleGlassChrome(
  ctx: CanvasRenderingContext2D,
  shape: BottleShapeId,
  x: number,
  y: number,
  w: number,
  h: number,
  isSelected: boolean,
  isSolved: boolean,
  corkProgress: number | null,
  isLightBg = false
): void {
  const cx = x + w / 2;
  const mouthW = getMouthWidth(shape, w);
  const mouthX = cx - mouthW / 2;

  // Left vertical specular glass highlight
  ctx.save();
  traceBottlePath(ctx, shape, x, y, w, h, 2);
  ctx.clip();

  const leftHighlight = ctx.createLinearGradient(x, y, x + w * 0.34, y);
  leftHighlight.addColorStop(0, 'rgba(255, 255, 255, 0.03)');
  leftHighlight.addColorStop(0.45, 'rgba(255, 255, 255, 0.24)');
  leftHighlight.addColorStop(0.75, 'rgba(255, 255, 255, 0.04)');
  leftHighlight.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = leftHighlight;
  ctx.fillRect(x + 3, y + 6, w * 0.32, h - 14);

  // Right subtle rim bounce light
  const rightHighlight = ctx.createLinearGradient(x + w * 0.78, y, x + w, y);
  rightHighlight.addColorStop(0, 'rgba(255, 255, 255, 0)');
  rightHighlight.addColorStop(0.65, 'rgba(255, 255, 255, 0.14)');
  rightHighlight.addColorStop(1, 'rgba(255, 255, 255, 0.02)');
  ctx.fillStyle = rightHighlight;
  ctx.fillRect(x + w * 0.78, y + 8, w * 0.22, h - 18);

  // Bottom curved glass reflection
  ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.beginPath();
  ctx.ellipse(cx, y + h - 7, w * 0.26, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Glass outline stroke
  traceBottlePath(ctx, shape, x, y, w, h, 0);
  ctx.lineWidth = isSelected ? 2.8 : 2;
  ctx.strokeStyle = isSelected
    ? isLightBg
      ? '#0284c7'
      : '#7dd3fc'
    : isSolved
      ? isLightBg
        ? '#16a34a'
        : 'rgba(134, 239, 172, 0.85)'
      : isLightBg
        ? 'rgba(51, 65, 85, 0.54)'
        : 'rgba(226, 232, 240, 0.48)';
  ctx.stroke();

  // Glass rim / lip collar at top
  const rimW = mouthW + 8;
  const rimH = 7.5;
  const rimX = mouthX - 4;
  const rimY = y - 3.5;

  const rimGrad = ctx.createLinearGradient(rimX, rimY, rimX + rimW, rimY);
  if (isSelected) {
    rimGrad.addColorStop(0, '#0ea5e9');
    rimGrad.addColorStop(0.5, '#e0f2fe');
    rimGrad.addColorStop(1, '#0ea5e9');
  } else if (isLightBg) {
    rimGrad.addColorStop(0, 'rgba(148, 163, 184, 0.55)');
    rimGrad.addColorStop(0.45, 'rgba(255, 255, 255, 0.92)');
    rimGrad.addColorStop(1, 'rgba(148, 163, 184, 0.5)');
  } else {
    rimGrad.addColorStop(0, 'rgba(203, 213, 225, 0.42)');
    rimGrad.addColorStop(0.4, 'rgba(255, 255, 255, 0.72)');
    rimGrad.addColorStop(1, 'rgba(148, 163, 184, 0.38)');
  }

  ctx.beginPath();
  ctx.roundRect(rimX, rimY, rimW, rimH, 4);
  ctx.fillStyle = rimGrad;
  ctx.fill();
  ctx.strokeStyle = isLightBg
    ? 'rgba(71, 85, 105, 0.35)'
    : 'rgba(255, 255, 255, 0.35)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Cork / crystal seal when solved!
  if (isSolved && corkProgress !== null) {
    const ease = easeOutBack(corkProgress);
    const corkW = Math.max(14, mouthW * 0.72);
    const corkH = 13;
    const targetCorkY = y - corkH * 0.65;
    const corkY = targetCorkY - (1 - ease) * 26;

    ctx.save();
    ctx.globalAlpha = Math.min(1, corkProgress * 2.2);
    const corkGrad = ctx.createLinearGradient(cx - corkW / 2, corkY, cx + corkW / 2, corkY);
    corkGrad.addColorStop(0, '#b45309');
    corkGrad.addColorStop(0.45, '#f59e0b');
    corkGrad.addColorStop(1, '#92400e');

    ctx.beginPath();
    ctx.moveTo(cx - corkW * 0.52, corkY);
    ctx.lineTo(cx + corkW * 0.52, corkY);
    ctx.lineTo(cx + corkW * 0.4, corkY + corkH);
    ctx.lineTo(cx - corkW * 0.4, corkY + corkH);
    ctx.closePath();
    ctx.fillStyle = corkGrad;
    ctx.fill();
    ctx.strokeStyle = 'rgba(254, 243, 199, 0.65)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Golden seal glint
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.fillRect(cx - corkW * 0.25, corkY + 2, 3, corkH - 5);
    ctx.restore();
  }
}

export function renderWaterSortScene(
  ctx: CanvasRenderingContext2D,
  state: RenderState
): void {
  ctx.save();
  ctx.scale(state.dpr, state.dpr);

  // 1. Transparent canvas so illustrated root backdrop shines + animated sparkles/bubbles on top
  drawBackground(ctx, state.width, state.height, state.bgTheme, state.timeSec, true);

  // 1b. Subtle illuminated shelf/pedestal glow under each row of bottles
  const isLightBg = Boolean(getBgTheme(state.bgTheme).isLight);
  if (state.tubeRects.length > 0) {
    const rowBottoms = new Set<number>();
    for (const r of state.tubeRects) {
      rowBottoms.add(Math.round(r.y + r.h));
    }
    ctx.save();
    for (const rowY of rowBottoms) {
      const shelfGrad = ctx.createRadialGradient(
        state.width / 2,
        rowY + 12,
        10,
        state.width / 2,
        rowY + 12,
        Math.min(state.width * 0.46, 280)
      );
      if (isLightBg) {
        shelfGrad.addColorStop(0, 'rgba(255, 255, 255, 0.58)');
        shelfGrad.addColorStop(0.7, 'rgba(255, 255, 255, 0.18)');
        shelfGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      } else {
        shelfGrad.addColorStop(0, 'rgba(148, 163, 184, 0.14)');
        shelfGrad.addColorStop(0.7, 'rgba(148, 163, 184, 0.04)');
        shelfGrad.addColorStop(1, 'rgba(148, 163, 184, 0)');
      }
      ctx.fillStyle = shelfGrad;
      ctx.beginPath();
      ctx.ellipse(
        state.width / 2,
        rowY + 12,
        Math.min(state.width * 0.46, 280),
        14,
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
    ctx.restore();
  }

  // 2. Non-pouring bottles
  for (let i = 0; i < state.tubes.length; i++) {
    if (state.pourAnim && state.pourAnim.fromIndex === i) continue;
    drawStaticBottle(ctx, state, i);
    // Golden Padlock overlay on locked bonus tubes!
    if (state.lockedTubeIndex === i && state.tubeRects[i]) {
      const r = state.tubeRects[i];
      const cx = r.x + r.w / 2;
      const cy = r.y + r.h * 0.52;
      const lw = Math.min(28, r.w * 0.54);
      const lh = lw * 0.82;
      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.42)';
      traceBottlePath(ctx, state.bottleShape, r.x, r.y, r.w, r.h, 2);
      ctx.fill();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy - lh * 0.45, lw * 0.3, Math.PI, 0);
      ctx.stroke();
      ctx.fillStyle = '#f59e0b';
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(cx - lw / 2, cy - lh * 0.45, lw, lh, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#451a03';
      ctx.beginPath();
      ctx.arc(cx, cy - lh * 0.04, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // 2b. Animated Hint arc arrow between recommended source & target bottles
  if (state.hintMove && !state.pourAnim) {
    const fromR = state.tubeRects[state.hintMove.from];
    const toR = state.tubeRects[state.hintMove.to];
    if (fromR && toR) {
      const pulse = 0.72 + 0.28 * Math.sin(state.timeSec * 6.5);
      const sx = fromR.x + fromR.w / 2;
      const sy = fromR.y - 12;
      const ex = toR.x + toR.w / 2;
      const ey = toR.y - 12;
      const midX = (sx + ex) / 2;
      const midY = Math.min(sy, ey) - Math.min(54, Math.max(26, Math.abs(ex - sx) * 0.24));

      ctx.save();
      ctx.globalAlpha = pulse;
      ctx.strokeStyle = isLightBg ? '#d97706' : '#fbbf24';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.setLineDash([7, 6]);
      ctx.lineDashOffset = -state.timeSec * 28;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo(midX, midY, ex, ey);
      ctx.stroke();
      ctx.setLineDash([]);

      // Arrowhead at target lip
      const angle = Math.atan2(ey - midY, ex - midX);
      const headLen = 10;
      ctx.fillStyle = isLightBg ? '#d97706' : '#fbbf24';
      ctx.beginPath();
      ctx.moveTo(ex, ey);
      ctx.lineTo(
        ex - headLen * Math.cos(angle - Math.PI / 6),
        ey - headLen * Math.sin(angle - Math.PI / 6)
      );
      ctx.lineTo(
        ex - headLen * Math.cos(angle + Math.PI / 6),
        ey - headLen * Math.sin(angle + Math.PI / 6)
      );
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  // 3. Pouring stream & tilted source bottle on top
  if (state.pourAnim) {
    drawPouringBottle(ctx, state, state.pourAnim);
  }

  // 4. Particles (sparkles & confetti)
  for (const p of state.particles) {
    const alpha = Math.max(0, 1 - p.life / p.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rotation);
    ctx.fillStyle = p.color;

    if (p.shape === 'confetti') {
      ctx.fillRect(-p.size, -p.size * 0.5, p.size * 2, p.size);
    } else if (p.shape === 'star') {
      const r = p.size * 1.3;
      ctx.beginPath();
      for (let k = 0; k < 4; k++) {
        const a = (k * Math.PI) / 2;
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        ctx.lineTo(Math.cos(a + Math.PI / 4) * (r * 0.35), Math.sin(a + Math.PI / 4) * (r * 0.35));
      }
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.restore();
}

function drawStaticBottle(
  ctx: CanvasRenderingContext2D,
  state: RenderState,
  index: number
): void {
  const rect = state.tubeRects[index];
  if (!rect) return;

  const tube = state.tubes[index];
  const isSelected = state.selectedIndex === index;
  const solved = isTubeFullSolved(tube, state.capacity);
  const corkAnim = state.corkAnims.get(index);

  let offsetX = 0;
  let offsetY = 0;

  if (isSelected) {
    const lift = easeOutBack(state.selectAnimProgress);
    const bob = Math.sin(state.timeSec * 4.8) * 3.2;
    offsetY = -26 * lift + bob;
  }

  if (state.shake && state.shake.tubeIndex === index) {
    offsetX = Math.sin((state.shake.timeLeft / 260) * Math.PI * 6) * 6.5;
  }

  const x = rect.x + offsetX;
  const y = rect.y + offsetY;
  const { w, h } = rect;

  const isLightBg = Boolean(getBgTheme(state.bgTheme).isLight);

  // Drop shadow on floor below bottle
  ctx.save();
  const shadowScale = isSelected ? 0.82 : 1;
  ctx.fillStyle = isLightBg ? 'rgba(100, 116, 139, 0.22)' : 'rgba(0, 0, 0, 0.34)';
  ctx.beginPath();
  ctx.ellipse(
    rect.x + w / 2,
    rect.y + h + 9,
    w * 0.44 * shadowScale,
    5.5 * shadowScale,
    0,
    0,
    Math.PI * 2
  );
  ctx.fill();
  ctx.restore();

  // Filling state if this bottle is the pour target
  let extraColor: number | null = null;
  let extraUnits = 0;
  let waveAmp = isSelected ? 2.2 : 1.0;

  if (state.pourAnim && state.pourAnim.toIndex === index) {
    const pourT = Math.min(1, Math.max(0, (state.pourAnim.progress - 0.22) / 0.58));
    extraColor = state.pourAnim.color;
    extraUnits = state.pourAnim.count * pourT;
    if (pourT > 0 && pourT < 1) {
      waveAmp = 3.2;
    }
  }

  ctx.save();

  // Outer luminous halo for selected, hinted, or solved bottles (fast stroked aura — ZERO shadowBlur!)
  const isHintFrom = state.hintMove?.from === index;
  const isHintTo = state.hintMove?.to === index;
  if (isSelected || solved || isHintFrom || isHintTo) {
    const glowPulse = 0.5 + 0.5 * Math.sin(state.timeSec * 6.5);
    const haloColor = isSelected
      ? isLightBg
        ? `rgba(14, 165, 233, ${0.28 + glowPulse * 0.16})`
        : `rgba(56, 189, 248, ${0.34 + glowPulse * 0.18})`
      : isHintFrom || isHintTo
        ? `rgba(245, 158, 11, ${0.32 + glowPulse * 0.16})`
        : 'rgba(34, 197, 94, 0.28)';
    traceBottlePath(ctx, state.bottleShape, x, y, w, h, -2);
    ctx.strokeStyle = haloColor;
    ctx.lineWidth = isSelected ? 9 : 7;
    ctx.stroke();
  }

  // Bottle interior backdrop (deep translucent royal alchemy glass so bright potions pop!)
  traceBottlePath(ctx, state.bottleShape, x, y, w, h, 0);
  ctx.fillStyle = isLightBg
    ? 'rgba(255, 255, 255, 0.42)'
    : 'rgba(12, 16, 52, 0.62)';
  ctx.fill();

  // Clipped liquid inside bottle
  ctx.save();
  traceBottlePath(ctx, state.bottleShape, x, y, w, h, 3);
  ctx.clip();

  drawLiquidSegments(
    ctx,
    x,
    y,
    w,
    h,
    tube,
    state.capacity,
    extraColor,
    extraUnits,
    waveAmp,
    state.timeSec + index * 0.7,
    state.colorblind,
    0,
    state.revealedFrom ? (state.revealedFrom[index] ?? 0) : 0
  );

  // Splash ripple ring when receiving pour
  for (const r of state.ripples) {
    if (r.tubeIndex !== index) continue;
    const totalUnits = tube.length + extraUnits;
    const pad = 4;
    const topMargin = h * 0.14;
    const innerH = h - pad * 2 - topMargin;
    const surfaceY = y + h - pad - (totalUnits / state.capacity) * innerH;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - r.progress);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(
      x + w / 2,
      surfaceY,
      (w * 0.12 + w * 0.34 * r.progress),
      2 + 2.5 * r.progress,
      0,
      0,
      Math.PI * 2
    );
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();

  // Glass chrome, specular highlights, rim, and solved cork seal
  drawBottleGlassChrome(
    ctx,
    state.bottleShape,
    x,
    y,
    w,
    h,
    isSelected,
    solved,
    solved ? (corkAnim ? corkAnim.progress : 1) : null,
    isLightBg
  );

  // Pulsing rim halo on selected bottle
  if (isSelected) {
    const haloPulse = 0.55 + 0.45 * Math.sin(state.timeSec * 7.5);
    const mouthW = getMouthWidth(state.bottleShape, w);
    ctx.save();
    ctx.strokeStyle = isLightBg
      ? `rgba(2, 132, 199, ${0.55 + haloPulse * 0.4})`
      : `rgba(125, 211, 252, ${0.6 + haloPulse * 0.4})`;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y, mouthW * 0.62 + haloPulse * 3, 5 + haloPulse * 1.5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

function drawPouringBottle(
  ctx: CanvasRenderingContext2D,
  state: RenderState,
  anim: PourAnimation
): void {
  const srcRect = state.tubeRects[anim.fromIndex];
  const dstRect = state.tubeRects[anim.toIndex];
  if (!srcRect || !dstRect) return;

  const t = anim.progress;
  const pourDir = dstRect.x >= srcRect.x ? 1 : -1;

  // Target mouth center
  const dstMouthX = dstRect.x + dstRect.w / 2;
  const dstMouthY = dstRect.y;

  // Hover position so the tilted source lip aligns directly over target mouth
  const hoverX = dstMouthX - pourDir * (srcRect.w * 0.56) - srcRect.w / 2;
  const hoverY = Math.max(12, dstMouthY - srcRect.h * 0.32);

  let moveFactor: number;
  let tiltFactor: number;
  let arcLift = 0;

  if (t < 0.22) {
    const p = t / 0.22;
    moveFactor = easeInOutCubic(p);
    tiltFactor = easeInOutCubic(Math.max(0, (p - 0.2) / 0.8));
    arcLift = Math.sin(p * Math.PI) * 26;
  } else if (t < 0.82) {
    moveFactor = 1;
    tiltFactor = 1;
  } else {
    const p = (t - 0.82) / 0.18;
    moveFactor = 1 - easeInOutCubic(p);
    tiltFactor = 1 - easeInOutCubic(Math.min(1, p * 1.25));
    arcLift = Math.sin(p * Math.PI) * 16;
  }

  const curX = srcRect.x + (hoverX - srcRect.x) * moveFactor;
  const curY = srcRect.y + (hoverY - srcRect.y) * moveFactor - arcLift;
  const angle = pourDir * tiltFactor * 1.28; // ~73 degrees

  const drainT = Math.min(1, Math.max(0, (t - 0.22) / 0.58));
  const liquidDef = getLiquidColor(anim.color);

  // 1. Animated liquid stream from tilted lip into destination tube
  if (t >= 0.22 && t <= 0.82) {
    const streamOpacity =
      t < 0.26 ? (t - 0.22) / 0.04 : t > 0.78 ? (0.82 - t) / 0.04 : 1;
    const targetFillUnits = anim.targetStartLen + anim.count * drainT;
    const pad = 4;
    const topMargin = dstRect.h * 0.14;
    const innerH = dstRect.h - pad * 2 - topMargin;
    const streamEndY = dstRect.y + dstRect.h - pad - (targetFillUnits / state.capacity) * innerH;

    // Lip position after rotation around top center
    const mouthW = getMouthWidth(state.bottleShape, srcRect.w);
    const pivotX = curX + srcRect.w / 2;
    const pivotY = curY;
    const lipLocalX = pourDir * (mouthW * 0.42);
    const lipX = pivotX + lipLocalX * Math.cos(angle);
    const lipY = pivotY + lipLocalX * Math.sin(angle);

    const streamWidth = Math.max(5.5, dstRect.w * 0.15);

    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, streamOpacity));
    ctx.strokeStyle = liquidDef.base;
    ctx.lineWidth = streamWidth;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(lipX, lipY);
    ctx.quadraticCurveTo(dstMouthX, lipY + 12, dstMouthX, streamEndY);
    ctx.stroke();

    // Glossy inner stream highlight
    ctx.strokeStyle = liquidDef.light;
    ctx.lineWidth = streamWidth * 0.34;
    ctx.beginPath();
    ctx.moveTo(lipX - pourDir * 1, lipY);
    ctx.quadraticCurveTo(dstMouthX - 1, lipY + 12, dstMouthX - 1, streamEndY);
    ctx.stroke();

    // Live splash droplets, foam crown & rising bubbles at landing surface!
    const splashPhase = state.timeSec * 18;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(
      dstMouthX,
      streamEndY,
      streamWidth * (1.15 + 0.25 * Math.sin(splashPhase)),
      3.2,
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();

    for (let d = 0; d < 5; d++) {
      const cyc = (splashPhase * 0.35 + d * 0.21) % 1;
      const spread = (d - 2) * (dstRect.w * 0.13);
      const dx = dstMouthX + spread * cyc;
      const dy = streamEndY - Math.sin(cyc * Math.PI) * (9 + (d % 2) * 5);
      ctx.fillStyle = d % 2 === 0 ? liquidDef.light : '#ffffff';
      ctx.beginPath();
      ctx.arc(dx, dy, 1.8 + (1 - cyc) * 1.4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Tiny rising effervescent bubbles inside the receiving liquid
    for (let b = 0; b < 4; b++) {
      const bCyc = (state.timeSec * 2.6 + b * 0.27) % 1;
      const bx = dstMouthX + Math.sin(b * 2.3 + state.timeSec * 5) * (dstRect.w * 0.22);
      const by = Math.min(dstRect.y + dstRect.h - 10, streamEndY + 18 * (1 - bCyc));
      ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
      ctx.beginPath();
      ctx.arc(bx, by, 1.4 + (b % 2) * 0.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 2. Draw tilted source bottle
  const srcTube = state.tubes[anim.fromIndex];
  const remainingBaseCount = Math.max(0, anim.sourceStartLen - anim.count);
  const baseTube = srcTube.slice(0, remainingBaseCount);
  const drainingUnits = anim.count * (1 - drainT);

  const pivotX = curX + srcRect.w / 2;
  const pivotY = curY;

  ctx.save();
  ctx.translate(pivotX, pivotY);
  ctx.rotate(angle);
  ctx.translate(-pivotX, -pivotY);

  // Interior glass
  const isLightBg = Boolean(getBgTheme(state.bgTheme).isLight);
  traceBottlePath(ctx, state.bottleShape, curX, curY, srcRect.w, srcRect.h, 0);
  ctx.fillStyle = isLightBg
    ? 'rgba(255, 255, 255, 0.46)'
    : 'rgba(15, 23, 42, 0.48)';
  ctx.fill();

  // Clipped liquid draining with gravity-level tilt
  ctx.save();
  traceBottlePath(ctx, state.bottleShape, curX, curY, srcRect.w, srcRect.h, 3);
  ctx.clip();

  drawLiquidSegments(
    ctx,
    curX,
    curY,
    srcRect.w,
    srcRect.h,
    baseTube,
    state.capacity,
    drainingUnits > 0.01 ? anim.color : null,
    drainingUnits,
    2.4,
    state.timeSec,
    state.colorblind,
    angle,
    state.revealedFrom ? (state.revealedFrom[anim.fromIndex] ?? 0) : 0
  );

  ctx.restore();

  // Bottle glass chrome
  drawBottleGlassChrome(
    ctx,
    state.bottleShape,
    curX,
    curY,
    srcRect.w,
    srcRect.h,
    true,
    false,
    null,
    isLightBg
  );

  ctx.restore();
}

/**
 * Renders a crisp miniature preview of a bottle shape + background theme
 * for the Home hero display and Theme Picker cards.
 */
export function drawBottlePreview(
  canvas: HTMLCanvasElement,
  shape: BottleShapeId,
  bgTheme: BgThemeId,
  sampleTube: readonly number[] = [0, 1, 2, 3],
  capacity = 4,
  transparentBg = false
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const cssW = canvas.clientWidth || 72;
  const cssH = canvas.clientHeight || 96;
  if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
  }

  ctx.save();
  ctx.scale(dpr, dpr);
  if (transparentBg) {
    ctx.clearRect(0, 0, cssW, cssH);
  } else {
    drawBackground(ctx, cssW, cssH, bgTheme, 1.2);
  }

  const bottleH = transparentBg ? cssH * 0.8 : cssH * 0.72;
  const bottleW = Math.min(cssW * (transparentBg ? 0.56 : 0.44), bottleH * 0.42);
  const x = (cssW - bottleW) / 2;
  const y = (cssH - bottleH) / 2 + 2;

  const isLightBg = Boolean(getBgTheme(bgTheme).isLight);

  // Shadow
  ctx.fillStyle = isLightBg ? 'rgba(100, 116, 139, 0.22)' : 'rgba(0,0,0,0.32)';
  ctx.beginPath();
  ctx.ellipse(cssW / 2, y + bottleH + 5, bottleW * 0.42, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();

  traceBottlePath(ctx, shape, x, y, bottleW, bottleH, 0);
  ctx.fillStyle = isLightBg
    ? 'rgba(255, 255, 255, 0.44)'
    : 'rgba(15, 23, 42, 0.46)';
  ctx.fill();

  ctx.save();
  traceBottlePath(ctx, shape, x, y, bottleW, bottleH, 2.5);
  ctx.clip();
  drawLiquidSegments(
    ctx,
    x,
    y,
    bottleW,
    bottleH,
    sampleTube,
    capacity,
    null,
    0,
    1.1,
    1.2,
    false,
    0
  );
  ctx.restore();

  drawBottleGlassChrome(
    ctx,
    shape,
    x,
    y,
    bottleW,
    bottleH,
    false,
    false,
    null,
    isLightBg
  );
  ctx.restore();
}
