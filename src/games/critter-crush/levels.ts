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
  typeCount: number;
  moves: number;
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

interface JellyPattern {
  name: string;
  cells: (r: number, c: number) => boolean;
}

// 16 distinct Candy-Crush-inspired frosting/jelly board layouts!
const JELLY_PATTERNS: readonly JellyPattern[] = [
  { name: 'Sugar Square', cells: (r, c) => r >= 2 && r <= 5 && c >= 2 && c <= 5 },
  { name: 'Sweet Heart', cells: (r, c) => (r === 1 && (c === 2 || c === 5)) || (r === 2 && c >= 1 && c <= 6) || (r === 3 && c >= 1 && c <= 6) || (r === 4 && c >= 2 && c <= 5) || (r === 5 && c >= 3 && c <= 4) },
  { name: 'Crystal Diamond', cells: (r, c) => Math.abs(r - 3.5) + Math.abs(c - 3.5) <= 3 },
  { name: 'Royal Cross', cells: (r, c) => (r >= 3 && r <= 4 && c >= 1 && c <= 6) || (c >= 3 && c <= 4 && r >= 1 && r <= 6) },
  { name: 'Four Corners', cells: (r, c) => (r <= 2 || r >= 5) && (c <= 2 || c >= 5) && !(r === 0 && c === 0) && !(r === 0 && c === 7) && !(r === 7 && c === 0) && !(r === 7 && c === 7) },
  { name: 'Twin Islands', cells: (r, c) => r >= 2 && r <= 5 && (c === 1 || c === 2 || c === 5 || c === 6) },
  { name: 'Candy Checker', cells: (r, c) => r >= 1 && r <= 6 && c >= 1 && c <= 6 && (r + c) % 2 === 0 },
  { name: 'Frosted Frame', cells: (r, c) => r >= 1 && r <= 6 && c >= 1 && c <= 6 && (r === 1 || r === 6 || c === 1 || c === 6) },
  { name: 'Butterfly Frost', cells: (r, c) => (r >= 1 && r <= 6) && ((c <= 2 && Math.abs(r - 3.5) >= 0.5) || (c >= 5 && Math.abs(r - 3.5) >= 0.5) || (c >= 3 && c <= 4 && r >= 3 && r <= 4)) },
  { name: 'Hourglass Ice', cells: (r, c) => (r === 1 || r === 6) && c >= 1 && c <= 6 ? true : (r === 2 || r === 5) && c >= 2 && c <= 5 ? true : (r === 3 || r === 4) && c >= 3 && c <= 4 },
  { name: 'Candy Stripes', cells: (r, c) => c >= 1 && c <= 6 && (r === 1 || r === 3 || r === 5) },
  { name: 'Sugar Pyramid', cells: (r, c) => r >= 1 && r <= 6 && c >= Math.floor((6 - r) / 2) + 1 && c <= 6 - Math.floor((6 - r) / 2) },
  { name: 'Starlight X', cells: (r, c) => r >= 1 && r <= 6 && c >= 1 && c <= 6 && (r === c || r + c === 7 || (r >= 3 && r <= 4 && c >= 3 && c <= 4)) },
  { name: 'Golden Crown', cells: (r, c) => (r === 2 && (c === 1 || c === 3 || c === 4 || c === 6)) || (r >= 3 && r <= 5 && c >= 1 && c <= 6) },
  { name: 'Glacier Ring', cells: (r, c) => r >= 1 && r <= 6 && c >= 1 && c <= 6 && !((r === 3 || r === 4) && (c === 3 || c === 4)) && ((r + c) % 2 === 1 || r === 1 || r === 6) },
  { name: 'Candy Citadel', cells: (r, c) => (r >= 1 && r <= 6 && c >= 1 && c <= 6) && (c === 1 || c === 6 || r === 3 || r === 4) },
];

/**
 * Generates one of 120 unique, carefully calibrated, 100%-achievable Critter Crush levels.
 * Fixes the impossible linear goal explosion from before by capping goals cleanly to board capacity
 * and scaling move budgets fairly for single- & double-layer frosting!
 */
export function generateCrushLevel(levelNum: number): CrushLevelDef {
  const safe = Math.max(1, Math.floor(levelNum));
  const rng = mulberry32(safe * 65537 + 1231);
  const typeCount = safe <= 4 ? 5 : 6;
  const pattern = JELLY_PATTERNS[(safe - 1) % JELLY_PATTERNS.length];

  const jelly = Array.from({ length: CRUSH_GRID }, () => Array<number>(CRUSH_GRID).fill(0));
  const goals: CrushLevelGoalDef[] = [];

  // Rotate rich Candy-Crush mission modes across the 120 levels:
  // Mode 0 (mod 3 === 1): Collect 2-3 featured critters/candies (with generous moves)
  // Mode 1 (mod 3 === 2): Clear Single/Double Frosting Jelly pattern!
  // Mode 2 (mod 3 === 0): Mixed Frosting + Collect Challenge!
  const mode = safe % 3;

  if (mode === 1) {
    // Pure Collect Mission (2 targets early, 3 targets after Lvl 25)
    const numGoals = safe >= 25 ? 3 : 2;
    const baseTarget = Math.min(26, 12 + Math.floor(safe * 0.2));
    const offset = Math.floor(rng() * typeCount);
    for (let i = 0; i < numGoals; i++) {
      goals.push({
        kind: 'collect',
        typeId: (offset + i) % typeCount,
        target: Math.max(10, baseTarget - i * 2),
      });
    }
    const totalToCollect = goals.reduce((acc, g) => acc + g.target, 0);
    const moves = Math.max(22, Math.min(34, Math.round(totalToCollect * 0.44) + 12));
    return { level: safe, name: `Harvest Rush ${safe}`, typeCount, moves, jelly, goals };
  }

  // Populate Frosting / Double-Layer Glacier Jelly
  let totalFrostLayers = 0;
  const allowDouble = safe >= 18;
  for (let r = 0; r < CRUSH_GRID; r++) {
    for (let c = 0; c < CRUSH_GRID; c++) {
      if (!pattern.cells(r, c)) continue;
      // Add double-layer frosting to center / accent cells on higher levels
      const isCore = r >= 2 && r <= 5 && c >= 2 && c <= 5;
      const layers = allowDouble && isCore && (safe >= 55 || (r + c) % 2 === 0) ? 2 : 1;
      jelly[r][c] = layers;
      totalFrostLayers += layers;
    }
  }

  goals.push({ kind: 'jelly', target: totalFrostLayers });

  if (mode === 0) {
    // Mixed Frosting + 1 Collect Goal (kept cleanly bounded <= 24!)
    const tId = Math.floor(rng() * typeCount);
    const collectTarget = Math.min(24, 10 + Math.floor(safe * 0.16));
    goals.push({ kind: 'collect', typeId: tId, target: collectTarget });
  }

  const moves = Math.max(
    22,
    Math.min(36, Math.round(totalFrostLayers * 0.62) + (mode === 0 ? 12 : 10)),
  );

  return {
    level: safe,
    name: pattern.name,
    typeCount,
    moves,
    jelly,
    goals,
  };
}
