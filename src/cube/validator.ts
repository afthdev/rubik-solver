import { COLOR_META, CubeColor, CubeFaces, CubeSize, FACE_ORDER, FaceId, ValidationIssue } from './types';

const ALL_COLORS: CubeColor[] = ['W', 'R', 'G', 'Y', 'O', 'B'];

/**
 * Validates that sticker counts per color equal size * size, and for odd cubes
 * validates that all 6 center stickers are distinct.
 */
export function validateCubeCounts(faces: CubeFaces, size: CubeSize): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const expected = size * size;
  const counts: Record<CubeColor, number> = { W: 0, R: 0, G: 0, Y: 0, O: 0, B: 0 };

  for (const f of FACE_ORDER) {
    const arr = faces[f];
    if (!arr || arr.length !== expected) {
      issues.push({
        code: 'MISSING_FACE',
        message: `Face ${f} does not have ${expected} stickers.`,
        meta: { face: f, expected }
      });
      continue;
    }
    for (const c of arr) {
      if (!(c in counts)) {
        issues.push({ code: 'INVALID_COLOR', message: `Invalid color "${String(c)}" on face ${f}.` });
      } else {
        counts[c]++;
      }
    }
  }

  for (const c of ALL_COLORS) {
    if (counts[c] !== expected) {
      issues.push({
        code: 'COLOR_COUNT_MISMATCH',
        message: `${COLOR_META[c].name} has ${counts[c]} stickers (expected ${expected}).`,
        meta: { color: c, actual: counts[c], expected }
      });
    }
  }

  if (size % 2 === 1) {
    const mid = Math.floor(expected / 2);
    const seen = new Set<CubeColor>();
    for (const f of FACE_ORDER) {
      const center = faces[f][mid];
      if (seen.has(center)) {
        issues.push({
          code: 'DUPLICATE_CENTER',
          message: `Center color ${COLOR_META[center].name} appears on multiple faces.`,
          meta: { color: center }
        });
      }
      seen.add(center);
    }
  }

  return issues;
}

/**
 * Corner sticker coordinates (row-major index) for any N x N cube:
 * [face, index] triples in clockwise order looking from outside the cube.
 */
export function getCornerTriples(n: number): [FaceId, number, FaceId, number, FaceId, number][] {
  const tl = 0;
  const tr = n - 1;
  const bl = n * (n - 1);
  const br = n * n - 1;
  return [
    ['U', br, 'R', tl, 'F', tr], // UFR
    ['U', tr, 'B', tl, 'R', tr], // URB
    ['U', tl, 'L', tl, 'B', tr], // UBL
    ['U', bl, 'F', tl, 'L', tr], // ULF
    ['D', tr, 'F', br, 'R', bl], // DFR
    ['D', br, 'R', br, 'B', bl], // DRB
    ['D', bl, 'B', br, 'L', bl], // DBL
    ['D', tl, 'L', br, 'F', bl]  // DLF
  ];
}

/**
 * Infers opposite color pairs from the 8 corners of any N x N cube.
 * Two colors sharing a corner cannot be opposite.
 */
export function inferOppositeColors(
  faces: CubeFaces,
  n: number
): Record<CubeColor, CubeColor> | null {
  const adj: Record<CubeColor, Set<CubeColor>> = {
    W: new Set(),
    R: new Set(),
    G: new Set(),
    Y: new Set(),
    O: new Set(),
    B: new Set()
  };

  for (const [f1, i1, f2, i2, f3, i3] of getCornerTriples(n)) {
    const c1 = faces[f1][i1];
    const c2 = faces[f2][i2];
    const c3 = faces[f3][i3];
    if (c1 === c2 || c2 === c3 || c1 === c3) return null;
    adj[c1].add(c2).add(c3);
    adj[c2].add(c1).add(c3);
    adj[c3].add(c1).add(c2);
  }

  const opp = {} as Record<CubeColor, CubeColor>;
  for (const c of ALL_COLORS) {
    const candidates = ALL_COLORS.filter((other) => other !== c && !adj[c].has(other));
    if (candidates.length !== 1) {
      // Fallback to standard color opposites if corners are degenerate
      return { W: 'Y', Y: 'W', R: 'O', O: 'R', G: 'B', B: 'G' };
    }
    opp[c] = candidates[0];
  }

  for (const c of ALL_COLORS) {
    if (opp[opp[c]] !== c) {
      return { W: 'Y', Y: 'W', R: 'O', O: 'R', G: 'B', B: 'G' };
    }
  }
  return opp;
}

/**
 * Computes the target color for each face (U, R, F, D, L, B) so that solving
 * into those colors matches the physical cube's exact orientation & chirality.
 */
