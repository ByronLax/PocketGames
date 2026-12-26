export const GRID_SIZE = 8;

export interface CellOffset {
  r: number;
  c: number;
}

export interface BlockColorDef {
  base: string;
  light: string;
  dark: string;
  glow: string;
}

export const BLOCK_COLORS: Record<string, BlockColorDef> = {
  '#38bdf8': { base: '#00c6ff', light: '#b8f3ff', dark: '#0068c8', glow: 'rgba(0, 210, 255, 0.75)' },
  '#22c55e': { base: '#00e064', light: '#a7ffbe', dark: '#008c3a', glow: 'rgba(0, 230, 108, 0.75)' },
  '#a855f7': { base: '#a33bff', light: '#e8c4ff', dark: '#5e12b8', glow: 'rgba(174, 72, 255, 0.75)' },
  '#ef4444': { base: '#ff2442', light: '#ffadb8', dark: '#b3001e', glow: 'rgba(255, 36, 70, 0.75)' },
  '#fbbf24': { base: '#ffd400', light: '#fff8a6', dark: '#d67800', glow: 'rgba(255, 214, 0, 0.78)' },
  '#f97316': { base: '#ff6d00', light: '#ffd194', dark: '#ba3600', glow: 'rgba(255, 114, 0, 0.75)' },
  '#14b8a6': { base: '#00e6c3', light: '#a6fff0', dark: '#008578', glow: 'rgba(0, 235, 200, 0.75)' },
  '#ec4899': { base: '#ff2ba6', light: '#ffb5e0', dark: '#b50067', glow: 'rgba(255, 43, 166, 0.75)' },
  '#f59e0b': { base: '#ff9500', light: '#ffe29c', dark: '#b85400', glow: 'rgba(255, 156, 0, 0.75)' },
  '#6366f1': { base: '#575aff', light: '#c7cdff', dark: '#2729b8', glow: 'rgba(99, 102, 255, 0.75)' },
};

export function getBlockColorDef(hex: string): BlockColorDef {
  return (
    BLOCK_COLORS[hex] ?? {
      base: hex,
      light: '#ffffff',
      dark: '#1e293b',
      glow: 'rgba(56, 189, 248, 0.5)',
    }
  );
}

export interface PieceTemplate {
  id: string;
  cells: readonly CellOffset[];
  color: string;
  weight: number;
}

export interface DockPiece {
  uid: number;
  templateId: string;
  cells: readonly CellOffset[];
  color: string;
  rows: number;
  cols: number;
}

