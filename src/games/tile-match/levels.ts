export interface TileSlot {
  gx: number; // grid half-units (0..10; 2 units = 1 full tile width)
  gy: number; // grid half-units (0..8; 2 units = 1 full tile height)
  layer: number;
}

export interface TileMatchLevelDef {
  level: number;
  name: string;
  numTypes: number;
  tiles: Array<{
    id: number;
    typeId: number;
    gx: number;
    gy: number;
    layer: number;
  }>;
}

export const TOTAL_TILE_MATCH_LEVELS = 120;

export const TILE_ICON_COUNT = 16;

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

interface LayoutPattern {
  name: string;
  build: (layers: number) => TileSlot[];
}

function dedupeSlots(raw: TileSlot[]): TileSlot[] {
  const seen = new Set<string>();
  const out: TileSlot[] = [];
  for (const s of raw) {
    const key = `${s.layer}:${s.gx}:${s.gy}`;
    if (!seen.has(key)) {
      seen.add(key);
      out.push(s);
    }
  }
  return out;
}

// 15 distinct architectural 3D layouts spanning gx: 0..10 (6 cols max) & gy: 0..8 (5 rows max)
const LAYOUT_PATTERNS: readonly LayoutPattern[] = [
  {
    name: 'Zen Pyramid',
    build: (layers) => {
      const s: TileSlot[] = [];
      for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) s.push({ gx: c * 2, gy: r * 2, layer: 0 });
      if (layers >= 2) for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) s.push({ gx: c * 2 + 1, gy: r * 2 + 1, layer: 1 });
      if (layers >= 3) for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) s.push({ gx: c * 2 + 2, gy: r * 2 + 2, layer: 2 });
      if (layers >= 4) for (let c = 0; c < 2; c++) s.push({ gx: c * 2 + 3, gy: 3, layer: 3 });
      if (layers >= 5) s.push({ gx: 4, gy: 3, layer: 4 });
      return s;
    },
  },
  {
    name: 'Twin Pagodas',
    build: (layers) => {
      const s: TileSlot[] = [];
      for (let r = 0; r < 4; r++) {
        for (const c of [0, 1, 3, 4]) s.push({ gx: c * 2, gy: r * 2, layer: 0 });
      }
      if (layers >= 2) {
        for (let r = 0; r < 3; r++) {
          for (const gx of [1, 7]) s.push({ gx, gy: r * 2 + 1, layer: 1 });
        }
        s.push({ gx: 4, gy: 2, layer: 1 }, { gx: 4, gy: 4, layer: 1 });
      }
      if (layers >= 3) {
        for (let r = 0; r < 2; r++) {
          for (const gx of [1, 7]) s.push({ gx, gy: r * 2 + 2, layer: 2 });
        }
        s.push({ gx: 4, gy: 3, layer: 2 });
      }
      if (layers >= 4) {
        s.push({ gx: 1, gy: 3, layer: 3 }, { gx: 7, gy: 3, layer: 3 }, { gx: 4, gy: 3, layer: 3 });
      }
      return s;
    },
  },
  {
    name: 'Crystal Diamond',
    build: (layers) => {
      const s: TileSlot[] = [];
      const mask0 = [
        [2],
        [1, 2, 3],
        [0, 1, 2, 3, 4],
        [1, 2, 3],
        [2],
      ];
      mask0.forEach((cols, r) => cols.forEach((c) => s.push({ gx: c * 2, gy: r * 2, layer: 0 })));
      if (layers >= 2) {
        for (let r = 1; r <= 3; r++) for (let c = 1; c <= 3; c++) s.push({ gx: c * 2, gy: r * 2, layer: 1 });
      }
      if (layers >= 3) {
        for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) s.push({ gx: 3 + c * 2, gy: 3 + r * 2, layer: 2 });
        s.push({ gx: 4, gy: 2, layer: 2 }, { gx: 4, gy: 6, layer: 2 });
      }
      if (layers >= 4) {
        s.push({ gx: 4, gy: 4, layer: 3 }, { gx: 2, gy: 4, layer: 3 }, { gx: 6, gy: 4, layer: 3 });
      }
      if (layers >= 5) {
        s.push({ gx: 4, gy: 4, layer: 4 });
      }
      return s;
    },
  },
  {
    name: 'Sweet Heart',
    build: (layers) => {
      const s: TileSlot[] = [];
      const pts0: [number, number][] = [
        [1, 0], [3, 0],
        [0, 1], [1, 1], [2, 1], [3, 1], [4, 1],
        [0, 2], [1, 2], [2, 2], [3, 2], [4, 2],
        [1, 3], [2, 3], [3, 3],
        [2, 4],
      ];
      for (const [c, r] of pts0) s.push({ gx: c * 2, gy: r * 2, layer: 0 });
      if (layers >= 2) {
        for (const [c, r] of [[1, 1], [2, 1], [3, 1], [1, 2], [2, 2], [3, 2], [2, 3]]) {
          s.push({ gx: c * 2, gy: r * 2, layer: 1 });
        }
        s.push({ gx: 3, gy: 1, layer: 1 }, { gx: 5, gy: 1, layer: 1 });
      }
      if (layers >= 3) {
        for (const [gx, gy] of [[3, 3], [5, 3], [4, 5], [2, 3], [6, 3], [4, 3]]) {
          s.push({ gx, gy, layer: 2 });
        }
      }
      if (layers >= 4) {
        s.push({ gx: 4, gy: 3, layer: 3 }, { gx: 4, gy: 4, layer: 4 });
      }
      return s;
    },
  },
  {
    name: 'Royal Butterfly',
    build: (layers) => {
      const s: TileSlot[] = [];
      const rows = [
        [0, 4],
        [0, 1, 3, 4],
        [0, 1, 2, 3, 4],
        [0, 1, 3, 4],
        [0, 4],
      ];
      rows.forEach((cols, r) => cols.forEach((c) => s.push({ gx: c * 2, gy: r * 2, layer: 0 })));
      if (layers >= 2) {
        for (const [gx, gy] of [[1, 2], [1, 4], [1, 6], [7, 2], [7, 4], [7, 6], [4, 4]]) {
          s.push({ gx, gy, layer: 1 });
        }
      }
      if (layers >= 3) {
        for (const [gx, gy] of [[1, 3], [1, 5], [7, 3], [7, 5], [4, 4], [3, 4], [5, 4]]) {
          s.push({ gx, gy, layer: 2 });
        }
      }
      if (layers >= 4) {
        s.push({ gx: 1, gy: 4, layer: 3 }, { gx: 7, gy: 4, layer: 3 }, { gx: 4, gy: 4, layer: 3 });
      }
      return s;
    },
  },
  {
    name: 'Candy Castle',
    build: (layers) => {
      const s: TileSlot[] = [];
      for (const c of [0, 2, 4]) s.push({ gx: c * 2, gy: 0, layer: 0 });
      for (let r = 1; r < 5; r++) for (let c = 0; c < 5; c++) s.push({ gx: c * 2, gy: r * 2, layer: 0 });
      if (layers >= 2) {
        for (let r = 1; r < 4; r++) for (let c = 0; c < 4; c++) s.push({ gx: c * 2 + 1, gy: r * 2 + 1, layer: 1 });
      }
      if (layers >= 3) {
        for (let r = 1; r < 4; r++) for (const gx of [2, 4, 6]) s.push({ gx, gy: r * 2, layer: 2 });
      }
      if (layers >= 4) {
        for (const [gx, gy] of [[2, 4], [4, 4], [6, 4], [4, 2], [4, 6]]) s.push({ gx, gy, layer: 3 });
      }
      return s;
    },
  },
  {
    name: 'Golden Crown',
    build: (layers) => {
      const s: TileSlot[] = [];
      for (const c of [0, 2, 4]) s.push({ gx: c * 2, gy: 0, layer: 0 });
      for (const c of [0, 1, 2, 3, 4]) {
        s.push({ gx: c * 2, gy: 2, layer: 0 });
        s.push({ gx: c * 2, gy: 4, layer: 0 });
        s.push({ gx: c * 2, gy: 6, layer: 0 });
      }
      if (layers >= 2) {
        for (let c = 0; c < 4; c++) {
          s.push({ gx: c * 2 + 1, gy: 3, layer: 1 });
          s.push({ gx: c * 2 + 1, gy: 5, layer: 1 });
        }
        s.push({ gx: 4, gy: 1, layer: 1 });
      }
      if (layers >= 3) {
        for (const c of [1, 2, 3]) {
          s.push({ gx: c * 2, gy: 4, layer: 2 });
          s.push({ gx: c * 2, gy: 6, layer: 2 });
        }
      }
      if (layers >= 4) {
        s.push({ gx: 3, gy: 4, layer: 3 }, { gx: 5, gy: 4, layer: 3 }, { gx: 4, gy: 5, layer: 3 });
      }
      return s;
    },
  },
  {
    name: 'Starlight Cross',
    build: (layers) => {
      const s: TileSlot[] = [];
      for (let c = 0; c < 5; c++) s.push({ gx: c * 2, gy: 4, layer: 0 });
      for (let r = 0; r < 5; r++) s.push({ gx: 4, gy: r * 2, layer: 0 });
      for (const [c, r] of [[1, 1], [3, 1], [1, 3], [3, 3]]) s.push({ gx: c * 2, gy: r * 2, layer: 0 });
      if (layers >= 2) {
        for (let r = 1; r <= 3; r++) for (let c = 1; c <= 3; c++) s.push({ gx: c * 2, gy: r * 2, layer: 1 });
      }
      if (layers >= 3) {
        for (const [gx, gy] of [[3, 3], [5, 3], [3, 5], [5, 5], [4, 2], [4, 6], [2, 4], [6, 4]]) {
          s.push({ gx, gy, layer: 2 });
        }
      }
      if (layers >= 4) {
        s.push({ gx: 4, gy: 4, layer: 3 }, { gx: 4, gy: 4, layer: 4 }, { gx: 3, gy: 4, layer: 3 }, { gx: 5, gy: 4, layer: 3 });
      }
      return s;
    },
  },
  {
    name: 'Hourglass Temple',
    build: (layers) => {
      const s: TileSlot[] = [];
      for (let c = 0; c < 5; c++) {
        s.push({ gx: c * 2, gy: 0, layer: 0 });
        s.push({ gx: c * 2, gy: 8, layer: 0 });
      }
      for (let c = 1; c <= 3; c++) {
        s.push({ gx: c * 2, gy: 2, layer: 0 });
        s.push({ gx: c * 2, gy: 6, layer: 0 });
      }
      s.push({ gx: 4, gy: 4, layer: 0 }, { gx: 2, gy: 4, layer: 0 }, { gx: 6, gy: 4, layer: 0 });
      if (layers >= 2) {
        for (let c = 1; c <= 3; c++) {
          s.push({ gx: c * 2, gy: 1, layer: 1 });
          s.push({ gx: c * 2, gy: 7, layer: 1 });
        }
        s.push({ gx: 3, gy: 4, layer: 1 }, { gx: 5, gy: 4, layer: 1 });
      }
      if (layers >= 3) {
        s.push({ gx: 4, gy: 2, layer: 2 }, { gx: 4, gy: 6, layer: 2 }, { gx: 4, gy: 4, layer: 2 }, { gx: 2, gy: 1, layer: 2 }, { gx: 6, gy: 1, layer: 2 }, { gx: 2, gy: 7, layer: 2 }, { gx: 6, gy: 7, layer: 2 });
      }
      if (layers >= 4) {
        s.push({ gx: 4, gy: 4, layer: 3 }, { gx: 4, gy: 1, layer: 3 }, { gx: 4, gy: 7, layer: 3 });
      }
      return s;
    },
  },
  {
    name: 'Sky Garden',
    build: (layers) => {
      const s: TileSlot[] = [];
      for (let r = 0; r < 5; r++) {
        for (let c = 0; c < 5; c++) {
          if (r === 2 && c === 2) continue;
          s.push({ gx: c * 2, gy: r * 2, layer: 0 });
        }
      }
      if (layers >= 2) {
        for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) s.push({ gx: c * 2 + 1, gy: r * 2 + 1, layer: 1 });
      }
      if (layers >= 3) {
        for (let r = 1; r <= 3; r++) for (let c = 1; c <= 3; c++) s.push({ gx: c * 2, gy: r * 2, layer: 2 });
      }
      if (layers >= 4) {
        for (const [gx, gy] of [[3, 3], [5, 3], [3, 5], [5, 5], [4, 4]]) s.push({ gx, gy, layer: 3 });
      }
      return s;
    },
  },
  {
    name: 'Emerald Bridge',
    build: (layers) => {
      const s: TileSlot[] = [];
      for (let c = 0; c < 5; c++) {
        s.push({ gx: c * 2, gy: 0, layer: 0 });
        s.push({ gx: c * 2, gy: 4, layer: 0 });
        s.push({ gx: c * 2, gy: 8, layer: 0 });
      }
      for (const c of [0, 2, 4]) {
        s.push({ gx: c * 2, gy: 2, layer: 0 });
        s.push({ gx: c * 2, gy: 6, layer: 0 });
      }
      if (layers >= 2) {
        for (let c = 0; c < 4; c++) {
          s.push({ gx: c * 2 + 1, gy: 1, layer: 1 });
          s.push({ gx: c * 2 + 1, gy: 4, layer: 1 });
          s.push({ gx: c * 2 + 1, gy: 7, layer: 1 });
        }
      }
      if (layers >= 3) {
        for (const gx of [2, 4, 6]) {
          s.push({ gx, gy: 2, layer: 2 }, { gx, gy: 6, layer: 2 });
        }
      }
      if (layers >= 4) {
        s.push({ gx: 4, gy: 4, layer: 3 }, { gx: 2, gy: 4, layer: 3 }, { gx: 6, gy: 4, layer: 3 });
      }
      return s;
    },
  },
  {
    name: 'Lotus Blossom',
    build: (layers) => {
      const s: TileSlot[] = [];
      const coords: [number, number][] = [
        [2, 0],
        [1, 1], [2, 1], [3, 1],
        [0, 2], [1, 2], [2, 2], [3, 2], [4, 2],
        [0, 3], [1, 3], [2, 3], [3, 3], [4, 3],
        [1, 4], [2, 4], [3, 4],
      ];
      for (const [c, r] of coords) s.push({ gx: c * 2, gy: r * 2, layer: 0 });
      if (layers >= 2) {
        for (let c = 0; c < 4; c++) {
          s.push({ gx: c * 2 + 1, gy: 3, layer: 1 });
          s.push({ gx: c * 2 + 1, gy: 5, layer: 1 });
        }
        s.push({ gx: 3, gy: 1, layer: 1 }, { gx: 5, gy: 1, layer: 1 });
      }
      if (layers >= 3) {
        for (const [gx, gy] of [[2, 4], [4, 4], [6, 4], [4, 2], [4, 6], [3, 5], [5, 5]]) {
          s.push({ gx, gy, layer: 2 });
        }
      }
      if (layers >= 4) {
        s.push({ gx: 4, gy: 4, layer: 3 }, { gx: 4, gy: 3, layer: 4 });
      }
      return s;
    },
  },
  {
    name: 'Grand Fortress',
    build: (layers) => {
      const s: TileSlot[] = [];
      for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) s.push({ gx: c * 2, gy: r * 2, layer: 0 });
      if (layers >= 2) {
        for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) s.push({ gx: c * 2 + 1, gy: r * 2 + 1, layer: 1 });
      }
      if (layers >= 3) {
        for (let r = 1; r <= 3; r++) for (let c = 1; c <= 3; c++) s.push({ gx: c * 2, gy: r * 2, layer: 2 });
      }
      if (layers >= 4) {
        for (let r = 1; r <= 2; r++) for (let c = 1; c <= 2; c++) s.push({ gx: c * 2 + 1, gy: r * 2 + 1, layer: 3 });
      }
      if (layers >= 5) {
        s.push({ gx: 4, gy: 4, layer: 4 }, { gx: 2, gy: 2, layer: 4 }, { gx: 6, gy: 2, layer: 4 }, { gx: 2, gy: 6, layer: 4 }, { gx: 6, gy: 6, layer: 4 });
      }
      return s;
    },
  },
  {
    name: 'Candy Spiral',
    build: (layers) => {
      const s: TileSlot[] = [];
      for (let c = 0; c < 5; c++) s.push({ gx: c * 2, gy: 0, layer: 0 }, { gx: c * 2, gy: 8, layer: 0 });
      for (let r = 1; r < 4; r++) s.push({ gx: 0, gy: r * 2, layer: 0 }, { gx: 8, gy: r * 2, layer: 0 });
      for (let r = 1; r <= 3; r++) for (let c = 1; c <= 3; c++) s.push({ gx: c * 2, gy: r * 2, layer: 1 });
      if (layers >= 3) {
        for (let r = 1; r <= 2; r++) for (let c = 1; c <= 2; c++) s.push({ gx: c * 2 + 1, gy: r * 2 + 1, layer: 2 });
        s.push({ gx: 2, gy: 0, layer: 1 }, { gx: 6, gy: 0, layer: 1 }, { gx: 2, gy: 8, layer: 1 }, { gx: 6, gy: 8, layer: 1 });
      }
      if (layers >= 4) {
        for (const [gx, gy] of [[2, 4], [4, 2], [6, 4], [4, 6], [4, 4]]) s.push({ gx, gy, layer: 3 });
      }
      if (layers >= 5) {
        s.push({ gx: 4, gy: 4, layer: 4 });
      }
      return s;
    },
  },
  {
    name: 'Prism Vault',
    build: (layers) => {
      const s: TileSlot[] = [];
      for (let r = 0; r < 5; r++) {
        for (let c = 0; c < 5; c++) {
          if ((r + c) % 2 === 0 || (r >= 1 && r <= 3 && c >= 1 && c <= 3)) {
            s.push({ gx: c * 2, gy: r * 2, layer: 0 });
          }
        }
      }
      if (layers >= 2) {
        for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) s.push({ gx: c * 2 + 1, gy: r * 2 + 1, layer: 1 });
      }
      if (layers >= 3) {
        for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) s.push({ gx: c * 2 + 2, gy: r * 2 + 2, layer: 2 });
      }
      if (layers >= 4) {
        for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) s.push({ gx: c * 2 + 3, gy: r * 2 + 3, layer: 3 });
      }
      if (layers >= 5) {
        s.push({ gx: 4, gy: 4, layer: 4 }, { gx: 4, gy: 2, layer: 4 }, { gx: 4, gy: 6, layer: 4 });
      }
      return s;
    },
  },
];

