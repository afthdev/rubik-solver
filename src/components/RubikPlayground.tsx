import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Gamepad2,
  Grid,
  Pause,
  Play,
  RotateCcw,
  Shuffle,
  Smartphone,
  Sparkles,
  Timer,
  Zap
} from 'lucide-react';
import { applyMoves, createSolvedCube, generateScramble, invertMove } from '../cube/engine';
import { CubeFaces, CubeSize } from '../cube/types';
import { useI18n } from '../i18n/translations';
import { CUBE_PATTERNS, CubePattern } from '../playground/patternsData';
import { splitAlg } from '../training/trainingData';
import { Cube3DPreview, CubeTurnTransition } from './Cube3DPreview';

interface RubikPlaygroundProps {
  initialSize: CubeSize;
  onBack: () => void;
  onOpenTimerWithScramble: (size: CubeSize, scramble: string[]) => void;
}

type PlaygroundTab = 'shake' | 'patterns';
type MotionPermissionState = 'checking' | 'granted' | 'needs-prompt' | 'unsupported';

interface DeviceMotionEventWithPermission {
  requestPermission?: () => Promise<'granted' | 'denied'>;
}

const SIZES: CubeSize[] = [2, 3, 4, 5];

export const RubikPlayground: React.FC<RubikPlaygroundProps> = ({
  initialSize,
  onBack,
  onOpenTimerWithScramble
}) => {
  const { t } = useI18n();

  const [tab, setTab] = useState<PlaygroundTab>('shake');
  const [size, setSize] = useState<CubeSize>(initialSize);

  // Shake-to-Scramble state
  const [beforeFaces, setBeforeFaces] = useState<CubeFaces>(() => createSolvedCube(initialSize));
  const [afterFaces, setAfterFaces] = useState<CubeFaces | null>(null);
  const [shakingFaces, setShakingFaces] = useState<CubeFaces | null>(null);
  const [shakingTurnAnim, setShakingTurnAnim] = useState<CubeTurnTransition | null>(null);
  const [scramble, setScramble] = useState<string[] | null>(null);
  const [isShaking, setIsShaking] = useState(false);
  const [shakeCount, setShakeCount] = useState(0);
  const [copiedScramble, setCopiedScramble] = useState(false);
  const [motionState, setMotionState] = useState<MotionPermissionState>('checking');

  const lastShakeAtRef = useRef<number>(0);
  const lastAccelRef = useRef<{ x: number; y: number; z: number } | null>(null);
  const currentFacesRef = useRef<CubeFaces>(beforeFaces);
  const sizeRef = useRef<CubeSize>(size);
  const shakeTimerRef = useRef<number>(0);
  const shakeIntervalRef = useRef<number>(0);

  currentFacesRef.current = afterFaces ?? beforeFaces;
  sizeRef.current = size;

  // Patterns tab state
  const [selectedPattern, setSelectedPattern] = useState<CubePattern>(CUBE_PATTERNS[0]);
  const [patternMode, setPatternMode] = useState<'applied' | 'animate'>('applied');
  const [patternStep, setPatternStep] = useState<number>(0);
  const [isAnimatingPattern, setIsAnimatingPattern] = useState(false);
  const [patternTurnAnim, setPatternTurnAnim] = useState<CubeTurnTransition | null>(null);
  const [copiedPattern, setCopiedPattern] = useState(false);
  const animCounterRef = useRef(1);
  const patternShowcaseRef = useRef<HTMLDivElement | null>(null);

  const patternMoves = useMemo(() => splitAlg(selectedPattern.alg), [selectedPattern]);

  const patternStates = useMemo(() => {
    const solved = createSolvedCube(3);
    const list: CubeFaces[] = [solved];
    let cur = solved;
    for (const mv of patternMoves) {
      cur = applyMoves(cur, 3, [mv]);
      list.push(cur);
    }
    return list;
  }, [patternMoves]);

  // Trigger a shake scramble: visibly shakes & twists the 3D cube before landing on Before -> After
  const triggerShakeScramble = useCallback(() => {
    const now = Date.now();
    if (now - lastShakeAtRef.current < 850) return;
    lastShakeAtRef.current = now;

    const currentBefore = currentFacesRef.current;
    const activeSize = sizeRef.current;
    const nextMoves = generateScramble(activeSize);
    const nextScrambled = applyMoves(createSolvedCube(activeSize), activeSize, nextMoves);

    setBeforeFaces(currentBefore);
    setAfterFaces(nextScrambled);
    setScramble(nextMoves);
    setShakeCount((c) => c + 1);
    setCopiedScramble(false);
    setIsShaking(true);

    // Rapidly animate the cube tumbling through scramble moves while shaking in 3D
    let liveCube = currentBefore;
    let stepIdx = 0;
    const burstMoves = nextMoves.slice(0, 5);
    setShakingFaces(liveCube);
    setShakingTurnAnim(null);

    window.clearInterval(shakeIntervalRef.current);
    shakeIntervalRef.current = window.setInterval(() => {
      if (stepIdx >= burstMoves.length) return;
      const mv = burstMoves[stepIdx];
      const nextLive = applyMoves(liveCube, activeSize, [mv]);
      setShakingTurnAnim({
        fromFaces: liveCube,
        move: mv,
        id: animCounterRef.current++
      });
      liveCube = nextLive;
      setShakingFaces(nextLive);
      stepIdx++;
    }, 130);

    try {
      navigator.vibrate?.([35, 25, 50]);
    } catch {
      // Haptics optional
    }

    window.clearTimeout(shakeTimerRef.current);
    shakeTimerRef.current = window.setTimeout(() => {
      window.clearInterval(shakeIntervalRef.current);
      setShakingTurnAnim(null);
      setShakingFaces(null);
      setIsShaking(false);
    }, 780);
  }, []);

  // Cleanup shake timer & interval on unmount or tab switch
  useEffect(() => {
    if (tab !== 'shake') {
      window.clearTimeout(shakeTimerRef.current);
      window.clearInterval(shakeIntervalRef.current);
      setIsShaking(false);
      setShakingFaces(null);
      setShakingTurnAnim(null);
    }
  }, [tab]);

  useEffect(() => {
    return () => {
      window.clearTimeout(shakeTimerRef.current);
      window.clearInterval(shakeIntervalRef.current);
    };
  }, []);

  // Check DeviceMotion capability on mount
  useEffect(() => {
    if (typeof window === 'undefined' || !('DeviceMotionEvent' in window)) {
      setMotionState('unsupported');
      return;
    }
    const dme = window.DeviceMotionEvent as unknown as DeviceMotionEventWithPermission;
    if (typeof dme.requestPermission === 'function') {
      setMotionState('needs-prompt');
    } else {
      setMotionState('granted');
    }
  }, []);

  // Attach devicemotion listener when granted & on shake tab
  useEffect(() => {
    if (tab !== 'shake' || motionState !== 'granted') return;

    const onDeviceMotion = (event: DeviceMotionEvent) => {
      const acc = event.accelerationIncludingGravity ?? event.acceleration;
      if (!acc || acc.x === null || acc.y === null || acc.z === null) return;

      const x = acc.x ?? 0;
      const y = acc.y ?? 0;
      const z = acc.z ?? 0;

      const prev = lastAccelRef.current;
      lastAccelRef.current = { x, y, z };
      if (!prev) return;

      const delta = Math.abs(x - prev.x) + Math.abs(y - prev.y) + Math.abs(z - prev.z);
      if (delta > 26) {
        triggerShakeScramble();
      }
    };

    window.addEventListener('devicemotion', onDeviceMotion);
    return () => {
      lastAccelRef.current = null;
      window.removeEventListener('devicemotion', onDeviceMotion);
    };
  }, [tab, motionState, triggerShakeScramble]);

  const handleEnableMotionSensor = async () => {
    const dme = window.DeviceMotionEvent as unknown as DeviceMotionEventWithPermission;
    if (typeof dme?.requestPermission === 'function') {
      try {
        const res = await dme.requestPermission();
        setMotionState(res === 'granted' ? 'granted' : 'unsupported');
      } catch {
        setMotionState('unsupported');
      }
    }
  };

  const handleSizeChange = (nextSize: CubeSize) => {
    window.clearTimeout(shakeTimerRef.current);
    window.clearInterval(shakeIntervalRef.current);
    setIsShaking(false);
    setShakingFaces(null);
    setShakingTurnAnim(null);
    setSize(nextSize);
    setBeforeFaces(createSolvedCube(nextSize));
    setAfterFaces(null);
    setScramble(null);
    setCopiedScramble(false);
  };

  const handleResetShake = () => {
    window.clearTimeout(shakeTimerRef.current);
    window.clearInterval(shakeIntervalRef.current);
    setIsShaking(false);
    setShakingFaces(null);
    setShakingTurnAnim(null);
    setBeforeFaces(createSolvedCube(size));
    setAfterFaces(null);
    setScramble(null);
    setCopiedScramble(false);
  };

  const handleCopyScramble = async () => {
    if (!scramble) return;
    try {
      await navigator.clipboard?.writeText(scramble.join(' '));
      setCopiedScramble(true);
      window.setTimeout(() => setCopiedScramble(false), 1600);
    } catch {
      // Clipboard unavailable
    }
  };

  // Pattern auto-playback
  useEffect(() => {
    if (!isAnimatingPattern || patternMode !== 'animate') return;
    if (patternStep >= patternMoves.length) {
      setIsAnimatingPattern(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setPatternTurnAnim({
        fromFaces: patternStates[patternStep],
        move: patternMoves[patternStep],
        id: animCounterRef.current++
      });
      setPatternStep((s) => s + 1);
    }, 680);
    return () => window.clearTimeout(timer);
  }, [isAnimatingPattern, patternMode, patternStep, patternMoves, patternStates]);

  const handleSelectPattern = (pat: CubePattern) => {
    setIsAnimatingPattern(false);
    setPatternTurnAnim(null);
    setSelectedPattern(pat);
    setPatternMode('applied');
    setPatternStep(splitAlg(pat.alg).length);
    setCopiedPattern(false);
    patternShowcaseRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  const handleCopyPattern = async () => {
    try {
      await navigator.clipboard?.writeText(selectedPattern.alg);
      setCopiedPattern(true);
      window.setTimeout(() => setCopiedPattern(false), 1600);
    } catch {
      // Clipboard unavailable
    }
  };

  const activePatternFaces =
    patternMode === 'applied'
      ? patternStates[patternStates.length - 1]
      : patternStates[Math.min(patternStep, patternStates.length - 1)];

  const activePatternMove =
    patternMode === 'animate' && patternStep < patternMoves.length
      ? patternMoves[patternStep]
      : null;

  return (
    <main className="screen-body screen-enter">
      <div className="subscreen-top-row">
        <button type="button" className="icon-pill-btn" onClick={onBack}>
          <ArrowLeft size={15} />
          <span>{t.backBtn}</span>
        </button>
        <span className="section-label" style={{ margin: 0 }}>
          {t.playgroundTitle}
        </span>
      </div>

      {/* Header Card */}
      <div className="card card-stagger-1" style={{ padding: '13px 15px' }}>
        <div className="feature-block-head" style={{ margin: 0 }}>
          <div className="feature-icon-box playground">
            <Gamepad2 size={18} />
          </div>
          <div className="feature-head-text">
            <h1 className="feature-title" style={{ fontSize: 16 }}>
              {t.playgroundHeroTitle}
            </h1>
            <p className="feature-desc">{t.playgroundHeroDesc}</p>
          </div>
        </div>
      </div>

      {/* Mini-Game Switcher */}
      <div className="scramble-mode-tabs card-stagger-2" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'shake'}
          className={`mode-tab-btn ${tab === 'shake' ? 'active' : ''}`}
          onClick={() => setTab('shake')}
        >
          <Smartphone size={13} />
          <span>{t.playgroundTabShake}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'patterns'}
          className={`mode-tab-btn ${tab === 'patterns' ? 'active' : ''}`}
          onClick={() => setTab('patterns')}
        >
          <Grid size={13} />
          <span>{t.playgroundTabPatterns}</span>
        </button>
      </div>

      {/* MINI GAME 1: SHAKE TO SCRAMBLE */}
      {tab === 'shake' && (
        <div className="training-stack card-stagger-3">
          {/* Size & Sensor Bar */}
          <div className="card" style={{ padding: '12px 14px' }}>
            <div className="timer-card-head" style={{ marginBottom: 10 }}>
              <span className="section-label" style={{ margin: 0 }}>
                {t.selectSize}
              </span>
              <div className="timer-size-pills" role="group">
                {SIZES.map((s) => (
                  <button
                    key={s}
                    type="button"
                    className={`mini-size-pill ${size === s ? 'active' : ''}`}
                    onClick={() => handleSizeChange(s)}
                  >
                    {s}×{s}
                  </button>
                ))}
              </div>
            </div>

            <div className="shake-sensor-bar">
              <div className="shake-sensor-status">
                <span
                  className={`sensor-dot ${motionState === 'granted' ? 'ready' : ''}`}
                  aria-hidden="true"
                />
                <span>
                  {motionState === 'granted'
                    ? t.shakeSensorReady
                    : motionState === 'needs-prompt'
                      ? t.shakeSensorPrompt
                      : t.shakeSensorFallback}
                </span>
              </div>
              {motionState === 'needs-prompt' && (
                <button
                  type="button"
                  className="mini-action-btn"
                  onClick={handleEnableMotionSensor}
                >
                  <Zap size={11} />
                  <span>{t.enableShakeBtn}</span>
                </button>
              )}
            </div>
          </div>

          {/* Before / Shaking / After Cube Showcase */}
          <div className="card shake-stage-card">
            {isShaking ? (
              <div className="cube-shake-stage active">
                <div className="shake-stage-badge-row">
                  <span className="phase-badge shaking-pill" style={{ margin: 0 }}>
                    <Shuffle size={11} style={{ marginInlineEnd: 4, verticalAlign: '-1px' }} />
                    {t.shakeCubeBtn}...
                  </span>
                </div>
                <div className="cube-shake-halo">
                  <Cube3DPreview
                    faces={shakingFaces ?? beforeFaces}
                    size={size}
                    transition={shakingTurnAnim}
                    durationMs={120}
                    shaking
                  />
                </div>
              </div>
            ) : !afterFaces ? (
              <>
                <div className="shake-stage-badge-row">
                  <span className="phase-badge" style={{ margin: 0 }}>
                    {t.beforeShakeLabel}
                  </span>
                </div>
                <Cube3DPreview
                  faces={beforeFaces}
                  size={size}
                  interactive
                  celebrate={false}
                />
                <p className="muted-text" style={{ fontSize: 12.5, textAlign: 'center' }}>
                  {t.shakeReadyHint}
                </p>
              </>
            ) : (
              <>
                {/* Before -> After Side-by-Side Comparison */}
                <div className="before-after-strip">
                  <div className="before-after-item">
                    <span className="phase-badge" style={{ margin: 0 }}>
                      {t.beforeShakeLabel}
                    </span>
                    <Cube3DPreview faces={beforeFaces} size={size} compact />
                  </div>

                  <div className="before-after-arrow" aria-hidden="true">
                    <div className="shake-arrow-circle">
                      <ArrowRight size={15} />
                    </div>
                  </div>

                  <div className="before-after-item">
                    <span className="phase-badge complete" style={{ margin: 0 }}>
                      {t.afterShakeLabel}
                    </span>
                    <Cube3DPreview
                      key={shakeCount}
                      faces={afterFaces}
                      size={size}
                      compact
                      interactive
                      celebrate
                    />
                  </div>
                </div>
              </>
            )}

            <div className="btn-row" style={{ marginTop: 10 }}>
              <button
                type="button"
                className="btn-primary"
                style={{ minHeight: 44 }}
                disabled={isShaking}
                onClick={triggerShakeScramble}
              >
                <Shuffle size={16} />
                <span>{t.shakeCubeBtn}</span>
              </button>
              <button
                type="button"
                className="btn-secondary"
                style={{ minHeight: 44 }}
                disabled={!afterFaces || isShaking}
                onClick={handleResetShake}
              >
                <RotateCcw size={15} />
                <span>{t.resetSolvedBtn}</span>
              </button>
            </div>
          </div>

          {/* Scramble Notation Copy + Optional Timer Shortcut */}
          {scramble && (
            <div className="card card-stagger-1" style={{ padding: '13px 14px' }}>
              <div className="alg-strip-header" style={{ marginBottom: 8 }}>
                <span className="section-label" style={{ margin: 0 }}>
                  {t.scrambleNotationLabel}
                </span>
                <button
                  type="button"
                  className="icon-pill-btn compact-pill"
                  onClick={handleCopyScramble}
                >
                  {copiedScramble ? <Check size={13} /> : <Copy size={13} />}
                  <span>{copiedScramble ? t.copiedBtn : t.copyBtn}</span>
                </button>
              </div>

              <div className="scramble-alg-box" dir="ltr" style={{ marginBottom: 10 }}>
                {scramble.map((mv, idx) => (
                  <span key={`${mv}-${idx}`} className="scramble-token">
                    {mv}
                  </span>
                ))}
              </div>

              <button
                type="button"
                className="btn-secondary"
                onClick={() => onOpenTimerWithScramble(size, scramble)}
              >
                <Timer size={15} />
                <span>{t.openInTimerBtn}</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* MINI GAME 2: RUBIK PATTERNS */}
      {tab === 'patterns' && (
        <div className="training-stack card-stagger-3">
          {/* Active Pattern 3D Showcase */}
          <div ref={patternShowcaseRef} className="card" style={{ padding: '14px' }}>
            <div className="review-header-row" style={{ marginBottom: 6 }}>
              <div>
                <span className="phase-badge" style={{ marginBottom: 4 }}>
                  <Sparkles size={11} style={{ marginInlineEnd: 4, verticalAlign: '-1px' }} />
                  {selectedPattern.badge}
                </span>
                <h2 className="feature-title" style={{ fontSize: 17 }}>
                  {selectedPattern.name}
                </h2>
                <p className="feature-desc">{selectedPattern.tagline}</p>
              </div>
              <button
                type="button"
                className="icon-pill-btn compact-pill"
                onClick={handleCopyPattern}
              >
                {copiedPattern ? <Check size={13} /> : <Copy size={13} />}
                <span>{copiedPattern ? t.copiedBtn : t.copyBtn}</span>
              </button>
            </div>

            <Cube3DPreview
              faces={activePatternFaces}
              size={3}
              activeMove={activePatternMove}
              transition={patternTurnAnim}
              durationMs={300}
              interactive
            />

            <div className="scramble-mode-tabs" style={{ margin: '10px 0 8px' }}>
              <button
                type="button"
                className={`mode-tab-btn ${patternMode === 'applied' ? 'active' : ''}`}
                onClick={() => {
                  setIsAnimatingPattern(false);
                  setPatternTurnAnim(null);
                  setPatternMode('applied');
                  setPatternStep(patternMoves.length);
                }}
              >
                {t.finalPatternBtn}
              </button>
              <button
                type="button"
                className={`mode-tab-btn ${patternMode === 'animate' ? 'active' : ''}`}
                onClick={() => {
                  setIsAnimatingPattern(false);
                  setPatternTurnAnim(null);
                  setPatternMode('animate');
                  setPatternStep(0);
                }}
              >
                {t.animatePatternBtn}
              </button>
            </div>

            <div className="alg-strip" dir="ltr">
              {patternMoves.map((mv, idx) => (
                <button
                  key={`${mv}-${idx}`}
                  type="button"
                  className={`alg-chip ${
                    patternMode === 'animate'
                      ? idx < patternStep
                        ? 'done'
                        : idx === patternStep
                          ? 'current'
                          : ''
                      : ''
                  }`}
                  onClick={() => {
                    setIsAnimatingPattern(false);
                    setPatternTurnAnim(null);
                    setPatternMode('animate');
                    setPatternStep(idx);
                  }}
                >
                  {mv}
                </button>
              ))}
            </div>

            {patternMode === 'animate' && (
              <div className="player-controls" style={{ marginTop: 10 }}>
                <button
                  type="button"
                  className="btn-secondary"
                  disabled={patternStep <= 0}
                  onClick={() => {
                    if (patternStep <= 0) return;
                    setIsAnimatingPattern(false);
                    setPatternTurnAnim({
                      fromFaces: patternStates[patternStep],
                      move: invertMove(patternMoves[patternStep - 1]),
                      id: animCounterRef.current++
                    });
                    setPatternStep((s) => s - 1);
                  }}
                >
                  <ChevronLeft size={15} />
                  <span>{t.prevBtn}</span>
                </button>

                <button
                  type="button"
                  className="btn-primary"
                  style={{ minHeight: 44 }}
                  onClick={() => {
                    if (patternStep >= patternMoves.length) {
                      setPatternTurnAnim(null);
                      setPatternStep(0);
                      setIsAnimatingPattern(true);
                    } else {
                      setIsAnimatingPattern((p) => !p);
                    }
                  }}
                >
                  {isAnimatingPattern ? <Pause size={15} /> : <Play size={15} />}
                  <span>
                    {patternStep >= patternMoves.length
                      ? t.replayBtn
                      : isAnimatingPattern
                        ? t.pauseBtn
                        : t.playBtn}
                  </span>
                </button>

                <button
                  type="button"
                  className="btn-secondary"
                  disabled={patternStep >= patternMoves.length}
                  onClick={() => {
                    if (patternStep >= patternMoves.length) return;
                    setIsAnimatingPattern(false);
                    setPatternTurnAnim({
                      fromFaces: patternStates[patternStep],
                      move: patternMoves[patternStep],
                      id: animCounterRef.current++
                    });
                    setPatternStep((s) => s + 1);
                  }}
                >
                  <span>{t.nextBtn}</span>
                  <ChevronRight size={15} />
                </button>
              </div>
            )}
          </div>

          {/* Patterns List */}
          <p className="section-label" style={{ marginBottom: 0 }}>
            {t.patternCollectionLabel(CUBE_PATTERNS.length)}
          </p>
          <div className="patterns-grid">
            {CUBE_PATTERNS.map((pat) => {
              const isSelected = selectedPattern.id === pat.id;
              return (
                <button
                  key={pat.id}
                  type="button"
                  className={`pattern-card ${isSelected ? 'selected' : ''}`}
                  onClick={() => handleSelectPattern(pat)}
                >
                  <div className="pattern-card-top">
                    <strong>{pat.name}</strong>
                    <span className="size-tag-chip" dir="ltr">
                      {pat.badge}
                    </span>
                  </div>
                  <p className="pattern-card-desc">{pat.tagline}</p>
                  <code className="pattern-card-alg" dir="ltr">
                    {pat.alg}
                  </code>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </main>
  );
};
