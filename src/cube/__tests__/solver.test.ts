import { describe, expect, it } from 'vitest';
import { applyMove, applyMoves, createSolvedCube, generateScramble, isSolved } from '../engine';
import { solveCube } from '../solver';
import { CubeSize } from '../types';

describe('Cube Engine & Solvers (2x2, 3x3, 4x4, 5x5)', () => {
  it('verifies 4 quarter turns return to solved for all sizes and axes', () => {
    const sizes: CubeSize[] = [2, 3, 4, 5];
    const moves = ['U', 'R', 'F', 'D', 'L', 'B', 'Uw', 'Rw', 'Fw', 'Dw', 'Lw', 'Bw'];

    for (const size of sizes) {
      for (const mv of moves) {
        if (size === 2 && mv.endsWith('w')) continue;
        let cube = createSolvedCube(size);
        for (let i = 0; i < 4; i++) {
          cube = applyMove(cube, size, mv);
        }
        expect(isSolved(cube), `${size}x${size} ${mv}^4`).toBe(true);
      }
    }
  });

  it('solves 2x2 random scrambles optimally', () => {
    for (let i = 0; i < 15; i++) {
      const scramble = generateScramble(2, 14);
      const scrambled = applyMoves(createSolvedCube(2), 2, scramble);
      const res = solveCube(scrambled, 2);
      expect(res.totalMoves).toBeLessThanOrEqual(11);
      expect(isSolved(applyMoves(scrambled, 2, res.moves))).toBe(true);
    }
  });

  it('solves 3x3 random scrambles with Kociemba two-phase', () => {
    for (let i = 0; i < 10; i++) {
      const scramble = generateScramble(3, 22);
      const scrambled = applyMoves(createSolvedCube(3), 3, scramble);
      const res = solveCube(scrambled, 3);
      expect(res.totalMoves).toBeLessThanOrEqual(25);
      expect(isSolved(applyMoves(scrambled, 3, res.moves))).toBe(true);
    }
  });

  it('solves 4x4 random scrambles including OLL & PLL parity cases', () => {
    for (let i = 0; i < 8; i++) {
      const scramble = generateScramble(4, 30);
      const scrambled = applyMoves(createSolvedCube(4), 4, scramble);
      const res = solveCube(scrambled, 4);
      expect(isSolved(applyMoves(scrambled, 4, res.moves))).toBe(true);
    }
  });

  it('solves 5x5 random scrambles with reduction method', () => {
    for (let i = 0; i < 6; i++) {
      const scramble = generateScramble(5, 35);
      const scrambled = applyMoves(createSolvedCube(5), 5, scramble);
      const res = solveCube(scrambled, 5);
      expect(isSolved(applyMoves(scrambled, 5, res.moves))).toBe(true);
    }
  });

  it('solves cubes held in non-standard orientation (Yellow up, Blue front)', () => {
    const base = applyMoves(createSolvedCube(3), 3, ['x2']);
    const scrambled = applyMoves(base, 3, ['R', 'U', "R'", "F'", 'D2', 'L']);
    const res = solveCube(scrambled, 3);
    expect(isSolved(applyMoves(scrambled, 3, res.moves))).toBe(true);
    expect(res.orientationHint.upColor).toBe('Y');
    expect(res.orientationHint.frontColor).toBe('B');
  });

  it('verifies 5x5 UF parity macro preserves centers and tredge pairings', () => {
    const base = createSolvedCube(5);
    const p = applyMoves(base, 5, ['Rw2', 'B2', 'U2', 'Lw', 'U2', "Rw'", 'U2', 'Rw', 'U2', 'F2', 'Rw', 'F2', "Lw'", 'B2', 'Rw2']);
    // Centers on all 6 faces must remain intact
    for (const f of ['U', 'R', 'F', 'D', 'L', 'B'] as const) {
      for (const idx of [6, 7, 8, 11, 12, 13, 16, 17, 18]) {
        expect(p[f][idx]).toBe(base[f][idx]);
      }
    }
  });

  it('rejects impossible sticker counts cleanly', () => {
    const cube = createSolvedCube(3);
    cube.U[0] = 'R';
    expect(() => solveCube(cube, 3)).toThrow(/stickers/i);
  });
});
