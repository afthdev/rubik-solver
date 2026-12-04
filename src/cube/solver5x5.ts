import { applyMoveInPlace, cloneCube, isSolved, simplifyMoves } from './engine';
import { solve3x3Canonical } from './solver3x3';
import { PhasedMoves } from './solver4x4';
import { CubeColor, CubeFaces, FaceId } from './types';

const X_CENTER_5 = [6, 8, 16, 18] as const;
const T_CENTER_5 = [7, 11, 13, 17] as const;
const ALL_CENTER_5 = [6, 7, 8, 11, 13, 16, 17, 18] as const;

function countCenterMatches5(faces: CubeFaces, face: FaceId, color: CubeColor): number {
  let cnt = 0;
  for (const idx of ALL_CENTER_5) {
    if (faces[face][idx] === color) cnt++;
  }
  return cnt;
}

function isCenterSolved5(faces: CubeFaces, face: FaceId, color: CubeColor): boolean {
  return countCenterMatches5(faces, face, color) === 8;
}

function bfsCenter5(
  startFaces: CubeFaces,
  allowedMoves: readonly string[],
  maxDepth: number,
  isValid: (f: CubeFaces) => boolean,
  isGoal: (f: CubeFaces) => boolean,
  encode: (f: CubeFaces) => string
): string[] | null {
  if (isGoal(startFaces) && isValid(startFaces)) return [];

  const path: string[] = [];
  const bestDepth = new Map<string, number>();

  function dfs(
    faces: CubeFaces,
    depth: number,
    lastBase: string
  ): boolean {
    if (depth === 0) {
      return isGoal(faces) && isValid(faces);
    }

    const key = encode(faces);
    const prevBest = bestDepth.get(key);
    if (prevBest !== undefined && prevBest >= depth) {
      return false;
    }
    if (bestDepth.size < 40000) {
      bestDepth.set(key, depth);
    }

    for (const mv of allowedMoves) {
      const base = mv.length > 1 && mv[1] === 'w' ? mv.slice(0, 2) : mv[0];
      if (base === lastBase) continue;

      const nextFaces = cloneCube(faces);
      applyMoveInPlace(nextFaces, 5, mv);
      path.push(mv);
      if (dfs(nextFaces, depth - 1, base)) {
        return true;
      }
      path.pop();
    }
    return false;
  }

  for (let d = 1; d <= maxDepth; d++) {
    bestDepth.clear();
    if (dfs(startFaces, d, '')) {
      return [...path];
    }
  }
  return null;
}

const STAGE1_MOVES_5 = [
  'Rw', "Rw'", 'Rw2',
  'Lw', "Lw'", 'Lw2',
  'Uw', "Uw'", 'Uw2',
  'Dw', "Dw'", 'Dw2',
  'Fw', "Fw'", 'Fw2',
  'Bw', "Bw'", 'Bw2',
  'U', "U'", 'U2',
  'D', "D'", 'D2',
  'R', "R'", 'R2',
  'L', "L'", 'L2',
  'F', "F'", 'F2',
  'B', "B'", 'B2'
] as const;

const EQUATOR_MOVES_5 = [
  'Uw', "Uw'", 'Uw2',
  'Dw', "Dw'", 'Dw2',
  'F', "F'", 'F2',
  'R', "R'", 'R2',
  'B', "B'", 'B2',
  'L', "L'", 'L2'
] as const;

const RL_MOVES_5 = ['Uw2', 'Dw2', 'R', "R'", 'R2', 'L', "L'", 'L2'] as const;

function encodeSingle5(faces: CubeFaces, color: CubeColor): string {
  let s = '';
  for (const f of ['U', 'R', 'F', 'D', 'L', 'B'] as FaceId[]) {
    for (const idx of ALL_CENTER_5) s += faces[f][idx] === color ? '1' : '0';
  }
  return s;
}

function encodeRing5(faces: CubeFaces, target: CubeColor): string {
  let s = '';
  for (const f of ['F', 'R', 'B', 'L'] as FaceId[]) {
    for (const idx of ALL_CENTER_5) {
      const c = faces[f][idx];
      s += c === target ? '1' : c === 'G' ? 'G' : '0';
    }
  }
  return s;
}

function countInIndices(faces: CubeFaces, face: FaceId, indices: readonly number[], color: CubeColor): number {
  let c = 0;
  for (const idx of indices) if (faces[face][idx] === color) c++;
  return c;
}

const COL1_5 = [6, 11, 16] as const;
const COL2_5 = [7, 17] as const;
const COL3_5 = [8, 13, 18] as const;

