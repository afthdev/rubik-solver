import React, { useState } from 'react';
import { BookOpen, Camera, Grid, Shuffle } from 'lucide-react';
import { applyMoves, createSolvedCube, generateScramble } from './cube/engine';
import { solveCube } from './cube/solver';
import {
  CapturedFace,
  CubeFaces,
  CubeSize,
  FACE_ORDER,
  FaceId,
  SolveResult
} from './cube/types';
import { mergeAndAnalyzeSixFaces } from './ocr/colorAnalyzer';
import { CameraScanner } from './components/CameraScanner';
import { CubeReview } from './components/CubeReview';
import { NotationGuide } from './components/NotationGuide';
import { SolutionPlayer } from './components/SolutionPlayer';

type Screen = 'home' | 'scan' | 'review' | 'solve' | 'guide';

const CUBE_SIZES: { size: CubeSize; label: string; tag: string }[] = [
  { size: 2, label: '2×2', tag: 'Pocket' },
  { size: 3, label: '3×3', tag: 'Classic' },
  { size: 4, label: '4×4', tag: 'Revenge' },
  { size: 5, label: '5×5', tag: 'Professor' }
];

export const App: React.FC = () => {
  const [size, setSize] = useState<CubeSize>(3);
  const [screen, setScreen] = useState<Screen>('home');
  const [prevScreen, setPrevScreen] = useState<Screen>('home');

  const [faces, setFaces] = useState<CubeFaces>(() => createSolvedCube(3));
  const [capturedFaces, setCapturedFaces] = useState<Record<FaceId, CapturedFace> | null>(null);
  const [partialCapture, setPartialCapture] = useState<Partial<Record<FaceId, CapturedFace>>>({});
  const [rescanTarget, setRescanTarget] = useState<FaceId | undefined>(undefined);
  const [confidence, setConfidence] = useState<Record<FaceId, number[]> | null>(null);
  const [solveError, setSolveError] = useState<string | null>(null);
  const [solution, setSolution] = useState<SolveResult | null>(null);

  const selectSize = (nextSize: CubeSize) => {
    setSize(nextSize);
    setFaces(createSolvedCube(nextSize));
    setCapturedFaces(null);
    setPartialCapture({});
    setConfidence(null);
    setSolveError(null);
    setSolution(null);
  };

  const openGuide = () => {
    if (screen === 'guide') {
      setScreen(prevScreen);
    } else {
      setPrevScreen(screen);
      setScreen('guide');
    }
  };

  const handleStartScan = (targetFace?: FaceId) => {
    setSolveError(null);
    setRescanTarget(targetFace);
    setScreen('scan');
  };

  const handleScanComplete = (allSix: Record<FaceId, CapturedFace>) => {
    setCapturedFaces(allSix);
    setPartialCapture(allSix);
    const merged = mergeAndAnalyzeSixFaces(allSix, size);
    setFaces(merged.faces);
    setConfidence(merged.confidence);
    setSolveError(null);
    setScreen('review');
  };

  const handleSwitchManualFromScan = (partial: Partial<Record<FaceId, CapturedFace>>) => {
    setPartialCapture(partial);
    const base = createSolvedCube(size);
    for (const f of FACE_ORDER) {
      if (partial[f]) {
        base[f] = [...partial[f]!.colors];
      }
    }
    setFaces(base);
    setConfidence(null);
    setSolveError(null);
    setScreen('review');
  };

  const handleDemoScramble = () => {
    const scramble = generateScramble(size);
    const mixed = applyMoves(createSolvedCube(size), size, scramble);
    setFaces(mixed);
    setCapturedFaces(null);
    setConfidence(null);
    setSolveError(null);
    setScreen('review');
  };

  const handleManualPaint = () => {
    setFaces(createSolvedCube(size));
    setCapturedFaces(null);
    setConfidence(null);
    setSolveError(null);
    setScreen('review');
  };

  const handleRebalance = () => {
    if (!capturedFaces) return;
    const merged = mergeAndAnalyzeSixFaces(capturedFaces, size);
    setFaces(merged.faces);
    setConfidence(merged.confidence);
    setSolveError(null);
  };

  const handleSolve = () => {
    try {
      setSolveError(null);
      const res = solveCube(faces, size);
      setSolution(res);
      setScreen('solve');
    } catch (err) {
      setSolveError(
        err instanceof Error ? err.message : 'Unable to solve this cube state.'
      );
    }
  };

  return (
    <div className="app-viewport">
      <div className="phone-shell">
        {/* Top Minimalist Header */}
        <header className="topbar">
          <div
            className="brand"
            role="button"
            tabIndex={0}
            style={{ cursor: 'pointer' }}
            onClick={() => setScreen('home')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') setScreen('home');
            }}
          >
            <div className="brand-mark" aria-hidden="true">
              <span style={{ background: '#F8FAFC' }} />
              <span style={{ background: '#DC2626' }} />
              <span style={{ background: '#16A34A' }} />
              <span style={{ background: '#2563EB' }} />
            </div>
            <span className="brand-title">Rubik Solver</span>
          </div>

          <div className="topbar-actions">
            {screen !== 'home' && (
              <button
                type="button"
                className="icon-pill-btn"
                onClick={() => setScreen('home')}
              >
                Home
              </button>
            )}
            <button
              type="button"
              className={`icon-pill-btn ${screen === 'guide' ? 'active' : ''}`}
              onClick={openGuide}
            >
              <BookOpen size={14} />
              Notation
            </button>
          </div>
        </header>

        {/* Active Screen */}
        {screen === 'home' && (
          <main className="screen-body screen-enter">
            <div className="card card-stagger-1">
              <p className="section-label">Mobile Camera Cube Solver</p>
              <h1 className="hero-title">Scan 6 sides. Solve step by step.</h1>
              <p className="muted-text">
                Point your phone camera at each face to capture colors, merge all 6
                sides, and get a clean algorithm to solve it yourself.
              </p>
            </div>

            <div className="card card-stagger-2">
              <p className="section-label">Select Cube Size</p>
              <div className="size-grid">
                {CUBE_SIZES.map((item) => (
                  <button
                    key={item.size}
                    type="button"
                    className={`size-btn ${size === item.size ? 'selected' : ''}`}
                    onClick={() => selectSize(item.size)}
                  >
                    <strong>{item.label}</strong>
                    <span>{item.tag}</span>
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              className="btn-primary card-stagger-3"
              onClick={() => {
                setPartialCapture({});
                handleStartScan();
              }}
            >
              <Camera size={18} />
              Scan 6 Sides ({size}×{size})
            </button>

            <div className="btn-row card-stagger-3">
              <button type="button" className="btn-secondary" onClick={handleManualPaint}>
                <Grid size={16} />
                Manual Paint
              </button>
              <button type="button" className="btn-secondary" onClick={handleDemoScramble}>
                <Shuffle size={16} />
                Demo Scramble
              </button>
            </div>

            <div className="card card-stagger-4" style={{ padding: 14 }}>
              <p className="section-label">How It Works</p>
              <ol
                style={{
                  margin: 0,
                  paddingLeft: 18,
                  fontSize: 13,
                  lineHeight: 1.6,
                  color: '#475569'
                }}
              >
                <li>Capture all 6 sides (F → R → B → L → U → D) using the OCR grid.</li>
                <li>Review the merged cube and tap any sticker if lighting caused a misread.</li>
                <li>Follow the visual 3D step-by-step moves to solve on your own.</li>
              </ol>
            </div>
          </main>
        )}

        {screen === 'scan' && (
          <CameraScanner
            size={size}
            initialCaptured={partialCapture}
            initialFace={rescanTarget}
            onComplete={handleScanComplete}
            onSwitchManual={handleSwitchManualFromScan}
          />
        )}

        {screen === 'review' && (
          <CubeReview
            size={size}
            faces={faces}
            confidence={confidence}
            hasRawSamples={Boolean(capturedFaces)}
            solveError={solveError}
            onChangeFaces={(next) => {
              setFaces(next);
              setSolveError(null);
            }}
            onRescanFace={(face) => handleStartScan(face)}
            onRebalance={handleRebalance}
            onSolve={handleSolve}
          />
        )}

        {screen === 'solve' && solution && (
          <SolutionPlayer
            initialFaces={faces}
            solution={solution}
            onBackToReview={() => setScreen('review')}
            onOpenNotation={openGuide}
          />
        )}

        {screen === 'guide' && <NotationGuide onBack={() => setScreen(prevScreen)} />}
      </div>

      <span className="desktop-badge">
        Mobile-first viewport · Requires phone camera for live OCR scanning
      </span>
    </div>
  );
};

export default App;
