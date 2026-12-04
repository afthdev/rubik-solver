import { applyMove, isSolved, simplifyMoves } from './engine';
import { CubeColor, CubeFaces, FaceId } from './types';

// 8 corners in clockwise order: [U/D face, idx, cw1 face, idx, cw2 face, idx]
const CORNER_FACELETS: [FaceId, number, FaceId, number, FaceId, number][] = [
  ['U', 8, 'R', 0, 'F', 2], // 0: URF
  ['U', 6, 'F', 0, 'L', 2], // 1: UFL
  ['U', 0, 'L', 0, 'B', 2], // 2: ULB
  ['U', 2, 'B', 0, 'R', 2], // 3: UBR
  ['D', 2, 'F', 8, 'R', 6], // 4: DFR
  ['D', 0, 'L', 8, 'F', 6], // 5: DLF
  ['D', 6, 'B', 8, 'L', 6], // 6: DBL
  ['D', 8, 'R', 8, 'B', 6]  // 7: DRB
];

const CORNER_COLORS: [CubeColor, CubeColor, CubeColor][] = [
  ['W', 'R', 'G'],
  ['W', 'G', 'O'],
  ['W', 'O', 'B'],
  ['W', 'B', 'R'],
  ['Y', 'G', 'R'],
  ['Y', 'O', 'G'],
  ['Y', 'B', 'O'],
  ['Y', 'R', 'B']
];

// 12 edges: [primary face, idx, secondary face, idx]
const EDGE_FACELETS: [FaceId, number, FaceId, number][] = [
  ['U', 5, 'R', 1], // 0: UR
  ['U', 7, 'F', 1], // 1: UF
  ['U', 3, 'L', 1], // 2: UL
  ['U', 1, 'B', 1], // 3: UB
  ['D', 5, 'R', 7], // 4: DR
  ['D', 1, 'F', 7], // 5: DF
  ['D', 3, 'L', 7], // 6: DL
  ['D', 7, 'B', 7], // 7: DB
  ['F', 5, 'R', 3], // 8: FR
  ['F', 3, 'L', 5], // 9: FL
  ['B', 5, 'L', 3], // 10: BL
  ['B', 3, 'R', 5]  // 11: BR
];

const EDGE_COLORS: [CubeColor, CubeColor][] = [
  ['W', 'R'],
  ['W', 'G'],
  ['W', 'O'],
  ['W', 'B'],
  ['Y', 'R'],
  ['Y', 'G'],
  ['Y', 'O'],
  ['Y', 'B'],
  ['G', 'R'],
  ['G', 'O'],
  ['B', 'O'],
  ['B', 'R']
];

export interface CubieState {
  cp: Uint8Array;
  co: Uint8Array;
  ep: Uint8Array;
  eo: Uint8Array;
}

function createCanonicalSolved3x3(): CubeFaces {
  return {
    U: Array<CubeColor>(9).fill('W'),
    R: Array<CubeColor>(9).fill('R'),
    F: Array<CubeColor>(9).fill('G'),
    D: Array<CubeColor>(9).fill('Y'),
    L: Array<CubeColor>(9).fill('O'),
    B: Array<CubeColor>(9).fill('B')
  };
}

export function facesToCubie(faces: CubeFaces): CubieState {
  const cp = new Uint8Array(8);
  const co = new Uint8Array(8);
  const ep = new Uint8Array(12);
  const eo = new Uint8Array(12);

  for (let i = 0; i < 8; i++) {
    const [f0, i0, f1, i1, f2, i2] = CORNER_FACELETS[i];
    const cols: [CubeColor, CubeColor, CubeColor] = [
      faces[f0][i0],
      faces[f1][i1],
      faces[f2][i2]
    ];
    let ori = -1;
    for (let k = 0; k < 3; k++) {
      if (cols[k] === 'W' || cols[k] === 'Y') {
        ori = k;
        break;
      }
    }
    if (ori === -1) {
      throw new Error('Invalid corner sticker colors on 3x3 cube.');
    }
    const c1 = cols[(ori + 1) % 3];
    const c2 = cols[(ori + 2) % 3];
    let found = -1;
    for (let j = 0; j < 8; j++) {
      if (
        CORNER_COLORS[j][0] === cols[ori] &&
        CORNER_COLORS[j][1] === c1 &&
        CORNER_COLORS[j][2] === c2
      ) {
        found = j;
        break;
      }
    }
    if (found === -1) {
      throw new Error('Impossible corner piece detected. Check scanned corner colors.');
    }
    cp[i] = found;
    co[i] = ori;
  }

  for (let i = 0; i < 12; i++) {
    const [f0, i0, f1, i1] = EDGE_FACELETS[i];
    const c0 = faces[f0][i0];
    const c1 = faces[f1][i1];
    let found = -1;
    let ori = 0;
    for (let j = 0; j < 12; j++) {
      if (EDGE_COLORS[j][0] === c0 && EDGE_COLORS[j][1] === c1) {
        found = j;
        ori = 0;
        break;
      }
      if (EDGE_COLORS[j][0] === c1 && EDGE_COLORS[j][1] === c0) {
        found = j;
        ori = 1;
        break;
      }
    }
    if (found === -1) {
      throw new Error('Impossible edge piece detected. Check scanned edge colors.');
    }
    ep[i] = found;
    eo[i] = ori;
  }

  return { cp, co, ep, eo };
}

