import { applyMoveInPlace, cloneCube, isSolved, simplifyMoves } from './engine';
import { solve3x3Canonical } from './solver3x3';
import { CubeColor, CubeFaces, FaceId } from './types';

export interface PhasedMoves {
  phases: { name: string; moves: string[] }[];
}

const CENTER_IDX_4 = [5, 6, 9, 10] as const;

function countFaceCenterColor(faces: CubeFaces, face: FaceId, color: CubeColor): number {
  let cnt = 0;
  for (const idx of CENTER_IDX_4) {
    if (faces[face][idx] === color) cnt++;
  }
  return cnt;
}

function isCenterSolved(faces: CubeFaces, face: FaceId, color: CubeColor): boolean {
  return countFaceCenterColor(faces, face, color) === 4;
}

/**
 * Shallow BFS to find shortest move sequence improving a center-solving score
 * while keeping specified constraints intact.
 */
function bfsCenterStep(
  startFaces: CubeFaces,
  allowedMoves: readonly string[],
  maxDepth: number,
  isValidState: (f: CubeFaces) => boolean,
  isGoal: (f: CubeFaces) => boolean,
  encodeCenters: (f: CubeFaces) => string
): string[] | null {
  if (isGoal(startFaces)) return [];

  const visited = new Set<string>([encodeCenters(startFaces)]);
  let frontier: { faces: CubeFaces; path: string[]; lastFace: string }[] = [
    { faces: cloneCube(startFaces), path: [], lastFace: '' }
  ];

  for (let depth = 1; depth <= maxDepth; depth++) {
    const nextFrontier: { faces: CubeFaces; path: string[]; lastFace: string }[] = [];
    for (const node of frontier) {
      for (const mv of allowedMoves) {
        const base = mv.slice(0, mv.endsWith('w') || mv.length > 1 && mv[1] === 'w' ? 2 : 1);
        if (base === node.lastFace) continue;

        const nextFaces = cloneCube(node.faces);
        applyMoveInPlace(nextFaces, 4, mv);

        if (isGoal(nextFaces) && isValidState(nextFaces)) {
          return [...node.path, mv];
        }

        const key = encodeCenters(nextFaces);
        if (!visited.has(key)) {
          visited.add(key);
          if (depth < maxDepth) {
            nextFrontier.push({
              faces: nextFaces,
              path: [...node.path, mv],
              lastFace: base
            });
          }
        }
      }
    }
    frontier = nextFrontier;
  }
  return null;
}

const STAGE1_MOVES = [
  'Rw', "Rw'", 'Rw2',
  'Lw', "Lw'", 'Lw2',
  'Fw', "Fw'", 'Fw2',
  'Bw', "Bw'", 'Bw2',
  'U', "U'", 'U2',
  'D', "D'", 'D2',
  'R', "R'", 'R2',
  'L', "L'", 'L2',
  'F', "F'", 'F2',
  'B', "B'", 'B2'
] as const;

const EQUATOR_CENTER_MOVES = [
  'Uw', "Uw'", 'Uw2',
  'Dw', "Dw'", 'Dw2',
  'F', "F'", 'F2',
  'R', "R'", 'R2',
  'B', "B'", 'B2',
  'L', "L'", 'L2'
] as const;

const RL_CENTER_MOVES = ['Uw2', 'Dw2', 'R', "R'", 'R2', 'L', "L'", 'L2'] as const;

function encodeSingleColorCenters(faces: CubeFaces, color: CubeColor): string {
  let s = '';
  for (const f of ['U', 'R', 'F', 'D', 'L', 'B'] as FaceId[]) {
    for (const idx of CENTER_IDX_4) {
      s += faces[f][idx] === color ? '1' : '0';
    }
  }
  return s;
}

function encodeDualCenters(faces: CubeFaces, c1: CubeColor, c2: CubeColor): string {
  let s = '';
  for (const f of ['U', 'R', 'F', 'D', 'L', 'B'] as FaceId[]) {
    for (const idx of CENTER_IDX_4) {
      const c = faces[f][idx];
      s += c === c1 ? '1' : c === c2 ? '2' : '0';
    }
  }
  return s;
}

