import { LIQUID_PALETTE } from './themes';
import type { LevelConfig, LevelDifficulty, Tube } from './types';

export const DEFAULT_CAPACITY = 4;
export const CHALLENGE_CAPACITY = 5;

// 10 curated, validated starter levels for 4-segment standard mode
export const STARTER_LEVELS: readonly Tube[][] = [
  // Level 1: 3 colors + 2 empty (gentle intro)
  [
    [0, 1, 2, 0],
    [1, 2, 0, 1],
    [2, 0, 1, 2],
    [],
    [],
  ],
  // Level 2: 4 colors + 2 empty
  [
    [0, 1, 2, 3],
    [3, 2, 1, 0],
    [1, 0, 3, 2],
    [2, 3, 0, 1],
    [],
    [],
  ],
  // Level 3: 5 colors + 2 empty (brisk early step-up!)
  [
    [0, 1, 2, 3],
    [4, 0, 1, 2],
    [3, 4, 0, 1],
    [2, 3, 4, 0],
    [1, 2, 3, 4],
    [],
    [],
  ],
  // Level 4: 5 colors + 2 empty (scrambled)
  [
    [0, 2, 4, 1],
    [3, 0, 1, 4],
    [2, 3, 0, 2],
    [4, 1, 3, 0],
    [1, 4, 2, 3],
    [],
    [],
  ],
  // Level 5: 6 colors + 2 empty (Hard milestone!)
  [
    [0, 1, 2, 3],
    [4, 5, 0, 1],
    [2, 3, 4, 5],
    [0, 2, 4, 1],
    [3, 5, 1, 2],
    [5, 4, 3, 0],
    [],
    [],
  ],
  // Level 6: 6 colors + 2 empty
  [
    [1, 0, 5, 2],
    [3, 4, 1, 0],
    [5, 2, 3, 4],
    [0, 5, 4, 1],
    [2, 3, 0, 5],
    [4, 1, 2, 3],
    [],
    [],
  ],
  // Level 7: 7 colors + 2 empty (Mystery intro!)
  [
    [0, 1, 2, 3],
    [4, 5, 6, 0],
    [1, 2, 3, 4],
    [5, 6, 0, 1],
    [2, 3, 4, 5],
    [6, 0, 1, 2],
    [3, 4, 5, 6],
    [],
    [],
  ],
  // Level 8: 7 colors + 2 empty
  [
    [6, 2, 0, 4],
    [1, 5, 3, 6],
    [0, 4, 2, 1],
    [5, 3, 6, 0],
    [4, 2, 1, 5],
    [3, 6, 0, 4],
    [2, 1, 5, 3],
    [],
    [],
  ],
  // Level 9: 8 colors + 2 empty
  [
    [0, 3, 6, 1],
    [4, 7, 2, 5],
    [1, 4, 7, 2],
    [5, 0, 3, 6],
    [2, 5, 0, 3],
    [6, 1, 4, 7],
    [3, 6, 1, 4],
    [7, 2, 5, 0],
    [],
    [],
  ],
  // Level 10: 8 colors + 2 empty (Super Hard tightly interleaved!)
  [
    [7, 2, 5, 0],
    [3, 6, 1, 4],
    [0, 5, 7, 2],
    [4, 1, 3, 6],
    [6, 0, 4, 1],
    [2, 7, 6, 3],
    [5, 3, 0, 7],
    [1, 4, 2, 5],
    [],
    [],
  ],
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

export function cloneTubes(tubes: readonly Tube[]): Tube[] {
  return tubes.map((t) => [...t]);
}

export function isTubeMonochrome(tube: readonly number[]): boolean {
  if (tube.length === 0) return true;
  const first = tube[0];
  for (let i = 1; i < tube.length; i++) {
    if (tube[i] !== first) return false;
  }
  return true;
}

export function isTubeFullSolved(
  tube: readonly number[],
  capacity: number = DEFAULT_CAPACITY
): boolean {
  return tube.length === capacity && isTubeMonochrome(tube);
}

export function isTubeSolved(
  tube: readonly number[],
  capacity: number = DEFAULT_CAPACITY
): boolean {
  return tube.length === 0 || isTubeFullSolved(tube, capacity);
}

export function isLevelSolved(
  tubes: readonly Tube[],
  capacity: number = DEFAULT_CAPACITY
): boolean {
  return tubes.every((t) => isTubeSolved(t, capacity));
}

export function getPourCount(
  source: readonly number[],
  target: readonly number[],
  capacity: number = DEFAULT_CAPACITY
): number {
  if (source.length === 0 || target.length >= capacity) return 0;
  const topColor = source[source.length - 1];
  if (target.length > 0 && target[target.length - 1] !== topColor) return 0;

  let runLength = 0;
  for (let i = source.length - 1; i >= 0; i--) {
    if (source[i] === topColor) runLength++;
    else break;
  }
  const space = capacity - target.length;
  return Math.min(runLength, space);
}

export function canPour(
  source: readonly number[],
  target: readonly number[],
  capacity: number = DEFAULT_CAPACITY
): boolean {
  return getPourCount(source, target, capacity) > 0;
}

export function hasProductiveMove(
  tubes: readonly Tube[],
  capacity: number = DEFAULT_CAPACITY
): boolean {
  for (let i = 0; i < tubes.length; i++) {
    const src = tubes[i];
    if (src.length === 0) continue;
    if (isTubeFullSolved(src, capacity)) continue;

    for (let j = 0; j < tubes.length; j++) {
      if (i === j) continue;
      const dst = tubes[j];
      if (!canPour(src, dst, capacity)) continue;
      // Pouring a monochrome tube into an empty tube is a no-op cycle
      if (dst.length === 0 && isTubeMonochrome(src)) continue;
      return true;
    }
  }
  return false;
}

function canonicalKey(tubes: readonly Tube[]): string {
  const parts = tubes.map((t) => t.join(','));
  parts.sort();
  return parts.join('|');
}

/**
 * Fast bounded DFS solver with canonical state deduplication to validate
 * that a generated level is genuinely solvable.
 */
export function isLevelSolvable(
  initialTubes: readonly Tube[],
  capacity: number = DEFAULT_CAPACITY,
  maxStates = 3500
): boolean {
  if (isLevelSolved(initialTubes, capacity)) return true;

  const visited = new Set<string>();
  const stack: Tube[][] = [cloneTubes(initialTubes)];
  visited.add(canonicalKey(initialTubes));

  let explored = 0;
  while (stack.length > 0 && explored < maxStates) {
    const state = stack.pop()!;
    explored++;

    // Collect candidate moves with a simple heuristic (prefer moves that complete or merge same color)
    const moves: Array<{ from: number; to: number; count: number; priority: number }> = [];
    let usedEmptyTarget = false;

    for (let i = 0; i < state.length; i++) {
      const src = state[i];
      if (src.length === 0 || isTubeFullSolved(src, capacity)) continue;
      const srcMono = isTubeMonochrome(src);

      for (let j = 0; j < state.length; j++) {
        if (i === j) continue;
        const dst = state[j];
        if (dst.length === 0) {
          if (srcMono || usedEmptyTarget) continue;
        }
        const count = getPourCount(src, dst, capacity);
        if (count <= 0) continue;

        if (dst.length === 0) usedEmptyTarget = true;

        // Priority: completing a tube > merging into monochrome > merging > moving to empty
        let priority = 0;
        if (dst.length + count === capacity && isTubeMonochrome(dst)) {
          priority = 4;
        } else if (dst.length > 0 && isTubeMonochrome(dst)) {
          priority = 3;
        } else if (dst.length > 0) {
          priority = 2;
        } else {
          priority = 1;
        }
        moves.push({ from: i, to: j, count, priority });
      }
    }

    // Sort ascending so highest-priority move is popped first from LIFO stack
    moves.sort((a, b) => a.priority - b.priority);

    for (const move of moves) {
      const next = cloneTubes(state);
      const src = next[move.from];
      const dst = next[move.to];
      for (let k = 0; k < move.count; k++) {
        const u = src.pop();
        if (u !== undefined) dst.push(u);
      }

      if (isLevelSolved(next, capacity)) return true;

      const key = canonicalKey(next);
      if (!visited.has(key)) {
        visited.add(key);
        stack.push(next);
      }
    }
  }

  return false;
}

/**
 * Counts how many adjacent segments inside tubes share the same color.
 * Lower values mean a more thoroughly scrambled (harder) puzzle.
 */
function countAdjacentPairs(tubes: readonly Tube[]): number {
  let pairs = 0;
  for (const t of tubes) {
    for (let i = 1; i < t.length; i++) {
      if (t[i] === t[i - 1]) pairs++;
    }
  }
  return pairs;
}

export function getLevelDifficulty(levelNumber: number): LevelDifficulty {
  const lvl = Math.max(1, Math.floor(levelNumber));
  if (lvl >= 10 && lvl % 10 === 0) return 'super-hard';
  if (lvl >= 5 && lvl % 5 === 0) return 'hard';
  return 'normal';
}

export function isMysteryLevel(levelNumber: number): boolean {
  const lvl = Math.max(1, Math.floor(levelNumber));
  // Introduce Mystery hidden-layer challenge at Level 6, then regular cadence
  return lvl >= 6 && (lvl % 5 === 1 || (lvl >= 15 && lvl % 8 === 0));
}

/**
 * Generates a level guaranteed to be solvable (verified by the bounded solver)
 * with smooth difficulty ramping up to 12 colors and tighter scrambles on
 * Hard / Super Hard milestone levels.
 */
export function generateProceduralLevel(
  levelNumber: number,
  capacity: number = DEFAULT_CAPACITY
): Tube[] {
  const difficulty = getLevelDifficulty(levelNumber);
  const maxColors = Math.min(LIQUID_PALETTE.length, capacity === 5 ? 10 : 12);

  let colorCount: number;
  if (capacity === 5) {
    // 5-segment challenge progression: starts at 3 colors, scales smoothly to 10
    const base = Math.min(maxColors - 1, 3 + Math.floor((levelNumber - 1) / 2));
    colorCount = Math.min(
      maxColors,
      base + (difficulty === 'super-hard' ? 1 : 0)
    );
  } else {
    // 4-segment endless progression (levels 11+):
    // Gradual wave ramp so later levels climb up to 12 colors without feeling flat
    const tier = Math.floor((levelNumber - 11) / 10); // 0 for 11-20, 1 for 21-30, 2 for 31+
    const wave = (levelNumber - 11) % 5; // 0..4 breather-to-peak cycle
    let base = 7 + Math.min(3, tier) + Math.floor(wave * 0.6);
    if (difficulty === 'hard') base += 1;
    if (difficulty === 'super-hard') base += 2;
    colorCount = Math.max(6, Math.min(maxColors, base));
  }
  const emptyCount = 2;

  const attempts = difficulty === 'normal' ? 24 : 36;
  const maxPairsAllowed =
    difficulty === 'super-hard' ? 1 : difficulty === 'hard' ? 3 : 6;

  let bestCandidate: Tube[] | null = null;
  let bestPairs = Infinity;

  for (let attempt = 0; attempt < attempts; attempt++) {
    const rand = mulberry32(
      levelNumber * 7919 + capacity * 31337 + attempt * 104729
    );
    const pool: number[] = [];
    for (let c = 0; c < colorCount; c++) {
      for (let k = 0; k < capacity; k++) {
        pool.push(c);
      }
    }

    // Fisher-Yates shuffle
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      const tmp = pool[i];
      pool[i] = pool[j];
      pool[j] = tmp;
    }

    const tubes: Tube[] = [];
    for (let t = 0; t < colorCount; t++) {
      tubes.push(pool.slice(t * capacity, (t + 1) * capacity));
    }
    for (let e = 0; e < emptyCount; e++) {
      tubes.push([]);
    }

    const anyAlreadySolved = tubes.some((t) => isTubeFullSolved(t, capacity));
    if (anyAlreadySolved || !hasProductiveMove(tubes, capacity)) continue;

    // Guarantee solvability so no level is ever impossible
    if (!isLevelSolvable(tubes, capacity, 4500)) continue;

    const pairs = countAdjacentPairs(tubes);
    if (pairs <= maxPairsAllowed) {
      return tubes;
    }
    if (pairs < bestPairs) {
      bestPairs = pairs;
      bestCandidate = tubes;
    }
  }

  if (bestCandidate) return bestCandidate;

  // Deterministic solvable fallback built via cyclic interleave
  const fallback: Tube[] = [];
  for (let t = 0; t < colorCount; t++) {
    const tube: Tube = [];
    for (let k = 0; k < capacity; k++) {
      tube.push((t + k) % colorCount);
    }
    fallback.push(tube);
  }
  for (let e = 0; e < emptyCount; e++) {
    fallback.push([]);
  }
  return fallback;
}