function parityOfPerm(perm: Uint8Array, len: number): number {
  let inv = 0;
  for (let i = 0; i < len; i++) {
    for (let j = i + 1; j < len; j++) {
      if (perm[i] > perm[j]) inv++;
    }
  }
  return inv % 2;
}

export function validateCubieState(state: CubieState): string | null {
  const seenC = new Uint8Array(8);
  let twistSum = 0;
  for (let i = 0; i < 8; i++) {
    if (seenC[state.cp[i]]) return 'Duplicate corner detected. Check scanned stickers.';
    seenC[state.cp[i]] = 1;
    twistSum += state.co[i];
  }
  if (twistSum % 3 !== 0) {
    return 'Corner twist parity error: one corner is twisted relative to the others.';
  }

  const seenE = new Uint8Array(12);
  let flipSum = 0;
  for (let i = 0; i < 12; i++) {
    if (seenE[state.ep[i]]) return 'Duplicate edge detected. Check scanned stickers.';
    seenE[state.ep[i]] = 1;
    flipSum += state.eo[i];
  }
  if (flipSum % 2 !== 0) {
    return 'Edge flip parity error: one edge is flipped relative to the others.';
  }

  if (parityOfPerm(state.cp, 8) !== parityOfPerm(state.ep, 12)) {
    return 'Permutation parity error: two corners or two edges appear swapped.';
  }
  return null;
}

function multiplyCubie(a: CubieState, b: CubieState): CubieState {
  const cp = new Uint8Array(8);
  const co = new Uint8Array(8);
  const ep = new Uint8Array(12);
  const eo = new Uint8Array(12);

  for (let i = 0; i < 8; i++) {
    cp[i] = a.cp[b.cp[i]];
    co[i] = (a.co[b.cp[i]] + b.co[i]) % 3;
  }
  for (let i = 0; i < 12; i++) {
    ep[i] = a.ep[b.ep[i]];
    eo[i] = (a.eo[b.ep[i]] + b.eo[i]) % 2;
  }
  return { cp, co, ep, eo };
}

// Combinatorics helpers
function cnk(n: number, k: number): number {
  if (n < k) return 0;
  if (k > n / 2) k = n - k;
  let res = 1;
  for (let i = 1; i <= k; i++) {
    res = (res * (n - k + i)) / i;
  }
  return Math.round(res);
}

function getTwist(co: Uint8Array): number {
  let ret = 0;
  for (let i = 0; i < 7; i++) ret = ret * 3 + co[i];
  return ret;
}

function setTwist(co: Uint8Array, twist: number): void {
  let parity = 0;
  let t = twist;
  for (let i = 6; i >= 0; i--) {
    const v = t % 3;
    co[i] = v;
    parity += v;
    t = Math.floor(t / 3);
  }
  co[7] = (3 - (parity % 3)) % 3;
}

function getFlip(eo: Uint8Array): number {
  let ret = 0;
  for (let i = 0; i < 11; i++) ret = ret * 2 + eo[i];
  return ret;
}

function setFlip(eo: Uint8Array, flip: number): void {
  let parity = 0;
  let f = flip;
  for (let i = 10; i >= 0; i--) {
    const v = f & 1;
    eo[i] = v;
    parity ^= v;
    f >>= 1;
  }
  eo[11] = parity;
}

// Slice coordinate 0..494: solved (edges 8..11 in slots 8..11) -> 0
function getSlice(ep: Uint8Array): number {
  let a = 0;
  let x = 0;
  for (let j = 11; j >= 0; j--) {
    if (ep[j] >= 8) {
      a += cnk(11 - j, x + 1);
      x++;
    }
  }
  return a;
}