function encodeMiddleRingCenters(faces: CubeFaces, target: CubeColor): string {
  let s = '';
  for (const f of ['F', 'R', 'B', 'L'] as FaceId[]) {
    for (const idx of CENTER_IDX_4) {
      const c = faces[f][idx];
      s += c === target ? '1' : c === 'G' ? 'G' : '0';
    }
  }
  return s;
}

function solve4x4Centers(faces: CubeFaces): string[] {
  const work = cloneCube(faces);
  const allMoves: string[] = [];

  const push = (seq: string[]) => {
    for (const m of seq) {
      applyMoveInPlace(work, 4, m);
      allMoves.push(m);
    }
  };

  // 1. Solve D center ('Y')
  while (!isCenterSolved(work, 'D', 'Y')) {
    const cur = countFaceCenterColor(work, 'D', 'Y');
    const seq = bfsCenterStep(
      work,
      STAGE1_MOVES,
      4,
      () => true,
      (f) => countFaceCenterColor(f, 'D', 'Y') > cur,
      (f) => encodeSingleColorCenters(f, 'Y')
    );
    if (!seq) throw new Error('Failed to solve 4x4 D center.');
    push(seq);
  }

  // 2. Solve U center ('W') while keeping D center solved
  while (!isCenterSolved(work, 'U', 'W')) {
    const cur = countFaceCenterColor(work, 'U', 'W');
    const seq = bfsCenterStep(
      work,
      STAGE1_MOVES,
      5,
      (f) => isCenterSolved(f, 'D', 'Y'),
      (f) => isCenterSolved(f, 'D', 'Y') && countFaceCenterColor(f, 'U', 'W') > cur,
      (f) => encodeDualCenters(f, 'W', 'Y')
    );
    if (!seq) throw new Error('Failed to solve 4x4 U center.');
    push(seq);
  }

  // 3. Solve F center ('G') using Uw/Dw + outer F,R,B,L (preserves U and D)
  while (!isCenterSolved(work, 'F', 'G')) {
    const cur = countFaceCenterColor(work, 'F', 'G');
    const seq = bfsCenterStep(
      work,
      EQUATOR_CENTER_MOVES,
      5,
      () => true,
      (f) => countFaceCenterColor(f, 'F', 'G') > cur,
      (f) => encodeMiddleRingCenters(f, 'G')
    );
    if (!seq) throw new Error('Failed to solve 4x4 F center.');
    push(seq);
  }

  // 4. Solve B center ('B') while preserving F (and U, D)
  while (!isCenterSolved(work, 'B', 'B')) {
    const cur = countFaceCenterColor(work, 'B', 'B');
    const seq = bfsCenterStep(
      work,
      EQUATOR_CENTER_MOVES,
      5,
      (f) => isCenterSolved(f, 'F', 'G'),
      (f) => isCenterSolved(f, 'F', 'G') && countFaceCenterColor(f, 'B', 'B') > cur,
      (f) => encodeMiddleRingCenters(f, 'B')
    );
    if (!seq) throw new Error('Failed to solve 4x4 B center.');
    push(seq);
  }

  // 5. Solve R ('R') and L ('O') simultaneously using Uw2/Dw2/R/L
  if (!isCenterSolved(work, 'R', 'R') || !isCenterSolved(work, 'L', 'O')) {
    const startKey = (f: CubeFaces, uPar: number, dPar: number) => {
      let s = `${uPar}${dPar}`;
      for (const idx of CENTER_IDX_4) s += f.R[idx] === 'R' ? '1' : '0';
      for (const idx of CENTER_IDX_4) s += f.L[idx] === 'R' ? '1' : '0';
      return s;
    };

    const visited = new Set<string>([startKey(work, 0, 0)]);
    const queue: { faces: CubeFaces; uPar: number; dPar: number; path: string[] }[] = [
      { faces: cloneCube(work), uPar: 0, dPar: 0, path: [] }
    ];
    let head = 0;
    let found: string[] | null = null;

    while (head < queue.length) {
      const node = queue[head++];
      if (
        node.uPar === 0 &&
        node.dPar === 0 &&
        isCenterSolved(node.faces, 'R', 'R') &&
        isCenterSolved(node.faces, 'L', 'O')
      ) {
        found = node.path;
        break;
      }
      for (const mv of RL_CENTER_MOVES) {
        const nextFaces = cloneCube(node.faces);
        applyMoveInPlace(nextFaces, 4, mv);
        const nu = mv === 'Uw2' ? node.uPar ^ 1 : node.uPar;
        const nd = mv === 'Dw2' ? node.dPar ^ 1 : node.dPar;
        const key = startKey(nextFaces, nu, nd);
        if (!visited.has(key)) {
          visited.add(key);
          queue.push({
            faces: nextFaces,
            uPar: nu,
            dPar: nd,
            path: [...node.path, mv]
          });
        }
      }
    }
    if (!found) throw new Error('Failed to solve 4x4 R/L centers.');
    push(found);
  }

  return simplifyMoves(allMoves);
}