function solve5x5Centers(faces: CubeFaces): string[] {
  const work = cloneCube(faces);
  const allMoves: string[] = [];

  const push = (seq: readonly string[]) => {
    for (const m of seq) {
      applyMoveInPlace(work, 5, m);
      allMoves.push(m);
    }
  };

  // 1a. Solve D middle t-centers [7, 17]
  while (countInIndices(work, 'D', COL2_5, 'Y') < 2) {
    const cur = countInIndices(work, 'D', COL2_5, 'Y');
    const seq = bfsCenter5(
      work,
      STAGE1_MOVES_5,
      4,
      () => true,
      (f) => countInIndices(f, 'D', COL2_5, 'Y') > cur,
      (f) => encodeSingle5(f, 'Y')
    );
    if (!seq) throw new Error('Failed to solve 5x5 D middle line.');
    push(seq);
  }

  // 1b. Build 1x3 'Y' bar on F[6,11,16] without touching D[7,17], then insert via Lw
  if (countInIndices(work, 'D', COL1_5, 'Y') < 3) {
    const barMoves = [
      'Uw', "Uw'", 'Uw2', 'Dw', "Dw'", 'Dw2',
      'U', "U'", 'U2', 'F', "F'", 'F2', 'R', "R'", 'R2', 'B', "B'", 'B2', 'L', "L'", 'L2',
      'Lw', "Lw'", 'Lw2', 'Rw', "Rw'", 'Rw2'
    ] as const;
    const valid1b = (f: CubeFaces) => countInIndices(f, 'D', COL2_5, 'Y') === 2;
    if (work.F[11] !== 'Y') {
      const seq = bfsCenter5(work, barMoves, 5, valid1b, (f) => valid1b(f) && f.F[11] === 'Y', (f) => encodeSingle5(f, 'Y'));
      if (!seq) throw new Error('Failed to place 5x5 D col-1 t-center.');
      push(seq);
    }
    if (work.F[16] !== 'Y') {
      const seq = bfsCenter5(work, barMoves, 5, valid1b, (f) => valid1b(f) && f.F[11] === 'Y' && f.F[16] === 'Y', (f) => encodeSingle5(f, 'Y'));
      if (!seq) throw new Error('Failed to place 5x5 D col-1 x-center.');
      push(seq);
    }
    if (work.F[6] !== 'Y') {
      const finish1b = [
        'Uw', "Uw'", 'Uw2',
        'U', "U'", 'U2', 'R', "R'", 'R2', 'B', "B'", 'B2', 'L', "L'", 'L2',
        'Lw', "Lw'", 'Lw2', 'Rw', "Rw'", 'Rw2'
      ] as const;
      const seq = bfsCenter5(work, finish1b, 7, valid1b, (f) => valid1b(f) && f.F[11] === 'Y' && f.F[16] === 'Y' && f.F[6] === 'Y', (f) => encodeSingle5(f, 'Y'));
      if (!seq) throw new Error('Failed to build 5x5 D col-1 bar.');
      push(seq);
    }
    push(['Lw']);
  }

  // 1c. Solve D col-3 [8,13,18] without touching D col1 & col2
  if (countInIndices(work, 'D', COL3_5, 'Y') < 3) {
    const barMoves3 = [
      'Uw', "Uw'", 'Uw2', 'Dw', "Dw'", 'Dw2',
      'U', "U'", 'U2', 'F', "F'", 'F2', 'R', "R'", 'R2', 'B', "B'", 'B2', 'L', "L'", 'L2',
      'Rw', "Rw'", 'Rw2'
    ] as const;
    const valid1c = (f: CubeFaces) =>
      countInIndices(f, 'D', COL2_5, 'Y') === 2 &&
      countInIndices(f, 'D', COL1_5, 'Y') === 3;
    if (work.F[11] !== 'Y') {
      const seq = bfsCenter5(work, barMoves3, 5, valid1c, (f) => valid1c(f) && f.F[11] === 'Y', (f) => encodeSingle5(f, 'Y'));
      if (!seq) throw new Error('Failed to place 5x5 D col-3 t-center.');
      push(seq);
    }
    if (work.F[16] !== 'Y') {
      const seq = bfsCenter5(work, barMoves3, 5, valid1c, (f) => valid1c(f) && f.F[11] === 'Y' && f.F[16] === 'Y', (f) => encodeSingle5(f, 'Y'));
      if (!seq) throw new Error('Failed to place 5x5 D col-3 x-center.');
      push(seq);
    }
    if (work.F[6] !== 'Y') {
      const col3FinishMoves = [
        'Uw', "Uw'", 'Uw2',
        'U', "U'", 'U2', 'R', "R'", 'R2', 'B', "B'", 'B2', 'L', "L'", 'L2',
        'Rw', "Rw'", 'Rw2'
      ] as const;
      const seq = bfsCenter5(work, col3FinishMoves, 7, valid1c, (f) => valid1c(f) && f.F[11] === 'Y' && f.F[16] === 'Y' && f.F[6] === 'Y', (f) => encodeSingle5(f, 'Y'));
      if (!seq) throw new Error('Failed to build 5x5 D col-3 bar.');
      push(seq);
    }
    push(['F2', "Rw'"]);
  }

  // 2a. Solve U middle t-centers [7, 17] while preserving D
  const uBarMoves = [
    'Uw', "Uw'", 'Uw2', 'Dw', "Dw'", 'Dw2',
    'U', "U'", 'U2', 'F', "F'", 'F2', 'R', "R'", 'R2', 'B', "B'", 'B2', 'L', "L'", 'L2',
    'Rw', "Rw'", 'Rw2', 'Lw', "Lw'", 'Lw2', 'Fw', "Fw'", 'Fw2', 'Bw', "Bw'", 'Bw2'
  ] as const;

  while (countInIndices(work, 'U', COL2_5, 'W') < 2) {
    const cur = countInIndices(work, 'U', COL2_5, 'W');
    const seq = bfsCenter5(
      work,
      uBarMoves,
      5,
      (f) => isCenterSolved5(f, 'D', 'Y'),
      (f) => isCenterSolved5(f, 'D', 'Y') && countInIndices(f, 'U', COL2_5, 'W') > cur,
      (f) => encodeSingle5(f, 'W') + encodeSingle5(f, 'Y')
    );
    if (!seq) throw new Error('Failed to solve 5x5 U middle line.');
    push(seq);
  }

  // 2b/2c. Build 'W' bar on F[6,11,16] -> F2 -> F[8,13,18] and insert into U via Rw U2 Rw'
  const buildWhiteBarOnFCol3 = (preserveOneUBar: boolean) => {
    const valid = (f: CubeFaces) =>
      isCenterSolved5(f, 'D', 'Y') &&
      countInIndices(f, 'U', COL2_5, 'W') === 2 &&
      (!preserveOneUBar ||
        countInIndices(f, 'U', COL1_5, 'W') === 3 ||
        countInIndices(f, 'U', COL3_5, 'W') === 3);
    const enc = (f: CubeFaces) => encodeSingle5(f, 'W') + encodeSingle5(f, 'Y');

    if (work.F[11] !== 'W') {
      const seq = bfsCenter5(work, uBarMoves, 5, valid, (f) => valid(f) && f.F[11] === 'W', enc);
      if (!seq) throw new Error('Failed to place 5x5 W t-center on F[11].');
      push(seq);
    }
    if (work.F[16] !== 'W') {
      const seq = bfsCenter5(work, uBarMoves, 5, valid, (f) => valid(f) && f.F[11] === 'W' && f.F[16] === 'W', enc);
      if (!seq) throw new Error('Failed to place 5x5 W x-center on F[16].');
      push(seq);
    }
    if (work.F[6] !== 'W') {
      const finishW = [
        'Uw', "Uw'", 'Uw2',
        'U', "U'", 'U2', 'R', "R'", 'R2', 'B', "B'", 'B2', 'L', "L'", 'L2',
        'Rw', "Rw'", 'Rw2'
      ] as const;
      const seq = bfsCenter5(
        work,
        finishW,
        7,
        valid,
        (f) => valid(f) && f.F[11] === 'W' && f.F[16] === 'W' && f.F[6] === 'W',
        enc
      );
      if (!seq) throw new Error('Failed to build 5x5 W bar on F.');
      push(seq);
    }
    push(['F2']);
  };

  if (
    countInIndices(work, 'U', COL1_5, 'W') < 3 &&
    countInIndices(work, 'U', COL3_5, 'W') < 3
  ) {
    buildWhiteBarOnFCol3(false);
    push(['Rw', 'U2', "Rw'"]);
  }

  if (!isCenterSolved5(work, 'U', 'W')) {
    buildWhiteBarOnFCol3(true);
    if (countInIndices(work, 'U', COL3_5, 'W') < 3) {
      push(['U2']);
    }
    push(['Rw', 'U2', "Rw'"]);
  }

  const ROW1_5 = [6, 7, 8] as const;
  const ROW2_5 = [11, 13] as const;
  const ROW3_5 = [16, 17, 18] as const;

  // 3a. Solve F middle horizontal t-centers [11, 13] (row 2)
  while (countInIndices(work, 'F', ROW2_5, 'G') < 2) {
    const cur = countInIndices(work, 'F', ROW2_5, 'G');
    const seq = bfsCenter5(
      work,
      EQUATOR_MOVES_5,
      4,
      () => true,
      (f) => countInIndices(f, 'F', ROW2_5, 'G') > cur,
      (f) => encodeRing5(f, 'G')
    );
    if (!seq) throw new Error('Failed to solve 5x5 F middle horizontal line.');
    push(seq);
  }

  // 3b. Solve F row 1 [6,7,8]: build [G,G,G] on R[6,11,16] -> R -> R[6,7,8] -> Uw
  if (countInIndices(work, 'F', ROW1_5, 'G') < 3) {
    const row1Safe = [
      'Uw', "Uw'", 'Uw2', 'Dw', "Dw'", 'Dw2',
      'R', "R'", 'R2', 'B', "B'", 'B2', 'L', "L'", 'L2'
    ] as const;
    const valid3b = (f: CubeFaces) => countInIndices(f, 'F', ROW2_5, 'G') === 2;
    const enc3b = (f: CubeFaces) => encodeRing5(f, 'G');

    if (work.R[11] !== 'G') {
      const seq = bfsCenter5(work, row1Safe, 5, valid3b, (f) => valid3b(f) && f.R[11] === 'G', enc3b);
      if (!seq) throw new Error('Failed to place 5x5 F row-1 t-center on R[11].');
      push(seq);
    }
    if (work.R[16] !== 'G') {
      const seq = bfsCenter5(work, row1Safe, 5, valid3b, (f) => valid3b(f) && f.R[11] === 'G' && f.R[16] === 'G', enc3b);
      if (!seq) throw new Error('Failed to place 5x5 F row-1 x-center on R[16].');
      push(seq);
    }
    if (work.R[6] !== 'G') {
      const finish3b = ['Uw', "Uw'", 'Uw2', 'B', "B'", 'B2', 'L', "L'", 'L2', 'Dw', "Dw'", 'Dw2'] as const;
      const seq = bfsCenter5(
        work,
        finish3b,
        6,
        valid3b,
        (f) => valid3b(f) && f.R[11] === 'G' && f.R[16] === 'G' && f.R[6] === 'G',
        enc3b
      );
      if (!seq) throw new Error('Failed to build 5x5 F row-1 bar.');
      push(seq);
    }
    push(['R', 'Uw']);
  }

  // 3c. Solve F row 3 [16,17,18] via exact BFS over the 792-state <Dw, R, B, L> subspace
  if (countInIndices(work, 'F', ROW3_5, 'G') < 3) {
    const row3Safe = [
      'Dw', "Dw'", 'Dw2',
      'R', "R'", 'R2', 'B', "B'", 'B2', 'L', "L'", 'L2'
    ] as const;
    const seq = bfsCenter5(
      work,
      row3Safe,
      10,
      (f) =>
        countInIndices(f, 'F', ROW2_5, 'G') === 2 &&
        countInIndices(f, 'F', ROW1_5, 'G') === 3,
      (f) => isCenterSolved5(f, 'F', 'G'),
      (f) => encodeRing5(f, 'G')
    );
    if (!seq) throw new Error('Failed to build 5x5 F row-3 bar.');
    push(seq);
  }

  // 4a. Solve B middle horizontal t-centers [11, 13] while preserving F
  while (countInIndices(work, 'B', ROW2_5, 'B') < 2) {
    const cur = countInIndices(work, 'B', ROW2_5, 'B');
    const seq = bfsCenter5(
      work,
      EQUATOR_MOVES_5,
      5,
      (f) => isCenterSolved5(f, 'F', 'G'),
      (f) => isCenterSolved5(f, 'F', 'G') && countInIndices(f, 'B', ROW2_5, 'B') > cur,
      (f) => encodeRing5(f, 'B') + encodeRing5(f, 'G')
    );
    if (!seq) throw new Error('Failed to solve 5x5 B middle line.');
    push(seq);
  }

  // 4b/4c. Solve B row 1 & row 3 bars via R[6,11,16] -> R' -> R[6,7,8] + Uw' B2 Uw
  const buildBlueBarOnRRow1 = (preserveBBar: boolean) => {
    const valid = (f: CubeFaces) =>
      isCenterSolved5(f, 'F', 'G') &&
      countInIndices(f, 'B', ROW2_5, 'B') === 2 &&
      (!preserveBBar ||
        countInIndices(f, 'B', ROW1_5, 'B') === 3 ||
        countInIndices(f, 'B', ROW3_5, 'B') === 3);

    const enc = (f: CubeFaces) => encodeRing5(f, 'B') + encodeRing5(f, 'G');

    if (work.R[11] !== 'B') {
      const seq = bfsCenter5(work, EQUATOR_MOVES_5, 5, valid, (f) => valid(f) && f.R[11] === 'B', enc);
      if (!seq) throw new Error('Failed to place 5x5 B t-center on R[11].');
      push(seq);
    }
    if (work.R[16] !== 'B') {
      const seq = bfsCenter5(work, EQUATOR_MOVES_5, 5, valid, (f) => valid(f) && f.R[11] === 'B' && f.R[16] === 'B', enc);
      if (!seq) throw new Error('Failed to place 5x5 B x-center on R[16].');
      push(seq);
    }
    if (work.R[6] !== 'B') {
      const finishB = ['Uw', "Uw'", 'Uw2', 'Dw', "Dw'", 'Dw2', 'B', "B'", 'B2', 'L', "L'", 'L2'] as const;
      const seq = bfsCenter5(
        work,
        finishB,
        7,
        valid,
        (f) => valid(f) && f.R[11] === 'B' && f.R[16] === 'B' && f.R[6] === 'B',
        enc
      );
      if (!seq) throw new Error('Failed to build 5x5 B bar on R.');
      push(seq);
    }
    push(['R']);
  };

  if (
    countInIndices(work, 'B', ROW1_5, 'B') < 3 &&
    countInIndices(work, 'B', ROW3_5, 'B') < 3
  ) {
    buildBlueBarOnRRow1(false);
    push(["Uw'", 'B2', 'Uw']);
  }

  if (!isCenterSolved5(work, 'B', 'B')) {
    buildBlueBarOnRRow1(true);
    if (countInIndices(work, 'B', ROW1_5, 'B') < 3) {
      push(['B2']);
    }
    push(["Uw'", 'B2', 'Uw']);
  }

  // 5. Solve R ('R') and L ('O') simultaneously via BFS (<= 19,600 states)
  if (!isCenterSolved5(work, 'R', 'R') || !isCenterSolved5(work, 'L', 'O')) {
    const encodeRL = (f: CubeFaces, uPar: number, dPar: number) => {
      let s = `${uPar}${dPar}`;
      for (const idx of T_CENTER_5) s += f.R[idx] === 'R' ? '1' : '0';
      for (const idx of T_CENTER_5) s += f.L[idx] === 'R' ? '1' : '0';
      for (const idx of X_CENTER_5) s += f.R[idx] === 'R' ? '1' : '0';
      for (const idx of X_CENTER_5) s += f.L[idx] === 'R' ? '1' : '0';
      return s;
    };

    const visited = new Set<string>([encodeRL(work, 0, 0)]);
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
        isCenterSolved5(node.faces, 'R', 'R') &&
        isCenterSolved5(node.faces, 'L', 'O')
      ) {
        found = node.path;
        break;
      }
      for (const mv of RL_MOVES_5) {
        const nextFaces = cloneCube(node.faces);
        applyMoveInPlace(nextFaces, 5, mv);
        const nu = mv === 'Uw2' ? node.uPar ^ 1 : node.uPar;
        const nd = mv === 'Dw2' ? node.dPar ^ 1 : node.dPar;
        const key = encodeRL(nextFaces, nu, nd);
        if (!visited.has(key)) {
          visited.add(key);
          queue.push({ faces: nextFaces, uPar: nu, dPar: nd, path: [...node.path, mv] });
        }
      }
    }
    if (!found) throw new Error('Failed to solve 5x5 R/L centers.');
    push(found);
  }

  return simplifyMoves(allMoves);
}