const PIECE_TEMPLATES: readonly PieceTemplate[] = [
  // Single & straight lines
  { id: 'dot', cells: [{ r: 0, c: 0 }], color: '#38bdf8', weight: 6 },
  { id: 'h2', cells: [{ r: 0, c: 0 }, { r: 0, c: 1 }], color: '#22c55e', weight: 8 },
  { id: 'v2', cells: [{ r: 0, c: 0 }, { r: 1, c: 0 }], color: '#22c55e', weight: 8 },
  { id: 'h3', cells: [{ r: 0, c: 0 }, { r: 0, c: 1 }, { r: 0, c: 2 }], color: '#38bdf8', weight: 9 },
  { id: 'v3', cells: [{ r: 0, c: 0 }, { r: 1, c: 0 }, { r: 2, c: 0 }], color: '#38bdf8', weight: 9 },
  { id: 'h4', cells: [{ r: 0, c: 0 }, { r: 0, c: 1 }, { r: 0, c: 2 }, { r: 0, c: 3 }], color: '#a855f7', weight: 6 },
  { id: 'v4', cells: [{ r: 0, c: 0 }, { r: 1, c: 0 }, { r: 2, c: 0 }, { r: 3, c: 0 }], color: '#a855f7', weight: 6 },
  { id: 'h5', cells: [{ r: 0, c: 0 }, { r: 0, c: 1 }, { r: 0, c: 2 }, { r: 0, c: 3 }, { r: 0, c: 4 }], color: '#ef4444', weight: 3 },
  { id: 'v5', cells: [{ r: 0, c: 0 }, { r: 1, c: 0 }, { r: 2, c: 0 }, { r: 3, c: 0 }, { r: 4, c: 0 }], color: '#ef4444', weight: 3 },

  // Squares & rectangles
  {
    id: 'sq2',
    cells: [
      { r: 0, c: 0 }, { r: 0, c: 1 },
      { r: 1, c: 0 }, { r: 1, c: 1 },
    ],
    color: '#fbbf24',
    weight: 10,
  },
  {
    id: 'sq3',
    cells: [
      { r: 0, c: 0 }, { r: 0, c: 1 }, { r: 0, c: 2 },
      { r: 1, c: 0 }, { r: 1, c: 1 }, { r: 1, c: 2 },
      { r: 2, c: 0 }, { r: 2, c: 1 }, { r: 2, c: 2 },
    ],
    color: '#f97316',
    weight: 4,
  },
  {
    id: 'rect2x3',
    cells: [
      { r: 0, c: 0 }, { r: 0, c: 1 }, { r: 0, c: 2 },
      { r: 1, c: 0 }, { r: 1, c: 1 }, { r: 1, c: 2 },
    ],
    color: '#14b8a6',
    weight: 4,
  },
  {
    id: 'rect3x2',
    cells: [
      { r: 0, c: 0 }, { r: 0, c: 1 },
      { r: 1, c: 0 }, { r: 1, c: 1 },
      { r: 2, c: 0 }, { r: 2, c: 1 },
    ],
    color: '#14b8a6',
    weight: 4,
  },

  // Small corners (3 cells)
  { id: 'c1', cells: [{ r: 0, c: 0 }, { r: 1, c: 0 }, { r: 1, c: 1 }], color: '#ec4899', weight: 7 },
  { id: 'c2', cells: [{ r: 0, c: 1 }, { r: 1, c: 0 }, { r: 1, c: 1 }], color: '#ec4899', weight: 7 },
  { id: 'c3', cells: [{ r: 0, c: 0 }, { r: 0, c: 1 }, { r: 1, c: 0 }], color: '#ec4899', weight: 7 },
  { id: 'c4', cells: [{ r: 0, c: 0 }, { r: 0, c: 1 }, { r: 1, c: 1 }], color: '#ec4899', weight: 7 },

  // L & J shapes (4 cells)
  { id: 'l1', cells: [{ r: 0, c: 0 }, { r: 1, c: 0 }, { r: 2, c: 0 }, { r: 2, c: 1 }], color: '#f59e0b', weight: 5 },
  { id: 'l2', cells: [{ r: 0, c: 1 }, { r: 1, c: 1 }, { r: 2, c: 1 }, { r: 2, c: 0 }], color: '#f59e0b', weight: 5 },
  { id: 'l3', cells: [{ r: 0, c: 0 }, { r: 0, c: 1 }, { r: 0, c: 2 }, { r: 1, c: 0 }], color: '#f59e0b', weight: 5 },
  { id: 'l4', cells: [{ r: 0, c: 0 }, { r: 0, c: 1 }, { r: 0, c: 2 }, { r: 1, c: 2 }], color: '#f59e0b', weight: 5 },
  { id: 'j1', cells: [{ r: 0, c: 0 }, { r: 0, c: 1 }, { r: 1, c: 0 }, { r: 2, c: 0 }], color: '#f59e0b', weight: 4 },
  { id: 'j2', cells: [{ r: 0, c: 0 }, { r: 0, c: 1 }, { r: 1, c: 1 }, { r: 2, c: 1 }], color: '#f59e0b', weight: 4 },

  // T-shapes (all 4 rotations)
  { id: 't1', cells: [{ r: 0, c: 0 }, { r: 0, c: 1 }, { r: 0, c: 2 }, { r: 1, c: 1 }], color: '#6366f1', weight: 5 },
  { id: 't2', cells: [{ r: 1, c: 0 }, { r: 1, c: 1 }, { r: 1, c: 2 }, { r: 0, c: 1 }], color: '#6366f1', weight: 5 },
  { id: 't3', cells: [{ r: 0, c: 0 }, { r: 1, c: 0 }, { r: 2, c: 0 }, { r: 1, c: 1 }], color: '#6366f1', weight: 4 },
  { id: 't4', cells: [{ r: 0, c: 1 }, { r: 1, c: 1 }, { r: 2, c: 1 }, { r: 1, c: 0 }], color: '#6366f1', weight: 4 },

  // S/Z shapes (horizontal & vertical)
  { id: 's1', cells: [{ r: 0, c: 1 }, { r: 0, c: 2 }, { r: 1, c: 0 }, { r: 1, c: 1 }], color: '#ef4444', weight: 4 },
  { id: 'z1', cells: [{ r: 0, c: 0 }, { r: 0, c: 1 }, { r: 1, c: 1 }, { r: 1, c: 2 }], color: '#22c55e', weight: 4 },
  { id: 's2', cells: [{ r: 0, c: 0 }, { r: 1, c: 0 }, { r: 1, c: 1 }, { r: 2, c: 1 }], color: '#ef4444', weight: 3 },
  { id: 'z2', cells: [{ r: 0, c: 1 }, { r: 1, c: 0 }, { r: 1, c: 1 }, { r: 2, c: 0 }], color: '#22c55e', weight: 3 },
];

