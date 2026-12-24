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
];

export function getGameBySlug(slug: string): GameRegistryEntry | undefined {
  return GAMES.find((game) => game.slug === slug);
}