// 5x5 Tredge definitions: [faceA, [top, mid, bot], faceB, [top, mid, bot]]
type TredgeDef = {
  name: string;
  fa: FaceId;
  ia: [number, number, number];
  fb: FaceId;
  ib: [number, number, number];
};

const TREDGES: TredgeDef[] = [
  { name: 'UR', fa: 'U', ia: [9, 14, 19], fb: 'R', ib: [3, 2, 1] },
  { name: 'UF', fa: 'U', ia: [23, 22, 21], fb: 'F', ib: [3, 2, 1] },
  { name: 'UL', fa: 'U', ia: [15, 10, 5], fb: 'L', ib: [3, 2, 1] },
  { name: 'UB', fa: 'U', ia: [1, 2, 3], fb: 'B', ib: [3, 2, 1] },
  { name: 'DR', fa: 'D', ia: [9, 14, 19], fb: 'R', ib: [21, 22, 23] },
  { name: 'DF', fa: 'D', ia: [1, 2, 3], fb: 'F', ib: [21, 22, 23] },
  { name: 'DL', fa: 'D', ia: [15, 10, 5], fb: 'L', ib: [21, 22, 23] },
  { name: 'DB', fa: 'D', ia: [23, 22, 21], fb: 'B', ib: [21, 22, 23] },
  { name: 'FR', fa: 'F', ia: [9, 14, 19], fb: 'R', ib: [5, 10, 15] },
  { name: 'FL', fa: 'F', ia: [5, 10, 15], fb: 'L', ib: [9, 14, 19] },
  { name: 'BL', fa: 'B', ia: [9, 14, 19], fb: 'L', ib: [5, 10, 15] },
  { name: 'BR', fa: 'B', ia: [5, 10, 15], fb: 'R', ib: [9, 14, 19] }
];