export function getLevelTubes(
  levelNumber: number,
  capacity: number = DEFAULT_CAPACITY
): Tube[] {
  const idx = Math.max(1, Math.floor(levelNumber));
  if (capacity === DEFAULT_CAPACITY && idx <= STARTER_LEVELS.length) {
    return cloneTubes(STARTER_LEVELS[idx - 1]);
  }
  return generateProceduralLevel(idx, capacity);
}

export function getLevelConfig(
  levelNumber: number,
  capacity: number = DEFAULT_CAPACITY
): LevelConfig {
  const idx = Math.max(1, Math.floor(levelNumber));
  const difficulty = getLevelDifficulty(idx);
  const isMystery = isMysteryLevel(idx);
  const bonusCoins =
    (difficulty === 'super-hard' ? 20 : difficulty === 'hard' ? 10 : 0) +
    (isMystery ? 10 : 0);

  return {
    level: idx,
    tubes: getLevelTubes(idx, capacity),
    difficulty,
    isMystery,
    bonusCoins,
  };
}

/**
 * Computes the starting revealed index for a tube on a Mystery level:
 * the entire top contiguous color run is visible, and layers underneath are hidden.
 */
export function computeInitialRevealedIndex(tube: readonly number[]): number {
  if (tube.length === 0) return 0;
  const topColor = tube[tube.length - 1];
  let idx = tube.length - 1;
  while (idx > 0 && tube[idx - 1] === topColor) {
    idx--;
  }
  return idx;
}

