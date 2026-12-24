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
];

export function getGameBySlug(slug: string): GameRegistryEntry | undefined {
  return GAMES.find((game) => game.slug === slug);
}
