import type { GameRegistryEntry } from '../sdk/gameSdk';

export const GAMES: GameRegistryEntry[] = [
  {
    slug: 'water-sort',
    title: 'Water Sort',
    genre: 'Puzzle',
    description:
      'Sort vibrant liquids into matching tubes. Plan ahead, undo moves, and clear handcrafted & endless levels.',
    controlsHint: 'Tap a tube to pick up, tap another to pour',
    accent: '#38bdf8',
    badgeLabel: 'Best Level',
    scoreUnit: 'Lvl',
    customChrome: true,
    // Paste your Google Play Store URL once published:
    // playStoreUrl: 'https://play.google.com/store/apps/details?id=com.pocketgames.watersort',
    load: () => import('./water-sort'),
  },
  {
    slug: 'block-blast',
    title: 'Block Blast',
    genre: 'Arcade',
    description:
      'Fit polyomino blocks onto an 8x8 board. Clear rows & columns together for massive combo streaks.',
    controlsHint: 'Drag pieces or tap piece then tap board',
    accent: '#f59e0b',
    badgeLabel: 'Best Score',
    customChrome: true,
    // Paste your Google Play Store URL once published:
    // playStoreUrl: 'https://play.google.com/store/apps/details?id=com.pocketgames.blockblast',
    load: () => import('./block-blast'),
  },
  {
    slug: 'tile-match',
    title: 'Tile Match',
    genre: 'Puzzle',
    description:
      'Tap glowing 3D mahjong tiles to match 3 of a kind in your tray. Clear layered zen boards at your own pace.',
    controlsHint: 'Tap unlocked tiles to collect 3 matching icons',
    accent: '#22c55e',
    badgeLabel: 'Best Level',
    scoreUnit: 'Lvl',
    customChrome: true,
    // Paste your Google Play Store URL once published:
    // playStoreUrl: 'https://play.google.com/store/apps/details?id=com.pocketgames.tilematch',
    load: () => import('./tile-match'),
  },
  {
    slug: 'fruit-merge',
    title: 'Fruit Merge',
    genre: 'Arcade',
    description:
      'Drop smiling kawaii fruits into the jar and merge matching pairs all the way up to the Giant Watermelon!',
    controlsHint: 'Slide or tap to aim and drop fruits',
    accent: '#ff6b4a',
    badgeLabel: 'Best Score',
    customChrome: true,
    // Paste your Google Play Store URL once published:
    // playStoreUrl: 'https://play.google.com/store/apps/details?id=com.pocketgames.fruitmerge',
    load: () => import('./fruit-merge'),
  },
  {
    slug: 'flow-connect',
    title: 'Flow Connect',
    genre: 'Puzzle',
    description:
      'Connect matching neon dots with glowing pipes and fill 100% of the board without crossing paths.',
    controlsHint: 'Drag from dot to matching dot to draw pipes',
    accent: '#818cf8',
    badgeLabel: 'Best Level',
    scoreUnit: 'Lvl',
    customChrome: true,
    // Paste your Google Play Store URL once published:
    // playStoreUrl: 'https://play.google.com/store/apps/details?id=com.pocketgames.flowconnect',
    load: () => import('./flow-connect'),
  },
  {
    slug: 'critter-crush',
    title: 'Critter Crush',
    genre: 'Puzzle',
    description:
      'Match adorable animated cats, dogs, cows, sheep, candies, ocean pals & gems with rockets, bombs, and rainbow stars!',
    controlsHint: 'Swipe or tap neighboring pieces to match 3+',
    accent: '#ec4899',
    badgeLabel: 'Best Level',
    scoreUnit: 'Lvl',
    customChrome: true,
    // Paste your Google Play Store URL once published:
    // playStoreUrl: 'https://play.google.com/store/apps/details?id=com.pocketgames.crittercrush',
    load: () => import('./critter-crush'),
  },
  {
    slug: 'bubble-pop',
    title: 'Bubble Pop',
    genre: 'Arcade',
    description:
      'Aim bank shots off walls, pop colorful bubble clusters, and unleash explosive Fireballs!',
    controlsHint: 'Drag to aim and release to shoot',
    accent: '#ec4899',
    badgeLabel: 'Best Score',
    customChrome: true,
    load: () => import('./bubble-pop'),
  },
  {
    slug: 'merge-2048',
    title: '2048 Merge',
    genre: 'Puzzle',
    description:
      'Swipe glossy number tiles to combine matching pairs and climb all the way to 2048 and beyond!',
    controlsHint: 'Swipe or use Arrow keys / D-Pad',
    accent: '#f59e0b',
    badgeLabel: 'Best Score',
    customChrome: true,
    load: () => import('./merge-2048'),
  },
  {
    slug: 'brick-breaker',
    title: 'Brick Breaker',
    genre: 'Arcade',
    description:
      'Fire a rapid-fire stream of glowing balls, collect +1 orbs, and shatter endless neon brick waves!',
    controlsHint: 'Drag to aim and release to launch balls',
    accent: '#38bdf8',
    badgeLabel: 'Best Wave',
    scoreUnit: 'Wave',
    customChrome: true,
    load: () => import('./brick-breaker'),
  },
  {
    slug: 'stack-tower',
    title: 'Stack Tower',
    genre: 'Arcade',
    description:
      'One-tap precision! Drop gliding 3D pastel slabs cleanly to chain musical Perfect combos.',
    controlsHint: 'Tap anywhere or press Space / A to drop',
    accent: '#a855f7',
    badgeLabel: 'Best Height',
    customChrome: true,
    load: () => import('./stack-tower'),
  },
  {
    slug: 'parking-jam',
    title: 'Parking Jam',
    genre: 'Puzzle',
    description:
      'Slide blocking vehicles out of the lot and guide the red hero car cleanly to the EXIT!',
    controlsHint: 'Drag cars along their lane to clear the exit',
    accent: '#f43f5e',
    badgeLabel: 'Best Level',
    scoreUnit: 'Lvl',
    customChrome: true,
    load: () => import('./parking-jam'),
  },
  {
    slug: 'word-swipe',
    title: 'Word Swipe',
    genre: 'Word',
    description:
      'Swipe across the cozy letter wheel to connect hidden words over relaxing scenic themes.',
    controlsHint: 'Drag across letters on the wheel to spell words',
    accent: '#10b981',
    badgeLabel: 'Best Level',
    scoreUnit: 'Lvl',
    customChrome: true,
    load: () => import('./word-swipe'),
  },
];

export function getGameBySlug(slug: string): GameRegistryEntry | undefined {
  return GAMES.find((game) => game.slug === slug);
}