function isWingMatched(faces: CubeFaces, tIdx: number, end: 0 | 2): boolean {
  const t = TREDGES[tIdx];
  return (
    faces[t.fa][t.ia[end]] === faces[t.fa][t.ia[1]] &&
    faces[t.fb][t.ib[end]] === faces[t.fb][t.ib[1]]
  );
}

function isTredgePaired(faces: CubeFaces, tIdx: number): boolean {
  return isWingMatched(faces, tIdx, 0) && isWingMatched(faces, tIdx, 2);
}

function countMatchedWings5(faces: CubeFaces): number {
  let c = 0;
  for (let i = 0; i < 12; i++) {
    if (isWingMatched(faces, i, 0)) c++;
    if (isWingMatched(faces, i, 2)) c++;
  }
  return c;
}

function countPairedTredges(faces: CubeFaces): number {
  let c = 0;
  for (let i = 0; i < 12; i++) {
    if (isTredgePaired(faces, i)) c++;
  }
  return c;
}

const OUTER_MOVES_5 = [
  'U', "U'", 'U2',
  'R', "R'", 'R2',
  'F', "F'", 'F2',
  'D', "D'", 'D2',
  'L', "L'", 'L2',
  'B', "B'", 'B2'
] as const;

const SLICE_TRIGGERS_5 = [
  ['Uw', 'R', 'U', "R'", "Uw'"],
  ['Uw', 'R', 'U2', "R'", "Uw'"],
  ['Uw', 'R', "U'", "R'", "Uw'"],
  ["Uw'", 'R', 'U', "R'", 'Uw'],
  ["Uw'", 'R', 'U2', "R'", 'Uw'],
  ["Uw'", 'R', "U'", "R'", 'Uw'],
  ['Uw2', 'R', 'U', "R'", 'Uw2'],
  ['Uw2', 'R', 'U2', "R'", 'Uw2'],
  ['Dw', 'R', 'U', "R'", "Dw'"],
  ['Dw', 'R', 'U2', "R'", "Dw'"],
  ['Dw', 'R', "U'", "R'", "Dw'"],
  ["Dw'", 'R', 'U', "R'", 'Dw'],
  ["Dw'", 'R', 'U2', "R'", 'Dw'],
  ["Dw'", 'R', "U'", "R'", 'Dw'],
  ['Dw2', 'R', 'U', "R'", 'Dw2'],
  ['Dw2', 'R', 'U2', "R'", 'Dw2'],
  ['Uw', "L'", 'U', 'L', "Uw'"],
  ["Uw'", "L'", 'U', 'L', 'Uw'],
  ['Dw', "L'", 'U', 'L', "Dw'"],
  ["Dw'", "L'", 'U', 'L', 'Dw']
] as const;