function setSlice(ep: Uint8Array, slice: number): void {
  let a = slice;
  let x = 4;
  ep.fill(0);
  const used = new Array<boolean>(12).fill(false);
  for (let j = 0; j < 12; j++) {
    const c = cnk(11 - j, x);
    if (a - c >= 0) {
      ep[j] = 7 + x; // 11,10,9,8
      used[j] = true;
      a -= c;
      x--;
    }
  }
  let other = 0;
  for (let j = 0; j < 12; j++) {
    if (!used[j]) ep[j] = other++;
  }
}

function encodePerm(arr: Uint8Array, start: number, len: number, offset: number): number {
  let idx = 0;
  for (let i = len - 1; i > 0; i--) {
    let s = 0;
    for (let j = i - 1; j >= 0; j--) {
      if (arr[start + j] > arr[start + i]) s++;
    }
    idx = (idx + s) * i;
  }
  // Actually use Lehmer forward for consistency
  let code = 0;
  for (let i = 0; i < len; i++) {
    let cnt = 0;
    for (let j = i + 1; j < len; j++) {
      if (arr[start + j] < arr[start + i]) cnt++;
    }
    code = code * (len - i) + cnt;
  }
  void idx;
  void offset;
  return code;
}

function decodePerm(arr: Uint8Array, start: number, len: number, code: number, baseVal: number): void {
  const digits = new Uint8Array(len);
  let c = code;
  for (let i = len - 1; i >= 0; i--) {
    const radix = len - i;
    digits[i] = c % radix;
    c = Math.floor(c / radix);
  }
  const pool: number[] = [];
  for (let i = 0; i < len; i++) pool.push(baseVal + i);
  for (let i = 0; i < len; i++) {
    arr[start + i] = pool.splice(digits[i], 1)[0];
  }
}

const ALL_MOVES = [
  'U', 'U2', "U'",
  'R', 'R2', "R'",
  'F', 'F2', "F'",
  'D', 'D2', "D'",
  'L', 'L2', "L'",
  'B', 'B2', "B'"
] as const;

// Phase 2 allowed move indices in ALL_MOVES: U(0), U2(1), U'(2), R2(4), F2(7), D(9), D2(10), D'(11), L2(13), B2(16)
const P2_MOVE_INDICES = [0, 1, 2, 4, 7, 9, 10, 11, 13, 16] as const;

interface KociembaTables {
  moves18: CubieState[];
  twistMove: Uint16Array;
  flipMove: Uint16Array;
  sliceMove: Uint16Array;
  sliceTwistPrun: Uint8Array;
  sliceFlipPrun: Uint8Array;
  cpMove: Uint16Array;
  ud8Move: Uint16Array;
  slicePMove: Uint8Array;
  slicePCpPrun: Uint8Array;
  slicePUd8Prun: Uint8Array;
}

let cachedTables: KociembaTables | null = null;

function buildPrunTable(
  sizeA: number,
  sizeB: number,
  moveA: ArrayLike<number>,
  moveB: ArrayLike<number>,
  numMoves: number,
  strideA: number,
  strideB: number
): Uint8Array {
  const total = sizeA * sizeB;
  const prun = new Uint8Array(total);
  prun.fill(255);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  prun[0] = 0;
  queue[tail++] = 0;

  while (head < tail) {
    const idx = queue[head++];
    const d = prun[idx];
    const a = Math.floor(idx / sizeB);
    const b = idx % sizeB;
    const baseA = a * strideA;
    const baseB = b * strideB;
    const nextD = d + 1;

    for (let m = 0; m < numMoves; m++) {
      const na = moveA[baseA + m];
      const nb = moveB[baseB + m];
      const nIdx = na * sizeB + nb;
      if (prun[nIdx] === 255) {
        prun[nIdx] = nextD;
        queue[tail++] = nIdx;
      }
    }
  }
  return prun;
}

