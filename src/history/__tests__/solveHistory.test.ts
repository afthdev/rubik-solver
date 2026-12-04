import { describe, expect, it } from 'vitest';
import { createSolvedCube } from '../../cube/engine';
import { solveCube } from '../../cube/solver';
import { TimerSolve } from '../../timer/stats';
import { mergeRecentSolves, ScanSolveEntry } from '../solveHistory';

describe('Unified Solve History (Scan & Timer flags)', () => {
  it('merges scan and timer solves sorted newest-first with distinct source flags', () => {
    const solved = createSolvedCube(3);
    const solution = solveCube(solved, 3);

    const scanEntry: ScanSolveEntry = {
      id: 'scan-1',
      source: 'scan',
      size: 3,
      initialFaces: solved,
      solution,
      createdAt: 2000
    };

    const timerOlder: TimerSolve = {
      id: 'timer-1',
      size: 3,
      timeMs: 12450,
      penalty: 'none',
      scramble: ['R', 'U'],
      createdAt: 1000
    };

    const timerNewer: TimerSolve = {
      id: 'timer-2',
      size: 2,
      timeMs: 4210,
      penalty: '+2',
      scramble: ['F', 'R'],
      createdAt: 3000
    };

    const merged = mergeRecentSolves([scanEntry], [timerOlder, timerNewer]);
    expect(merged).toHaveLength(3);
    expect(merged.map((m) => [m.id, m.source])).toEqual([
      ['timer-2', 'timer'],
      ['scan-1', 'scan'],
      ['timer-1', 'timer']
    ]);
  });
});