const FLIP_FR_5 = ['R', 'U', "R'", 'F', "R'", "F'", 'R'];
const FLIP_FL_5 = ["L'", "U'", 'L', "F'", 'L', 'F', "L'"];
const EDGE_PARITY_UF_5 = [
  'Rw2', 'B2', 'U2', 'Lw', 'U2', "Rw'", 'U2', 'Rw', 'U2', 'F2', 'Rw', 'F2', "Lw'", 'B2', 'Rw2'
];

function applySeq5(faces: CubeFaces, seq: readonly string[]): CubeFaces {
  const next = cloneCube(faces);
  for (const m of seq) applyMoveInPlace(next, 5, m);
  return next;
}

function encodeTredges(faces: CubeFaces): string {
  let s = '';
  for (const t of TREDGES) {
    s +=
      faces[t.fa][t.ia[0]] +
      faces[t.fb][t.ib[0]] +
      faces[t.fa][t.ia[1]] +
      faces[t.fb][t.ib[1]] +
      faces[t.fa][t.ia[2]] +
      faces[t.fb][t.ib[2]];
  }
  return s;
}

function findWingPairingStep5(startFaces: CubeFaces): string[] | null {
  const startScore = countMatchedWings5(startFaces);
  const startPaired = countPairedTredges(startFaces);

  const isBetter = (f: CubeFaces) => {
    const w = countMatchedWings5(f);
    const p = countPairedTredges(f);
    return w > startScore || (w === startScore && p > startPaired);
  };

  for (const trig of SLICE_TRIGGERS_5) {
    if (isBetter(applySeq5(startFaces, trig))) return [...trig];
  }

  const visited = new Set<string>([encodeTredges(startFaces)]);
  let frontier: { faces: CubeFaces; path: string[]; lastFace: string }[] = [
    { faces: cloneCube(startFaces), path: [], lastFace: '' }
  ];

  for (let depth = 1; depth <= 4; depth++) {
    const nextFrontier: { faces: CubeFaces; path: string[]; lastFace: string }[] = [];
    for (const node of frontier) {
      for (const mv of OUTER_MOVES_5) {
        const face = mv[0];
        if (face === node.lastFace) continue;
        const nextFaces = cloneCube(node.faces);
        applyMoveInPlace(nextFaces, 5, mv);

        for (const trig of SLICE_TRIGGERS_5) {
          if (isBetter(applySeq5(nextFaces, trig))) {
            return [...node.path, mv, ...trig];
          }
        }

        const key = encodeTredges(nextFaces);
        if (!visited.has(key)) {
          visited.add(key);
          if (depth < 4) {
            nextFrontier.push({ faces: nextFaces, path: [...node.path, mv], lastFace: face });
          }
        }
      }
    }
    frontier = nextFrontier;
  }
  return null;
}