let nextUid = 1;

function instantiateTemplate(tpl: PieceTemplate): DockPiece {
  let maxR = 0;
  let maxC = 0;
  for (const cell of tpl.cells) {
    if (cell.r > maxR) maxR = cell.r;
    if (cell.c > maxC) maxC = cell.c;
  }
  return {
    uid: nextUid++,
    templateId: tpl.id,
    cells: tpl.cells,
    color: tpl.color,
    rows: maxR + 1,
    cols: maxC + 1,
  };
}

function pickWeightedTemplate(
  pool: readonly PieceTemplate[] = PIECE_TEMPLATES,
  hardBias = 0
): PieceTemplate {
  let total = 0;
  const weights = pool.map((tpl) => {
    const big = tpl.cells.length >= 4 ? 1 + hardBias : tpl.cells.length <= 2 ? Math.max(0.35, 1 - hardBias * 0.45) : 1;
    const w = tpl.weight * big;
    total += w;
    return w;
  });
  let roll = Math.random() * total;
  for (let i = 0; i < pool.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return pool[i];
  }
  return pool[0];
}

export type BoardGrid = (string | null)[][];

export function createEmptyGrid(): BoardGrid {
  return Array.from({ length: GRID_SIZE }, () =>
    Array.from({ length: GRID_SIZE }, () => null)
  );
}

export function canPlacePiece(
  grid: BoardGrid,
  piece: Pick<DockPiece, 'cells'>,
  originR: number,
  originC: number
): boolean {
  for (const cell of piece.cells) {
    const r = originR + cell.r;
    const c = originC + cell.c;
    if (r < 0 || r >= GRID_SIZE || c < 0 || c >= GRID_SIZE) return false;
    if (grid[r][c] !== null) return false;
  }
  return true;
}

export function canPieceFitAnywhere(
  grid: BoardGrid,
  piece: Pick<DockPiece, 'cells' | 'rows' | 'cols'>
): boolean {
  for (let r = 0; r <= GRID_SIZE - piece.rows; r++) {
    for (let c = 0; c <= GRID_SIZE - piece.cols; c++) {
      if (canPlacePiece(grid, piece, r, c)) return true;
    }
  }
  return false;
}

export function hasAnyValidMove(
  grid: BoardGrid,
  dock: readonly (DockPiece | null)[]
): boolean {
  for (const piece of dock) {
    if (piece && canPieceFitAnywhere(grid, piece)) {
      return true;
    }
  }
  return false;
}

/**
 * Smart deal logic: deals 3 varied polyominoes and avoids instant dead-deals
 * when the board has space by swapping in a playable piece if needed.
 */