function getTables(): KociembaTables {
  if (cachedTables) return cachedTables;

  const solved = createCanonicalSolved3x3();
  const baseNames = ['U', 'R', 'F', 'D', 'L', 'B'] as const;
  const moves18: CubieState[] = [];

  for (const name of baseNames) {
    const q1 = facesToCubie(applyMove(solved, 3, name));
    const q2 = multiplyCubie(q1, q1);
    const q3 = multiplyCubie(q2, q1);
    moves18.push(q1, q2, q3);
  }

  // Phase 1 move tables
  const twistMove = new Uint16Array(2187 * 18);
  const tmpCo = new Uint8Array(8);
  const tmpEo = new Uint8Array(12);
  const tmpCp = new Uint8Array(8);
  const tmpEp = new Uint8Array(12);

  for (let i = 0; i < 2187; i++) {
    setTwist(tmpCo, i);
    for (let m = 0; m < 18; m++) {
      const mv = moves18[m];
      const outCo = new Uint8Array(8);
      for (let k = 0; k < 8; k++) {
        outCo[k] = (tmpCo[mv.cp[k]] + mv.co[k]) % 3;
      }
      twistMove[i * 18 + m] = getTwist(outCo);
    }
  }

  const flipMove = new Uint16Array(2048 * 18);
  for (let i = 0; i < 2048; i++) {
    setFlip(tmpEo, i);
    for (let m = 0; m < 18; m++) {
      const mv = moves18[m];
      const outEo = new Uint8Array(12);
      for (let k = 0; k < 12; k++) {
        outEo[k] = (tmpEo[mv.ep[k]] + mv.eo[k]) % 2;
      }
      flipMove[i * 18 + m] = getFlip(outEo);
    }
  }

  const sliceMove = new Uint16Array(495 * 18);
  for (let i = 0; i < 495; i++) {
    setSlice(tmpEp, i);
    for (let m = 0; m < 18; m++) {
      const mv = moves18[m];
      const outEp = new Uint8Array(12);
      for (let k = 0; k < 12; k++) {
        outEp[k] = tmpEp[mv.ep[k]];
      }
      sliceMove[i * 18 + m] = getSlice(outEp);
    }
  }

  const sliceTwistPrun = buildPrunTable(495, 2187, sliceMove, twistMove, 18, 18, 18);
  const sliceFlipPrun = buildPrunTable(495, 2048, sliceMove, flipMove, 18, 18, 18);

  // Phase 2 move tables (10 moves)
  const cpMove = new Uint16Array(40320 * 10);
  for (let i = 0; i < 40320; i++) {
    decodePerm(tmpCp, 0, 8, i, 0);
    for (let p = 0; p < 10; p++) {
      const mv = moves18[P2_MOVE_INDICES[p]];
      const out = new Uint8Array(8);
      for (let k = 0; k < 8; k++) out[k] = tmpCp[mv.cp[k]];
      cpMove[i * 10 + p] = encodePerm(out, 0, 8, 0);
    }
  }

  const ud8Move = new Uint16Array(40320 * 10);
  for (let i = 0; i < 40320; i++) {
    decodePerm(tmpEp, 0, 8, i, 0);
    for (let p = 0; p < 10; p++) {
      const mv = moves18[P2_MOVE_INDICES[p]];
      const out = new Uint8Array(8);
      for (let k = 0; k < 8; k++) out[k] = tmpEp[mv.ep[k]];
      ud8Move[i * 10 + p] = encodePerm(out, 0, 8, 0);
    }
  }

  const slicePMove = new Uint8Array(24 * 10);
  for (let i = 0; i < 24; i++) {
    decodePerm(tmpEp, 8, 4, i, 8);
    for (let p = 0; p < 10; p++) {
      const mv = moves18[P2_MOVE_INDICES[p]];
      const out = new Uint8Array(4);
      for (let k = 0; k < 4; k++) out[k] = tmpEp[mv.ep[8 + k]];
      slicePMove[i * 10 + p] = encodePerm(out, 0, 4, 8);
    }
  }

  const slicePCpPrun = buildPrunTable(24, 40320, slicePMove, cpMove, 10, 10, 10);
  const slicePUd8Prun = buildPrunTable(24, 40320, slicePMove, ud8Move, 10, 10, 10);

  cachedTables = {
    moves18,
    twistMove,
    flipMove,
    sliceMove,
    sliceTwistPrun,
    sliceFlipPrun,
    cpMove,
    ud8Move,
    slicePMove,
    slicePCpPrun,
    slicePUd8Prun
  };
  return cachedTables;
}

const OPPOSITE_FACE: Record<number, number> = {
  0: 3, // U <-> D
  3: 0,
  1: 4, // R <-> L
  4: 1,
  2: 5, // F <-> B
  5: 2
};

