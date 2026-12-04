import { COLOR_META, CubeColor, CubeFaces, CubeSize, FACE_ORDER, FaceId } from './types';

export function createSolvedCube(size: CubeSize): CubeFaces {
  const count = size * size;
  const faces = {} as CubeFaces;
  for (const color of Object.keys(COLOR_META) as CubeColor[]) {
    const face = COLOR_META[color].defaultFace;
    faces[face] = Array<CubeColor>(count).fill(color);
  }
  return faces;
}

export function cloneCube(faces: CubeFaces): CubeFaces {
  return {
    U: [...faces.U],
    R: [...faces.R],
    F: [...faces.F],
    D: [...faces.D],
    L: [...faces.L],
    B: [...faces.B]
  };
}

export function isSolved(faces: CubeFaces): boolean {
  for (const f of FACE_ORDER) {
    const arr = faces[f];
    const first = arr[0];
    for (let i = 1; i < arr.length; i++) {
      if (arr[i] !== first) return false;
    }
  }
  return true;
}

function rotateFaceCW(arr: CubeColor[], n: number): void {
  const copy = [...arr];
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      arr[c * n + (n - 1 - r)] = copy[r * n + c];
    }
  }
}

function rotateFaceCCW(arr: CubeColor[], n: number): void {
  const copy = [...arr];
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      arr[(n - 1 - c) * n + r] = copy[r * n + c];
    }
  }
}

/**
 * Rotates a single slice perpendicular to the U axis (looking at U, clockwise)
 * layer 0 = U face, layer n-1 = D face.
 */
function turnULayerCW(faces: CubeFaces, n: number, layer: number): void {
  if (layer === 0) rotateFaceCW(faces.U, n);
  if (layer === n - 1) rotateFaceCCW(faces.D, n);

  const rowStart = layer * n;
  for (let c = 0; c < n; c++) {
    const idx = rowStart + c;
    const temp = faces.F[idx];
    faces.F[idx] = faces.R[idx];
    faces.R[idx] = faces.B[idx];
    faces.B[idx] = faces.L[idx];
    faces.L[idx] = temp;
  }
}

/**
 * Rotates a single slice perpendicular to the R axis (looking at R, clockwise)
 * layer 0 = R face, layer n-1 = L face.
 */
function turnRLayerCW(faces: CubeFaces, n: number, layer: number): void {
  if (layer === 0) rotateFaceCW(faces.R, n);
  if (layer === n - 1) rotateFaceCCW(faces.L, n);

  const col = n - 1 - layer;
  const colB = layer;
  for (let r = 0; r < n; r++) {
    const fIdx = r * n + col;
    const uIdx = r * n + col;
    const bIdx = (n - 1 - r) * n + colB;
    const dIdx = r * n + col;

    const temp = faces.F[fIdx];
    faces.F[fIdx] = faces.D[dIdx];
    faces.D[dIdx] = faces.B[bIdx];
    faces.B[bIdx] = faces.U[uIdx];
    faces.U[uIdx] = temp;
  }
}

/**
 * Rotates a single slice perpendicular to the F axis (looking at F, clockwise)
 * layer 0 = F face, layer n-1 = B face.
 */
function turnFLayerCW(faces: CubeFaces, n: number, layer: number): void {
  if (layer === 0) rotateFaceCW(faces.F, n);
  if (layer === n - 1) rotateFaceCCW(faces.B, n);

  const uRow = n - 1 - layer;
  const dRow = layer;
  const rCol = layer;
  const lCol = n - 1 - layer;

  for (let i = 0; i < n; i++) {
    const uIdx = uRow * n + i;
    const rIdx = i * n + rCol;
    const dIdx = dRow * n + (n - 1 - i);
    const lIdx = (n - 1 - i) * n + lCol;

    const temp = faces.U[uIdx];
    faces.U[uIdx] = faces.L[lIdx];
    faces.L[lIdx] = faces.D[dIdx];
    faces.D[dIdx] = faces.R[rIdx];
    faces.R[rIdx] = temp;
  }
}

