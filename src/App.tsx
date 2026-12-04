import React, { useEffect, useRef, useState } from 'react';
import { BookOpen, Camera, Check, ChevronDown, Globe, Grid, Home, Shuffle, Timer } from 'lucide-react';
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
import { SUPPORTED_LANGUAGES, useI18n } from './i18n/translations';
import { CameraScanner } from './components/CameraScanner';
import { CubeReview } from './components/CubeReview';
import { NotationGuide } from './components/NotationGuide';
import { RubikTimer } from './components/RubikTimer';
import { SolutionPlayer } from './components/SolutionPlayer';

type Screen = 'home' | 'scan' | 'review' | 'solve' | 'guide' | 'timer';

const CUBE_SIZES: { size: CubeSize; label: string }[] = [
  { size: 2, label: '2×2' },
  { size: 3, label: '3×3' },
  { size: 4, label: '4×4' },
  { size: 5, label: '5×5' }
];

export const App: React.FC = () => {
  const { lang, setLang, t, dir } = useI18n();

  const [size, setSize] = useState<CubeSize>(3);
  const [screen, setScreen] = useState<Screen>('home');
  const [prevScreen, setPrevScreen] = useState<Screen>('home');
  const [langOpen, setLangOpen] = useState(false);

  const [faces, setFaces] = useState<CubeFaces>(() => createSolvedCube(3));
  const [capturedFaces, setCapturedFaces] = useState<Record<FaceId, CapturedFace> | null>(null);
  const [partialCapture, setPartialCapture] = useState<Partial<Record<FaceId, CapturedFace>>>({});
  const [rescanTarget, setRescanTarget] = useState<FaceId | undefined>(undefined);
  const [confidence, setConfidence] = useState<Record<FaceId, number[]> | null>(null);
  const [solveError, setSolveError] = useState<string | null>(null);
  const [solution, setSolution] = useState<SolveResult | null>(null);

  const langMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!langOpen) return;
    const handleOutside = (e: PointerEvent) => {
      if (langMenuRef.current && !langMenuRef.current.contains(e.target as Node)) {
        setLangOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLangOpen(false);
    };
    document.addEventListener('pointerdown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('pointerdown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [langOpen]);

  const activeLangMeta =
    SUPPORTED_LANGUAGES.find((item) => item.code === lang) ?? SUPPORTED_LANGUAGES[0];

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
      setSolveError(err instanceof Error ? err.message : t.unableToSolve);
    }
  };

  return (
    <div className="app-viewport" dir={dir}>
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
            <span className="brand-title">{t.appTitle}</span>
          </div>

          <div className="topbar-actions">
            {screen !== 'home' && (
              <button
                type="button"
                className="icon-pill-btn compact-pill"
                onClick={() => setScreen('home')}
                aria-label={t.homeBtn}
                title={t.homeBtn}
              >
                <Home size={14} />
                <span className="pill-label-hide-xs">{t.homeBtn}</span>
              </button>
            )}

            <div className="lang-switcher" ref={langMenuRef}>
              <button
                type="button"
                className={`icon-pill-btn compact-pill ${langOpen ? 'active' : ''}`}
                aria-haspopup="menu"
                aria-expanded={langOpen}
                aria-label={t.languageLabel}
                onClick={() => setLangOpen((o) => !o)}
              >
                <Globe size={14} />
                <span>{activeLangMeta.short}</span>
                <ChevronDown size={12} />
              </button>

              {langOpen && (
                <div className="lang-menu" role="menu" aria-label={t.languageLabel}>
                  {SUPPORTED_LANGUAGES.map((opt) => {
                    const selected = opt.code === lang;
                    return (
                      <button
                        key={opt.code}
                        type="button"
                        role="menuitemradio"
                        aria-checked={selected}
                        className={`lang-option ${selected ? 'selected' : ''}`}
                        onClick={() => {
                          setLang(opt.code);
                          setLangOpen(false);
                        }}
                      >
                        <span className="lang-option-code">{opt.short}</span>
                        <span className="lang-option-name">{opt.label}</span>
                        {selected && <Check size={14} strokeWidth={2.6} />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <button
              type="button"
              className={`icon-pill-btn compact-pill ${screen === 'guide' ? 'active' : ''}`}
              onClick={openGuide}
              aria-label={t.notationBtn}
              title={t.notationBtn}
            >
              <BookOpen size={14} />
              <span className="pill-label-hide-xs">{t.notationBtn}</span>
            </button>
          </div>
        </header>

        {/* Active Screen */}
        {screen === 'home' && (
          <main className="screen-body screen-enter">
            <div className="card card-stagger-1">
              <p className="section-label">{t.homeEyebrow}</p>
              <h1 className="hero-title">{t.homeTitle}</h1>
              <p className="muted-text">{t.homeDesc}</p>
            </div>

            <div className="card card-stagger-2">
              <p className="section-label">{t.selectSize}</p>
              <div className="size-grid">
                {CUBE_SIZES.map((item) => (
                  <button
                    key={item.size}
                    type="button"
                    className={`size-btn ${size === item.size ? 'selected' : ''}`}
                    onClick={() => selectSize(item.size)}
                  >
                    <strong>{item.label}</strong>
                    <span>{t.sizeTags[item.size]}</span>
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
              {t.scanSixSides(size)}
            </button>

            <div className="btn-row card-stagger-3">
              <button type="button" className="btn-secondary" onClick={handleManualPaint}>
                <Grid size={16} />
                {t.manualPaint}
              </button>
              <button type="button" className="btn-secondary" onClick={handleDemoScramble}>
                <Shuffle size={16} />
                {t.demoScramble}
              </button>
            </div>

            <button
              type="button"
              className="btn-secondary timer-entry-btn card-stagger-4"
              onClick={() => {
                setSolveError(null);
                setScreen('timer');
              }}
            >
              <Timer size={17} />
              <span>{t.rubikTimerBtn}</span>
              <span className="timer-entry-badge">Ao5 · Ao12</span>
            </button>

            <div className="card card-stagger-4" style={{ padding: 14 }}>
              <p className="section-label">{t.howItWorks}</p>
              <ol
                style={{
                  margin: 0,
                  paddingInlineStart: 18,
                  fontSize: 13,
                  lineHeight: 1.6,
                  color: '#475569'
                }}
              >
                <li>{t.howSteps[0]}</li>
                <li>{t.howSteps[1]}</li>
                <li>{t.howSteps[2]}</li>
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

        {screen === 'timer' && (
          <RubikTimer
            initialSize={size}
            onSizeChange={(nextSize) => setSize(nextSize)}
          />
        )}
      </div>

      <span className="desktop-badge">{t.desktopBadge}</span>
    </div>
  );
};

export default App;
