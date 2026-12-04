import { CubeSize } from '../cube/types';

export type SolvePenalty = 'none' | '+2' | 'DNF';

export interface TimerSolve {
  id: string;
  size: CubeSize;
  timeMs: number;
  penalty: SolvePenalty;
  scramble: string[];
  createdAt: number;
}

export type AverageResult =
  | { status: 'insufficient'; count: number; needed: number }
  | { status: 'dnf' }
  | { status: 'ok'; avgMs: number };

export function getEffectiveTimeMs(solve: TimerSolve): number {
  if (solve.penalty === 'DNF') return Infinity;
  return solve.penalty === '+2' ? solve.timeMs + 2000 : solve.timeMs;
}

export function formatTimeMs(ms: number): string {
  if (!Number.isFinite(ms)) return 'DNF';
  const totalCs = Math.max(0, Math.round(ms / 10));
  const cs = totalCs % 100;
  const totalSec = Math.floor(totalCs / 100);
  const sec = totalSec % 60;
  const min = Math.floor(totalSec / 60);

  const csStr = String(cs).padStart(2, '0');
  if (min > 0) {
    return `${min}:${String(sec).padStart(2, '0')}.${csStr}`;
  }
  return `${sec}.${csStr}`;
}

export function formatSolveDisplay(solve: TimerSolve): string {
  if (solve.penalty === 'DNF') return 'DNF';
  const base = formatTimeMs(getEffectiveTimeMs(solve));
  return solve.penalty === '+2' ? `${base}+` : base;
}

/**
 * Computes WCA-style trimmed average (Ao5 or Ao12) over the most recent
 * `windowSize` solves in a newest-first array, dropping 1 best and 1 worst.
 */
export function computeTrimmedAverage(
  solvesNewestFirst: TimerSolve[],
  windowSize: 5 | 12
): AverageResult {
  if (solvesNewestFirst.length < windowSize) {
    return {
      status: 'insufficient',
      count: solvesNewestFirst.length,
      needed: windowSize
    };
  }

  const window = solvesNewestFirst.slice(0, windowSize);
  const values = window.map(getEffectiveTimeMs).sort((a, b) => a - b);

  // Drop single best (index 0) and single worst (index windowSize - 1)
  let sum = 0;
  for (let i = 1; i < windowSize - 1; i++) {
    if (!Number.isFinite(values[i])) {
      return { status: 'dnf' };
    }
    sum += values[i];
  }

  return {
    status: 'ok',
    avgMs: Math.round(sum / (windowSize - 2))
  };
}

export function findBestSolveId(solves: TimerSolve[]): string | null {
  let bestId: string | null = null;
  let bestVal = Infinity;
  for (const s of solves) {
    const val = getEffectiveTimeMs(s);
    if (val < bestVal) {
      bestVal = val;
      bestId = s.id;
    }
  }
  return bestId;
}

const STORAGE_KEY = 'play-rubik-timer-solves-v1';
const LEGACY_STORAGE_KEY = 'rubik-solver-timer-solves-v1';

export function loadSavedSolves(): TimerSolve[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw =
      window.localStorage.getItem(STORAGE_KEY) ??
      window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is TimerSolve =>
        Boolean(item) &&
        typeof item.id === 'string' &&
        (item.size === 2 || item.size === 3 || item.size === 4 || item.size === 5) &&
        typeof item.timeMs === 'number' &&
        (item.penalty === 'none' || item.penalty === '+2' || item.penalty === 'DNF') &&
        Array.isArray(item.scramble) &&
        typeof item.createdAt === 'number'
    );
  } catch {
    return [];
  }
}

export function saveSolves(solves: TimerSolve[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(solves.slice(0, 200)));
  } catch {
    // Ignore storage quota/access errors
  }
}
