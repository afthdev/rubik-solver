import { CubeSize } from '../cube/types';

export interface CubePattern {
  id: string;
  name: string;
  tagline: string;
  badge: string;
  alg: string;
  sizes: CubeSize[];
}

export const CUBE_PATTERNS: CubePattern[] = [
  {
    id: 'checkerboard',
    name: 'Checkerboard',
    tagline: 'Alternating opposite colors on all 6 faces',
    badge: '6 moves',
    alg: 'U2 D2 R2 L2 F2 B2',
    sizes: [3, 4, 5]
  },
  {
    id: 'six-spot',
    name: '6-Spot (Donut)',
    tagline: 'Every center swapped into a contrasting ring',
    badge: '8 moves',
    alg: "U D' R L' F B' U D'",
    sizes: [3, 5]
  },
  {
    id: 'cube-in-cube',
    name: 'Cube in a Cube',
    tagline: 'A mini 2×2 cube illusion nested inside a 3×3',
    badge: '15 moves',
    alg: "F L F U' R U F2 L2 U' L' B D' B' L2 U",
    sizes: [3, 4, 5]
  },
  {
    id: 'cube-in-cube-in-cube',
    name: 'Cube ×3 Nest',
    tagline: 'Triple nested 1×1, 2×2, and 3×3 corner illusion',
    badge: '17 moves',
    alg: "U' L' U' F' R2 B' R F U B2 U B' L U' F U R F'",
    sizes: [3, 4, 5]
  },
  {
    id: 'superflip',
    name: 'Superflip',
    tagline: 'Every edge flipped in place · 20-move God’s Number icon',
    badge: '20 moves',
    alg: "U R2 F B R B2 R U2 L B2 R U' D' R2 F R' L B2 U2 F2",
    sizes: [3, 5]
  },
  {
    id: 'anaconda',
    name: 'Anaconda',
    tagline: 'Continuous winding snake band wrapping all 6 faces',
    badge: '14 moves',
    alg: "L U B' U' R L' B R' F B' D R D' F'",
    sizes: [3, 4, 5]
  },
  {
    id: 'python',
    name: 'Python',
    tagline: 'Dual-track serpent ribbon coiled around the cube',
    badge: '14 moves',
    alg: "F2 R' B' U R' L F' L F' B D' R B L2",
    sizes: [3, 4, 5]
  },
  {
    id: 'tetris',
    name: 'Tetris',
    tagline: 'Interlocking T-tetromino blocks on four side faces',
    badge: '8 moves',
    alg: "L R F B U' D' L' R'",
    sizes: [3, 5]
  },
  {
    id: 'plus-minus',
    name: 'Plus & Minus',
    tagline: 'Clean + and − stripes across opposing faces',
    badge: '6 moves',
    alg: 'U2 R2 L2 U2 R2 L2',
    sizes: [3, 4, 5]
  },
  {
    id: 'four-cross',
    name: 'Four Crosses',
    tagline: 'Symmetric cross emblems framed on 4 sides',
    badge: '11 moves',
    alg: "U F B' L2 U2 L2 F' B U2 L2 U",
    sizes: [3, 5]
  },
  {
    id: 'vertical-stripes',
    name: 'Vertical Stripes',
    tagline: 'Parallel colored pillars running top to bottom',
    badge: '16 moves',
    alg: "F U F R L2 B D' R D2 L D' B R2 L F U F",
    sizes: [3, 5]
  },
  {
    id: 'twister',
    name: 'Spiral Twister',
    tagline: 'Pinwheel swirl across corners and edges',
    badge: '14 moves',
    alg: "F R' U L F' L' F U' R U L' U' L F'",
    sizes: [3, 4, 5]
  }
];
