import { CubeFaces, CubeSize, SolveResult } from '../cube/types';
import { TimerSolve } from '../timer/stats';

export type SolveSourceFlag = 'scan' | 'timer';

export interface ScanSolveEntry {
  id: string;
  source: 'scan';
  size: CubeSize;
  initialFaces: CubeFaces;
  solution: SolveResult;
  createdAt: number;
}

export interface TimerHistoryEntry {
  id: string;
  source: 'timer';
  solve: TimerSolve;
  size: CubeSize;
  createdAt: number;
}

export type RecentSolveItem = ScanSolveEntry | TimerHistoryEntry;

const SCAN_HISTORY_KEY = 'play-rubik-scan-history-v1';

export function loadScanHistory(): ScanSolveEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(SCAN_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is ScanSolveEntry =>
        Boolean(item) &&
        typeof item.id === 'string' &&
        item.source === 'scan' &&
        (item.size === 2 || item.size === 3 || item.size === 4 || item.size === 5) &&
        Boolean(item.initialFaces) &&
        Boolean(item.solution) &&
        typeof item.createdAt === 'number'
    );
  } catch {
    return [];
  }
}

export function saveScanHistory(entries: ScanSolveEntry[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SCAN_HISTORY_KEY, JSON.stringify(entries.slice(0, 60)));
  } catch {
    // Ignore storage quota/access errors
  }
}

export function mergeRecentSolves(
  scanEntries: ScanSolveEntry[],
  timerSolves: TimerSolve[]
): RecentSolveItem[] {
  const timerItems: TimerHistoryEntry[] = timerSolves.map((solve) => ({
    id: solve.id,
    source: 'timer',
    solve,
    size: solve.size,
    createdAt: solve.createdAt
  }));

  return [...scanEntries, ...timerItems].sort((a, b) => b.createdAt - a.createdAt);
}