// 4x4 Edge definitions: each of the 12 dedges has [fA, topIdxA, botIdxA, fB, topIdxB, botIdxB]
// Ordered consistently around the dedge when sliced by Uw / outer turns.
type DedgeDef = {
  name: string;
  a: [FaceId, number, number];
  b: [FaceId, number, number];
};

const DEDGES: DedgeDef[] = [
  { name: 'UR', a: ['U', 7, 11], b: ['R', 2, 1] },
  { name: 'UF', a: ['U', 14, 13], b: ['F', 2, 1] },
  { name: 'UL', a: ['U', 8, 4], b: ['L', 2, 1] },
  { name: 'UB', a: ['U', 1, 2], b: ['B', 2, 1] },
  { name: 'DR', a: ['D', 11, 7], b: ['R', 14, 13] },
  { name: 'DF', a: ['D', 1, 2], b: ['F', 13, 14] },
  { name: 'DL', a: ['D', 4, 8], b: ['L', 14, 13] },
  { name: 'DB', a: ['D', 14, 13], b: ['B', 13, 14] },
  // Equator edges: wing1 = row1 (moved by Uw), wing2 = row2 (moved by Dw)
  { name: 'FR', a: ['F', 7, 11], b: ['R', 4, 8] },
  { name: 'FL', a: ['F', 4, 8], b: ['L', 7, 11] },
  { name: 'BL', a: ['B', 7, 11], b: ['L', 4, 8] },
  { name: 'BR', a: ['B', 4, 8], b: ['R', 7, 11] }
];

function isDedgePaired(faces: CubeFaces, idx: number): boolean {
  const d = DEDGES[idx];
  return (
    faces[d.a[0]][d.a[1]] === faces[d.a[0]][d.a[2]] &&
    faces[d.b[0]][d.b[1]] === faces[d.b[0]][d.b[2]]
  );
}

function countPairedDedges(faces: CubeFaces): number {
  let c = 0;
  for (let i = 0; i < 12; i++) {
    if (isDedgePaired(faces, i)) c++;
  }
  return c;
}

const OUTER_MOVES = [
  'U', "U'", 'U2',
  'R', "R'", 'R2',
  'F', "F'", 'F2',
  'D', "D'", 'D2',
  'L', "L'", 'L2',
  'B', "B'", 'B2'
] as const;

const SLICE_PAIR_TRIGGERS = [
  ['Uw', 'R', 'U', "R'", "Uw'"],
  ['Uw', 'R', 'U2', "R'", "Uw'"],
  ['Uw', 'R', "U'", "R'", "Uw'"],
  ["Uw'", 'R', 'U', "R'", 'Uw'],
  ["Uw'", 'R', 'U2', "R'", 'Uw'],
  ["Uw'", 'R', "U'", "R'", 'Uw'],
  ['Uw', "L'", 'U', 'L', "Uw'"],
  ['Uw', "L'", "U'", 'L', "Uw'"],
  ['Uw', "L'", 'U2', 'L', "Uw'"],
  ["Uw'", "L'", 'U', 'L', 'Uw'],
  ["Uw'", "L'", "U'", 'L', 'Uw'],
  ["Uw'", "L'", 'U2', 'L', 'Uw'],
  ['Uw2', 'R', 'U', "R'", 'Uw2'],
  ['Uw2', 'R', 'U2', "R'", 'Uw2'],
  ['Uw2', 'R', "U'", "R'", 'Uw2']
] as const;

