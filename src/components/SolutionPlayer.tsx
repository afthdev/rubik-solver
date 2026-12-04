import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Gauge,
  Pause,
  Play,
  RotateCcw
} from 'lucide-react';
import { applyMoves, invertMove } from '../cube/engine';
import { COLOR_META, CubeFaces, SolveResult } from '../cube/types';
import { useI18n } from '../i18n/translations';
import { Cube3DPreview, CubeTurnTransition } from './Cube3DPreview';

interface SolutionPlayerProps {
  initialFaces: CubeFaces;
  solution: SolveResult;
  onBackToReview: () => void;
  onOpenNotation: () => void;
}

interface SpeedPreset {
  id: '0.5x' | '1x' | '1.5x' | '2x' | '3x';
  label: string;
  intervalMs: number;
  turnDurationMs: number;
}

const SPEED_PRESETS: readonly SpeedPreset[] = [
  { id: '0.5x', label: '0.5×', intervalMs: 2400, turnDurationMs: 560 },
  { id: '1x', label: '1×', intervalMs: 1400, turnDurationMs: 380 },
  { id: '1.5x', label: '1.5×', intervalMs: 900, turnDurationMs: 280 },
  { id: '2x', label: '2×', intervalMs: 620, turnDurationMs: 210 },
  { id: '3x', label: '3×', intervalMs: 380, turnDurationMs: 145 }
] as const;

