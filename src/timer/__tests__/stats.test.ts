import { describe, expect, it } from 'vitest';
import {
  computeTrimmedAverage,
  findBestSolveId,
  formatSolveDisplay,
  formatTimeMs,
  TimerSolve
} from '../stats';

function makeSolve(id: string, timeMs: number, penalty: TimerSolve['penalty'] = 'none'): TimerSolve {
  return {
    id,
    size: 3,
    timeMs,
    penalty,
    scramble: ['R', 'U', "F'"],
    createdAt: Number(id) || 1
  };
}

describe('Rubik Timer Stats (Ao5 / Ao12 / Formatting)', () => {
  it('formats centiseconds and minutes accurately', () => {
    expect(formatTimeMs(0)).toBe('0.00');
    expect(formatTimeMs(12340)).toBe('12.34');
    expect(formatTimeMs(65430)).toBe('1:05.43');
    expect(formatTimeMs(Infinity)).toBe('DNF');
    expect(formatSolveDisplay(makeSolve('1', 10000, '+2'))).toBe('12.00+');
    expect(formatSolveDisplay(makeSolve('2', 10000, 'DNF'))).toBe('DNF');
  });

  it('computes WCA Ao5 by dropping fastest and slowest of 5 most recent solves', () => {
    const solves = [
      makeSolve('1', 10000), // best -> dropped
      makeSolve('2', 12000),
      makeSolve('3', 13000),
      makeSolve('4', 14000),
      makeSolve('5', 25000), // worst -> dropped
      makeSolve('6', 99000)  // outside 5-solve window
    ];
    expect(computeTrimmedAverage(solves, 5)).toEqual({
      status: 'ok',
      avgMs: 13000
    });
  });

  it('handles 1 DNF in Ao5 as worst dropped, and 2 DNFs as DNF', () => {
    const oneDnf = [
      makeSolve('1', 11000),
      makeSolve('2', 12000),
      makeSolve('3', 13000),
      makeSolve('4', 14000),
      makeSolve('5', 10000, 'DNF')
    ];
    expect(computeTrimmedAverage(oneDnf, 5)).toEqual({
      status: 'ok',
      avgMs: 13000
    });

    const twoDnfs = [
      makeSolve('1', 11000),
      makeSolve('2', 12000),
      makeSolve('3', 13000),
      makeSolve('4', 10000, 'DNF'),
      makeSolve('5', 10000, 'DNF')
    ];
    expect(computeTrimmedAverage(twoDnfs, 5)).toEqual({ status: 'dnf' });
  });

  it('computes Ao12 and identifies best solve', () => {
    const solves = Array.from({ length: 12 }, (_, idx) =>
      makeSolve(String(idx + 1), (idx + 1) * 1000)
    );
    // Values 1000..12000 -> drop 1000 and 12000 -> avg of 2000..11000 = 6500
    expect(computeTrimmedAverage(solves, 12)).toEqual({
      status: 'ok',
      avgMs: 6500
    });
    expect(computeTrimmedAverage(solves.slice(0, 4), 5)).toEqual({
      status: 'insufficient',
      count: 4,
      needed: 5
    });
    expect(findBestSolveId(solves)).toBe('1');
  });
});