// 4x4 L2E Flip-Slice-Flip algorithm (pairs last 2 edges in FL and FR without breaking any paired edges)
const FLIP_FR = ['R', 'U', "R'", 'F', "R'", "F'", 'R'];
const L2E_SOLVE = ["Uw'", ...FLIP_FR, 'Uw'];
const L2E_PREFLIP_SOLVE = [...FLIP_FR, "Uw'", ...FLIP_FR, 'Uw'];
const FLIP_FL = ["L'", "U'", 'L', "F'", 'L', 'F', "L'"];

function getWingSignature(faces: CubeFaces, dedgeIdx: number, wing: 0 | 1): string {
  const d = DEDGES[dedgeIdx];
  const c1 = faces[d.a[0]][wing === 0 ? d.a[1] : d.a[2]];
  const c2 = faces[d.b[0]][wing === 0 ? d.b[1] : d.b[2]];
  return c1 < c2 ? `${c1}${c2}` : `${c2}${c1}`;
}

/**
 * Shallow BFS using outer moves ONLY to position an unpaired wing or increase
 * readiness for a slice-replace-slice pairing trigger.
 */
function findPairingStep(startFaces: CubeFaces): string[] | null {
  const startPaired = countPairedDedges(startFaces);

  // Check if any trigger immediately increases paired dedge count
  for (const trig of SLICE_PAIR_TRIGGERS) {
    const next = applySequence(startFaces, trig);
    if (countPairedDedges(next) > startPaired) {
      return [...trig];
    }
  }

  // BFS over outer moves (depth <= 4) looking for a setup where a trigger increases paired count
  const visited = new Set<string>([encodeEdgesCompact(startFaces)]);
  let frontier: { faces: CubeFaces; path: string[]; lastFace: string }[] = [
    { faces: cloneCube(startFaces), path: [], lastFace: '' }
  ];

  for (let depth = 1; depth <= 4; depth++) {
    const nextFrontier: { faces: CubeFaces; path: string[]; lastFace: string }[] = [];
    for (const node of frontier) {
      for (const mv of OUTER_MOVES) {
        const face = mv[0];
        if (face === node.lastFace) continue;
        const nextFaces = cloneCube(node.faces);
        applyMoveInPlace(nextFaces, 4, mv);

        // Quick check: do FL/FR or BR/BL share a matching color pair on row1/row2?
        for (const trig of SLICE_PAIR_TRIGGERS) {
          const after = applySequence(nextFaces, trig);
          if (countPairedDedges(after) > startPaired) {
            return [...node.path, mv, ...trig];
          }
        }

        const key = encodeEdgesCompact(nextFaces);
        if (!visited.has(key)) {
          visited.add(key);
          if (depth < 4) {
            nextFrontier.push({
              faces: nextFaces,
              path: [...node.path, mv],
              lastFace: face
            });
          }
        }
      }
    }
    frontier = nextFrontier;
  }
  return null;
}

function applySequence(faces: CubeFaces, seq: readonly string[]): CubeFaces {
  const next = cloneCube(faces);
  for (const m of seq) applyMoveInPlace(next, 4, m);
  return next;
}

function encodeEdgesCompact(faces: CubeFaces): string {
  let s = '';
  for (let i = 0; i < 12; i++) {
    const d = DEDGES[i];
    s +=
      faces[d.a[0]][d.a[1]] +
      faces[d.b[0]][d.b[1]] +
      faces[d.a[0]][d.a[2]] +
      faces[d.b[0]][d.b[2]];
  }
  return s;
}

