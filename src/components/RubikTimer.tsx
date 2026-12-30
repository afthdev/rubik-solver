import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  ListOrdered,
  Pause,
  Play,
  RefreshCw,
  Trash2,
  Trophy,
  X
} from 'lucide-react';
import { applyMoves, createSolvedCube, generateScramble, invertMove } from '../cube/engine';
import { CubeFaces, CubeSize } from '../cube/types';
import { useI18n } from '../i18n/translations';
import {
  AverageResult,
  computeTrimmedAverage,
  findBestSolveId,
  formatSolveDisplay,
  formatTimeMs,
  loadSavedSolves,
  saveSolves,
  SolvePenalty,
  TimerSolve
} from '../timer/stats';
import { Cube3DPreview, CubeTurnTransition } from './Cube3DPreview';

interface RubikTimerProps {
  initialSize: CubeSize;
  initialScramble?: string[] | null;
  onSizeChange?: (size: CubeSize) => void;
  solves?: TimerSolve[];
  onSolvesChange?: React.Dispatch<React.SetStateAction<TimerSolve[]>>;
}

type TimerPhase = 'idle' | 'holding' | 'ready' | 'running';

const SIZES: CubeSize[] = [2, 3, 4, 5];

export const RubikTimer: React.FC<RubikTimerProps> = ({
  initialSize,
  initialScramble,
  onSizeChange,
  solves: controlledSolves,
  onSolvesChange
}) => {
  const { t } = useI18n();

  const [size, setSize] = useState<CubeSize>(initialSize);
  const [scramble, setScramble] = useState<string[]>(() =>
    initialScramble && initialScramble.length > 0 ? initialScramble : generateScramble(initialSize)
  );
  const [guideMode, setGuideMode] = useState<'pattern' | 'steps'>('pattern');
  const [scrambleStep, setScrambleStep] = useState<number>(() => scramble.length);
  const [isAutoScrambling, setIsAutoScrambling] = useState(false);
  const [turnAnim, setTurnAnim] = useState<CubeTurnTransition | null>(null);

  const [timerPhase, setTimerPhase] = useState<TimerPhase>('idle');
  const [elapsedMs, setElapsedMs] = useState(0);
  const [justFinishedPop, setJustFinishedPop] = useState(0);
  const [confirmClear, setConfirmClear] = useState(false);

  const [internalSolves, setInternalSolves] = useState<TimerSolve[]>(loadSavedSolves);
  const allSolves = controlledSolves ?? internalSolves;
  const setAllSolves = onSolvesChange ?? setInternalSolves;

  const startTimeRef = useRef<number>(0);
  const rafRef = useRef<number>(0);
  const holdTimerRef = useRef<number>(0);
  const timerPhaseRef = useRef<TimerPhase>('idle');
  const ignorePointerUpRef = useRef(false);
  const ignoreSpaceUpRef = useRef(false);
  const animCounterRef = useRef(1);
  const scrambleRef = useRef(scramble);
  const sizeRef = useRef(size);

  scrambleRef.current = scramble;
  sizeRef.current = size;

  const setPhaseSync = useCallback((next: TimerPhase) => {
    timerPhaseRef.current = next;
    setTimerPhase(next);
  }, []);

  // Precompute all intermediate cube states along the scramble algorithm
  const scrambleStates = useMemo(() => {
    const solved = createSolvedCube(size);
    const list: CubeFaces[] = [solved];
    let cur = solved;
    for (const mv of scramble) {
      cur = applyMoves(cur, size, [mv]);
      list.push(cur);
    }
    return list;
  }, [scramble, size]);

  const displayedStep = guideMode === 'pattern' ? scramble.length : scrambleStep;
  const displayFaces =
    scrambleStates[Math.min(displayedStep, scrambleStates.length - 1)];
  const activeScrambleMove =
    guideMode === 'steps' && scrambleStep < scramble.length
      ? scramble[scrambleStep]
      : null;

  // Persist solves only when uncontrolled (parent persists when controlled)
  useEffect(() => {
    if (!controlledSolves) {
      saveSolves(internalSolves);
    }
  }, [controlledSolves, internalSolves]);

  // Auto-playback for "How to Scramble" step-by-step guide
  useEffect(() => {
    if (!isAutoScrambling || guideMode !== 'steps') return;
    if (scrambleStep >= scramble.length) {
      setIsAutoScrambling(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setTurnAnim({
        fromFaces: scrambleStates[scrambleStep],
        move: scramble[scrambleStep],
        id: animCounterRef.current++
      });
      setScrambleStep(scrambleStep + 1);
    }, 950);
    return () => window.clearTimeout(timer);
  }, [isAutoScrambling, guideMode, scrambleStep, scramble, scrambleStates]);

  const handleNewScramble = useCallback(
    (nextSize: CubeSize = sizeRef.current) => {
      const next = generateScramble(nextSize);
      setIsAutoScrambling(false);
      setTurnAnim(null);
      setScramble(next);
      setScrambleStep(guideMode === 'pattern' ? next.length : 0);
    },
    [guideMode]
  );

  const handleSelectSize = (nextSize: CubeSize) => {
    if (timerPhaseRef.current === 'running') return;
    setConfirmClear(false);
    setSize(nextSize);
    onSizeChange?.(nextSize);
    const next = generateScramble(nextSize);
    setIsAutoScrambling(false);
    setTurnAnim(null);
    setScramble(next);
    setScrambleStep(guideMode === 'pattern' ? next.length : 0);
    setElapsedMs(0);
  };

  const toggleGuideMode = (mode: 'pattern' | 'steps') => {
    setIsAutoScrambling(false);
    setTurnAnim(null);
    setGuideMode(mode);
    setScrambleStep(mode === 'pattern' ? scramble.length : 0);
  };

  const stepScrambleForward = () => {
    if (scrambleStep >= scramble.length) return;
    setIsAutoScrambling(false);
    setTurnAnim({
      fromFaces: scrambleStates[scrambleStep],
      move: scramble[scrambleStep],
      id: animCounterRef.current++
    });
    setScrambleStep(scrambleStep + 1);
  };

  const stepScrambleBack = () => {
    if (scrambleStep <= 0) return;
    setIsAutoScrambling(false);
    setTurnAnim({
      fromFaces: scrambleStates[scrambleStep],
      move: invertMove(scramble[scrambleStep - 1]),
      id: animCounterRef.current++
    });
    setScrambleStep(scrambleStep - 1);
  };

  // Timer loop
  const startTimer = useCallback(() => {
    setIsAutoScrambling(false);
    startTimeRef.current = performance.now();
    setPhaseSync('running');

    const tick = () => {
      if (timerPhaseRef.current !== 'running') return;
      setElapsedMs(Math.max(0, performance.now() - startTimeRef.current));
      rafRef.current = window.requestAnimationFrame(tick);
    };
    rafRef.current = window.requestAnimationFrame(tick);
  }, [setPhaseSync]);

  const stopTimer = useCallback(() => {
    window.cancelAnimationFrame(rafRef.current);
    const finalMs = Math.max(10, Math.round(performance.now() - startTimeRef.current));
    setElapsedMs(finalMs);
    setPhaseSync('idle');
    setJustFinishedPop((c) => c + 1);

    const solve: TimerSolve = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      size: sizeRef.current,
      timeMs: finalMs,
      penalty: 'none',
      scramble: [...scrambleRef.current],
      createdAt: Date.now()
    };
    setAllSolves((prev) => [solve, ...prev]);

    // Generate next scramble automatically
    const next = generateScramble(sizeRef.current);
    setTurnAnim(null);
    setScramble(next);
    setGuideMode('pattern');
    setScrambleStep(next.length);
  }, [setAllSolves, setPhaseSync]);

  // Cleanup RAF / hold timer on unmount
  useEffect(() => {
    return () => {
      window.cancelAnimationFrame(rafRef.current);
      window.clearTimeout(holdTimerRef.current);
    };
  }, []);

  // Spacebar support on desktop / external keyboards
  useEffect(() => {
    const isInteractiveControlFocused = (el: EventTarget | null): boolean => {
      const node =
        el instanceof HTMLElement
          ? el
          : document.activeElement instanceof HTMLElement
            ? document.activeElement
            : null;
      if (!node) return false;
      if (node.classList.contains('timer-pad')) return false;
      const tag = node.tagName;
      return (
        tag === 'BUTTON' ||
        tag === 'INPUT' ||
        tag === 'SELECT' ||
        tag === 'TEXTAREA' ||
        tag === 'A'
      );
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (isInteractiveControlFocused(e.target) || isInteractiveControlFocused(document.activeElement)) {
        return;
      }

      if (timerPhaseRef.current === 'running') {
        e.preventDefault();
        if (e.code === 'Space') ignoreSpaceUpRef.current = true;
        stopTimer();
        return;
      }

      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        if (timerPhaseRef.current === 'idle') {
          setPhaseSync('holding');
          window.clearTimeout(holdTimerRef.current);
          holdTimerRef.current = window.setTimeout(() => {
            if (timerPhaseRef.current === 'holding') {
              setPhaseSync('ready');
            }
          }, 260);
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code !== 'Space') return;
      if (
        timerPhaseRef.current === 'idle' &&
        (isInteractiveControlFocused(e.target) || isInteractiveControlFocused(document.activeElement))
      ) {
        return;
      }
      e.preventDefault();
      if (ignoreSpaceUpRef.current) {
        ignoreSpaceUpRef.current = false;
        return;
      }
      window.clearTimeout(holdTimerRef.current);
      if (timerPhaseRef.current === 'holding' || timerPhaseRef.current === 'ready') {
        startTimer();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [setPhaseSync, startTimer, stopTimer]);

  const handlePadPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    if (timerPhaseRef.current === 'running') {
      ignorePointerUpRef.current = true;
      stopTimer();
      return;
    }
    if (timerPhaseRef.current === 'idle') {
      ignorePointerUpRef.current = false;
      setPhaseSync('holding');
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = window.setTimeout(() => {
        if (timerPhaseRef.current === 'holding') {
          setPhaseSync('ready');
        }
      }, 260);
    }
  };

  const handlePadPointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    if (ignorePointerUpRef.current) {
      ignorePointerUpRef.current = false;
      return;
    }
    window.clearTimeout(holdTimerRef.current);
    if (timerPhaseRef.current === 'holding' || timerPhaseRef.current === 'ready') {
      startTimer();
    }
  };

  const handlePadPointerCancel = () => {
    window.clearTimeout(holdTimerRef.current);
    if (timerPhaseRef.current === 'holding' || timerPhaseRef.current === 'ready') {
      setPhaseSync('idle');
    }
  };

  // Filtered solves & stats for the selected cube size
  const sizeSolves = useMemo(
    () => allSolves.filter((s) => s.size === size),
    [allSolves, size]
  );

  const ao5 = useMemo(() => computeTrimmedAverage(sizeSolves, 5), [sizeSolves]);
  const ao12 = useMemo(() => computeTrimmedAverage(sizeSolves, 12), [sizeSolves]);
  const bestId = useMemo(() => findBestSolveId(sizeSolves), [sizeSolves]);
  const bestSolve = useMemo(
    () => sizeSolves.find((s) => s.id === bestId) ?? null,
    [sizeSolves, bestId]
  );

  const togglePenalty = (id: string, target: SolvePenalty) => {
    setAllSolves((prev) =>
      prev.map((s) =>
        s.id === id ? { ...s, penalty: s.penalty === target ? 'none' : target } : s
      )
    );
  };

  const deleteSolve = (id: string) => {
    setAllSolves((prev) => prev.filter((s) => s.id !== id));
  };

  const clearSizeSolves = () => {
    setAllSolves((prev) => prev.filter((s) => s.size !== size));
    setConfirmClear(false);
  };

  const formatAvgCard = (avg: AverageResult): { value: string; sub?: string } => {
    if (avg.status === 'ok') return { value: formatTimeMs(avg.avgMs) };
    if (avg.status === 'dnf') return { value: 'DNF' };
    return { value: '—', sub: `${avg.count}/${avg.needed}` };
  };

  const ao5View = formatAvgCard(ao5);
  const ao12View = formatAvgCard(ao12);
  const isRunning = timerPhase === 'running';

  return (
    <main className="screen-body screen-enter">
      {/* Scramble Pattern + How to Scramble */}
      <section className="card card-stagger-1" style={{ padding: '12px 14px' }}>
        <div className="timer-card-head">
          <p className="section-label" style={{ margin: 0 }}>
            {t.scrambleSection}
          </p>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <div className="timer-size-pills" role="group" aria-label={t.selectSize}>
              {SIZES.map((s) => (
                <button
                  key={s}
                  type="button"
                  disabled={isRunning}
                  className={`mini-size-pill ${size === s ? 'active' : ''}`}
                  onClick={() => handleSelectSize(s)}
                >
                  {s}×{s}
                </button>
              ))}
            </div>
            <button
              type="button"
              className="icon-pill-btn compact-pill"
              disabled={isRunning}
              onClick={() => handleNewScramble(size)}
              aria-label={t.newScrambleBtn}
              title={t.newScrambleBtn}
            >
              <RefreshCw size={13} />
            </button>
          </div>
        </div>

        <div className="scramble-alg-box" dir="ltr">
          {scramble.map((mv, idx) => {
            const isCurr = guideMode === 'steps' && idx === scrambleStep;
            const isDone = guideMode === 'steps' && idx < scrambleStep;
            return (
              <button
                key={`${mv}-${idx}`}
                type="button"
                disabled={isRunning}
                className={`scramble-token ${isCurr ? 'current' : ''} ${isDone ? 'done' : ''}`}
                onClick={() => {
                  setIsAutoScrambling(false);
                  setTurnAnim(null);
                  setGuideMode('steps');
                  setScrambleStep(idx);
                }}
              >
                {mv}
              </button>
            );
          })}
        </div>

        <div className="scramble-preview-row">
          <Cube3DPreview
            faces={displayFaces}
            size={size}
            activeMove={activeScrambleMove}
            transition={turnAnim}
            durationMs={320}
            compact
            interactive={!isRunning}
          />

          <div className="scramble-side-panel">
            <div className="scramble-mode-tabs">
              <button
                type="button"
                className={`mode-tab-btn ${guideMode === 'pattern' ? 'active' : ''}`}
                onClick={() => toggleGuideMode('pattern')}
              >
                {t.finalPatternBtn}
              </button>
              <button
                type="button"
                className={`mode-tab-btn ${guideMode === 'steps' ? 'active' : ''}`}
                onClick={() => toggleGuideMode('steps')}
              >
                <ListOrdered size={12} />
                {t.howToScrambleBtn}
              </button>
            </div>

            <p className="muted-text" style={{ fontSize: 11.5, lineHeight: 1.4 }}>
              {guideMode === 'pattern'
                ? t.scrambleHoldHint
                : scrambleStep >= scramble.length
                  ? t.scrambleDoneLabel
                  : scrambleStep === 0
                    ? `${t.scrambleSolvedLabel} · ${t.describeMove(scramble[0])}`
                    : t.describeMove(scramble[scrambleStep])}
            </p>

            {guideMode === 'steps' ? (
              <div className="scramble-stepper">
                <span className="phase-badge" style={{ margin: 0 }}>
                  {t.scrambleStepProgress(scrambleStep, scramble.length)}
                </span>
                <div className="scramble-step-btns">
                  <button
                    type="button"
                    className="icon-pill-btn compact-pill"
                    disabled={scrambleStep === 0}
                    onClick={stepScrambleBack}
                    aria-label={t.prevBtn}
                  >
                    <ChevronLeft size={14} />
                  </button>
                  <button
                    type="button"
                    className="icon-pill-btn compact-pill active"
                    onClick={() => {
                      if (scrambleStep >= scramble.length) {
                        setTurnAnim(null);
                        setScrambleStep(0);
                        setIsAutoScrambling(true);
                      } else {
                        setIsAutoScrambling((p) => !p);
                      }
                    }}
                    aria-label={isAutoScrambling ? t.pauseBtn : t.playBtn}
                  >
                    {isAutoScrambling ? <Pause size={13} /> : <Play size={13} />}
                  </button>
                  <button
                    type="button"
                    className="icon-pill-btn compact-pill"
                    disabled={scrambleStep >= scramble.length}
                    onClick={stepScrambleForward}
                    aria-label={t.nextBtn}
                  >
                    <ChevronRight size={14} />
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                className="btn-secondary btn-compact"
                disabled={isRunning}
                onClick={() => handleNewScramble(size)}
              >
                <RefreshCw size={13} />
                {t.newScrambleBtn}
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Interactive Timer Pad */}
      <button
        type="button"
        className={`timer-pad card-stagger-2 phase-${timerPhase}`}
        onPointerDown={handlePadPointerDown}
        onPointerUp={handlePadPointerUp}
        onPointerCancel={handlePadPointerCancel}
        aria-live="off"
      >
        <div
          key={justFinishedPop}
          className={`timer-digits ${justFinishedPop > 0 && !isRunning ? 'timer-finish-pop' : ''}`}
          dir="ltr"
        >
          {formatTimeMs(elapsedMs)}
        </div>
        <div className="timer-subhint">
          {timerPhase === 'running'
            ? t.tapToStop
            : timerPhase === 'ready'
              ? t.holdReleaseStart
              : t.tapToStart}
        </div>
      </button>

      {/* Ao5 / Ao12 / Best Summary Strip */}
      <section className="timer-stats-grid card-stagger-3">
        <div className="stat-box">
          <span className="stat-label">{t.bestLabel}</span>
          <strong className="stat-value" dir="ltr">
            {bestSolve ? formatSolveDisplay(bestSolve) : '—'}
          </strong>
        </div>

        <div className="stat-box highlight">
          <span className="stat-label">{t.ao5Label}</span>
          <strong className="stat-value" dir="ltr">
            {ao5View.value}
          </strong>
          {ao5View.sub && <span className="stat-sub">{ao5View.sub}</span>}
        </div>

        <div className="stat-box highlight">
          <span className="stat-label">{t.ao12Label}</span>
          <strong className="stat-value" dir="ltr">
            {ao12View.value}
          </strong>
          {ao12View.sub && <span className="stat-sub">{ao12View.sub}</span>}
        </div>
      </section>

      {/* Finish History List */}
      <section className="card card-stagger-4" style={{ padding: '12px 14px' }}>
        <div className="timer-card-head" style={{ marginBottom: 10 }}>
          <p className="section-label" style={{ margin: 0 }}>
            {t.finishHistoryTitle(sizeSolves.length)}
          </p>
          {sizeSolves.length > 0 &&
            (!confirmClear ? (
              <button
                type="button"
                className="icon-pill-btn compact-pill"
                disabled={isRunning}
                onClick={() => setConfirmClear(true)}
              >
                <Trash2 size={12} />
                <span>{t.clearAllBtn}</span>
              </button>
            ) : (
              <div className="inline-confirm-group" role="group" aria-label={t.clearAllBtn}>
                <button
                  type="button"
                  className="icon-pill-btn compact-pill danger-pill"
                  disabled={isRunning}
                  onClick={clearSizeSolves}
                >
                  <Check size={12} />
                  <span>{t.clearAllBtn}?</span>
                </button>
                <button
                  type="button"
                  className="icon-pill-btn compact-pill"
                  onClick={() => setConfirmClear(false)}
                  aria-label={t.closeMenuAria}
                >
                  <X size={12} />
                </button>
              </div>
            ))}
        </div>

        {sizeSolves.length === 0 ? (
          <p className="muted-text" style={{ fontSize: 13, textAlign: 'center', padding: '10px 0' }}>
            {t.noFinishesYet}
          </p>
        ) : (
          <ul className="solve-history-list">
            {sizeSolves.map((solve, idx) => {
              const solveNumber = sizeSolves.length - idx;
              const isBest = solve.id === bestId;
              return (
                <li
                  key={solve.id}
                  className={`solve-history-row ${idx === 0 ? 'newest-solve' : ''}`}
                >
                  <div className="solve-row-main">
                    <span className="solve-index" dir="ltr">
                      #{solveNumber}
                    </span>
                    <span
                      className={`solve-time ${isBest ? 'best' : ''} ${solve.penalty === 'DNF' ? 'dnf' : ''}`}
                      dir="ltr"
                    >
                      {formatSolveDisplay(solve)}
                    </span>
                    {isBest && (
                      <Trophy
                        size={13}
                        style={{ color: 'var(--success)', flexShrink: 0 }}
                        aria-hidden="true"
                      />
                    )}
                    <span className="solve-scramble-preview" dir="ltr">
                      {solve.scramble.slice(0, 6).join(' ')}
                      {solve.scramble.length > 6 ? ' …' : ''}
                    </span>
                  </div>

                  <div className="solve-row-actions">
                    <button
                      type="button"
                      className={`penalty-btn ${solve.penalty === '+2' ? 'active' : ''}`}
                      aria-pressed={solve.penalty === '+2'}
                      aria-label={`+2 penalty for solve #${solveNumber}`}
                      onClick={() => togglePenalty(solve.id, '+2')}
                    >
                      +2
                    </button>
                    <button
                      type="button"
                      className={`penalty-btn ${solve.penalty === 'DNF' ? 'active-dnf' : ''}`}
                      aria-pressed={solve.penalty === 'DNF'}
                      aria-label={`DNF penalty for solve #${solveNumber}`}
                      onClick={() => togglePenalty(solve.id, 'DNF')}
                    >
                      DNF
                    </button>
                    <button
                      type="button"
                      className="penalty-btn delete"
                      aria-label={t.deleteSolveAria}
                      onClick={() => deleteSolve(solve.id)}
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </main>
  );
};
