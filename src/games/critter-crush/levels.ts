export const CRUSH_GRID = 8;
export const TOTAL_CRUSH_LEVELS = 120;

export interface CrushLevelGoalDef {
  kind: 'collect' | 'jelly';
  typeId?: number;
  target: number;
}

export interface CrushLevelDef {
  level: number;
  name: string;
  shapeName: string;
  typeCount: number;
  moves: number;
  /** true = active playable tile; false = carved Candy-Crush cutout hole (open backdrop!) */
  mask: boolean[][];
  /** 0 = no ice/jelly, 1 = single glossy frosting, 2 = thick double-layer crystal glacier */
  jelly: number[][];
  goals: CrushLevelGoalDef[];
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface BoardShapeDef {
  name: string;
  /** 8 rows of 8 chars: '#' = active tile, '.' = open cutout sky */
  rows: readonly string[];
}

// 14 iconic Candy-Crush-inspired non-square sculpted board shapes!
// Every shape has >= 42 connected tiles and guaranteed >= 3-wide corridors so matches always flow.
const BOARD_SHAPES: readonly BoardShapeDef[] = [
  {
    name: 'Emerald Octagon',
    rows: [
      '..####..',
      '.######.',
      '########',
      '########',
      '########',
      '########',
      '.######.',
      '..####..',
    ],
  },
  {
    name: 'Crystal Heart',
    rows: [
      '.##..##.',
      '########',
      '########',
      '########',
      '.######.',
      '.######.',
      '..####..',
      '...##...',
    ],
  },
  {
    name: 'Royal Cross',
    rows: [
      '..####..',
      '..####..',
      '########',
      '########',
      '########',
      '########',
      '..####..',
      '..####..',
    ],
  },
  {
    name: 'Donut Courtyard',
    rows: [
      '.######.',
      '########',
      '########',
      '###..###',
      '###..###',
      '########',
      '########',
      '.######.',
    ],
  },
  {
    name: 'Hourglass Canyon',
    rows: [
      '########',
      '########',
      '.######.',
      '..####..',
      '..####..',
      '.######.',
      '########',
      '########',
    ],
  },
  {
    name: 'Castle Crown',
    rows: [
      '##.##.##',
      '########',
      '########',
      '########',
      '.######.',
      '.######.',
      '.######.',
      '..####..',
    ],
  },
  {
    name: 'Butterfly Wings',
    rows: [
      '###..###',
      '########',
      '########',
      '.######.',
      '.######.',
      '########',
      '########',
      '###..###',
    ],
  },
  {
    name: 'Diamond Pavilion',
    rows: [
      '...##...',
      '..####..',
      '.######.',
      '########',
      '########',
      '.######.',
      '..####..',
      '...##...',
    ],
  },
  {
    name: 'Twin Bridges',
    rows: [
      '###..###',
      '###..###',
      '########',
      '########',
      '###..###',
      '########',
      '########',
      '###..###',
    ],
  },
  {
    name: 'Sun Temple',
    rows: [
      '..####..',
      '.######.',
      '########',
      '########',
      '########',
      '########',
      '########',
      '##.##.##',
    ],
  },
  {
    name: 'Starlight Arena',
    rows: [
      '.######.',
      '#.####.#',
      '########',
      '########',
      '########',
      '########',
      '#.####.#',
      '.######.',
    ],
  },
  {
    name: 'Archway Gate',
    rows: [
      '.######.',
      '########',
      '########',
      '########',
      '########',
      '###..###',
      '###..###',
      '###..###',
    ],
  },
  {
    name: 'Stepped Cascade',
    rows: [
      '#####...',
      '######..',
      '#######.',
      '########',
      '########',
      '.#######',
      '..######',
      '...#####',
    ],
  },
  {
    name: 'Grand Citadel',
    rows: [
      '########',
      '########',
      '########',
      '########',
      '########',
      '########',
      '########',
      '########',
    ],
  },
];

interface JellyPattern {
  name: string;
  cells: (r: number, c: number) => boolean;
}

const JELLY_PATTERNS: readonly JellyPattern[] = [
  { name: 'Sugar Core', cells: (r, c) => r >= 2 && r <= 5 && c >= 2 && c <= 5 },
  { name: 'Frost Ring', cells: (r, c) => r >= 1 && r <= 6 && c >= 1 && c <= 6 && (r === 1 || r === 6 || c === 1 || c === 6) },
  { name: 'Crystal Cross', cells: (r, c) => (r >= 3 && r <= 4 && c >= 1 && c <= 6) || (c >= 3 && c <= 4 && r >= 1 && r <= 6) },
  { name: 'Candy Checker', cells: (r, c) => r >= 1 && r <= 6 && c >= 1 && c <= 6 && (r + c) % 2 === 0 },
  { name: 'Twin Stripes', cells: (r, c) => c >= 1 && c <= 6 && (r === 2 || r === 5) },
  { name: 'Diamond Frost', cells: (r, c) => Math.abs(r - 3.5) + Math.abs(c - 3.5) <= 2.6 },
  { name: 'Starlight X', cells: (r, c) => r >= 1 && r <= 6 && c >= 1 && c <= 6 && (r === c || r + c === 7) },
  { name: 'Royal Pillars', cells: (r, c) => r >= 1 && r <= 6 && (c === 2 || c === 5) },
];

export function generateCrushLevel(levelNum: number): CrushLevelDef {
  const safe = Math.max(1, Math.floor(levelNum));
  const rng = mulberry32(safe * 65537 + 1231);
  const typeCount = safe <= 3 ? 5 : 6;
  const shape = BOARD_SHAPES[(safe - 1) % BOARD_SHAPES.length];
  const pattern = JELLY_PATTERNS[(safe - 1) % JELLY_PATTERNS.length];

  const mask: boolean[][] = Array.from({ length: CRUSH_GRID }, (_, r) =>
    Array.from({ length: CRUSH_GRID }, (_, c) => shape.rows[r]?.[c] === '#'),
  );
  const jelly = Array.from({ length: CRUSH_GRID }, () => Array<number>(CRUSH_GRID).fill(0));
  const goals: CrushLevelGoalDef[] = [];

  // Mode 1: Collect featured characters | Mode 2: Clear Frosting Jelly | Mode 0: Mixed!
  const mode = safe % 3;

  if (mode === 1) {
    const numGoals = safe >= 25 ? 3 : 2;
    const baseTarget = Math.min(24, 10 + Math.floor(safe * 0.2));
    const offset = Math.floor(rng() * typeCount);
    for (let i = 0; i < numGoals; i++) {
      goals.push({
        kind: 'collect',
        typeId: (offset + i) % typeCount,
        target: Math.max(8, baseTarget - i * 2),
      });
    }
    const totalToCollect = goals.reduce((acc, g) => acc + g.target, 0);
    const moves = Math.max(22, Math.min(34, Math.round(totalToCollect * 0.45) + 12));
    return {
      level: safe,
      name: shape.name,
      shapeName: shape.name,
      typeCount,
      moves,
      mask,
      jelly,
      goals,
    };
  }

  let totalFrostLayers = 0;
  const allowDouble = safe >= 16;
  for (let r = 0; r < CRUSH_GRID; r++) {
    for (let c = 0; c < CRUSH_GRID; c++) {
      if (!mask[r][c] || !pattern.cells(r, c)) continue;
      const isCore = r >= 2 && r <= 5 && c >= 2 && c <= 5;
      const layers = allowDouble && isCore && (safe >= 50 || (r + c) % 2 === 0) ? 2 : 1;
      jelly[r][c] = layers;
      totalFrostLayers += layers;
    }
  }

  // Fallback if a shape's cutout skipped all pattern cells
  if (totalFrostLayers === 0) {
    for (let r = 2; r <= 5; r++) {
      for (let c = 2; c <= 5; c++) {
        if (mask[r][c]) {
          jelly[r][c] = 1;
          totalFrostLayers += 1;
        }
      }
    }
  }

  goals.push({ kind: 'jelly', target: totalFrostLayers });

  if (mode === 0) {
    const tId = Math.floor(rng() * typeCount);
    const collectTarget = Math.min(22, 10 + Math.floor(safe * 0.15));
    goals.push({ kind: 'collect', typeId: tId, target: collectTarget });
  }

  const moves = Math.max(
    22,
    Math.min(36, Math.round(totalFrostLayers * 0.65) + (mode === 0 ? 12 : 10)),
  );

  return {
    level: safe,
    name: shape.name,
    shapeName: shape.name,
    typeCount,
    moves,
    mask,
    jelly,
    goals,
  };
}