export interface ParsedMove {
  base: 'U' | 'R' | 'F' | 'D' | 'L' | 'B' | 'M' | 'E' | 'S' | 'x' | 'y' | 'z';
  depth: number;
  quarterTurns: 1 | 2 | 3; // 1 = CW, 2 = 180, 3 = CCW
}

export function parseMove(token: string): ParsedMove {
  const trimmed = token.trim();
  const match = /^([23]?)([URFDLBMESxyz])(w?)(['2]?)$/.exec(trimmed);
  if (!match) {
    throw new Error(`Invalid move notation: "${token}"`);
  }
  const [, prefixStr, baseStr, wideStr, suffixStr] = match;
  const base = baseStr as ParsedMove['base'];
  let depth = 1;
  if (wideStr === 'w') {
    depth = prefixStr ? Number(prefixStr) : 2;
  } else if (prefixStr) {
    depth = Number(prefixStr);
  }
  const quarterTurns: 1 | 2 | 3 =
    suffixStr === '2' ? 2 : suffixStr === "'" ? 3 : 1;

  return { base, depth, quarterTurns };
}

export function applyMoveInPlace(
  faces: CubeFaces,
  size: CubeSize,
  token: string
): void {
  const { base, depth, quarterTurns } = parseMove(token);

  for (let t = 0; t < quarterTurns; t++) {
    switch (base) {
      case 'U':
        for (let l = 0; l < Math.min(depth, size); l++) {
          turnULayerCW(faces, size, l);
        }
        break;
      case 'D':
        for (let l = 0; l < Math.min(depth, size); l++) {
          const layer = size - 1 - l;
          // D CW is U CCW 3x
          turnULayerCW(faces, size, layer);
          turnULayerCW(faces, size, layer);
          turnULayerCW(faces, size, layer);
        }
        break;
      case 'R':
        for (let l = 0; l < Math.min(depth, size); l++) {
          turnRLayerCW(faces, size, l);
        }
        break;
      case 'L':
        for (let l = 0; l < Math.min(depth, size); l++) {
          const layer = size - 1 - l;
          turnRLayerCW(faces, size, layer);
          turnRLayerCW(faces, size, layer);
          turnRLayerCW(faces, size, layer);
        }
        break;
      case 'F':
        for (let l = 0; l < Math.min(depth, size); l++) {
          turnFLayerCW(faces, size, l);
        }
        break;
      case 'B':
        for (let l = 0; l < Math.min(depth, size); l++) {
          const layer = size - 1 - l;
          turnFLayerCW(faces, size, layer);
          turnFLayerCW(faces, size, layer);
          turnFLayerCW(faces, size, layer);
        }
        break;
      case 'M': {
        // Follows L direction (middle layer(s))
        const mid = Math.floor(size / 2);
        turnRLayerCW(faces, size, mid);
        turnRLayerCW(faces, size, mid);
        turnRLayerCW(faces, size, mid);
        break;
      }
      case 'E': {
        // Follows D direction
        const mid = Math.floor(size / 2);
        turnULayerCW(faces, size, mid);
        turnULayerCW(faces, size, mid);
        turnULayerCW(faces, size, mid);
        break;
      }
      case 'S': {
        // Follows F direction
        const mid = Math.floor(size / 2);
        turnFLayerCW(faces, size, mid);
        break;
      }
      case 'x':
        for (let l = 0; l < size; l++) turnRLayerCW(faces, size, l);
        break;
      case 'y':
        for (let l = 0; l < size; l++) turnULayerCW(faces, size, l);
        break;
      case 'z':
        for (let l = 0; l < size; l++) turnFLayerCW(faces, size, l);
        break;
    }
  }
}

export function applyMove(
  faces: CubeFaces,
  size: CubeSize,
  move: string
): CubeFaces {
  const next = cloneCube(faces);
  applyMoveInPlace(next, size, move);
  return next;
}

export function applyMoves(
  faces: CubeFaces,
  size: CubeSize,
  moves: string | string[]
): CubeFaces {
  const list = Array.isArray(moves)
    ? moves
    : moves.trim().split(/\s+/).filter(Boolean);
  const next = cloneCube(faces);
  for (const m of list) {
    applyMoveInPlace(next, size, m);
  }
  return next;
}

export function invertMove(move: string): string {
  const trimmed = move.trim();
  if (trimmed.endsWith('2')) return trimmed;
  if (trimmed.endsWith("'")) return trimmed.slice(0, -1);
  return `${trimmed}'`;
}

export function invertMoves(moves: string[]): string[] {
  return [...moves].reverse().map(invertMove);
}

const AXIS_OF: Record<string, string> = {
  U: 'UD',
  D: 'UD',
  R: 'RL',
  L: 'RL',
  F: 'FB',
  B: 'FB'
};

function formatParsed(base: string, depth: number, quarterTurns: number): string {
  const qt = ((quarterTurns % 4) + 4) % 4;
  if (qt === 0) return '';
  const suffix = qt === 1 ? '' : qt === 2 ? '2' : "'";
  const wide = depth === 2 ? 'w' : depth > 2 ? 'w' : '';
  const prefix = depth > 2 ? String(depth) : '';
  return `${prefix}${base}${wide}${suffix}`;
}

/**
 * Simplifies move lists by merging consecutive turns of the same face & depth
 * and commuting non-overlapping opposite-face turns.
 */
export function simplifyMoves(moves: string[]): string[] {
  type Item = { base: string; depth: number; qt: number; raw: string };
  const items: Item[] = [];

  const pushMove = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;
    let parsed: ParsedMove;
    try {
      parsed = parseMove(trimmed);
    } catch {
      items.push({ base: trimmed, depth: 0, qt: 1, raw: trimmed });
      return;
    }

    if (!AXIS_OF[parsed.base]) {
      items.push({ base: parsed.base, depth: parsed.depth, qt: parsed.quarterTurns, raw: trimmed });
      return;
    }

    const curAxis = AXIS_OF[parsed.base];
    // Look backwards across commuting opposite-face moves
    let mergeIdx = -1;
    for (let i = items.length - 1; i >= 0; i--) {
      const prev = items[i];
      if (!AXIS_OF[prev.base] || AXIS_OF[prev.base] !== curAxis) break;
      if (prev.base === parsed.base && prev.depth === parsed.depth) {
        mergeIdx = i;
        break;
      }
      // Opposite face: only commute if neither is full-cube or ambiguous; safe for depth <= 2 on 4x4+ or depth 1 on 2x2+
      if (prev.depth + parsed.depth > 3) break;
    }

    if (mergeIdx >= 0) {
      const totalQt = (items[mergeIdx].qt + parsed.quarterTurns) % 4;
      if (totalQt === 0) {
        items.splice(mergeIdx, 1);
      } else {
        items[mergeIdx] = {
          base: parsed.base,
          depth: parsed.depth,
          qt: totalQt,
          raw: formatParsed(parsed.base, parsed.depth, totalQt)
        };
      }
    } else {
      items.push({
        base: parsed.base,
        depth: parsed.depth,
        qt: parsed.quarterTurns,
        raw: formatParsed(parsed.base, parsed.depth, parsed.quarterTurns)
      });
    }
  };

  for (const m of moves) pushMove(m);
  return items.map((it) => it.raw);
}

export function generateScramble(size: CubeSize, length?: number): string[] {
  const defaultLen = size === 2 ? 11 : size === 3 ? 20 : size === 4 ? 32 : 45;
  const len = length ?? defaultLen;
  const outerFaces: FaceId[] = ['U', 'R', 'F', 'D', 'L', 'B'];
  const wideFaces = ['Uw', 'Rw', 'Fw', 'Dw', 'Lw', 'Bw'];
  const suffixes = ['', "'", '2'];
  const result: string[] = [];
  let prevAxis = '';

  for (let i = 0; i < len; i++) {
    const useWide = size >= 4 && Math.random() < 0.4;
    const pool = useWide ? wideFaces : outerFaces;
    let pick = pool[Math.floor(Math.random() * pool.length)];
    let axis = AXIS_OF[pick[0]];
    while (axis === prevAxis) {
      pick = pool[Math.floor(Math.random() * pool.length)];
      axis = AXIS_OF[pick[0]];
    }
    prevAxis = axis;
    const suffix = suffixes[Math.floor(Math.random() * suffixes.length)];
    result.push(`${pick}${suffix}`);
  }
  return result;
}
