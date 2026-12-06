import { applyMoves, createSolvedCube, invertMoves } from '../cube/engine';
import { CubeColor, CubeFaces } from '../cube/types';

export type TrainingTrack = 'beginner' | 'cfop' | 'f2l';

export interface MethodCase {
  id: string;
  title: string;
  subtitle: string;
  alg: string;
  goal: string;
  tip: string;
  track: TrainingTrack;
  /** Number of setup repetitions if loop-based (default 1) */
  previewAsSolvedAfterAlg?: boolean;
}

export type OllGroup =
  | 'OCLL'
  | 'Dot'
  | 'Line'
  | 'T'
  | 'Square'
  | 'C'
  | 'W'
  | 'P'
  | 'Fish'
  | 'Knight'
  | 'Bolt'
  | 'Awkward'
  | 'Corners';

export interface OllCase {
  num: number;
  id: string;
  name: string;
  group: OllGroup;
  twoLook: boolean;
  alg: string;
}

export type PllGroup = 'Edges' | 'Corners' | 'Adjacent' | 'Diagonal' | 'G-Perms';

export interface PllCase {
  id: string;
  name: string;
  group: PllGroup;
  twoLook: boolean;
  alg: string;
}

/** Creates a solved 3x3 cube oriented with Yellow on U and Green on F (speedcubing standard) */
export function createYellowTopCube(): CubeFaces {
  return applyMoves(createSolvedCube(3), 3, ['x2']);
}

