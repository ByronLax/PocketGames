export interface GridPos {
  r: number;
  c: number;
}

export interface FlowPair {
  id: number;
  color: string;
  label: string;
  start: GridPos;
  end: GridPos;
  solution: GridPos[];
}

export interface FlowLevel {
  level: number;
  size: number;
  pairs: FlowPair[];
}

export const TOTAL_FLOW_LEVELS = 120;

export const PIPE_COLORS = [
  '#ff4d6d', // Ruby Coral
  '#38bdf8', // Sky Sapphire
  '#4ade80', // Emerald Mint
  '#facc15', // Honey Gold
  '#c084fc', // Amethyst Violet
  '#fb923c', // Tangerine Blaze
  '#f472b6', // Bubblegum Rose
  '#2dd4bf', // Tropical Teal
  '#a3e635', // Electric Lime
  '#818cf8', // Royal Indigo
];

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

function keyOf(p: GridPos): number {
  return p.r * 16 + p.c;
}

/**
 * Generates one of 120+ unique, guaranteed 100%-solvable Hamiltonian-partitioned Flow Connect puzzles.
 * Scales smoothly from 5x5 -> 6x6 -> 7x7 -> 8x8 -> 9x9 Master Grids!
 * Every cell belongs to exactly one solution path, and every path has length >= 3.
 */
export function generateFlowLevel(level: number): FlowLevel {
  const safe = Math.max(1, Math.floor(level));
  const size =
    safe <= 10 ? 5 : safe <= 30 ? 6 : safe <= 60 ? 7 : safe <= 90 ? 8 : 9;
  const pairCount =
    size === 5 ? 5 : size === 6 ? 6 : size === 7 ? 7 : size === 8 ? 8 : 9;
  const rng = mulberry32(safe * 7919 + size * 104729 + 1337);

  // 1. Build initial snake Hamiltonian path
  const path: GridPos[] = [];
  for (let r = 0; r < size; r++) {
    if (r % 2 === 0) {
      for (let c = 0; c < size; c++) path.push({ r, c });
    } else {
      for (let c = size - 1; c >= 0; c--) path.push({ r, c });
    }
  }

  // 2. Randomize with deterministic backbite moves (strictly preserves Hamiltonian property)
  const indexMap = new Map<number, number>();
  const rebuildMap = () => {
    indexMap.clear();
    for (let i = 0; i < path.length; i++) {
      indexMap.set(keyOf(path[i]), i);
    }
  };
  rebuildMap();

  const dirs = [
    { r: -1, c: 0 },
    { r: 1, c: 0 },
    { r: 0, c: -1 },
    { r: 0, c: 1 },
  ];

  const iterations = size * size * 18;
  for (let iter = 0; iter < iterations; iter++) {
    const useEnd = rng() < 0.5;
    const tip = useEnd ? path[path.length - 1] : path[0];
    const neighbors: number[] = [];

    for (const d of dirs) {
      const nr = tip.r + d.r;
      const nc = tip.c + d.c;
      if (nr < 0 || nr >= size || nc < 0 || nc >= size) continue;
      const idx = indexMap.get(nr * 16 + nc);
      if (idx === undefined) continue;
      if (useEnd && idx < path.length - 2) neighbors.push(idx);
      if (!useEnd && idx > 1) neighbors.push(idx);
    }

    if (neighbors.length === 0) continue;
    const pickIdx = neighbors[Math.floor(rng() * neighbors.length)];

    if (useEnd) {
      let lo = pickIdx + 1;
      let hi = path.length - 1;
      while (lo < hi) {
        const tmp = path[lo];
        path[lo] = path[hi];
        path[hi] = tmp;
        lo++;
        hi--;
      }
    } else {
      let lo = 0;
      let hi = pickIdx - 1;
      while (lo < hi) {
        const tmp = path[lo];
        path[lo] = path[hi];
        path[hi] = tmp;
        lo++;
        hi--;
      }
    }
    rebuildMap();
  }

  // 3. Partition the Hamiltonian path into `pairCount` segments of length >= 3
  const total = path.length;
  const minLen = 3;
  const extra = total - pairCount * minLen;
  const lengths = new Array<number>(pairCount).fill(minLen);
  for (let i = 0; i < extra; i++) {
    lengths[Math.floor(rng() * pairCount)] += 1;
  }

  const colorShift = (safe - 1) % PIPE_COLORS.length;
  const pairs: FlowPair[] = [];
  let cursor = 0;
  for (let i = 0; i < pairCount; i++) {
    const seg = path.slice(cursor, cursor + lengths[i]);
    cursor += lengths[i];
    pairs.push({
      id: i,
      color: PIPE_COLORS[(i + colorShift) % PIPE_COLORS.length],
      label: String(i + 1),
      start: seg[0],
      end: seg[seg.length - 1],
      solution: seg,
    });
  }

  return { level: safe, size, pairs };
}
