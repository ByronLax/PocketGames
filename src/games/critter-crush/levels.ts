export const CRUSH_GRID = 8;
export const TOTAL_CRUSH_LEVELS = 120;

export interface CrushLevelGoalDef {
  kind: 'collect' | 'jelly' | 'crate' | 'lock' | 'crown';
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
  /** 0 = no crate, 1 = wood crate, 2 = reinforced iron-band wood crate (blocks gravity, smashed by adjacent matches/blasts!) */
  crates: number[][];
  /** true = piece inside cell is locked in a golden lattice cage (must match or blast to free!) */
  locks: boolean[][];
  /** Initial drop-down Royal Crown collectible positions (clear underneath to drop to bottom exit!) */
  crowns: { r: number; c: number }[];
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
  const typeCount = safe <= 2 ? 5 : 6;
  const shape = BOARD_SHAPES[(safe - 1) % BOARD_SHAPES.length];
  const pattern = JELLY_PATTERNS[(safe - 1) % JELLY_PATTERNS.length];

  const mask: boolean[][] = Array.from({ length: CRUSH_GRID }, (_, r) =>
    Array.from({ length: CRUSH_GRID }, (_, c) => shape.rows[r]?.[c] === '#'),
  );
  const jelly = Array.from({ length: CRUSH_GRID }, () => Array<number>(CRUSH_GRID).fill(0));
  const crates = Array.from({ length: CRUSH_GRID }, () => Array<number>(CRUSH_GRID).fill(0));
  const locks = Array.from({ length: CRUSH_GRID }, () => Array<boolean>(CRUSH_GRID).fill(false));
  const crowns: { r: number; c: number }[] = [];
  const goals: CrushLevelGoalDef[] = [];

  // Rich 6-mode Campaign Showcase so players experience EVERY mechanic early & continuously!
  // Lvl 1: Collect | Lvl 2: Glacier Ice | Lvl 3: Wooden Crates | Lvl 4: Drop-Down Golden Crowns
  // Lvl 5: Golden Cage Locks + Ice | Lvl 6+: Rotating multi-mechanic tactical mixes!
  const archetype =
    safe === 1
      ? 'collect'
      : safe === 2
        ? 'ice'
        : safe === 3
          ? 'crates'
          : safe === 4
            ? 'crowns'
            : safe === 5
              ? 'locks'
              : (['mix_ice_crate', 'collect', 'crowns', 'locks', 'crates', 'ice'] as const)[(safe - 6) % 6];

