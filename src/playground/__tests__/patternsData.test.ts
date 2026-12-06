import { describe, expect, it } from 'vitest';
import { applyMoves, createSolvedCube, isSolved } from '../../cube/engine';
import { splitAlg } from '../../training/trainingData';
import { CUBE_PATTERNS } from '../patternsData';

describe('Rubik Playground Patterns', () => {
  it('parses every pattern cleanly and produces a non-solved pattern on its supported sizes', () => {
    expect(CUBE_PATTERNS.length).toBeGreaterThanOrEqual(10);
    for (const pat of CUBE_PATTERNS) {
      const moves = splitAlg(pat.alg);
      expect(moves.length).toBeGreaterThan(0);
      for (const size of pat.sizes) {
        const result = applyMoves(createSolvedCube(size), size, moves);
        expect(isSolved(result), `${pat.id} on ${size}x${size} remained solved`).toBe(false);
      }
    }
  });
});
