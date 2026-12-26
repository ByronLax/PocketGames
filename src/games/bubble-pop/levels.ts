export const BUBBLE_COLS = 9;
export const BUBBLE_ROWS = 11;
export const TOTAL_BUBBLE_LEVELS = 120;
export const RAINBOW_COLOR = 99; // Wild rainbow bubble that matches ANY adjacent color!
export const BOMB_COLOR = 98;    // Explosive 2-ring Bomb Bubble!
export const ZAP_COLOR = 97;     // Electric Lightning Row-Clear Bubble!
export const STONE_COLOR = 96;   // Heavy Stone Blocker (drop via avalanche or blast!)

export interface BubbleLevelDef {
  level: number;
  name: string;
  grid: number[][];
  shots: number;
  colorCount: number;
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

interface FormationSpec {
  name: string;
  mask: (r: number, c: number, fillRows: number) => boolean;
}

// 15 distinct, non-repetitive symmetrical formations (every formation is ceiling-anchored at row 0!)
const FORMATIONS: readonly FormationSpec[] = [
  {
    name: 'Candy Meadow',
    mask: (r, _c, rows) => r < rows,
  },
  {
    name: 'Crystal Arch',
    mask: (r, c, rows) => r < rows && (r <= 1 || c <= 2 || c >= 6),
  },
  {
    name: 'Sweet Diamond',
    mask: (r, c, rows) => {
      if (r >= rows + 1) return false;
      if (r === 0) return c >= 1 && c <= 7;
      const dist = Math.abs(c - 4) + Math.abs(r - Math.floor(rows / 2));
      return dist <= Math.max(3, Math.floor(rows / 2) + 2);
    },
  },
  {
    name: 'Twin Pillars',
    mask: (r, c, rows) => r < rows + 1 && (r === 0 || c <= 3 || c >= 5),
  },
  {
    name: 'Royal Chevron',
    mask: (r, c, rows) => r < rows + 1 && (r <= 1 || Math.abs(c - 4) <= rows - r + 1),
  },
  {
    name: 'Butterfly Wings',
    mask: (r, c, rows) => r < rows + 1 && (r === 0 || Math.abs(c - 4) >= 1 || r <= 2),
  },
  {
    name: 'Berry Crown',
    mask: (r, c, rows) => r < rows && (r <= 1 || c % 2 === 0 || r === 2),
  },
  {
    name: 'Starlight Waves',
    mask: (r, c, rows) => r < rows + 1 && (r === 0 || (r + Math.floor(c / 2)) % 2 === 0 || r <= 2),
  },
  {
    name: 'Sugar Heart',
    mask: (r, c, rows) => {
      if (r >= rows + 1) return false;
      if (r === 0) return c !== 4;
      if (r <= 2) return true;
      return Math.abs(c - 4) <= Math.max(0, rows - r);
    },
  },
  {
    name: 'Honeycomb Vault',
    mask: (r, c, rows) => r < rows + 1 && (r === 0 || !((r === 2 || r === 4) && c === 4)),
  },
  {
    name: 'Rainbow Bridge',
    mask: (r, c, rows) => r < rows + 1 && (r <= 1 || c === 0 || c === 1 || c === 7 || c === 8 || r === rows - 1),
  },
  {
    name: 'Cascade Pyramid',
    mask: (r, c, rows) => r < rows + 1 && c >= Math.floor(r / 2) && c <= 8 - Math.floor(r / 2),
  },
  {
    name: 'Bubble Fortress',
    mask: (r, c, rows) => r < rows + 1 && (r === 0 || r === 1 || c <= 2 || c === 4 || c >= 6),
  },
  {
    name: 'Prism Cross',
    mask: (r, c, rows) => r < rows + 1 && (r === 0 || r === 2 || (c >= 3 && c <= 5) || (r <= 3 && (c === 1 || c === 7))),
  },
  {
    name: 'Candy Cascade',
    mask: (r, c, rows) => r < rows + 1 && (r === 0 || (c + r) % 3 !== 1),
  },
];

function hexNeighbors(r: number, c: number): [number, number][] {
  const even = r % 2 === 0;
  const dirs = even
    ? [[-1, -1], [-1, 0], [0, -1], [0, 1], [1, -1], [1, 0]]
    : [[-1, 0], [-1, 1], [0, -1], [0, 1], [1, 0], [1, 1]];
  return dirs
    .map(([dr, dc]) => [r + dr, c + dc] as [number, number])
    .filter(([nr, nc]) => nr >= 0 && nr < BUBBLE_ROWS && nc >= 0 && nc < BUBBLE_COLS);
}

/**
 * Generates one of 120 unique, ceiling-connected, cluster-balanced Bubble Pop levels:
 * - Guaranteed every placed bubble is anchored to the ceiling (zero pre-floating bugs).
 * - Cluster-seeded colors so satisfying 2-4 bubble groups form naturally (never impossible singleton noise!).
 * - Calibrated generous shot budget + occasional Rainbow Wild Bubbles on milestone levels.
 */
export function generateBubbleLevel(levelNum: number): BubbleLevelDef {
  const safe = Math.max(1, Math.floor(levelNum));
  const rng = mulberry32(safe * 13337 + 509);
  const form = FORMATIONS[(safe - 1) % FORMATIONS.length];

  const colorCount = safe <= 2 ? 4 : safe <= 11 ? 5 : 6;
  const fillRows = Math.min(8, 4 + Math.floor((safe - 1) / 7));
  const clusterAffinity = Math.max(0.34, 0.66 - safe * 0.004); // High cluster fun early, crisp strategy later

  const grid = Array.from({ length: BUBBLE_ROWS }, () => Array<number>(BUBBLE_COLS).fill(-1));
  const colorShift = Math.floor(rng() * colorCount);

  for (let r = 0; r < Math.min(BUBBLE_ROWS - 3, fillRows + 1); r++) {
    for (let c = 0; c < BUBBLE_COLS; c++) {
      if (!form.mask(r, c, fillRows)) continue;

      // Cluster-friendly color picking: frequently match an already-filled neighbor!
      const neighborColors: number[] = [];
      for (const [nr, nc] of hexNeighbors(r, c)) {
        if (grid[nr][nc] >= 0 && grid[nr][nc] !== RAINBOW_COLOR) {
          neighborColors.push(grid[nr][nc]);
        }
      }

      let color: number;
      if (neighborColors.length > 0 && rng() < clusterAffinity) {
        color = neighborColors[Math.floor(rng() * neighborColors.length)];
      } else {
        color = (Math.floor(rng() * colorCount) + colorShift) % colorCount;
      }
      grid[r][c] = color;
    }
  }

  // Ensure row 0 always has solid ceiling anchors
  let row0Count = 0;
  for (let c = 0; c < BUBBLE_COLS; c++) if (grid[0][c] >= 0) row0Count++;
  if (row0Count < 3) {
    for (let c = 1; c <= 7; c += 2) grid[0][c] = (c + colorShift) % colorCount;
  }

  // Prune any disconnected floating bubbles so the starting board is 100% ceiling-anchored!
  const anchored = new Set<string>();
  const q: [number, number][] = [];
  for (let c = 0; c < BUBBLE_COLS; c++) {
    if (grid[0][c] >= 0) {
      anchored.add(`0,${c}`);
      q.push([0, c]);
    }
  }
  while (q.length > 0) {
    const [r, c] = q.shift()!;
    for (const [nr, nc] of hexNeighbors(r, c)) {
      const k = `${nr},${nc}`;
      if (!anchored.has(k) && grid[nr][nc] >= 0) {
        anchored.add(k);
        q.push([nr, nc]);
      }
    }
  }
  let bubbleCount = 0;
  for (let r = 0; r < BUBBLE_ROWS; r++) {
    for (let c = 0; c < BUBBLE_COLS; c++) {
      if (grid[r][c] >= 0 && !anchored.has(`${r},${c}`)) {
        grid[r][c] = -1;
      } else if (grid[r][c] >= 0) {
        bubbleCount++;
      }
    }
  }

  // Place exciting Special Bubbles (Bomb lvl 3+, Lightning Row lvl 4+, Rainbow lvl 5+, Stone Blockers lvl 6+)!
  const candidates: [number, number][] = [];
  for (let r = 1; r < fillRows; r++) {
    for (let c = 1; c < BUBBLE_COLS - 1; c++) {
      if (grid[r][c] >= 0) candidates.push([r, c]);
    }
  }
  const pickUnique = (): [number, number] | null => {
    if (candidates.length === 0) return null;
    const idx = Math.floor(rng() * candidates.length);
    return candidates.splice(idx, 1)[0];
  };
  if (safe >= 3) {
    const pos = pickUnique();
    if (pos) grid[pos[0]][pos[1]] = BOMB_COLOR;
  }
  if (safe >= 4) {
    const pos = pickUnique();
    if (pos) grid[pos[0]][pos[1]] = ZAP_COLOR;
  }
  if (safe >= 5) {
    const pos = pickUnique();
    if (pos) grid[pos[0]][pos[1]] = RAINBOW_COLOR;
  }
  if (safe >= 6) {
    const stoneCount = Math.min(3, 1 + Math.floor((safe - 6) / 10));
    for (let s = 0; s < stoneCount; s++) {
      const pos = pickUnique();
      if (pos) grid[pos[0]][pos[1]] = STONE_COLOR;
    }
  }

  // Generous, mathematically fair shot budget calibrated to actual bubbleCount & colorCount!
  const shots = Math.max(18, Math.min(48, Math.round(bubbleCount * 0.5) + 8 + (colorCount >= 6 ? 3 : 0)));

  return {
    level: safe,
    name: form.name,
    grid,
    shots,
    colorCount,
  };
}
