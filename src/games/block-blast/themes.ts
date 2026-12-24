export type BbThemeId =
  | 'midnight-neon'
  | 'candy-pop'
  | 'rainbow-pastel'
  | 'sakura-bloom'
  | 'ocean-gem'
  | 'royal-gold';

export interface BbThemeDef {
  id: BbThemeId;
  name: string;
  tagline: string;
  unlockBest: number;
  isLight: boolean;
  topBg: string;
  midBg: string;
  bottomBg: string;
  glow: string;
  boardOuter: string;
  boardInner: string;
  boardRim: string;
  cellEmpty: string;
  cellStroke: string;
  dockBg: string;
  dockBorder: string;
  cssGradient: string;
}

export const BB_THEMES: readonly BbThemeDef[] = [
  {
    id: 'midnight-neon',
    name: 'Midnight Neon',
    tagline: 'Classic dark cobalt arcade glow',
    unlockBest: 0,
    isLight: false,
    topBg: '#152348',
    midBg: '#0d1631',
    bottomBg: '#070d1e',
    glow: 'rgba(56, 189, 248, 0.18)',
    boardOuter: '#0e172e',
    boardInner: '#0a1124',
    boardRim: 'rgba(56, 189, 248, 0.34)',
    cellEmpty: 'rgba(22, 34, 62, 0.88)',
    cellStroke: 'rgba(148, 163, 184, 0.08)',
    dockBg: 'rgba(15, 23, 42, 0.58)',
    dockBorder: 'rgba(148, 163, 184, 0.16)',
    cssGradient: 'linear-gradient(165deg, #152348 0%, #0d1631 55%, #070d1e 100%)',
  },
  {
    id: 'candy-pop',
    name: 'Candy Pop',
    tagline: 'Sweet pink & mint pastel blocks',
    unlockBest: 0,
    isLight: true,
    topBg: '#ffe4e6',
    midBg: '#fce7f3',
    bottomBg: '#d1fae5',
    glow: 'rgba(244, 114, 182, 0.24)',
    boardOuter: 'rgba(255, 255, 255, 0.88)',
    boardInner: '#f8fafc',
    boardRim: 'rgba(236, 72, 153, 0.34)',
    cellEmpty: '#e9eef6',
    cellStroke: 'rgba(148, 163, 184, 0.2)',
    dockBg: 'rgba(255, 255, 255, 0.78)',
    dockBorder: 'rgba(236, 72, 153, 0.22)',
    cssGradient: 'linear-gradient(165deg, #ffe4e6 0%, #fbcfe8 52%, #d1fae5 100%)',
  },
  {
    id: 'rainbow-pastel',
    name: 'Rainbow Sky',
    tagline: 'Cheerful pastel sky & clouds',
    unlockBest: 0,
    isLight: true,
    topBg: '#bae6fd',
    midBg: '#fce7f3',
    bottomBg: '#fef9c3',
    glow: 'rgba(255, 255, 255, 0.5)',
    boardOuter: 'rgba(255, 255, 255, 0.88)',
    boardInner: '#f8fafc',
    boardRim: 'rgba(14, 165, 233, 0.34)',
    cellEmpty: '#e7eff9',
    cellStroke: 'rgba(148, 163, 184, 0.2)',
    dockBg: 'rgba(255, 255, 255, 0.8)',
    dockBorder: 'rgba(56, 189, 248, 0.24)',
    cssGradient: 'linear-gradient(165deg, #bae6fd 0%, #fce7f3 54%, #fef9c3 100%)',
  },
  {
    id: 'sakura-bloom',
    name: 'Sakura Cream',
    tagline: 'Soft blossom pink & lavender',
    unlockBest: 300,
    isLight: true,
    topBg: '#fff1f2',
    midBg: '#fae8ff',
    bottomBg: '#e0e7ff',
    glow: 'rgba(244, 114, 182, 0.22)',
    boardOuter: 'rgba(255, 255, 255, 0.88)',
    boardInner: '#faf7fc',
    boardRim: 'rgba(168, 85, 247, 0.3)',
    cellEmpty: '#ede9f6',
    cellStroke: 'rgba(148, 163, 184, 0.2)',
    dockBg: 'rgba(255, 255, 255, 0.8)',
    dockBorder: 'rgba(168, 85, 247, 0.22)',
    cssGradient: 'linear-gradient(165deg, #fff1f2 0%, #fae8ff 52%, #e0e7ff 100%)',
  },
  {
    id: 'ocean-gem',
    name: 'Ocean Gem',
    tagline: 'Deep teal & shimmering aqua',
    unlockBest: 600,
    isLight: false,
    topBg: '#0d3b4c',
    midBg: '#092634',
    bottomBg: '#05151e',
    glow: 'rgba(45, 212, 191, 0.22)',
    boardOuter: '#082532',
    boardInner: '#061a24',
    boardRim: 'rgba(45, 212, 191, 0.36)',
    cellEmpty: 'rgba(15, 52, 68, 0.85)',
    cellStroke: 'rgba(94, 234, 212, 0.08)',
    dockBg: 'rgba(8, 37, 50, 0.65)',
    dockBorder: 'rgba(45, 212, 191, 0.2)',
    cssGradient: 'linear-gradient(165deg, #0d3b4c 0%, #092634 55%, #05151e 100%)',
  },
  {
    id: 'royal-gold',
    name: 'Royal Gold',
    tagline: 'Velvet violet & amber gleam',
    unlockBest: 1200,
    isLight: false,
    topBg: '#2e164c',
    midBg: '#1b0f30',
    bottomBg: '#0e071c',
    glow: 'rgba(251, 191, 36, 0.22)',
    boardOuter: '#1c1033',
    boardInner: '#120a24',
    boardRim: 'rgba(251, 191, 36, 0.38)',
    cellEmpty: 'rgba(43, 25, 76, 0.85)',
    cellStroke: 'rgba(251, 191, 36, 0.08)',
    dockBg: 'rgba(28, 16, 51, 0.65)',
    dockBorder: 'rgba(251, 191, 36, 0.2)',
    cssGradient: 'linear-gradient(165deg, #2e164c 0%, #1b0f30 55%, #0e071c 100%)',
  },
];

export type BbBlockStyleId = 'glossy' | 'candy' | 'neon' | 'wood' | 'kawaii';

export interface BbBlockStyleDef {
  id: BbBlockStyleId;
  name: string;
  tagline: string;
  unlockBest: number;
}

export const BB_BLOCK_STYLES: readonly BbBlockStyleDef[] = [
  {
    id: 'glossy',
    name: 'Glossy Gem',
    tagline: 'Classic beveled arcade jewels',
    unlockBest: 0,
  },
  {
    id: 'candy',
    name: 'Candy Jelly',
    tagline: 'Squishy rounded gummy blocks',
    unlockBest: 0,
  },
  {
    id: 'neon',
    name: 'Neon Cyber',
    tagline: 'Glowing electric outline tiles',
    unlockBest: 0,
  },
  {
    id: 'wood',
    name: 'Wooden Toy',
    tagline: 'Warm carved wood-grain blocks',
    unlockBest: 300,
  },
  {
    id: 'kawaii',
    name: 'Kawaii Cute',
    tagline: 'Playful blocks with cute smiles',
    unlockBest: 600,
  },
];

export function getBbBlockStyle(id: BbBlockStyleId): BbBlockStyleDef {
  return BB_BLOCK_STYLES.find((s) => s.id === id) ?? BB_BLOCK_STYLES[0];
}

export function getBbTheme(id: BbThemeId): BbThemeDef {
  return BB_THEMES.find((t) => t.id === id) ?? BB_THEMES[0];
}