export function generateDockPieces(
  grid: BoardGrid,
  difficulty: 'chill' | 'classic' | 'master' = 'classic',
  score = 0
): (DockPiece | null)[] {
  // Progressive challenge bias: scales smoothly with score & mode while guaranteeing playable deals!
  const scoreTier = Math.min(1.1, score / 1400);
  const hardBias =
    difficulty === 'chill'
      ? Math.max(0, scoreTier * 0.35 - 0.15)
      : difficulty === 'master'
        ? 0.65 + scoreTier * 0.85
        : 0.15 + scoreTier * 0.7;

  const pieces: DockPiece[] = [];
  const usedIds = new Set<string>();

  for (let i = 0; i < 3; i++) {
    let tpl = pickWeightedTemplate(PIECE_TEMPLATES, hardBias);
    // Avoid 3 identical shapes in the same hand
    if (usedIds.has(tpl.id)) {
      tpl = pickWeightedTemplate(PIECE_TEMPLATES, hardBias);
    }
    usedIds.add(tpl.id);
    pieces.push(instantiateTemplate(tpl));
  }

  // Count how many pieces currently fit
  let fittingCount = pieces.filter((p) => canPieceFitAnywhere(grid, p)).length;
  if (fittingCount === 0) {
    const fitting = PIECE_TEMPLATES.filter((tpl) =>
      canPieceFitAnywhere(grid, instantiateTemplate(tpl))
    );
    if (fitting.length > 0) {
      const pick = pickWeightedTemplate(fitting, hardBias * 0.5);
      pieces[1] = instantiateTemplate(pick);
      fittingCount = 1;
    }
  }

  // On Chill/early Classic, offer a little extra breathing room when board is crowded; Master stays intense!
  let occupied = 0;
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (grid[r][c] !== null) occupied++;
    }
  }
  const rescueThresh = difficulty === 'chill' ? 28 : difficulty === 'classic' ? 38 : 99;
  if (occupied >= rescueThresh && fittingCount < 2) {
    const compactFitting = PIECE_TEMPLATES.filter(
      (tpl) => tpl.cells.length <= 4 && canPieceFitAnywhere(grid, instantiateTemplate(tpl))
    );
    if (compactFitting.length > 0) {
      const nonFittingIdx = pieces.findIndex((p) => !canPieceFitAnywhere(grid, p));
      if (nonFittingIdx !== -1) {
        pieces[nonFittingIdx] = instantiateTemplate(pickWeightedTemplate(compactFitting, 0));
      }
    }
  }

  return pieces;
}

/**
 * Finds the most crowded 4x4 region on the board (biasing toward center)
 * and clears it for the one-time Revive ability.
 */
export function clearReviveZone(
  grid: BoardGrid
): Array<{ r: number; c: number; color: string }> {
  let bestR = 2;
  let bestC = 2;
  let bestScore = -1;

  for (let sr = 1; sr <= GRID_SIZE - 5; sr++) {
    for (let sc = 1; sc <= GRID_SIZE - 5; sc++) {
      let count = 0;
      for (let r = sr; r < sr + 4; r++) {
        for (let c = sc; c < sc + 4; c++) {
          if (grid[r][c] !== null) count++;
        }
      }
      // Prefer center slightly on ties
      const centerDist = Math.abs(sr - 2) + Math.abs(sc - 2);
      const score = count * 10 - centerDist;
      if (score > bestScore) {
        bestScore = score;
        bestR = sr;
        bestC = sc;
      }
    }
  }

  const cleared: Array<{ r: number; c: number; color: string }> = [];
  for (let r = bestR; r < bestR + 4; r++) {
    for (let c = bestC; c < bestC + 4; c++) {
      const col = grid[r][c];
      if (col !== null) {
        cleared.push({ r, c, color: col });
        grid[r][c] = null;
      }
    }
  }
  return cleared;
}

export function getPreviewClearedLines(
  grid: BoardGrid,
  piece: DockPiece,
  originR: number,
  originC: number
): { rows: number[]; cols: number[] } {
  const occupied = new Set<string>();
  for (const cell of piece.cells) {
    occupied.add(`${originR + cell.r},${originC + cell.c}`);
  }

  const rows: number[] = [];
  for (let r = 0; r < GRID_SIZE; r++) {
    let full = true;
    for (let c = 0; c < GRID_SIZE; c++) {
      if (grid[r][c] === null && !occupied.has(`${r},${c}`)) {
        full = false;
        break;
      }
    }
    if (full) rows.push(r);
  }

  const cols: number[] = [];
  for (let c = 0; c < GRID_SIZE; c++) {
    let full = true;
    for (let r = 0; r < GRID_SIZE; r++) {
      if (grid[r][c] === null && !occupied.has(`${r},${c}`)) {
        full = false;
        break;
      }
    }
    if (full) cols.push(c);
  }

  return { rows, cols };
}