export const SolutionPlayer: React.FC<SolutionPlayerProps> = ({
  initialFaces,
  solution,
  onBackToReview,
  onOpenNotation
}) => {
  const { t } = useI18n();
  const [stepIndex, setStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speedId, setSpeedId] = useState<SpeedPreset['id']>('1x');
  const [copied, setCopied] = useState(false);
  const [turnAnim, setTurnAnim] = useState<CubeTurnTransition | null>(null);

  const stripRef = useRef<HTMLDivElement | null>(null);
  const animCounterRef = useRef(1);

  const total = solution.totalMoves;
  const isFinished = stepIndex >= total;
  const currentStep = !isFinished ? solution.steps[stepIndex] : null;

  // Precompute all intermediate states cleanly so scrubbing is instant
  const states = useMemo(() => {
    const list: CubeFaces[] = [initialFaces];
    let cur = initialFaces;
    for (const mv of solution.moves) {
      cur = applyMoves(cur, solution.size, [mv]);
      list.push(cur);
    }
    return list;
  }, [initialFaces, solution]);

  const displayFaces = states[Math.min(stepIndex, states.length - 1)];
  const activeSpeed = SPEED_PRESETS.find((s) => s.id === speedId) ?? SPEED_PRESETS[1];
  const speedMs = activeSpeed.intervalMs;
  const animDurationMs = activeSpeed.turnDurationMs;

  useEffect(() => {
    setTurnAnim(null);
    setStepIndex(0);
    setIsPlaying(false);
  }, [solution]);

  useEffect(() => {
    if (!isPlaying) return;
    if (stepIndex >= total) {
      setIsPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setTurnAnim({
        fromFaces: states[stepIndex],
        move: solution.moves[stepIndex],
        id: animCounterRef.current++
      });
      setStepIndex(stepIndex + 1);
    }, speedMs);
    return () => window.clearTimeout(timer);
  }, [isPlaying, stepIndex, total, speedMs, states, solution.moves]);

  useEffect(() => {
    const activeChip = stripRef.current?.querySelector('.alg-chip.current');
    if (activeChip && typeof activeChip.scrollIntoView === 'function') {
      activeChip.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [stepIndex]);

  const handleStepForward = () => {
    if (stepIndex >= total) return;
    setIsPlaying(false);
    setTurnAnim({
      fromFaces: states[stepIndex],
      move: solution.moves[stepIndex],
      id: animCounterRef.current++
    });
    setStepIndex(stepIndex + 1);
  };

  const handleStepBack = () => {
    if (stepIndex <= 0) return;
    setIsPlaying(false);
    setTurnAnim({
      fromFaces: states[stepIndex],
      move: invertMove(solution.moves[stepIndex - 1]),
      id: animCounterRef.current++
    });
    setStepIndex(stepIndex - 1);
  };

  const handleJumpTo = (idx: number) => {
    setIsPlaying(false);
    if (idx === stepIndex + 1 && stepIndex < total) {
      handleStepForward();
      return;
    }
    if (idx === stepIndex - 1 && stepIndex > 0) {
      handleStepBack();
      return;
    }
    setTurnAnim(null);
    setStepIndex(idx);
  };

  const handleCopy = async () => {
    const text = solution.moves.join(' ');
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  const frontMeta = COLOR_META[solution.orientationHint.frontColor];
  const upMeta = COLOR_META[solution.orientationHint.upColor];
  const frontColorName = t.colors[solution.orientationHint.frontColor];
  const upColorName = t.colors[solution.orientationHint.upColor];
  const localizedPhase = currentStep ? (t.phases[currentStep.phase] ?? currentStep.phase) : '';
  const localizedMoveDesc = currentStep ? t.describeMove(currentStep.move) : '';

  return (
    <div className="screen-body screen-enter">
      {/* Hold Orientation Banner */}
      <div className="orientation-banner card-stagger-1">
        <span>{t.holdCube}</span>
        <div style={{ display: 'flex', gap: 6 }}>
          <span className="color-pill">
            <span className="count-dot" style={{ backgroundColor: frontMeta.hex }} />
            {t.frontLabel}: {frontColorName}
          </span>
          <span className="color-pill">
            <span className="count-dot" style={{ backgroundColor: upMeta.hex }} />
            {t.topLabel}: {upColorName}
          </span>
        </div>
      </div>

      {/* 3D Interactive Animated Cube + Arrow */}
      <div className="card card-stagger-2" style={{ padding: '12px 14px' }}>
        <Cube3DPreview
          faces={displayFaces}
          size={solution.size}
          activeMove={currentStep?.move ?? null}
          transition={turnAnim}
          durationMs={animDurationMs}
          interactive
          celebrate={isFinished && total > 0}
        />
      </div>

      {/* Current Move Card */}
      {total === 0 ? (
        <div className="move-hero-card card-stagger-3">
          <div>
            <span className="phase-badge">{t.alreadySolved}</span>
            <div className="move-token-big" dir="ltr">{t.zeroMoves}</div>
          </div>
        </div>
      ) : isFinished ? (
        <div
          className="move-hero-card card-stagger-3 solved-celebrate"
          style={{ background: '#f0fdf4', borderColor: '#bbf7d0' }}
        >
          <div>
            <span className="phase-badge" style={{ background: '#dcfce7', color: '#166534' }}>
              {t.completeBadge}
            </span>
            <div className="move-token-big" style={{ fontSize: 22, color: '#14532d' }}>
              {t.cubeSolvedTitle}
            </div>
            <p className="muted-text" style={{ fontSize: 13, marginTop: 4 }}>
              {t.allMovesExecuted(total)}
            </p>
          </div>
          <button
            type="button"
            className="btn-secondary"
            style={{ width: 'auto', padding: '0 14px' }}
            onClick={() => {
              setIsPlaying(false);
              setTurnAnim(null);
              setStepIndex(0);
            }}
          >
            <RotateCcw size={15} />
            {t.replayBtn}
          </button>
        </div>
      ) : (
        <div className="move-hero-card card-stagger-3">
          <div>
            <span className="phase-badge">
              {t.stepProgress(stepIndex + 1, total, localizedPhase)}
            </span>
            <div key={stepIndex} className="move-token-big move-token-pop" dir="ltr">
              {currentStep?.move}
            </div>
            <p className="muted-text" style={{ fontSize: 13, marginTop: 6 }}>
              {localizedMoveDesc}
            </p>
          </div>
          <button
            type="button"
            className="icon-pill-btn"
            onClick={onOpenNotation}
            title={t.notationBtn}
          >
            <BookOpen size={14} />
            {t.hintBtn}
          </button>
        </div>
      )}

      {/* Algorithm Strip */}
      {total > 0 && (
        <div className="card card-stagger-4" style={{ padding: '10px 12px' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 8
            }}
          >
            <span className="section-label" style={{ margin: 0 }}>
              {t.fullAlgorithm(total)}
            </span>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                className="icon-pill-btn"
                style={{ height: 26, fontSize: 11, padding: '0 8px' }}
                onClick={handleCopy}
              >
                {copied ? <Check size={12} /> : <Copy size={12} />}
                {copied ? t.copiedBtn : t.copyBtn}
              </button>
            </div>
          </div>

          <div className="alg-strip" dir="ltr" ref={stripRef}>
            {solution.moves.map((mv, idx) => (
              <button
                key={`${mv}-${idx}`}
                type="button"
                className={`alg-chip ${
                  idx < stepIndex ? 'done' : idx === stepIndex ? 'current' : ''
                }`}
                onClick={() => handleJumpTo(idx)}
              >
                {mv}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Playback Speed Control */}
      {total > 0 && (
        <div className="speed-control-card card-stagger-4">
          <div className="speed-control-label">
            <Gauge size={14} />
            <span>{t.playbackSpeedLabel}</span>
          </div>
          <div className="speed-pills" dir="ltr" role="radiogroup" aria-label={t.playbackSpeedLabel}>
            {SPEED_PRESETS.map((preset) => {
              const active = preset.id === speedId;
              return (
                <button
                  key={preset.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  className={`speed-pill ${active ? 'active' : ''}`}
                  onClick={() => setSpeedId(preset.id)}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Playback Controls */}
      {total > 0 && (
        <div className="player-controls">
          <button
            type="button"
            className="btn-secondary"
            disabled={stepIndex === 0}
            onClick={handleStepBack}
          >
            <ChevronLeft size={18} />
            {t.prevBtn}
          </button>

          <button
            type="button"
            className="btn-primary"
            style={{ height: 44 }}
            onClick={() => {
              if (isFinished) {
                setTurnAnim(null);
                setStepIndex(0);
                setIsPlaying(true);
              } else {
                setIsPlaying((p) => !p);
              }
            }}
          >
            {isPlaying ? <Pause size={17} /> : <Play size={17} />}
            {isPlaying ? t.pauseBtn : isFinished ? t.restartBtn : t.playBtn}
          </button>

          <button
            type="button"
            className="btn-secondary"
            disabled={isFinished}
            onClick={handleStepForward}
          >
            {t.nextBtn}
            <ChevronRight size={18} />
          </button>
        </div>
      )}

      <button type="button" className="btn-secondary" onClick={onBackToReview}>
        {t.editRescanBtn}
      </button>
    </div>
  );
};
