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

export const PIPE_COLORS = [
  '#ff4d6d', // Coral Red
  '#38bdf8', // Sky Blue
  '#4ade80', // Mint Green
  '#facc15', // Sunny Yellow
  '#c084fc', // Lavender Purple
  '#fb923c', // Tangerine
  '#f472b6', // Bubblegum Pink
  '#2dd4bf', // Aqua Teal
  '#a3e635', // Lime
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
 * Generates a guaranteed 100%-solvable Hamiltonian-partitioned Flow Connect puzzle.
 * Every cell on the board belongs to exactly one solution path, and every path has length >= 3.
 */
export function generateFlowLevel(level: number): FlowLevel {
  const size = level <= 4 ? 5 : level <= 10 ? 6 : level <= 18 ? 7 : 8;
  const pairCount = size === 5 ? 5 : size === 6 ? 6 : size === 7 ? 7 : 8;
  const rng = mulberry32(level * 7919 + size * 104729 + 1337);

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

  const iterations = size * size * 16;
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
      // Reverse subpath [pickIdx + 1 .. end]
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
      // Reverse subpath [0 .. pickIdx - 1]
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

  const pairs: FlowPair[] = [];
  let cursor = 0;
  for (let i = 0; i < pairCount; i++) {
    const seg = path.slice(cursor, cursor + lengths[i]);
    cursor += lengths[i];
    pairs.push({
      id: i,
      color: PIPE_COLORS[i % PIPE_COLORS.length],
      label: String(i + 1),
      start: seg[0],
      end: seg[seg.length - 1],
      solution: seg,
    });
  }

  return { level, size, pairs };
}