function moveTredgeTo(
  startFaces: CubeFaces,
  goal: (f: CubeFaces) => boolean,
  maxDepth = 5
): string[] | null {
  if (goal(startFaces)) return [];
  const visited = new Set<string>([encodeTredges(startFaces)]);
  let frontier: { faces: CubeFaces; path: string[]; lastFace: string }[] = [
    { faces: cloneCube(startFaces), path: [], lastFace: '' }
  ];
  for (let depth = 1; depth <= maxDepth; depth++) {
    const nextFrontier: { faces: CubeFaces; path: string[]; lastFace: string }[] = [];
    for (const node of frontier) {
      for (const mv of OUTER_MOVES_5) {
        const face = mv[0];
        if (face === node.lastFace) continue;
        const nextFaces = cloneCube(node.faces);
        applyMoveInPlace(nextFaces, 5, mv);
        const path = [...node.path, mv];
        if (goal(nextFaces)) return path;
        const key = encodeTredges(nextFaces);
        if (!visited.has(key)) {
          visited.add(key);
          if (depth < maxDepth) nextFrontier.push({ faces: nextFaces, path, lastFace: face });
        }
      }
    }
    frontier = nextFrontier;
  }
  return null;
}

function solveLastTredges5(work: CubeFaces): string[] {
  const moves: string[] = [];
  const push = (seq: readonly string[]) => {
    for (const m of seq) {
      applyMoveInPlace(work, 5, m);
      moves.push(m);
    }
  };

  const paired = countPairedTredges(work);
  if (paired === 12) return moves;

  if (paired === 11) {
    const toUF = moveTredgeTo(work, (f) => !isTredgePaired(f, 1));
    if (!toUF) throw new Error('Could not align final 5x5 edge for parity fix.');
    push(toUF);
    const t1 = TREDGES[1];
    const before = `${work[t1.fa][t1.ia[0]]}${work[t1.fb][t1.ib[0]]}-${work[t1.fa][t1.ia[1]]}${work[t1.fb][t1.ib[1]]}-${work[t1.fa][t1.ia[2]]}${work[t1.fb][t1.ib[2]]}`;
    push(EDGE_PARITY_UF_5);
    const unpairedIdx = TREDGES.map((_, idx) => (!isTredgePaired(work, idx) ? TREDGES[idx].name : null)).filter(Boolean);
    if (countPairedTredges(work) !== 12) {
      throw new Error(`After EDGE_PARITY_UF_5: before=${before}, unpaired=[${unpairedIdx.join(',')}]`);
    }
    return moves;
  }

  // 10 paired (2 unpaired): bring both unpaired tredges into FL (9) and FR (8)
  const toFLFR = moveTredgeTo(work, (f) => !isTredgePaired(f, 8) && !isTredgePaired(f, 9));
  if (!toFLFR) {
    throw new Error('Could not bring last two 5x5 edges to FL and FR.');
  }
  push(toFLFR);

  // Atomic operations acting strictly on (FL, FR) wings while keeping all 10 other tredges & 6 centers intact
  const l2eOps: readonly (readonly string[])[] = [
    FLIP_FR_5,
    FLIP_FL_5,
    ["Uw'", ...FLIP_FR_5, 'Uw'],
    ['Uw', ...FLIP_FL_5, "Uw'"],
    ['Dw', ...FLIP_FR_5, "Dw'"],
    ["Dw'", ...FLIP_FL_5, 'Dw'],
    ['R', 'U', ...EDGE_PARITY_UF_5, "U'", "R'"],
    ["L'", "U'", ...EDGE_PARITY_UF_5, 'U', 'L']
  ];

  const encodeFLFR = (f: CubeFaces) => {
    const t8 = TREDGES[8];
    const t9 = TREDGES[9];
    return (
      f[t8.fa][t8.ia[0]] + f[t8.fb][t8.ib[0]] +
      f[t8.fa][t8.ia[1]] + f[t8.fb][t8.ib[1]] +
      f[t8.fa][t8.ia[2]] + f[t8.fb][t8.ib[2]] +
      f[t9.fa][t9.ia[0]] + f[t9.fb][t9.ib[0]] +
      f[t9.fa][t9.ia[1]] + f[t9.fb][t9.ib[1]] +
      f[t9.fa][t9.ia[2]] + f[t9.fb][t9.ib[2]]
    );
  };

  if (countPairedTredges(work) < 12) {
    const visited = new Set<string>([encodeFLFR(work)]);
    const queue: { faces: CubeFaces; path: string[] }[] = [
      { faces: cloneCube(work), path: [] }
    ];
    let head = 0;
    let found: string[] | null = null;

    while (head < queue.length && head < 500) {
      const node = queue[head++];
      if (countPairedTredges(node.faces) === 12) {
        found = node.path;
        break;
      }
      for (const op of l2eOps) {
        const nextFaces = applySeq5(node.faces, op);
        const key = encodeFLFR(nextFaces);
        if (!visited.has(key)) {
          visited.add(key);
          queue.push({ faces: nextFaces, path: [...node.path, ...op] });
        }
      }
    }

    if (found) {
      push(found);
    } else {
      throw new Error(
        `L2E BFS failed: visited=${visited.size}, qLen=${queue.length}, paired=${countPairedTredges(work)}, FLFR=${encodeFLFR(work)}`
      );
    }
  }

  return moves;
}