function isBlockedBy(a: TileSlot, others: readonly TileSlot[], removed: readonly boolean[]): boolean {
  for (let i = 0; i < others.length; i++) {
    if (removed[i]) continue;
    const b = others[i];
    if (b.layer <= a.layer) continue;
    if (Math.abs(b.gx - a.gx) < 2 && Math.abs(b.gy - a.gy) < 2) return true;
  }
  return false;
}

/**
 * Generates one of 120 unique, mathematically guaranteed solvable Tile Match levels:
 * 1. Total tile count is ALWAYS an exact multiple of 3 (totalTiles % 3 === 0).
 * 2. Every icon type appears an exact multiple of 3 times.
 * 3. Constructive peel-assignment assigns matching triples onto peelable top-down waves,
 *    so a valid winning sequence ALWAYS exists with a 7-slot tray (zero deadlocked deals!).
 */
export function generateTileMatchLevel(levelNum: number): TileMatchLevelDef {
  const safe = Math.max(1, Math.floor(levelNum));
  const rand = mulberry32(safe * 104729 + 7919);

  const pattern = LAYOUT_PATTERNS[(safe - 1) % LAYOUT_PATTERNS.length];
  const tier = Math.floor((safe - 1) / LAYOUT_PATTERNS.length); // 0..7 across 120 levels
  const layers = Math.min(5, safe <= 2 ? 2 : safe <= 8 ? 3 : safe <= 25 ? 4 : 5);

  let rawSlots = dedupeSlots(pattern.build(layers));

  // Scale desired tile count progressively from 24 (Lvl 1) up to 66-75 (Lvl 80-120), strictly divisible by 3!
  const desiredTriples = Math.min(
    24,
    8 + Math.floor(safe * 0.35) + Math.min(4, tier),
  );
  const desiredTiles = desiredTriples * 3;

  // If rawSlots has fewer than desiredTiles, add extra upper stack layers cleanly on existing valid coords
  if (rawSlots.length < desiredTiles) {
    const extra: TileSlot[] = [];
    let nextLayer = layers;
    while (rawSlots.length + extra.length < desiredTiles && nextLayer < 8) {
      const prevLayerSlots = rawSlots.filter((s) => s.layer === Math.max(0, nextLayer - 2));
      for (const base of prevLayerSlots) {
        if (rawSlots.length + extra.length >= desiredTiles) break;
        extra.push({ gx: base.gx, gy: base.gy, layer: nextLayer });
      }
      nextLayer++;
    }
    rawSlots = dedupeSlots([...rawSlots, ...extra]);
  }

  // Strictly trim to an exact multiple of 3 <= rawSlots.length (preferring trimming highest-layer outer tiles so shape stays symmetric)
  const usableTriples = Math.max(6, Math.floor(Math.min(rawSlots.length, desiredTiles) / 3));
  const totalTiles = usableTriples * 3;

  // Sort deterministically by layer asc, center-distance asc so trimmed slots keep the core sculpture balanced
  const orderedSlots = [...rawSlots].sort((a, b) => {
    if (a.layer !== b.layer) return a.layer - b.layer;
    const da = Math.abs(a.gx - 4) + Math.abs(a.gy - 4);
    const db = Math.abs(b.gx - 4) + Math.abs(b.gy - 4);
    return da - db || a.gy - b.gy || a.gx - b.gx;
  });
  const chosenSlots = orderedSlots.slice(0, totalTiles);

  // Number of distinct tile icons scales cleanly from 5 (Lvl 1) to 14 (Lvl 100+)
  const numTypes = Math.min(
    TILE_ICON_COUNT,
    Math.min(usableTriples, 5 + Math.floor((safe - 1) / 4)),
  );

  // Constructive peel-order assignment:
  // Repeatedly peel 3 currently-unblocked slots (from the free top frontier) and give them a matching typeId!
  // Mixing across a small frontier window makes levels fun & strategic while GUARANTEEING a valid 7-slot clear path!
  const removed = new Array<boolean>(totalTiles).fill(false);
  const assignedType = new Array<number>(totalTiles).fill(0);
  const typeOffset = Math.floor(rand() * TILE_ICON_COUNT);

  const tripleTypes: number[] = [];
  for (let t = 0; t < usableTriples; t++) {
    tripleTypes.push((typeOffset + (t % numTypes)) % TILE_ICON_COUNT);
  }
  // Shuffle triple order
  for (let i = tripleTypes.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = tripleTypes[i];
    tripleTypes[i] = tripleTypes[j];
    tripleTypes[j] = tmp;
  }

  let remainingCount = totalTiles;
  let tripleCursor = 0;

  // Peel with a gentle stagger buffer (max 3 open pending slots at a time -> ALWAYS fits comfortably in 7-slot tray!)
  const pendingSlots: number[] = [];

  while (remainingCount > 0) {
    const freeIndices: number[] = [];
    for (let i = 0; i < totalTiles; i++) {
      if (!removed[i] && !isBlockedBy(chosenSlots[i], chosenSlots, removed)) {
        freeIndices.push(i);
      }
    }
    // Shuffle freeIndices
    for (let i = freeIndices.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      const tmp = freeIndices[i];
      freeIndices[i] = freeIndices[j];
      freeIndices[j] = tmp;
    }

    // Pop up to 3 slots (keeping pending buffer <= 5 so every level is cleanly solvable in a 7-slot tray!)
    const takeCount = Math.min(freeIndices.length, Math.max(3, 5 - pendingSlots.length));
    for (let k = 0; k < takeCount; k++) {
      const idx = freeIndices[k];
      removed[idx] = true;
      remainingCount--;
      pendingSlots.push(idx);
    }

    // Flush triples from pendingSlots whenever >= 3 (keeping open depth <= 4 -> 100% solvable!)
    while (pendingSlots.length >= 3 && (pendingSlots.length > 4 || remainingCount === 0)) {
      const typeId = tripleTypes[tripleCursor++];
      for (let k = 0; k < 3; k++) {
        const span = Math.min(pendingSlots.length, 3);
        const pick = Math.floor(rand() * span);
        const slotIdx = pendingSlots.splice(pick, 1)[0];
        assignedType[slotIdx] = typeId;
      }
    }
  }

  // Flush any remaining exact triple
  while (pendingSlots.length >= 3) {
    const typeId = tripleTypes[tripleCursor++];
    for (let k = 0; k < 3; k++) {
      const slotIdx = pendingSlots.pop()!;
      assignedType[slotIdx] = typeId;
    }
  }

  return {
    level: safe,
    name: pattern.name,
    numTypes,
    tiles: chosenSlots.map((slot, idx) => ({
      id: idx + 1,
      typeId: assignedType[idx],
      gx: slot.gx,
      gy: slot.gy,
      layer: slot.layer,
    })),
  };
}