function solveLastTwoDedges(startFaces: CubeFaces): string[] {
  if (countPairedDedges(startFaces) === 12) return [];

  // Move the 2 unpaired edges into FL (9) and FR (8) using outer moves
  const visited = new Set<string>([encodeEdgesCompact(startFaces)]);
  let frontier: { faces: CubeFaces; path: string[]; lastFace: string }[] = [
    { faces: cloneCube(startFaces), path: [], lastFace: '' }
  ];

  const tryL2E = (f: CubeFaces, prefix: string[]): string[] | null => {
    if (!isDedgePaired(f, 8) && !isDedgePaired(f, 9)) {
      const candidates = [
        L2E_SOLVE,
        L2E_PREFLIP_SOLVE,
        [...FLIP_FL, ...L2E_SOLVE],
        [...FLIP_FL, ...L2E_PREFLIP_SOLVE]
      ];
      for (const cand of candidates) {
        const res = applySequence(f, cand);
        if (countPairedDedges(res) === 12) {
          return [...prefix, ...cand];
        }
      }
    }
    return null;
  };

  const direct = tryL2E(startFaces, []);
  if (direct) return direct;

  for (let depth = 1; depth <= 5; depth++) {
    const nextFrontier: { faces: CubeFaces; path: string[]; lastFace: string }[] = [];
    for (const node of frontier) {
      for (const mv of OUTER_MOVES) {
        const face = mv[0];
        if (face === node.lastFace) continue;
        const nextFaces = cloneCube(node.faces);
        applyMoveInPlace(nextFaces, 4, mv);
        const path = [...node.path, mv];

        const hit = tryL2E(nextFaces, path);
        if (hit) return hit;

        const key = encodeEdgesCompact(nextFaces);
        if (!visited.has(key)) {
          visited.add(key);
          if (depth < 5) {
            nextFrontier.push({ faces: nextFaces, path, lastFace: face });
          }
        }
      }
    }
    frontier = nextFrontier;
  }

  throw new Error('Could not pair last two 4x4 edges.');
}

function moveDedgeToSlot(
  startFaces: CubeFaces,
  checkGoal: (f: CubeFaces) => boolean
): string[] | null {
  if (checkGoal(startFaces)) return [];
  const visited = new Set<string>([encodeEdgesCompact(startFaces)]);
  let frontier: { faces: CubeFaces; path: string[]; lastFace: string }[] = [
    { faces: cloneCube(startFaces), path: [], lastFace: '' }
  ];
  for (let depth = 1; depth <= 5; depth++) {
    const nextFrontier: { faces: CubeFaces; path: string[]; lastFace: string }[] = [];
    for (const node of frontier) {
      for (const mv of OUTER_MOVES) {
        const face = mv[0];
        if (face === node.lastFace) continue;
        const nextFaces = cloneCube(node.faces);
        applyMoveInPlace(nextFaces, 4, mv);
        const path = [...node.path, mv];
        if (checkGoal(nextFaces)) return path;
        const key = encodeEdgesCompact(nextFaces);
        if (!visited.has(key)) {
          visited.add(key);
          if (depth < 5) nextFrontier.push({ faces: nextFaces, path, lastFace: face });
        }
      }
    }
    frontier = nextFrontier;
  }
  return null;
}

function solve4x4Edges(faces: CubeFaces): string[] {
  const work = cloneCube(faces);
  const allMoves: string[] = [];

  const push = (seq: string[]) => {
    for (const m of seq) {
      applyMoveInPlace(work, 4, m);
      allMoves.push(m);
    }
  };

  // Pair first 10 edges (12 - 2 = 10)
  let guard = 0;
  while (countPairedDedges(work) < 10 && guard < 40) {
    guard++;
    const step = findPairingStep(work);
    if (step) {
      push(step);
      continue;
    }

    // Fallback: separate a self-flipped dedge or bring two unpaired dedges into FL & FR
    const prep = moveDedgeToSlot(
      work,
      (f) => !isDedgePaired(f, 8) && !isDedgePaired(f, 3) // FR and UB both unpaired
    );
    if (prep) {
      push(prep);
      push(['Uw', 'R', 'U', "R'", "Uw'"]);
      continue;
    }
    break;
  }

  // Handle 11 paired (1 self-flipped dedge) -> place at UF (index 1) and apply OLL parity
  if (countPairedDedges(work) === 11) {
    const toUF = moveDedgeToSlot(work, (f) => !isDedgePaired(f, 1));
    if (!toUF) throw new Error('Could not position remaining 4x4 edge.');
    push(toUF);
    push(OLL_PARITY_4X4);
  }

  if (countPairedDedges(work) === 10) {
    const l2e = solveLastTwoDedges(work);
    push(l2e);
  }

  if (countPairedDedges(work) !== 12) {
    throw new Error('Could not complete 4x4 edge pairing.');
  }

  return simplifyMoves(allMoves);
}