export function resolveTargetFaceColors(
  faces: CubeFaces,
  size: CubeSize
): {
  targetColorOfFace: Record<FaceId, CubeColor>;
  colorToTargetFace: Record<CubeColor, FaceId>;
} | null {
  if (size % 2 === 1) {
    const mid = Math.floor((size * size) / 2);
    const targetColorOfFace = {} as Record<FaceId, CubeColor>;
    const colorToTargetFace = {} as Record<CubeColor, FaceId>;
    for (const f of FACE_ORDER) {
      const c = faces[f][mid];
      if (c in colorToTargetFace) return null;
      targetColorOfFace[f] = c;
      colorToTargetFace[c] = f;
    }
    return { targetColorOfFace, colorToTargetFace };
  }

  const opp = inferOppositeColors(faces, size);
  if (!opp) return null;

  if (size === 2) {
    // Fix DBL corner (index 6 in getCornerTriples) so D, B, L target colors match DBL
    const dbl = getCornerTriples(2)[6]; // ['D', bl, 'B', br, 'L', bl]
    const cD = faces[dbl[0]][dbl[1]];
    const cB = faces[dbl[2]][dbl[3]];
    const cL = faces[dbl[4]][dbl[5]];
    const targetColorOfFace: Record<FaceId, CubeColor> = {
      D: cD,
      B: cB,
      L: cL,
      U: opp[cD],
      F: opp[cB],
      R: opp[cL]
    };
    const colorToTargetFace = {} as Record<CubeColor, FaceId>;
    for (const f of FACE_ORDER) {
      colorToTargetFace[targetColorOfFace[f]] = f;
    }
    if (Object.keys(colorToTargetFace).length !== 6) return null;
    return { targetColorOfFace, colorToTargetFace };
  }

  // Size 4: derive chirality from the first corner, then pick among the 24 valid
  // rotations the one that maximizes matching 4x4 center stickers.
  const firstCorner = getCornerTriples(4)[0];
  const u0 = faces[firstCorner[0]][firstCorner[1]];
  const r0 = faces[firstCorner[2]][firstCorner[3]];
  const f0 = faces[firstCorner[4]][firstCorner[5]];
  const base: Record<FaceId, CubeColor> = {
    U: u0,
    R: r0,
    F: f0,
    D: opp[u0],
    L: opp[r0],
    B: opp[f0]
  };
  if (new Set(Object.values(base)).size !== 6) return null;

  const rotations = generateChiralColorOrientations(base);
  const centerIdx = [5, 6, 9, 10];
  let best = rotations[0];
  let bestScore = -1;

  for (const cand of rotations) {
    let score = 0;
    for (const f of FACE_ORDER) {
      for (const idx of centerIdx) {
        if (faces[f][idx] === cand[f]) score++;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      best = cand;
    }
  }

  const colorToTargetFace = {} as Record<CubeColor, FaceId>;
  for (const f of FACE_ORDER) {
    colorToTargetFace[best[f]] = f;
  }
  return { targetColorOfFace: best, colorToTargetFace };
}

function generateChiralColorOrientations(
  base: Record<FaceId, CubeColor>
): Record<FaceId, CubeColor>[] {
  const rotY = (m: Record<FaceId, CubeColor>): Record<FaceId, CubeColor> => ({
    U: m.U,
    D: m.D,
    F: m.R,
    R: m.B,
    B: m.L,
    L: m.F
  });
  const rotX = (m: Record<FaceId, CubeColor>): Record<FaceId, CubeColor> => ({
    U: m.F,
    F: m.D,
    D: m.B,
    B: m.U,
    R: m.R,
    L: m.L
  });
  const rotZ = (m: Record<FaceId, CubeColor>): Record<FaceId, CubeColor> => ({
    U: m.L,
    L: m.D,
    D: m.R,
    R: m.U,
    F: m.F,
    B: m.B
  });

  const tops: Record<FaceId, CubeColor>[] = [
    base,
    rotX(base),
    rotX(rotX(base)),
    rotX(rotX(rotX(base))),
    rotZ(base),
    rotZ(rotZ(rotZ(base)))
  ];

  const all: Record<FaceId, CubeColor>[] = [];
  for (const t of tops) {
    let cur = t;
    for (let i = 0; i < 4; i++) {
      all.push(cur);
      cur = rotY(cur);
    }
  }
  return all;
}

/**
 * Remaps all stickers from CubeColor to canonical FaceId colors ('U','R','F','D','L','B')
 * represented as standard W/R/G/Y/O/B colors so internal solvers always work in canonical space.
 */
export function normalizeCubeToCanonical(
  faces: CubeFaces,
  size: CubeSize
): {
  canonicalFaces: CubeFaces;
  targetColorOfFace: Record<FaceId, CubeColor>;
  colorToTargetFace: Record<CubeColor, FaceId>;
} | null {
  const resolved = resolveTargetFaceColors(faces, size);
  if (!resolved) return null;

  const faceToCanonicalColor: Record<FaceId, CubeColor> = {
    U: 'W',
    R: 'R',
    F: 'G',
    D: 'Y',
    L: 'O',
    B: 'B'
  };

  const canonicalFaces = {} as CubeFaces;
  for (const f of FACE_ORDER) {
    canonicalFaces[f] = faces[f].map((c) => {
      const targetFace = resolved.colorToTargetFace[c];
      return faceToCanonicalColor[targetFace];
    });
  }

  return {
    canonicalFaces,
    targetColorOfFace: resolved.targetColorOfFace,
    colorToTargetFace: resolved.colorToTargetFace
  };
}
