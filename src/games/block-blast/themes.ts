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
  bgImage: string;
  topBg: string;
  midBg: string;
  bottomBg: string;
  glow: string;
  boardOuter: string;
  boardInner: string;
  boardRim: string;
  boardRimAccent: string;
  cellEmpty: string;
  cellStroke: string;
  dockBg: string;
  dockBorder: string;
  cssGradient: string;
}

export const BB_THEMES: readonly BbThemeDef[] = [
  {
    id: 'midnight-neon',
    name: 'Sunny Kingdom',
    tagline: 'Bright sunlit sky castle & crystal blocks',
    unlockBest: 0,
    isLight: true,
    bgImage: 'models/block-blast/bg.jpg',
    topBg: '#38bdf8',
    midBg: '#7dd3fc',
    bottomBg: '#bae6fd',
    glow: 'rgba(255, 232, 110, 0.36)',
    boardOuter: 'rgba(255, 255, 255, 0.66)',
    boardInner: 'rgba(224, 242, 254, 0.58)',
    boardRim: '#ffffff',
    boardRimAccent: '#38bdf8',
    cellEmpty: 'rgba(186, 230, 253, 0.58)',
    cellStroke: 'rgba(56, 189, 248, 0.34)',
    dockBg: 'rgba(255, 255, 255, 0.64)',
    dockBorder: 'rgba(255, 255, 255, 0.85)',
    cssGradient: 'linear-gradient(165deg, #38bdf8 0%, #7dd3fc 52%, #e0f2fe 100%)',
  },
  {
    id: 'candy-pop',
    name: 'Candy Wonderland',
    tagline: 'Joyful cotton-candy clouds & berry glass',
    unlockBest: 0,
    isLight: true,
    bgImage: '',
    topBg: '#ff85c0',
    midBg: '#ffb8e0',
    bottomBg: '#ffe8f5',
    glow: 'rgba(255, 130, 200, 0.36)',
    boardOuter: 'rgba(255, 255, 255, 0.72)',
    boardInner: 'rgba(255, 236, 246, 0.66)',
    boardRim: '#ffffff',
    boardRimAccent: '#f472b6',
    cellEmpty: 'rgba(251, 207, 232, 0.64)',
    cellStroke: 'rgba(244, 114, 182, 0.32)',
    dockBg: 'rgba(255, 255, 255, 0.72)',
    dockBorder: 'rgba(255, 255, 255, 0.88)',
    cssGradient: 'linear-gradient(165deg, #ff78bd 0%, #ffaee0 52%, #fff0f8 100%)',
  },
  {
    id: 'rainbow-pastel',
    name: 'Sunny Meadow',
    tagline: 'Vibrant sunlit rainbow hills & golden frame',
    unlockBest: 0,
    isLight: true,
    bgImage: '',
    topBg: '#38bdf8',
    midBg: '#6ee7b7',
    bottomBg: '#bbf7d0',
    glow: 'rgba(255, 232, 90, 0.34)',
    boardOuter: 'rgba(255, 255, 255, 0.70)',
    boardInner: 'rgba(236, 253, 245, 0.64)',
    boardRim: '#ffffff',
    boardRimAccent: '#34d399',
    cellEmpty: 'rgba(167, 243, 208, 0.62)',
    cellStroke: 'rgba(16, 185, 129, 0.32)',
    dockBg: 'rgba(255, 255, 255, 0.70)',
    dockBorder: 'rgba(255, 255, 255, 0.88)',
    cssGradient: 'linear-gradient(165deg, #38bdf8 0%, #4ade80 55%, #fef08a 100%)',
  },
  {
    id: 'sakura-bloom',
    name: 'Neon Arcade',
    tagline: 'Electric synthwave magenta & cyan grid',
    unlockBest: 300,
    isLight: false,
    bgImage: '',
    topBg: '#270a5e',
    midBg: '#14083b',
    bottomBg: '#08051e',
    glow: 'rgba(0, 234, 255, 0.26)',
    boardOuter: 'rgba(18, 8, 52, 0.88)',
    boardInner: 'rgba(10, 5, 34, 0.88)',
    boardRim: '#00f0ff',
    boardRimAccent: '#ff2ba6',
    cellEmpty: 'rgba(44, 18, 96, 0.72)',
    cellStroke: 'rgba(0, 240, 255, 0.18)',
    dockBg: 'rgba(18, 8, 52, 0.78)',
    dockBorder: 'rgba(0, 240, 255, 0.48)',
    cssGradient: 'linear-gradient(165deg, #3b0764 0%, #1e1b4b 52%, #09061f 100%)',
  },
  {
    id: 'ocean-gem',
    name: 'Ocean Gem',
    tagline: 'Luminous coral reef & shimmering aqua',
    unlockBest: 600,
    isLight: false,
    bgImage: '',
    topBg: '#006a99',
    midBg: '#063d63',
    bottomBg: '#031d36',
    glow: 'rgba(0, 245, 212, 0.28)',
    boardOuter: 'rgba(4, 38, 66, 0.88)',
    boardInner: 'rgba(3, 24, 46, 0.88)',
    boardRim: '#00f5d4',
    boardRimAccent: '#38bdf8',
    cellEmpty: 'rgba(12, 68, 102, 0.72)',
    cellStroke: 'rgba(94, 234, 212, 0.2)',
    dockBg: 'rgba(4, 38, 66, 0.78)',
    dockBorder: 'rgba(0, 245, 212, 0.5)',
    cssGradient: 'linear-gradient(165deg, #0284c7 0%, #034e78 55%, #041f38 100%)',
  },
  {
    id: 'royal-gold',
    name: 'Cosmic Vault',
    tagline: 'Starlit velvet violet & blazing gold',
    unlockBest: 1200,
    isLight: false,
    bgImage: '',
    topBg: '#36136b',
    midBg: '#1c0c45',
    bottomBg: '#0c0524',
    glow: 'rgba(255, 212, 0, 0.28)',
    boardOuter: 'rgba(28, 12, 62, 0.90)',
    boardInner: 'rgba(16, 7, 40, 0.88)',
    boardRim: '#ffd400',
    boardRimAccent: '#c026d3',
    cellEmpty: 'rgba(54, 24, 104, 0.72)',
    cellStroke: 'rgba(255, 212, 0, 0.18)',
    dockBg: 'rgba(28, 12, 62, 0.78)',
    dockBorder: 'rgba(255, 212, 0, 0.56)',
    cssGradient: 'linear-gradient(165deg, #4c1d95 0%, #240c54 55%, #0e0526 100%)',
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