function extract3x3From4x4(faces: CubeFaces): CubeFaces {
  const pick = (f: FaceId): CubeColor[] => {
    const a = faces[f];
    return [
      a[0], a[1], a[3],
      a[4], a[5], a[7],
      a[12], a[13], a[15]
    ];
  };
  return {
    U: pick('U'),
    R: pick('R'),
    F: pick('F'),
    D: pick('D'),
    L: pick('L'),
    B: pick('B')
  };
}

// X-free 4x4 OLL Parity (flips UF dedge)
const OLL_PARITY_4X4 = [
  'Rw2', 'B2', 'U2', 'Lw', 'U2', "Rw'", 'U2', 'Rw', 'U2', 'F2', 'Rw', 'F2', "Lw'", 'B2', 'Rw2'
];

// Wide-only 4x4 PLL Parity (swaps UF and UB dedges): 2R2 U2 2R2 Uw2 2R2 Uw2
const PLL_PARITY_4X4 = [
  'Rw2', 'R2', 'U2', 'Rw2', 'R2', 'Uw2', 'Rw2', 'R2', 'Uw2'
];

/**
 * Solves any valid canonical 4x4x4 cube using Reduction Method.
 */
export function solve4x4Canonical(canonicalFaces: CubeFaces): PhasedMoves {
  if (isSolved(canonicalFaces)) {
    return { phases: [] };
  }

  // Validate wing signatures form 12 valid pairs
  const sigCount = new Map<string, number>();
  for (let i = 0; i < 12; i++) {
    for (const w of [0, 1] as const) {
      const sig = getWingSignature(canonicalFaces, i, w);
      sigCount.set(sig, (sigCount.get(sig) ?? 0) + 1);
    }
  }
  for (const cnt of sigCount.values()) {
    if (cnt !== 2) {
      throw new Error('Invalid 4x4 edge stickers detected. Please check your scanned colors.');
    }
  }

  const work = cloneCube(canonicalFaces);
  const phases: { name: string; moves: string[] }[] = [];

  const centerMoves = solve4x4Centers(work);
  for (const m of centerMoves) applyMoveInPlace(work, 4, m);
  if (centerMoves.length > 0) {
    phases.push({ name: '1. Solve Centers', moves: centerMoves });
  }

  const edgeMoves = solve4x4Edges(work);
  for (const m of edgeMoves) applyMoveInPlace(work, 4, m);
  if (edgeMoves.length > 0) {
    phases.push({ name: '2. Pair Edges', moves: edgeMoves });
  }

  // Check for OLL and PLL parity before 3x3 stage
  const parityMoves: string[] = [];
  let cube3 = extract3x3From4x4(work);

  try {
    solve3x3Canonical(cube3);
  } catch (err) {
    const msg = err instanceof Error ? err.message : '';
    if (msg.includes('Edge flip parity')) {
      for (const m of OLL_PARITY_4X4) {
        applyMoveInPlace(work, 4, m);
        parityMoves.push(m);
      }
      cube3 = extract3x3From4x4(work);
    }
  }

  try {
    solve3x3Canonical(cube3);
  } catch (err) {
    const msg = err instanceof Error ? err.message : '';
    if (msg.includes('Permutation parity')) {
      for (const m of PLL_PARITY_4X4) {
        applyMoveInPlace(work, 4, m);
        parityMoves.push(m);
      }
      cube3 = extract3x3From4x4(work);
    }
  }

  if (parityMoves.length > 0) {
    phases.push({ name: '3. Fix 4×4 Parity', moves: simplifyMoves(parityMoves) });
  }

  const final3x3Moves = solve3x3Canonical(cube3);
  if (final3x3Moves.length > 0) {
    phases.push({
      name: parityMoves.length > 0 ? '4. Solve as 3×3' : '3. Solve as 3×3',
      moves: final3x3Moves
    });
  }

  return { phases };
}