/** Splits an algorithm string into individual move tokens */
export function splitAlg(alg: string): string[] {
  return alg
    .replace(/[()]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

/** Returns the cube state right BEFORE executing `alg` so that running `alg` reaches the target state */
export function createSetupStateForAlg(alg: string): CubeFaces {
  const moves = splitAlg(alg);
  return applyMoves(createYellowTopCube(), 3, invertMoves(moves));
}

export interface OllDiagramData {
  /** 9 booleans for U face (row-major 0..8): true = matches U center (Yellow) */
  uMask: boolean[];
  /** 3 booleans for top row of B (left-to-right when viewed from top: B[2], B[1], B[0]) */
  topSide: boolean[];
  /** 3 booleans for top row of R (top-to-bottom when viewed from top: R[2], R[1], R[0]) */
  rightSide: boolean[];
  /** 3 booleans for top row of F (left-to-right when viewed from top: F[0], F[1], F[2]) */
  bottomSide: boolean[];
  /** 3 booleans for top row of L (top-to-bottom when viewed from top: L[0], L[1], L[2]) */
  leftSide: boolean[];
}

export function computeOllDiagram(alg: string): OllDiagramData {
  const state = createSetupStateForAlg(alg);
  const target: CubeColor = state.U[4];
  return {
    uMask: state.U.map((c) => c === target),
    // B top row sits behind U: U[0] touches B[2], U[1] touches B[1], U[2] touches B[0]
    topSide: [state.B[2] === target, state.B[1] === target, state.B[0] === target],
    // R top row touches U's right col: U[2] touches R[2], U[5] touches R[1], U[8] touches R[0]
    rightSide: [state.R[2] === target, state.R[1] === target, state.R[0] === target],
    // F top row touches U's bottom row: U[6] touches F[0], U[7] touches F[1], U[8] touches F[2]
    bottomSide: [state.F[0] === target, state.F[1] === target, state.F[2] === target],
    // L top row touches U's left col: U[0] touches L[0], U[3] touches L[1], U[6] touches L[2]
    leftSide: [state.L[0] === target, state.L[1] === target, state.L[2] === target]
  };
}

export interface PllArrow {
  fromIdx: number; // 0..8 on U face
  toIdx: number;   // 0..8 on U face
  kind: 'corner' | 'edge';
}

export interface PllDiagramData {
  /** Top-row colors on B (left-to-right from top view): B[2], B[1], B[0] */
  topColors: CubeColor[];
  /** Top-row colors on R (top-to-bottom from top view): R[2], R[1], R[0] */
  rightColors: CubeColor[];
  /** Top-row colors on F (left-to-right from top view): F[0], F[1], F[2] */
  bottomColors: CubeColor[];
  /** Top-row colors on L (top-to-bottom from top view): L[0], L[1], L[2] */
  leftColors: CubeColor[];
  /** Exact permutation arrows between U-layer positions (0..8) */
  arrows: PllArrow[];
}

function getStickerSignature(faces: CubeFaces, idx: number): string {
  // Unique color set identifying which piece sits at U position `idx`
  switch (idx) {
    case 0:
      return [faces.U[0], faces.B[2], faces.L[0]].sort().join('');
    case 1:
      return [faces.U[1], faces.B[1]].sort().join('');
    case 2:
      return [faces.U[2], faces.B[0], faces.R[2]].sort().join('');
    case 3:
      return [faces.U[3], faces.L[1]].sort().join('');
    case 5:
      return [faces.U[5], faces.R[1]].sort().join('');
    case 6:
      return [faces.U[6], faces.F[0], faces.L[2]].sort().join('');
    case 7:
      return [faces.U[7], faces.F[1]].sort().join('');
    case 8:
      return [faces.U[8], faces.F[2], faces.R[0]].sort().join('');
    default:
      return '';
  }
}

export function computePllDiagram(alg: string): PllDiagramData {
  const solved = createYellowTopCube();
  const state = createSetupStateForAlg(alg);

  const solvedSigs = new Map<string, number>();
  const indices = [0, 1, 2, 3, 5, 6, 7, 8];
  for (const idx of indices) {
    solvedSigs.set(getStickerSignature(solved, idx), idx);
  }

  const arrows: PllArrow[] = [];
  for (const fromIdx of indices) {
    const sig = getStickerSignature(state, fromIdx);
    const toIdx = solvedSigs.get(sig);
    if (toIdx !== undefined && toIdx !== fromIdx) {
      const kind = fromIdx % 2 === 0 ? 'corner' : 'edge';
      arrows.push({ fromIdx, toIdx, kind });
    }
  }

  return {
    topColors: [state.B[2], state.B[1], state.B[0]],
    rightColors: [state.R[2], state.R[1], state.R[0]],
    bottomColors: [state.F[0], state.F[1], state.F[2]],
    leftColors: [state.L[0], state.L[1], state.L[2]],
    arrows
  };
}

export const BEGINNER_STEPS: MethodCase[] = [
  {
    id: 'lbl-1',
    track: 'beginner',
    title: '1. White Cross',
    subtitle: 'Match white edges with side centers',
    alg: "F R' D' R F2",
    goal: 'Form a white cross on top while matching each edge with the Front, Right, Back, and Left center.',
    tip: 'Beginner trick: make a "Daisy" (4 white edges around the yellow center) first, align each side color to its center, then do F2.'
  },
  {
    id: 'lbl-2',
    track: 'beginner',
    title: '2. White Corners (First Layer)',
    subtitle: 'Right-hand trigger · Sexy Move',
    alg: "R U R' U'",
    goal: 'Insert all 4 white corners into the bottom/first layer so the entire white face and first ring match.',
    tip: 'Place the corner above its target slot (with White on D) and repeat R U R\' U\' until it drops in solved.'
  },
  {
    id: 'lbl-3',
    track: 'beginner',
    title: '3. Middle Layer Edge (Right)',
    subtitle: 'Insert front-top edge to the right slot',
    alg: "U R U' R' U' F' U F",
    goal: 'Move an edge from U-Front into the Front-Right middle slot without disturbing the white layer.',
    tip: 'Match the front sticker to its center first. Push away from the target side, lift the slot, pair, and insert.'
  },
  {
    id: 'lbl-4',
    track: 'beginner',
    title: '3b. Middle Layer Edge (Left)',
    subtitle: 'Insert front-top edge to the left slot',
    alg: "U' L' U L U F U' F'",
    goal: 'Mirror of the right insertion: moves the front-top edge into the Front-Left middle slot.',
    tip: 'If an edge is stuck backwards inside a slot, insert any yellow edge into that slot to pop it out first.'
  },
  {
    id: 'lbl-5',
    track: 'beginner',
    title: '4. Yellow Cross (FRUR\'U\'F\')',
    subtitle: 'Dot → L-Shape → Line → Cross',
    alg: "F R U R' U' F'",
    goal: 'Orient all 4 yellow edges on the top layer.',
    tip: 'Hold L-shape at top-left (9 & 12 o\'clock) or Line horizontally, then run F (R U R\' U\') F\'.'
  },
  {
    id: 'lbl-6',
    track: 'beginner',
    title: '5. Align Yellow Edges (Sune)',
    subtitle: 'Cycle 3 top edges to match centers',
    alg: "R U R' U R U2 R'",
    goal: 'Line up all 4 yellow edges with their matching side centers.',
    tip: 'Rotate U until 2 edges match. Hold one solved edge at Back and one at Right (or opposite), then run Sune.'
  },
  {
    id: 'lbl-7',
    track: 'beginner',
    title: '6. Position Yellow Corners (Niklas)',
    subtitle: 'Cycle 3 corners into their correct spots',
    alg: "U R U' L' U R' U' L",
    goal: 'Put all 4 top corners in their correct corner positions (orientation comes next).',
    tip: 'Find one corner already in the right spot, hold it at Front-Right, and run Niklas until all 4 match.'
  },
  {
    id: 'lbl-8',
    track: 'beginner',
    title: '7. Twist Final Corners',
    subtitle: 'Finish the cube without losing F2L',
    alg: "R' D' R D R' D' R D",
    goal: 'Flip yellow corners one by one at Front-Right, then turn ONLY U to bring the next corner.',
    tip: 'Always finish the full 4-move R\' D\' R D sequence! The cube looks scrambled mid-way, then snaps solved at the end.'
  }
];

export const CFOP_STAGES: MethodCase[] = [
  {
    id: 'cfop-cross',
    track: 'cfop',
    title: 'C — Cross on Bottom',
    subtitle: 'Solve 4 cross edges in ≤ 8 moves',
    alg: "D' R' F D R2",
    goal: 'Build the white cross directly on the Bottom (D) face during inspection so you never flip the cube.',
    tip: 'Memorize the relative center order (Green → Orange → Blue → Red clockwise) and insert edges relative to each other, then align with D.'
  },
  {
    id: 'cfop-f2l',
    track: 'cfop',
    title: 'F — F2L (First Two Layers)',
    subtitle: 'Pair & insert corner + edge together',
    alg: "U R U' R' U' F' U F",
    goal: 'Solve a white corner and its matching middle-layer edge simultaneously in 4 slots.',
    tip: 'Learn intuitive pairing first: split pieces on U, pair them so colors match, then insert cleanly with R U R\' or R U\' R\'.'
  },
  {
    id: 'cfop-oll',
    track: 'cfop',
    title: 'O — OLL (Orientation of Last Layer)',
    subtitle: '2-Look (10 algs) → Full OLL (57 algs)',
    alg: "Rw U R' U' M U R U' R'",
    goal: 'Turn the entire top face solid Yellow in a single algorithm.',
    tip: 'Start with 2-Look OLL: 3 edge algs (F R U R\' U\' F\', Fw R U R\' U\' Fw\') + 7 OCLL corner algs (OLL 21–27).'
  },
  {
    id: 'cfop-pll',
    track: 'cfop',
    title: 'P — PLL (Permutation of Last Layer)',
    subtitle: '2-Look (6 algs) → Full PLL (21 algs)',
    alg: "R U R' U' R' F R2 U' R' U' R U R' F'",
    goal: 'Permute all last-layer corners and edges into solved position in 1 look.',
    tip: 'Start with 2-Look PLL: T-Perm & Y-Perm for corners, plus Ua, Ub, H, Z for edges, then add G/R/J/N/V/A/E/F.'
  }
];

export const F2L_CASES: MethodCase[] = [
  {
    id: 'f2l-1',
    track: 'f2l',
    title: 'F2L 1 · Right Split Insert',
    subtitle: 'Separated · different colors on top',
    alg: "U R U' R'",
    goal: 'Insert a ready-to-pair corner & edge into the Front-Right slot.',
    tip: 'Corner at UFR with white facing Front; edge at UB. One smooth 4-move trigger.'
  },
  {
    id: 'f2l-2',
    track: 'f2l',
    title: 'F2L 2 · Front Split Insert',
    subtitle: 'Mirrored split into Front-Right',
    alg: "U' F' U F",
    goal: 'Pair and insert when white faces Right and the edge is on UL.',
    tip: 'You can also rotate y\' and do U\' L\' U L or stay home with F moves.'
  },
  {
    id: 'f2l-3',
    track: 'f2l',
    title: 'F2L 3 · Basic Right Pair',
    subtitle: '3-move direct insertion',
    alg: "R U R'",
    goal: 'Pair corner and edge in 1 move and immediately drop into the slot.',
    tip: 'Notice how R brings the edge down while swinging the corner over to meet it.'
  },
  {
    id: 'f2l-4',
    track: 'f2l',
    title: 'F2L 4 · Basic Front Pair',
    subtitle: '3-move front insertion',
    alg: "F' U' F",
    goal: 'Same 3-move pairing into Front-Right from the F face.',
    tip: 'Or rotate y and execute L\' U\' L for faster fingertricks.'
  },
  {
    id: 'f2l-5',
    track: 'f2l',
    title: 'F2L 5 · Connected Wrong Way',
    subtitle: 'Split connected pair & re-insert',
    alg: "U' R U R' U2 R U' R'",
    goal: 'Separate a mismatched pair on top, re-pair cleanly, and insert.',
    tip: 'Hide the corner with R U R\', move the edge with U2, then insert with R U\' R\'.'
  },
  {
    id: 'f2l-6',
    track: 'f2l',
    title: 'F2L 6 · Same Color on Top (Right)',
    subtitle: 'Hide corner & swing edge behind',
    alg: "U' R U' R' U R U R'",
    goal: 'Pair corner & edge when both show the same side color on U.',
    tip: 'Use U\' to place the edge, hide the corner in back with R U\' R\', pair, and insert.'
  },
  {
    id: 'f2l-7',
    track: 'f2l',
    title: 'F2L 7 · White Facing Up (Edge at Back)',
    subtitle: 'Tip the corner down onto the edge',
    alg: "R U2 R' U' R U R'",
    goal: 'Solve the awkward "white sticker on top" case without rotating.',
    tip: 'Match the edge\'s side color to its center first, then swing the white-up corner over it with U2.'
  },
  {
    id: 'f2l-8',
    track: 'f2l',
    title: 'F2L 8 · White Facing Up (Edge at Left)',
    subtitle: 'Back-slot setup + insert',
    alg: "U' R U2 R' U F' U' F",
    goal: 'Pair white-up corner when edge sits on the opposite side.',
    tip: 'Alternative rotationless insert: y U L\' U2 L U\' L\' U L.'
  },
  {
    id: 'f2l-9',
    track: 'f2l',
    title: 'F2L 9 · Corner in Slot (White Front)',
    subtitle: 'Extract & pair in one flow',
    alg: "U' R U' R' U F' U' F",
    goal: 'Handle a corner already sitting twisted in Front-Right while edge is on U.',
    tip: 'Pop the corner out while simultaneously setting up the edge.'
  },
  {
    id: 'f2l-10',
    track: 'f2l',
    title: 'F2L 10 · Corner Solved, Edge on U',
    subtitle: 'Split & re-pair cleanly',
    alg: "U R U' R' U' F' U F",
    goal: 'Insert the edge when the white corner is already correctly placed at DFR.',
    tip: 'Same algorithm as Beginner Step 3 — notice it is literally a basic F2L pair!'
  },
  {
    id: 'f2l-11',
    track: 'f2l',
    title: 'F2L 11 · Edge Flipped in Slot',
    subtitle: 'Corner solved, edge flipped in place',
    alg: "R U' R' U y' R' U2 R U2 R' U R",
    goal: 'Flip a misplaced middle edge while the corner is already solved below.',
    tip: 'Pop the pair out, split with U, rotate y\', and re-insert.'
  },
  {
    id: 'f2l-12',
    track: 'f2l',
    title: 'F2L 12 · Corner & Edge Connected Solved (Flipped)',
    subtitle: 'Untwist an inverted pair in slot',
    alg: "R U' R' U R U2 R' U R U' R'",
    goal: 'Fix a corner-edge pair stuck in the slot with the corner twisted.',
    tip: 'Pull the pair out with R U\' R\', re-align with U R U2 R\', then finish R U\' R\'.'
  }
];

/** All 57 OLL algorithms (Yellow on U). Every algorithm verified to solve U orientation while preserving F2L. */
const RAW_OLL_CASES: OllCase[] = [
  // Dot Cases & All Edges Unoriented
  { num: 1, id: 'OLL 1', name: 'Runway', group: 'Dot', twoLook: false, alg: "R U2 R2 F R F' U2 R' F R F'" },
  { num: 2, id: 'OLL 2', name: 'Zamboni', group: 'Dot', twoLook: true, alg: "F R U R' U' F' Fw R U R' U' Fw'" },
  { num: 3, id: 'OLL 3', name: 'Anti-Mouse', group: 'Dot', twoLook: false, alg: "Fw R U R' U' Fw' U' F R U R' U' F'" },
  { num: 4, id: 'OLL 4', name: 'Mouse', group: 'Dot', twoLook: false, alg: "Fw R U R' U' Fw' U F R U R' U' F'" },
  { num: 17, id: 'OLL 17', name: 'Slash', group: 'Dot', twoLook: false, alg: "F R' F' R2 Rw' U R U' R' U' M'" },
  { num: 18, id: 'OLL 18', name: 'Crown', group: 'Dot', twoLook: false, alg: "Rw U R' U R U2 Rw2 U' R U' R' U2 Rw" },
  { num: 19, id: 'OLL 19', name: 'Bunny', group: 'Dot', twoLook: false, alg: "Rw' R U R U R' U' M' R' F R F'" },
  { num: 20, id: 'OLL 20', name: 'X / Checkers', group: 'Dot', twoLook: false, alg: "Rw U R' U' M2 U R U' R' U' M'" },

  // OCLL — All Edges Oriented (2-Look OLL Corners!)
  { num: 21, id: 'OLL 21', name: 'H (Cross)', group: 'OCLL', twoLook: true, alg: "R U2 R' U' R U R' U' R U' R'" },
  { num: 22, id: 'OLL 22', name: 'Pi (Bruno)', group: 'OCLL', twoLook: true, alg: "R U2 R2 U' R2 U' R2 U2 R" },
  { num: 23, id: 'OLL 23', name: 'U (Headlights)', group: 'OCLL', twoLook: true, alg: "R2 D' R U2 R' D R U2 R" },
  { num: 24, id: 'OLL 24', name: 'T (Chameleon)', group: 'OCLL', twoLook: true, alg: "Rw U R' U' Rw' F R F'" },
  { num: 25, id: 'OLL 25', name: 'L (Bowtie)', group: 'OCLL', twoLook: true, alg: "F' Rw U R' U' Rw' F R" },
  { num: 26, id: 'OLL 26', name: 'Antisune', group: 'OCLL', twoLook: true, alg: "R U2 R' U' R U' R'" },
  { num: 27, id: 'OLL 27', name: 'Sune', group: 'OCLL', twoLook: true, alg: "R U R' U R U2 R'" },

  // All Corners Oriented (Edge-Only Flips)
  { num: 28, id: 'OLL 28', name: 'Stealth', group: 'Corners', twoLook: false, alg: "Rw U R' U' M U R U' R'" },
  { num: 57, id: 'OLL 57', name: 'Mummy (H-Edge)', group: 'Corners', twoLook: false, alg: "R U R' U' M' U R U' Rw'" },

  // Squares
  { num: 5, id: 'OLL 5', name: 'Lefty Square', group: 'Square', twoLook: false, alg: "Lw' U2 L U L' U Lw" },
  { num: 6, id: 'OLL 6', name: 'Righty Square', group: 'Square', twoLook: false, alg: "Rw U2 R' U' R U' Rw'" },

  // Small Lightning Bolts
  { num: 7, id: 'OLL 7', name: 'Wide Sune', group: 'Bolt', twoLook: false, alg: "Rw U R' U R U2 Rw'" },
  { num: 8, id: 'OLL 8', name: 'Left Wide Sune', group: 'Bolt', twoLook: false, alg: "Lw' U' L U' L' U2 Lw" },
  { num: 11, id: 'OLL 11', name: 'Downstairs', group: 'Bolt', twoLook: false, alg: "Rw U R' U R' F R F' R U2 Rw'" },
  { num: 12, id: 'OLL 12', name: 'Upstairs', group: 'Bolt', twoLook: false, alg: "M' R' U' R U' R' U2 R U' R Rw'" },
  { num: 39, id: 'OLL 39', name: 'Big Lightning (L)', group: 'Bolt', twoLook: false, alg: "L F' L' U' L U F U' L'" },
  { num: 40, id: 'OLL 40', name: 'Big Lightning (R)', group: 'Bolt', twoLook: false, alg: "R' F R U R' U' F' U R" },

  // Fish / Kite
  { num: 9, id: 'OLL 9', name: 'Kite', group: 'Fish', twoLook: false, alg: "R U R' U' R' F R2 U R' U' F'" },
  { num: 10, id: 'OLL 10', name: 'Anti-Kite', group: 'Fish', twoLook: false, alg: "R U R' U R' F R F' R U2 R'" },
  { num: 35, id: 'OLL 35', name: 'Fish Salad', group: 'Fish', twoLook: false, alg: "R U2 R2 F R F' R U2 R'" },
  { num: 37, id: 'OLL 37', name: 'Mounted Fish', group: 'Fish', twoLook: false, alg: "F R' F' R U R U' R'" },

  // Knight Move Shapes
  { num: 13, id: 'OLL 13', name: 'Gun', group: 'Knight', twoLook: false, alg: "F U R U' R2 F' R U R U' R'" },
  { num: 14, id: 'OLL 14', name: 'Anti-Gun', group: 'Knight', twoLook: false, alg: "R' F R U R' F' R F U' F'" },
  { num: 15, id: 'OLL 15', name: 'Squeegee', group: 'Knight', twoLook: false, alg: "Lw' U' Lw L' U' L U Lw' U Lw" },
  { num: 16, id: 'OLL 16', name: 'Anti-Squeegee', group: 'Knight', twoLook: false, alg: "Rw U Rw' R U R' U' Rw U' Rw'" },

  // Awkward Shapes
  { num: 29, id: 'OLL 29', name: 'Spotted Chameleon', group: 'Awkward', twoLook: false, alg: "R U R' U' R U' R' F' U' F R U R'" },
  { num: 30, id: 'OLL 30', name: 'Anti-Chameleon', group: 'Awkward', twoLook: false, alg: "Fw R U R2 U' R' U R2 U' R' Fw'" },
  { num: 41, id: 'OLL 41', name: 'Dalmatian (R)', group: 'Awkward', twoLook: false, alg: "R U R' U R U2 R' F R U R' U' F'" },
  { num: 42, id: 'OLL 42', name: 'Dalmatian (L)', group: 'Awkward', twoLook: false, alg: "R' U' R U' R' U2 R F R U R' U' F'" },

  // P-Shapes
  { num: 31, id: 'OLL 31', name: 'Couch', group: 'P', twoLook: false, alg: "R' U' F U R U' R' F' R" },
  { num: 32, id: 'OLL 32', name: 'Anti-Couch', group: 'P', twoLook: false, alg: "L U F' U' L' U L F L'" },
  { num: 43, id: 'OLL 43', name: 'Anti-P (Left)', group: 'P', twoLook: false, alg: "F' U' L' U L F" },
  { num: 44, id: 'OLL 44', name: 'P (Right)', group: 'P', twoLook: true, alg: "Fw R U R' U' Fw'" },

  // T-Shapes
  { num: 33, id: 'OLL 33', name: 'Key (T)', group: 'T', twoLook: false, alg: "R U R' U' R' F R F'" },
  { num: 45, id: 'OLL 45', name: 'Suit Up (T)', group: 'T', twoLook: true, alg: "F R U R' U' F'" },

  // C-Shapes
  { num: 34, id: 'OLL 34', name: 'City', group: 'C', twoLook: false, alg: "R U R2 U' R' F R U R U' F'" },
  { num: 46, id: 'OLL 46', name: 'Seein\' Headlights', group: 'C', twoLook: false, alg: "R' U' R' F R F' U R" },

  // W-Shapes
  { num: 36, id: 'OLL 36', name: 'Wario', group: 'W', twoLook: false, alg: "L' U' L U' L' U L U L F' L' F" },
  { num: 38, id: 'OLL 38', name: 'Mario', group: 'W', twoLook: false, alg: "R U R' U R U' R' U' R' F R F'" },

  // L-Shapes (Small L)
  { num: 47, id: 'OLL 47', name: 'Anti-Breakneck', group: 'Knight', twoLook: false, alg: "R' U' R' F R F' R' F R F' U R" },
  { num: 48, id: 'OLL 48', name: 'Breakneck', group: 'Knight', twoLook: false, alg: "F R U R' U' R U R' U' F'" },
  { num: 49, id: 'OLL 49', name: 'Right Back Squeezy', group: 'Bolt', twoLook: false, alg: "Rw U' Rw2 U Rw2 U Rw2 U' Rw" },
  { num: 50, id: 'OLL 50', name: 'Right Front Squeezy', group: 'Bolt', twoLook: false, alg: "Rw' U Rw2 U' Rw2 U' Rw2 U Rw'" },
  { num: 53, id: 'OLL 53', name: 'Frying Pan', group: 'Bolt', twoLook: false, alg: "Lw' U' L U' L' U L U' L' U2 Lw" },
  { num: 54, id: 'OLL 54', name: 'Lefty Frying Pan', group: 'Bolt', twoLook: false, alg: "Rw U R' U R U' R' U R U2 Rw'" },

  // I-Shapes (Lines)
  { num: 51, id: 'OLL 51', name: 'Bottlecap', group: 'Line', twoLook: false, alg: "Fw R U R' U' R U R' U' Fw'" },
  { num: 52, id: 'OLL 52', name: 'Rice Cooker', group: 'Line', twoLook: false, alg: "R U R' U R U' B U' B' R'" },
  { num: 55, id: 'OLL 55', name: 'Highway', group: 'Line', twoLook: false, alg: "R' F R U R U' R2 F' R2 U' R' U R U R'" },
  { num: 56, id: 'OLL 56', name: 'Streetlights', group: 'Line', twoLook: false, alg: "Rw U Rw' U R U' R' U R U' R' Rw U' Rw'" }
];

export const OLL_CASES: OllCase[] = [...RAW_OLL_CASES].sort((a, b) => a.num - b.num);

/** All 21 PLL algorithms (Yellow on U). */
export const PLL_CASES: PllCase[] = [
  // Edges Only (2-Look PLL Step 2)
  { id: 'Ua', name: 'Ua Perm', group: 'Edges', twoLook: true, alg: "R U' R U R U R U' R' U' R2" },
  { id: 'Ub', name: 'Ub Perm', group: 'Edges', twoLook: true, alg: "R2 U R U R' U' R' U' R' U R'" },
  { id: 'H', name: 'H Perm', group: 'Edges', twoLook: true, alg: "M2 U M2 U2 M2 U M2" },
  { id: 'Z', name: 'Z Perm', group: 'Edges', twoLook: true, alg: "M' U M2 U M2 U M' U2 M2" },

  // Corners Only
  { id: 'Aa', name: 'Aa Perm', group: 'Corners', twoLook: false, alg: "x R' U R' D2 R U' R' D2 R2 x'" },
  { id: 'Ab', name: 'Ab Perm', group: 'Corners', twoLook: false, alg: "x R2 D2 R U R' D2 R U' R x'" },
  { id: 'E', name: 'E Perm', group: 'Corners', twoLook: false, alg: "x' R U' R' D R U R' D' R U R' D R U' R' D' x" },

  // Adjacent Corner Swap
  { id: 'T', name: 'T Perm', group: 'Adjacent', twoLook: true, alg: "R U R' U' R' F R2 U' R' U' R U R' F'" },
  { id: 'Ja', name: 'Ja Perm', group: 'Adjacent', twoLook: false, alg: "x R2 F R F' R U2 Rw' U Rw U2 x'" },
  { id: 'Jb', name: 'Jb Perm', group: 'Adjacent', twoLook: false, alg: "R U R' F' R U R' U' R' F R2 U' R' U'" },
  { id: 'F', name: 'F Perm', group: 'Adjacent', twoLook: false, alg: "R' U' F' R U R' U' R' F R2 U' R' U' R U R' U R" },
  { id: 'Ra', name: 'Ra Perm', group: 'Adjacent', twoLook: false, alg: "R U' R' U' R U R D R' U' R D' R' U2 R' U'" },
  { id: 'Rb', name: 'Rb Perm', group: 'Adjacent', twoLook: false, alg: "R' U2 R U2 R' F R U R' U' R' F' R2 U'" },

  // Diagonal Corner Swap
  { id: 'Y', name: 'Y Perm', group: 'Diagonal', twoLook: true, alg: "F R U' R' U' R U R' F' R U R' U' R' F R F'" },
  { id: 'V', name: 'V Perm', group: 'Diagonal', twoLook: false, alg: "R' U R' U' y R' F' R2 U' R' U R' F R F y'" },
  { id: 'Na', name: 'Na Perm', group: 'Diagonal', twoLook: false, alg: "R U R' U R U R' F' R U R' U' R' F R2 U' R' U2 R U' R'" },
  { id: 'Nb', name: 'Nb Perm', group: 'Diagonal', twoLook: false, alg: "R' U R U' R' F' U' F R U R' F R' F' R U' R" },

  // G-Perms
  { id: 'Ga', name: 'Ga Perm', group: 'G-Perms', twoLook: false, alg: "R2 U R' U R' U' R U' R2 U' D R' U R D'" },
  { id: 'Gb', name: 'Gb Perm', group: 'G-Perms', twoLook: false, alg: "R' U' R U D' R2 U R' U R U' R U' R2 D" },
  { id: 'Gc', name: 'Gc Perm', group: 'G-Perms', twoLook: false, alg: "R2 U' R U' R U R' U R2 U D' R U' R' D" },
  { id: 'Gd', name: 'Gd Perm', group: 'G-Perms', twoLook: false, alg: "R U R' U' D R2 U' R U' R' U R' U R2 D'" }
];
