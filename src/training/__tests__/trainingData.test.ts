import { describe, expect, it } from 'vitest';
import { applyMoves, isSolved } from '../../cube/engine';
import {
  BEGINNER_STEPS,
  CFOP_STAGES,
  computeOllDiagram,
  computePllDiagram,
  createSetupStateForAlg,
  F2L_CASES,
  OLL_CASES,
  PLL_CASES,
  splitAlg
} from '../trainingData';

function isBottomTwoLayersSolved(faces: ReturnType<typeof createSetupStateForAlg>): boolean {
  const dColor = faces.D[4];
  if (!faces.D.every((c) => c === dColor)) return false;
  for (const f of ['F', 'R', 'B', 'L'] as const) {
    const center = faces[f][4];
    for (let i = 3; i < 9; i++) {
      if (faces[f][i] !== center) return false;
    }
  }
  return true;
}

describe('Rubik Training Data — Zero to Hero, CFOP, F2L, 57 OLL & 21 PLL', () => {
  it('contains all 57 unique OLL cases (1..57) and every OLL orients U cleanly while preserving F2L', () => {
    expect(OLL_CASES).toHaveLength(57);
    const nums = OLL_CASES.map((o) => o.num);
    expect(new Set(nums).size).toBe(57);

    for (const oll of OLL_CASES) {
      const setup = createSetupStateForAlg(oll.alg);
      const diagram = computeOllDiagram(oll.alg);
      expect(diagram.uMask).toHaveLength(9);

      const after = applyMoves(setup, 3, splitAlg(oll.alg));
      expect(isSolved(after), `${oll.id} (${oll.name}) did not solve from its inverse`).toBe(true);
      expect(
        isBottomTwoLayersSolved(setup),
        `${oll.id} (${oll.name}) disturbed F2L in its setup state`
      ).toBe(true);
    }
  });

  it('contains all 21 unique PLL cases and every PLL solves U-layer permutation cleanly', () => {
    expect(PLL_CASES).toHaveLength(21);
    const ids = PLL_CASES.map((p) => p.id);
    expect(new Set(ids).size).toBe(21);

    for (const pll of PLL_CASES) {
      const setup = createSetupStateForAlg(pll.alg);
      const diagram = computePllDiagram(pll.alg);
      expect(diagram.arrows.length, `${pll.id} should have permutation arrows`).toBeGreaterThan(0);

      // U face should stay all-yellow before executing PLL
      const uColor = setup.U[4];
      expect(setup.U.every((c) => c === uColor), `${pll.id} changed U orientation`).toBe(true);
      expect(isBottomTwoLayersSolved(setup), `${pll.id} disturbed F2L`).toBe(true);

      const after = applyMoves(setup, 3, splitAlg(pll.alg));
      expect(isSolved(after), `${pll.id} did not solve from its inverse`).toBe(true);
    }
  });

  it('parses and executes all Beginner, CFOP, and F2L algorithms cleanly', () => {
    for (const step of [...BEGINNER_STEPS, ...CFOP_STAGES, ...F2L_CASES]) {
      const setup = createSetupStateForAlg(step.alg);
      const after = applyMoves(setup, 3, splitAlg(step.alg));
      expect(isSolved(after), `${step.id} failed round-trip`).toBe(true);
    }
  });
});
