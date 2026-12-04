import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Pause,
  Play,
  RotateCcw
} from 'lucide-react';
import { applyMoves } from '../cube/engine';
import { COLOR_META, CubeFaces, SolveResult } from '../cube/types';
import { Cube3DPreview } from './Cube3DPreview';

interface SolutionPlayerProps {
  initialFaces: CubeFaces;
  solution: SolveResult;
  onBackToReview: () => void;
  onOpenNotation: () => void;
}

export const SolutionPlayer: React.FC<SolutionPlayerProps> = ({
  initialFaces,
  solution,
  onBackToReview,
  onOpenNotation
}) => {
  const [stepIndex, setStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState(1400);
  const [copied, setCopied] = useState(false);

  const stripRef = useRef<HTMLDivElement | null>(null);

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

  useEffect(() => {
    if (!isPlaying) return;
    if (stepIndex >= total) {
      setIsPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setStepIndex((prev) => Math.min(total, prev + 1));
    }, speedMs);
    return () => window.clearTimeout(timer);
  }, [isPlaying, stepIndex, total, speedMs]);

  useEffect(() => {
    const activeChip = stripRef.current?.querySelector('.alg-chip.current');
    if (activeChip && typeof activeChip.scrollIntoView === 'function') {
      activeChip.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [stepIndex]);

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

  return (
    <div className="screen-body">
      {/* Hold Orientation Banner */}
      <div className="orientation-banner">
        <span>Hold Cube:</span>
        <div style={{ display: 'flex', gap: 6 }}>
          <span className="color-pill">
            <span className="count-dot" style={{ backgroundColor: frontMeta.hex }} />
            Front: {frontMeta.name}
          </span>
          <span className="color-pill">
            <span className="count-dot" style={{ backgroundColor: upMeta.hex }} />
            Top: {upMeta.name}
          </span>
        </div>
      </div>

      {/* 3D Interactive Cube + Arrow */}
      <div className="card" style={{ padding: '12px 14px' }}>
        <Cube3DPreview
          faces={displayFaces}
          size={solution.size}
          activeMove={currentStep?.move ?? null}
        />
      </div>

      {/* Current Move Card */}
      {total === 0 ? (
        <div className="move-hero-card">
          <div>
            <span className="phase-badge">Already Solved</span>
            <div className="move-token-big">0 moves</div>
          </div>
        </div>
      ) : isFinished ? (
        <div className="move-hero-card" style={{ background: '#f0fdf4', borderColor: '#bbf7d0' }}>
          <div>
            <span className="phase-badge" style={{ background: '#dcfce7', color: '#166534' }}>
              Complete
            </span>
            <div className="move-token-big" style={{ fontSize: 22, color: '#14532d' }}>
              Cube Solved!
            </div>
            <p className="muted-text" style={{ fontSize: 13, marginTop: 4 }}>
              All {total} moves executed.
            </p>
          </div>
          <button
            type="button"
            className="btn-secondary"
            style={{ width: 'auto', padding: '0 14px' }}
            onClick={() => {
              setIsPlaying(false);
              setStepIndex(0);
            }}
          >
            <RotateCcw size={15} />
            Replay
          </button>
        </div>
      ) : (
        <div className="move-hero-card">
          <div>
            <span className="phase-badge">
              Step {stepIndex + 1}/{total} · {currentStep?.phase}
            </span>
            <div className="move-token-big">{currentStep?.move}</div>
            <p className="muted-text" style={{ fontSize: 13, marginTop: 6 }}>
              {currentStep?.description}
            </p>
          </div>
          <button
            type="button"
            className="icon-pill-btn"
            onClick={onOpenNotation}
            title="Notation Hint"
          >
            <BookOpen size={14} />
            Hint
          </button>
        </div>
      )}

      {/* Algorithm Strip */}
      {total > 0 && (
        <div className="card" style={{ padding: '10px 12px' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 8
            }}
          >
            <span className="section-label" style={{ margin: 0 }}>
              Full Algorithm ({total} moves)
            </span>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                className="icon-pill-btn"
                style={{ height: 26, fontSize: 11, padding: '0 8px' }}
                onClick={() =>
                  setSpeedMs((s) => (s === 1400 ? 850 : s === 850 ? 2200 : 1400))
                }
              >
                {speedMs === 850 ? 'Fast' : speedMs === 2200 ? 'Slow' : 'Normal'}
              </button>
              <button
                type="button"
                className="icon-pill-btn"
                style={{ height: 26, fontSize: 11, padding: '0 8px' }}
                onClick={handleCopy}
              >
                {copied ? <Check size={12} /> : <Copy size={12} />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
          </div>

          <div className="alg-strip" ref={stripRef}>
            {solution.moves.map((mv, idx) => (
              <button
                key={`${mv}-${idx}`}
                type="button"
                className={`alg-chip ${
                  idx < stepIndex ? 'done' : idx === stepIndex ? 'current' : ''
                }`}
                onClick={() => {
                  setIsPlaying(false);
                  setStepIndex(idx);
                }}
              >
                {mv}
              </button>
            ))}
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
            onClick={() => {
              setIsPlaying(false);
              setStepIndex((s) => Math.max(0, s - 1));
            }}
          >
            <ChevronLeft size={18} />
            Prev
          </button>

          <button
            type="button"
            className="btn-primary"
            style={{ height: 44 }}
            onClick={() => {
              if (isFinished) {
                setStepIndex(0);
                setIsPlaying(true);
              } else {
                setIsPlaying((p) => !p);
              }
            }}
          >
            {isPlaying ? <Pause size={17} /> : <Play size={17} />}
            {isPlaying ? 'Pause' : isFinished ? 'Restart' : 'Play'}
          </button>

          <button
            type="button"
            className="btn-secondary"
            disabled={isFinished}
            onClick={() => {
              setIsPlaying(false);
              setStepIndex((s) => Math.min(total, s + 1));
            }}
          >
            Next
            <ChevronRight size={18} />
          </button>
        </div>
      )}

      <button type="button" className="btn-secondary" onClick={onBackToReview}>
        Edit / Re-scan Cube
      </button>
    </div>
  );
};