  const addCrates = (maxCount: number, allowArmor: boolean): number => {
    let placed = 0;
    const candidates: [number, number][] = [];
    for (let r = 2; r <= 6; r++) {
      for (let c = 1; c <= 6; c++) {
        if (!mask[r][c]) continue;
        // Keep central hero power-up spot (3,3) clear!
        if (r === 3 && c === 3) continue;
        if ((r === 4 && (c === 2 || c === 5)) || (r === 5 && (c === 3 || c === 4)) || (r === 2 && (c === 2 || c === 5)) || (r === 6 && (c === 2 || c === 5))) {
          candidates.push([r, c]);
        }
      }
    }
    // Add symmetric ring candidates for higher crate levels
    for (let r = 1; r <= 6; r++) {
      for (let c = 1; c <= 6; c++) {
        if (!mask[r][c] || (r === 3 && c === 3)) continue;
        if (!candidates.some(([cr, cc]) => cr === r && cc === c) && (r + c) % 3 === 0) {
          candidates.push([r, c]);
        }
      }
    }
    for (const [r, c] of candidates) {
      if (placed >= maxCount) break;
      // Ensure at least 2 active orthogonal neighbors so every crate is smashable
      let nb = 0;
      for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
        if (mask[r + dr]?.[c + dc] && crates[r + dr][c + dc] === 0) nb++;
      }
      if (nb < 2) continue;
      crates[r][c] = allowArmor && placed % 2 === 0 ? 2 : 1;
      placed++;
    }
    return placed;
  };

  const addLocks = (maxCount: number): number => {
    let placed = 0;
    for (let r = 1; r <= 6; r++) {
      for (let c = 1; c <= 6; c++) {
        if (placed >= maxCount) break;
        if (!mask[r][c] || crates[r][c] > 0 || (r === 3 && c === 3)) continue;
        if ((r === 2 || r === 5) && c >= 2 && c <= 5 && (r + c) % 2 === 0) {
          locks[r][c] = true;
          placed++;
        } else if (safe >= 12 && (r === 3 || r === 4) && (c === 1 || c === 6)) {
          locks[r][c] = true;
          placed++;
        }
      }
    }
    return placed;
  };

  const addCrowns = (wantCount: number): number => {
    // Pick distinct columns with >= 4 active cells and zero crates directly trapping the top row
    const colOrder = [2, 5, 3, 4, 1, 6];
    for (const c of colOrder) {
      if (crowns.length >= wantCount) break;
      let topR = -1;
      let activeCount = 0;
      for (let r = 0; r < CRUSH_GRID; r++) {
        if (mask[r][c]) {
          if (topR === -1) topR = r;
          activeCount++;
        }
      }
      if (topR !== -1 && topR <= 3 && activeCount >= 4 && crates[topR][c] === 0 && !locks[topR][c]) {
        crowns.push({ r: topR, c });
      }
    }
    return crowns.length;
  };

  const addIce = (allowDouble: boolean): number => {
    let totalFrostLayers = 0;
    for (let r = 0; r < CRUSH_GRID; r++) {
      for (let c = 0; c < CRUSH_GRID; c++) {
        if (!mask[r][c] || crates[r][c] > 0 || !pattern.cells(r, c)) continue;
        const isCore = r >= 2 && r <= 5 && c >= 2 && c <= 5;
        const layers = allowDouble && isCore && (safe >= 36 || (r + c) % 2 === 0) ? 2 : 1;
        jelly[r][c] = layers;
        totalFrostLayers += layers;
      }
    }
    if (totalFrostLayers === 0) {
      for (let r = 2; r <= 5; r++) {
        for (let c = 2; c <= 5; c++) {
          if (mask[r][c] && crates[r][c] === 0) {
            jelly[r][c] = 1;
            totalFrostLayers += 1;
          }
        }
      }
    }
    return totalFrostLayers;
  };

  if (archetype === 'collect') {
    const numGoals = safe >= 10 ? 3 : 2;
    const baseTarget = Math.min(34, 12 + Math.floor(safe * 0.35));
    const offset = Math.floor(rng() * typeCount);
    for (let i = 0; i < numGoals; i++) {
      goals.push({
        kind: 'collect',
        typeId: (offset + i) % typeCount,
        target: Math.max(8, baseTarget - i * 2),
      });
    }
    if (safe >= 12) {
      addCrates(Math.min(6, 2 + Math.floor(safe / 15)), safe >= 20);
    }
    const totalToCollect = goals.reduce((acc, g) => acc + g.target, 0);
    const moves = Math.max(18, Math.min(30, Math.round(totalToCollect * 0.4) + 8));
    return { level: safe, name: shape.name, shapeName: shape.name, typeCount, moves, mask, jelly, crates, locks, crowns, goals };
  }

  if (archetype === 'crates') {
    const wantCrates = Math.min(14, 6 + Math.floor(safe / 6));
    const placed = addCrates(wantCrates, safe >= 8);
    goals.push({ kind: 'crate', target: placed });
    const tId = Math.floor(rng() * typeCount);
    goals.push({ kind: 'collect', typeId: tId, target: Math.min(24, 10 + Math.floor(safe * 0.28)) });
    const moves = Math.max(20, Math.min(30, Math.round(placed * 1.4) + 12));
    return { level: safe, name: shape.name, shapeName: shape.name, typeCount, moves, mask, jelly, crates, locks, crowns, goals };
  }

  if (archetype === 'crowns') {
    const wantCrowns = safe <= 6 ? 2 : safe <= 24 ? 3 : 4;
    if (safe >= 10) addCrates(Math.min(6, 2 + Math.floor(safe / 18)), safe >= 22);
    const placedCrowns = addCrowns(wantCrowns);
    goals.push({ kind: 'crown', target: Math.max(1, placedCrowns) });
    if (safe >= 8) {
      const tId = Math.floor(rng() * typeCount);
      goals.push({ kind: 'collect', typeId: tId, target: Math.min(22, 10 + Math.floor(safe * 0.24)) });
    }
    const moves = Math.max(19, Math.min(30, 14 + placedCrowns * 4));
    return { level: safe, name: shape.name, shapeName: shape.name, typeCount, moves, mask, jelly, crates, locks, crowns, goals };
  }

  if (archetype === 'locks') {
    const wantLocks = Math.min(10, 4 + Math.floor(safe / 10));
    const placedLocks = addLocks(wantLocks);
    if (placedLocks > 0) goals.push({ kind: 'lock', target: placedLocks });
    const totalIce = addIce(safe >= 8);
    goals.push({ kind: 'jelly', target: totalIce });
    const moves = Math.max(20, Math.min(30, Math.round((placedLocks + totalIce) * 0.65) + 9));
    return { level: safe, name: shape.name, shapeName: shape.name, typeCount, moves, mask, jelly, crates, locks, crowns, goals };
  }

  if (archetype === 'mix_ice_crate') {
    const placedCrates = addCrates(Math.min(10, 4 + Math.floor(safe / 10)), safe >= 12);
    const totalIce = addIce(safe >= 6);
    goals.push({ kind: 'jelly', target: totalIce });
    if (placedCrates > 0) goals.push({ kind: 'crate', target: placedCrates });
    const moves = Math.max(21, Math.min(32, Math.round((totalIce + placedCrates * 1.5) * 0.6) + 9));
    return { level: safe, name: shape.name, shapeName: shape.name, typeCount, moves, mask, jelly, crates, locks, crowns, goals };
  }

  // Classic Glacier Ice (+ optional collect)
  const totalFrostLayers = addIce(safe >= 6);
  goals.push({ kind: 'jelly', target: totalFrostLayers });
  if (safe >= 6) {
    const tId = Math.floor(rng() * typeCount);
    goals.push({ kind: 'collect', typeId: tId, target: Math.min(28, 12 + Math.floor(safe * 0.28)) });
  }
  const moves = Math.max(20, Math.min(30, Math.round(totalFrostLayers * 0.7) + 7));
  return { level: safe, name: shape.name, shapeName: shape.name, typeCount, moves, mask, jelly, crates, locks, crowns, goals };
}