function solve5x5Edges(faces: CubeFaces): string[] {
  const work = cloneCube(faces);
  const allMoves: string[] = [];

  const push = (seq: readonly string[]) => {
    for (const m of seq) {
      applyMoveInPlace(work, 5, m);
      allMoves.push(m);
    }
  };

  let guard = 0;
  while (countPairedTredges(work) < 10 && guard < 60) {
    guard++;
    const step = findWingPairingStep5(work);
    if (step) {
      push(step);
      continue;
    }
    // Fallback: position an unpaired tredge at FR (8) and another at UB (3) and swap
    const prep = moveTredgeTo(work, (f) => !isTredgePaired(f, 8) && !isTredgePaired(f, 3));
    if (prep) {
      push(prep);
      push(['Uw', 'R', 'U', "R'", "Uw'"]);
      continue;
    }
    break;
  }

  if (countPairedTredges(work) < 12) {
    push(solveLastTredges5(cloneCube(work)));
  }

  if (countPairedTredges(work) !== 12) {
    throw new Error(
      `Could not complete 5x5 edge pairing (paired=${countPairedTredges(work)}, wings=${countMatchedWings5(work)}).`
    );
  }

  return simplifyMoves(allMoves);
}

function extract3x3From5x5(faces: CubeFaces): CubeFaces {
  const pick = (f: FaceId): CubeColor[] => {
    const a = faces[f];
    return [
      a[0], a[2], a[4],
      a[10], a[12], a[14],
      a[20], a[22], a[24]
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

/**
 * Solves any valid canonical 5x5x5 cube using Reduction Method.
 */
export function solve5x5Canonical(canonicalFaces: CubeFaces): PhasedMoves {
  if (isSolved(canonicalFaces)) {
    return { phases: [] };
  }

  const work = cloneCube(canonicalFaces);
  const phases: { name: string; moves: string[] }[] = [];

  const centerMoves = solve5x5Centers(work);
  for (const m of centerMoves) applyMoveInPlace(work, 5, m);
  if (centerMoves.length > 0) {
    phases.push({ name: '1. Solve Centers', moves: centerMoves });
  }

  const edgeMoves = solve5x5Edges(work);
  for (const m of edgeMoves) applyMoveInPlace(work, 5, m);
  if (edgeMoves.length > 0) {
    phases.push({ name: '2. Pair Tredges', moves: edgeMoves });
  }

  const cube3 = extract3x3From5x5(work);
  const final3x3 = solve3x3Canonical(cube3);
  if (final3x3.length > 0) {
    phases.push({ name: '3. Solve as 3×3', moves: final3x3 });
  }

  return { phases };
}
