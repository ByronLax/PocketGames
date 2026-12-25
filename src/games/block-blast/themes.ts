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
    name: 'Royal Kingdom',
    tagline: 'Radiant sapphire castle & golden bezels',
    unlockBest: 0,
    isLight: false,
    bgImage: 'models/block-blast/bg.jpg',
    topBg: '#231668',
    midBg: '#16114a',
    bottomBg: '#0b0828',
    glow: 'rgba(255, 206, 56, 0.24)',
    boardOuter: 'rgba(22, 16, 72, 0.90)',
    boardInner: 'rgba(13, 10, 48, 0.88)',
    boardRim: '#ffd43b',
    boardRimAccent: '#ff8a00',
    cellEmpty: 'rgba(42, 34, 112, 0.72)',
    cellStroke: 'rgba(196, 181, 253, 0.16)',
    dockBg: 'rgba(20, 14, 68, 0.78)',
    dockBorder: 'rgba(255, 212, 59, 0.52)',
    cssGradient: 'linear-gradient(165deg, #271975 0%, #16114a 55%, #0c072c 100%)',
  },
  {
    id: 'candy-pop',
    name: 'Candy Wonderland',
    tagline: 'Vibrant pink candy kingdom & berry glass',
    unlockBest: 0,
    isLight: false,
    bgImage: 'models/critter-crush/bg_candy.jpg',
    topBg: '#7a1158',
    midBg: '#4c0d4e',
    bottomBg: '#2a0836',
    glow: 'rgba(255, 82, 182, 0.3)',
    boardOuter: 'rgba(66, 14, 64, 0.88)',
    boardInner: 'rgba(40, 8, 46, 0.86)',
    boardRim: '#ff70c8',
    boardRimAccent: '#ffd43b',
    cellEmpty: 'rgba(104, 28, 102, 0.68)',
    cellStroke: 'rgba(255, 182, 228, 0.22)',
    dockBg: 'rgba(66, 14, 64, 0.78)',
    dockBorder: 'rgba(255, 130, 210, 0.55)',
    cssGradient: 'linear-gradient(165deg, #ff3fa4 0%, #831873 54%, #3b074c 100%)',
  },
  {
    id: 'rainbow-pastel',
    name: 'Sunny Meadow',
    tagline: 'Vibrant sunlit rainbow hills & golden frame',
    unlockBest: 0,
    isLight: false,
    bgImage: 'models/critter-crush/bg_farm.jpg',
    topBg: '#0b71d6',
    midBg: '#0c4f8f',
    bottomBg: '#125e2e',
    glow: 'rgba(255, 224, 64, 0.28)',
    boardOuter: 'rgba(18, 28, 72, 0.86)',
    boardInner: 'rgba(12, 20, 52, 0.86)',
    boardRim: '#ffd43b',
    boardRimAccent: '#38e8ff',
    cellEmpty: 'rgba(34, 52, 112, 0.72)',
    cellStroke: 'rgba(165, 243, 252, 0.2)',
    dockBg: 'rgba(18, 28, 72, 0.78)',
    dockBorder: 'rgba(255, 212, 59, 0.56)',
    cssGradient: 'linear-gradient(165deg, #1aa3ff 0%, #0d62b5 54%, #15803d 100%)',
  },
  {
    id: 'sakura-bloom',
    name: 'Neon Arcade',
    tagline: 'Electric synthwave magenta & cyan grid',
    unlockBest: 300,
    isLight: false,
    bgImage: 'models/brick-breaker/bg_neon.jpg',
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
    bgImage: 'models/critter-crush/bg_ocean.jpg',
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
    bgImage: 'models/critter-crush/bg_cosmic.jpg',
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
