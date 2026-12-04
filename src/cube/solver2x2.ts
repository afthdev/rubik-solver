import { applyMoveInPlace, cloneCube, invertMoves, isSolved, simplifyMoves } from './engine';
import { CubeColor, CubeFaces, FACE_ORDER } from './types';
import { getCornerTriples } from './validator';

const URF_MOVES = ['U', "U'", 'U2', 'R', "R'", 'R2', 'F', "F'", 'F2'] as const;

function encodeState(faces: CubeFaces): string {
  // Concatenate all 24 stickers
  let s = '';
  for (const f of FACE_ORDER) {
    s += faces[f].join('');
  }
  return s;
}

function createCanonicalSolved2x2(): CubeFaces {
  return {
    U: ['W', 'W', 'W', 'W'],
    R: ['R', 'R', 'R', 'R'],
    F: ['G', 'G', 'G', 'G'],
    D: ['Y', 'Y', 'Y', 'Y'],
    L: ['O', 'O', 'O', 'O'],
    B: ['B', 'B', 'B', 'B']
  };
}

let cachedBackTable: Map<string, string> | null = null;

function getBackTable(): Map<string, string> {
  if (cachedBackTable) return cachedBackTable;

  const table = new Map<string, string>();
  const solved = createCanonicalSolved2x2();
  const rootKey = encodeState(solved);
  table.set(rootKey, '');

  let frontier: { faces: CubeFaces; lastAxis: string; key: string }[] = [
    { faces: solved, lastAxis: '', key: rootKey }
  ];

  // Depth 5 covers 12,224 states in ~15ms; forward search covers remaining up to depth 6 (total <= 11 = God's number)
  for (let depth = 1; depth <= 5; depth++) {
    const nextFrontier: { faces: CubeFaces; lastAxis: string; key: string }[] = [];
    for (const node of frontier) {
      for (const mv of URF_MOVES) {
        const axis = mv[0];
        if (axis === node.lastAxis) continue;
        const nextFaces = cloneCube(node.faces);
        applyMoveInPlace(nextFaces, 2, mv);
        const nextKey = encodeState(nextFaces);
        if (!table.has(nextKey)) {
          const prevPath = table.get(node.key)!;
          table.set(nextKey, prevPath ? `${prevPath} ${mv}` : mv);
          if (depth < 5) {
            nextFrontier.push({ faces: nextFaces, lastAxis: axis, key: nextKey });
          }
        }
      }
    }
    frontier = nextFrontier;
  }

  cachedBackTable = table;
  return table;
}

/**
 * Validates that the 8 corners of a canonical 2x2 form a solvable cube state
 * (all 8 corner pieces exist and twist sum % 3 === 0).
 */
function validate2x2Corners(faces: CubeFaces): string | null {
  const triples = getCornerTriples(2);
  const canonicalCorners: [CubeColor, CubeColor, CubeColor][] = [
    ['W', 'R', 'G'],
    ['W', 'B', 'R'],
    ['W', 'O', 'B'],
    ['W', 'G', 'O'],
    ['Y', 'G', 'R'],
    ['Y', 'R', 'B'],
    ['Y', 'B', 'O'],
    ['Y', 'O', 'G']
  ];

  const signature = (a: CubeColor, b: CubeColor, c: CubeColor) => [a, b, c].sort().join('');
  const expectedSet = new Set(canonicalCorners.map(([a, b, c]) => signature(a, b, c)));
  const seenSet = new Set<string>();

  let twistSum = 0;
  for (const [f1, i1, f2, i2, f3, i3] of triples) {
    const c1 = faces[f1][i1];
    const c2 = faces[f2][i2];
    const c3 = faces[f3][i3];
    const sig = signature(c1, c2, c3);
    if (!expectedSet.has(sig)) {
      return 'Invalid corner piece colors detected. Please check your scanned stickers.';
    }
    if (seenSet.has(sig)) {
      return 'Duplicate corner piece detected. Please check your scanned stickers.';
    }
    seenSet.add(sig);

    // Check orientation relative to U/D (W or Y)
    if (c1 === 'W' || c1 === 'Y') {
      twistSum += 0;
    } else if (c2 === 'W' || c2 === 'Y') {
      twistSum += 1;
    } else {
      twistSum += 2;
    }
  }

  if (twistSum % 3 !== 0) {
    return 'Corner twist error: one corner appears twisted. Re-check the Top/Bottom colors.';
  }
  return null;
}

/**
 * Solves any valid canonical 2x2x2 cube optimally (<= 11 moves) using <U, R, F>
 * meet-in-the-middle search with DBL held fixed.
 */
export function solve2x2Canonical(canonicalFaces: CubeFaces): string[] {
  if (isSolved(canonicalFaces)) return [];

  const err = validate2x2Corners(canonicalFaces);
  if (err) {
    throw new Error(err);
  }

  const backTable = getBackTable();
  const startKey = encodeState(canonicalFaces);
  const direct = backTable.get(startKey);
  if (direct !== undefined) {
    return simplifyMoves(invertMoves(direct.split(' ').filter(Boolean)));
  }

  const visited = new Set<string>([startKey]);
  let frontier: { faces: CubeFaces; lastAxis: string; path: string[] }[] = [
    { faces: cloneCube(canonicalFaces), lastAxis: '', path: [] }
  ];

  // Up to depth 6 from start + depth 5 from solved = 11 (God's number for 2x2 <U,R,F>)
  for (let depth = 1; depth <= 6; depth++) {
    const nextFrontier: { faces: CubeFaces; lastAxis: string; path: string[] }[] = [];
    for (const node of frontier) {
      for (const mv of URF_MOVES) {
        const axis = mv[0];
        if (axis === node.lastAxis) continue;
        const nextFaces = cloneCube(node.faces);
        applyMoveInPlace(nextFaces, 2, mv);
        const key = encodeState(nextFaces);

        const backMatch = backTable.get(key);
        if (backMatch !== undefined) {
          const forwardMoves = [...node.path, mv];
          const backwardMoves = invertMoves(backMatch.split(' ').filter(Boolean));
          return simplifyMoves([...forwardMoves, ...backwardMoves]);
        }

        if (!visited.has(key)) {
          visited.add(key);
          if (depth < 6) {
            nextFrontier.push({
              faces: nextFaces,
              lastAxis: axis,
              path: [...node.path, mv]
            });
          }
        }
      }
    }
    frontier = nextFrontier;
  }

  throw new Error('Could not find a valid 2x2 solution. Please verify your cube stickers.');
}
