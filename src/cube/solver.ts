import { applyMoves, isSolved, simplifyMoves } from './engine';
import { solve2x2Canonical } from './solver2x2';
import { solve3x3Canonical } from './solver3x3';
import { solve4x4Canonical } from './solver4x4';
import { solve5x5Canonical } from './solver5x5';
import { CubeFaces, CubeSize, SolvePhaseSummary, SolveResult, SolveStep } from './types';
import { normalizeCubeToCanonical, validateCubeCounts } from './validator';

const MOVE_HUMAN_DESC: Record<string, string> = {
  U: 'Turn Top layer clockwise 90°',
  "U'": 'Turn Top layer counter-clockwise 90°',
  U2: 'Turn Top layer 180°',
  D: 'Turn Bottom layer clockwise 90°',
  "D'": 'Turn Bottom layer counter-clockwise 90°',
  D2: 'Turn Bottom layer 180°',
  R: 'Turn Right layer clockwise 90°',
  "R'": 'Turn Right layer counter-clockwise 90°',
  R2: 'Turn Right layer 180°',
  L: 'Turn Left layer clockwise 90°',
  "L'": 'Turn Left layer counter-clockwise 90°',
  L2: 'Turn Left layer 180°',
  F: 'Turn Front layer clockwise 90°',
  "F'": 'Turn Front layer counter-clockwise 90°',
  F2: 'Turn Front layer 180°',
  B: 'Turn Back layer clockwise 90°',
  "B'": 'Turn Back layer counter-clockwise 90°',
  B2: 'Turn Back layer 180°',
  Uw: 'Turn Top 2 layers clockwise 90°',
  "Uw'": 'Turn Top 2 layers counter-clockwise 90°',
  Uw2: 'Turn Top 2 layers 180°',
  Dw: 'Turn Bottom 2 layers clockwise 90°',
  "Dw'": 'Turn Bottom 2 layers counter-clockwise 90°',
  Dw2: 'Turn Bottom 2 layers 180°',
  Rw: 'Turn Right 2 layers clockwise 90°',
  "Rw'": 'Turn Right 2 layers counter-clockwise 90°',
  Rw2: 'Turn Right 2 layers 180°',
  Lw: 'Turn Left 2 layers clockwise 90°',
  "Lw'": 'Turn Left 2 layers counter-clockwise 90°',
  Lw2: 'Turn Left 2 layers 180°',
  Fw: 'Turn Front 2 layers clockwise 90°',
  "Fw'": 'Turn Front 2 layers counter-clockwise 90°',
  Fw2: 'Turn Front 2 layers 180°',
  Bw: 'Turn Back 2 layers clockwise 90°',
  "Bw'": 'Turn Back 2 layers counter-clockwise 90°',
  Bw2: 'Turn Back 2 layers 180°'
};

export function describeMove(move: string): string {
  return MOVE_HUMAN_DESC[move] ?? `Execute move ${move}`;
}

export function solveCube(faces: CubeFaces, size: CubeSize): SolveResult {
  const countIssues = validateCubeCounts(faces, size);
  if (countIssues.length > 0) {
    throw new Error(countIssues[0].message);
  }

  const normalized = normalizeCubeToCanonical(faces, size);
  if (!normalized) {
    throw new Error(
      'Unable to determine valid face orientation. Please verify center/corner colors.'
    );
  }

  const { canonicalFaces, targetColorOfFace } = normalized;
  const orientationHint = {
    frontColor: targetColorOfFace.F,
    upColor: targetColorOfFace.U
  };

  if (isSolved(faces)) {
    return {
      size,
      moves: [],
      steps: [],
      phases: [],
      totalMoves: 0,
      orientationHint
    };
  }

  let rawPhases: { name: string; moves: string[] }[] = [];

  if (size === 2) {
    const moves = solve2x2Canonical(canonicalFaces);
    if (moves.length > 0) rawPhases = [{ name: 'Optimal Solve', moves }];
  } else if (size === 3) {
    const moves = solve3x3Canonical(canonicalFaces);
    if (moves.length > 0) rawPhases = [{ name: 'Two-Phase Solve', moves }];
  } else if (size === 4) {
    rawPhases = solve4x4Canonical(canonicalFaces).phases;
  } else {
    rawPhases = solve5x5Canonical(canonicalFaces).phases;
  }

  const steps: SolveStep[] = [];
  const phases: SolvePhaseSummary[] = [];
  const allMoves: string[] = [];

  for (const ph of rawPhases) {
    const cleaned = simplifyMoves(ph.moves);
    if (cleaned.length === 0) continue;
    phases.push({
      name: ph.name,
      startIndex: allMoves.length,
      count: cleaned.length
    });
    for (const mv of cleaned) {
      allMoves.push(mv);
      steps.push({
        move: mv,
        phase: ph.name,
        description: describeMove(mv)
      });
    }
  }

  // Final runtime safety verification: ensure generated algorithm solves the input cube
  const verified = applyMoves(faces, size, allMoves);
  if (!isSolved(verified)) {
    throw new Error(
      'Internal solver verification failed for this sticker configuration. Please re-check your scanned colors.'
    );
  }

  return {
    size,
    moves: allMoves,
    steps,
    phases,
    totalMoves: allMoves.length,
    orientationHint
  };
}