function solvePhase2(
  tables: KociembaTables,
  startCp: number,
  startUd8: number,
  startSliceP: number,
  maxDepth: number,
  firstLastFace: number
): number[] | null {
  const path: number[] = [];

  function dfs(
    cp: number,
    ud8: number,
    sp: number,
    depth: number,
    lastFace: number
  ): boolean {
    const h1 = tables.slicePCpPrun[sp * 40320 + cp];
    const h2 = tables.slicePUd8Prun[sp * 40320 + ud8];
    const h = h1 > h2 ? h1 : h2;
    if (h > depth) return false;
    if (depth === 0) return cp === 0 && ud8 === 0 && sp === 0;

    for (let p = 0; p < 10; p++) {
      const mIdx = P2_MOVE_INDICES[p];
      const face = Math.floor(mIdx / 3);
      if (face === lastFace) continue;
      if (lastFace >= 0 && face < lastFace && OPPOSITE_FACE[face] === lastFace) continue;

      path.push(mIdx);
      if (
        dfs(
          tables.cpMove[cp * 10 + p],
          tables.ud8Move[ud8 * 10 + p],
          tables.slicePMove[sp * 10 + p],
          depth - 1,
          face
        )
      ) {
        return true;
      }
      path.pop();
    }
    return false;
  }

  for (let d = 0; d <= maxDepth; d++) {
    if (dfs(startCp, startUd8, startSliceP, d, firstLastFace)) {
      return [...path];
    }
  }
  return null;
}

/**
 * Solves any valid canonical 3x3x3 cube using Kociemba's Two-Phase Algorithm.
 */
export function solve3x3Canonical(canonicalFaces: CubeFaces): string[] {
  if (isSolved(canonicalFaces)) return [];

  const startState = facesToCubie(canonicalFaces);
  const err = validateCubieState(startState);
  if (err) {
    throw new Error(err);
  }

  const tables = getTables();
  const startTwist = getTwist(startState.co);
  const startFlip = getFlip(startState.eo);
  const startSlice = getSlice(startState.ep);

  const searchState: { bestSolution: number[] | null; bestLen: number } = {
    bestSolution: null,
    bestLen: 30
  };
  let p1SolutionsChecked = 0;
  const startTime = Date.now();

  const p1Path: number[] = [];

  function searchPhase1(
    twist: number,
    flip: number,
    slice: number,
    depth: number,
    lastFace: number
  ): boolean {
    const h1 = tables.sliceTwistPrun[slice * 2187 + twist];
    const h2 = tables.sliceFlipPrun[slice * 2048 + flip];
    const h = h1 > h2 ? h1 : h2;
    if (h > depth) return false;

    if (depth === 0) {
      if (twist !== 0 || flip !== 0 || slice !== 0) return false;
      // Reconstruct G1 cubie state
      let cur = startState;
      for (const mIdx of p1Path) {
        cur = multiplyCubie(cur, tables.moves18[mIdx]);
      }
      const cp = encodePerm(cur.cp, 0, 8, 0);
      const ud8 = encodePerm(cur.ep, 0, 8, 0);
      const sp = encodePerm(cur.ep, 8, 4, 8);

      const maxP2 = Math.min(18, searchState.bestLen - p1Path.length - 1);
      if (maxP2 < 0) return false;

      const p2Path = solvePhase2(tables, cp, ud8, sp, maxP2, lastFace);
      if (p2Path !== null) {
        const total = p1Path.length + p2Path.length;
        if (total < searchState.bestLen) {
          searchState.bestLen = total;
          searchState.bestSolution = [...p1Path, ...p2Path];
        }
        p1SolutionsChecked++;
        if (searchState.bestLen <= 20 || (p1SolutionsChecked >= 6 && Date.now() - startTime > 30)) {
          return true;
        }
      }
      return false;
    }

    for (let m = 0; m < 18; m++) {
      const face = Math.floor(m / 3);
      if (face === lastFace) continue;
      if (lastFace >= 0 && face < lastFace && OPPOSITE_FACE[face] === lastFace) continue;
      // In Phase 1, don't finish on a G1-preserving move when depth === 1 (redundant with Phase 2)
      if (depth === 1 && P2_MOVE_INDICES.includes(m as (typeof P2_MOVE_INDICES)[number])) {
        continue;
      }

      p1Path.push(m);
      const done = searchPhase1(
        tables.twistMove[twist * 18 + m],
        tables.flipMove[flip * 18 + m],
        tables.sliceMove[slice * 18 + m],
        depth - 1,
        face
      );
      p1Path.pop();
      if (done) return true;
      if (searchState.bestSolution && Date.now() - startTime > 120) return true;
    }
    return false;
  }

  for (let d = 0; d <= 12; d++) {
    if (d >= searchState.bestLen) break;
    const stop = searchPhase1(startTwist, startFlip, startSlice, d, -1);
    if (stop) break;
    if (searchState.bestSolution && d >= searchState.bestLen - 1) break;
  }

  if (!searchState.bestSolution) {
    throw new Error('Could not solve 3x3 cube state.');
  }

  return simplifyMoves(searchState.bestSolution.map((idx) => ALL_MOVES[idx]));
}