export function calculateStars(
  moves: number,
  colorCount: number,
  capacity: number
): number {
  const par = Math.round(colorCount * (capacity * 0.82));
  if (moves <= par + 1) return 3;
  if (moves <= par + 6) return 2;
  return 1;
}

export interface HintMove {
  from: number;
  to: number;
}

/**
 * Finds a recommended next move using a bounded canonical DFS solver,
 * falling back to the best productive heuristic move if the search budget is reached.
 */
export function findHintMove(
  tubes: readonly Tube[],
  capacity: number = DEFAULT_CAPACITY,
  maxStates = 3500
): HintMove | null {
  if (isLevelSolved(tubes, capacity)) return null;

  interface Node {
    state: Tube[];
    firstMove: HintMove | null;
  }

  const getRankedMoves = (state: readonly Tube[]) => {
    const moves: Array<{ from: number; to: number; count: number; priority: number }> = [];
    let usedEmptyTarget = false;

    for (let i = 0; i < state.length; i++) {
      const src = state[i];
      if (src.length === 0 || isTubeFullSolved(src, capacity)) continue;
      const srcMono = isTubeMonochrome(src);

      for (let j = 0; j < state.length; j++) {
        if (i === j) continue;
        const dst = state[j];
        if (dst.length === 0) {
          if (srcMono || usedEmptyTarget) continue;
        }
        const count = getPourCount(src, dst, capacity);
        if (count <= 0) continue;

        if (dst.length === 0) usedEmptyTarget = true;

        let priority = 0;
        if (dst.length + count === capacity && isTubeMonochrome(dst)) {
          priority = 4;
        } else if (dst.length > 0 && isTubeMonochrome(dst)) {
          priority = 3;
        } else if (dst.length > 0) {
          priority = 2;
        } else {
          priority = 1;
        }
        moves.push({ from: i, to: j, count, priority });
      }
    }
    return moves;
  };

  const initialMoves = getRankedMoves(tubes);
  if (initialMoves.length === 0) return null;

  // Track best immediate heuristic move as a fast fallback
  let bestFallback: HintMove = { from: initialMoves[0].from, to: initialMoves[0].to };
  let bestPrio = -1;
  for (const m of initialMoves) {
    if (m.priority > bestPrio) {
      bestPrio = m.priority;
      bestFallback = { from: m.from, to: m.to };
    }
  }

  const visited = new Set<string>([canonicalKey(tubes)]);
  const stack: Node[] = [{ state: cloneTubes(tubes), firstMove: null }];

  let explored = 0;
  while (stack.length > 0 && explored < maxStates) {
    const node = stack.pop()!;
    explored++;

    const moves = getRankedMoves(node.state);
    moves.sort((a, b) => a.priority - b.priority);

    for (const move of moves) {
      const next = cloneTubes(node.state);
      const src = next[move.from];
      const dst = next[move.to];
      for (let k = 0; k < move.count; k++) {
        const u = src.pop();
        if (u !== undefined) dst.push(u);
      }

      const firstMove = node.firstMove ?? { from: move.from, to: move.to };
      if (isLevelSolved(next, capacity)) {
        return firstMove;
      }

      const key = canonicalKey(next);
      if (!visited.has(key)) {
        visited.add(key);
        stack.push({ state: next, firstMove });
      }
    }
  }

  return bestFallback;
}
