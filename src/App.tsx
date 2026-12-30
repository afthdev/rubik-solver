import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Camera,
  ChevronRight,
  Gamepad2,
  GraduationCap,
  Grid,
  Heart,
  History,
  Home,
  Menu,
  RotateCcw,
  RotateCw,
  Settings,
  Shuffle,
  Timer,
  X
} from 'lucide-react';
import { applyMove, applyMoves, cloneCube, createSolvedCube, generateScramble } from './cube/engine';
import { solveCube } from './cube/solver';
import {
  CapturedFace,
  CubeFaces,
  CubeSize,
  FACE_ORDER,
  FaceId,
  SolveResult
} from './cube/types';
import {
  loadScanHistory,
  mergeRecentSolves,
  RecentSolveItem,
  saveScanHistory,
  ScanSolveEntry
} from './history/solveHistory';
import { useI18n } from './i18n/translations';
import { mergeAndAnalyzeSixFaces } from './ocr/colorAnalyzer';
import { loadSavedSolves, saveSolves, TimerSolve } from './timer/stats';
import { CameraScanner } from './components/CameraScanner';
import { Cube3DPreview, CubeTurnTransition } from './components/Cube3DPreview';
import { CubeReview } from './components/CubeReview';
import { NotationGuide } from './components/NotationGuide';
import { RecentHistory } from './components/RecentHistory';
import { RubikPlayground } from './components/RubikPlayground';
import { RubikTimer } from './components/RubikTimer';
import { RubikTraining } from './components/RubikTraining';
import { SettingsScreen, ThemeMode } from './components/SettingsScreen';
import { SolutionPlayer } from './components/SolutionPlayer';

type Screen =
  | 'home'
  | 'scan'
  | 'review'
  | 'solve'
  | 'guide'
  | 'timer'
  | 'training'
  | 'playground'
  | 'history'
  | 'settings';

const HERO_TWIST_SEQ = ['R', 'U', "R'", "U'", "F'", 'L', 'D2', "B'"];

const CUBE_SIZES: { size: CubeSize; label: string }[] = [
  { size: 2, label: '2×2' },
  { size: 3, label: '3×3' },
  { size: 4, label: '4×4' },
  { size: 5, label: '5×5' }
];

const THEME_STORAGE_KEY = 'play-rubik-theme';

function loadInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'light';
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
    if (window.matchMedia?.('(prefers-color-scheme: dark)').matches) return 'dark';
  } catch {
    // Ignore storage access errors
  }
  return 'light';
}

export const App: React.FC = () => {
  const { t, dir } = useI18n();

  const [theme, setTheme] = useState<ThemeMode>(loadInitialTheme);
  const [size, setSize] = useState<CubeSize>(3);
  const [screen, setScreen] = useState<Screen>('home');
  const [prevScreen, setPrevScreen] = useState<Screen>('home');
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [faces, setFaces] = useState<CubeFaces>(() => createSolvedCube(3));
  const [capturedFaces, setCapturedFaces] = useState<Record<FaceId, CapturedFace> | null>(null);
  const [partialCapture, setPartialCapture] = useState<Partial<Record<FaceId, CapturedFace>>>({});
  const [rescanTarget, setRescanTarget] = useState<FaceId | undefined>(undefined);
  const [confidence, setConfidence] = useState<Record<FaceId, number[]> | null>(null);
  const [solveError, setSolveError] = useState<string | null>(null);
  const [solution, setSolution] = useState<SolveResult | null>(null);

  const [scanHistory, setScanHistory] = useState<ScanSolveEntry[]>(loadScanHistory);
  const [timerSolves, setTimerSolves] = useState<TimerSolve[]>(loadSavedSolves);
  const [timerInitialScramble, setTimerInitialScramble] = useState<string[] | null>(null);

  // Interactive landing hero 3D cube state
  const [heroCube, setHeroCube] = useState<CubeFaces>(() => createSolvedCube(3));
  const [heroTurnAnim, setHeroTurnAnim] = useState<CubeTurnTransition | null>(null);
  const [heroMoveIdx, setHeroMoveIdx] = useState(0);
  const [heroCelebrate, setHeroCelebrate] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage access errors
    }
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.theme = theme;
      const metaTheme = document.querySelector('meta[name="theme-color"]');
      if (metaTheme) {
        metaTheme.setAttribute('content', theme === 'dark' ? '#0b1120' : '#FAFAFA');
      }
    }
  }, [theme]);

  useEffect(() => {
    saveScanHistory(scanHistory);
  }, [scanHistory]);

  useEffect(() => {
    saveSolves(timerSolves);
  }, [timerSolves]);

  useEffect(() => {
    if (!drawerOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [drawerOpen]);

  const recentSolves = useMemo(
    () => mergeRecentSolves(scanHistory, timerSolves),
    [scanHistory, timerSolves]
  );

  const navigateTo = (next: Screen) => {
    if (next === 'timer') {
      setTimerInitialScramble(null);
    }
    if (next !== screen) {
      setPrevScreen(screen);
      setScreen(next);
    }
    setDrawerOpen(false);
  };

  const handleOpenTimerWithScramble = (nextSize: CubeSize, nextScramble: string[]) => {
    setSize(nextSize);
    setTimerInitialScramble(nextScramble);
    setPrevScreen(screen);
    setScreen('timer');
    setDrawerOpen(false);
  };

  const handleHeroScramble = () => {
    const scrambleMoves = generateScramble(size);
    const mixed = applyMoves(createSolvedCube(size), size, scrambleMoves);
    const lastMove = scrambleMoves[scrambleMoves.length - 1];
    const prevState =
      scrambleMoves.length > 1
        ? applyMoves(createSolvedCube(size), size, scrambleMoves.slice(0, -1))
        : createSolvedCube(size);
    setHeroTurnAnim({
      fromFaces: prevState,
      move: lastMove,
      id: Date.now()
    });
    setHeroCube(mixed);
    setHeroCelebrate(true);
    window.setTimeout(() => setHeroCelebrate(false), 700);
  };

  const handleHeroTwist = () => {
    const move = HERO_TWIST_SEQ[heroMoveIdx % HERO_TWIST_SEQ.length];
    const nextFaces = applyMove(heroCube, size, move);
    setHeroTurnAnim({
      fromFaces: heroCube,
      move,
      id: Date.now() + heroMoveIdx
    });
    setHeroCube(nextFaces);
    setHeroMoveIdx((i) => i + 1);
  };

  const handleHeroReset = () => {
    setHeroTurnAnim(null);
    setHeroCelebrate(false);
    setHeroCube(createSolvedCube(size));
    setHeroMoveIdx(0);
  };

  const selectSize = (nextSize: CubeSize) => {
    setSize(nextSize);
    setFaces(createSolvedCube(nextSize));
    setHeroTurnAnim(null);
    setHeroCelebrate(false);
    setHeroCube(createSolvedCube(nextSize));
    setHeroMoveIdx(0);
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
    setDrawerOpen(false);
  };

  const handleStartScan = (targetFace?: FaceId) => {
    setSolveError(null);
    setRescanTarget(targetFace);
    setScreen('scan');
    setDrawerOpen(false);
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
      const entry: ScanSolveEntry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        source: 'scan',
        size,
        initialFaces: cloneCube(faces),
        solution: res,
        createdAt: Date.now()
      };
      setScanHistory((prev) => [entry, ...prev]);
      setSolution(res);
      setScreen('solve');
    } catch (err) {
      setSolveError(err instanceof Error ? err.message : t.unableToSolve);
    }
  };

  const handleOpenScanEntry = (entry: ScanSolveEntry) => {
    setSize(entry.size);
    setFaces(cloneCube(entry.initialFaces));
    setSolution(entry.solution);
    setSolveError(null);
    setScreen('solve');
  };

  const handleDeleteHistoryItem = (item: RecentSolveItem) => {
    if (item.source === 'scan') {
      setScanHistory((prev) => prev.filter((e) => e.id !== item.id));
    } else {
      setTimerSolves((prev) => prev.filter((s) => s.id !== item.id));
    }
  };

  const handleClearHistory = () => {
    setScanHistory([]);
    setTimerSolves([]);
  };

  return (
    <div className="app-viewport" dir={dir} data-theme={theme}>
      <div className="phone-shell">
        <a href="#main-content" className="skip-link">
          Skip to content
        </a>

        {/* Top Minimalist Header */}
        <header className="topbar">
          <div className="topbar-start">
            <button
              type="button"
              className="icon-square-btn"
              onClick={() => setDrawerOpen(true)}
              aria-label={t.menuAria}
              title={t.menuAria}
            >
              <Menu size={18} />
            </button>

            <button
              type="button"
              className="brand"
              onClick={() => navigateTo('home')}
            >
              <div className="brand-mark" aria-hidden="true">
                <span style={{ background: '#F8FAFC' }} />
                <span style={{ background: '#DC2626' }} />
                <span style={{ background: '#16A34A' }} />
                <span style={{ background: '#2563EB' }} />
              </div>
              <span className="brand-title">{t.appTitle}</span>
            </button>
          </div>

          <div className="topbar-actions">
            {screen === 'home' ? (
              <>
                <button
                  type="button"
                  className="icon-square-btn"
                  onClick={() => navigateTo('history')}
                  aria-label={t.recentSolvesTitle}
                  title={t.recentSolvesTitle}
                >
                  <History size={17} />
                </button>

                <button
                  type="button"
                  className="icon-square-btn"
                  onClick={openGuide}
                  aria-label={t.notationBtn}
                  title={t.notationBtn}
                >
                  <BookOpen size={17} />
                </button>
              </>
            ) : (
              <button
                type="button"
                className="icon-pill-btn compact-pill"
                onClick={() => navigateTo('home')}
                aria-label={t.homeBtn}
                title={t.homeBtn}
              >
                <Home size={14} />
                <span className="pill-label-hide-xs">{t.homeBtn}</span>
              </button>
            )}
          </div>
        </header>

        {/* Active Screen */}
        <div id="main-content" className="screen-viewport" tabIndex={-1}>
        {screen === 'home' && (
          <main className="screen-body screen-enter">
            {/* Minimalist Interactive 3D Rubik's Cube */}
            <div className="card hero-cube-card card-stagger-1">
              <Cube3DPreview
                faces={heroCube}
                size={size}
                transition={heroTurnAnim}
                durationMs={280}
                interactive
                celebrate={heroCelebrate}
              />

              <div className="hero-action-bar">
                <button
                  type="button"
                  className="btn-primary hero-scramble-btn"
                  onClick={handleHeroScramble}
                >
                  <Shuffle size={15} />
                  <span>{t.heroScrambleBtn}</span>
                </button>
                <button
                  type="button"
                  className="btn-secondary hero-sub-btn"
                  onClick={handleHeroTwist}
                >
                  <RotateCw size={14} />
                  <span>{t.heroPatternCycleBtn}</span>
                </button>
                <button
                  type="button"
                  className="icon-square-btn hero-reset-square"
                  onClick={handleHeroReset}
                  aria-label={t.resetSolvedBtn}
                  title={t.resetSolvedBtn}
                >
                  <RotateCcw size={15} />
                </button>
              </div>
            </div>

            {/* Grouped Features Section */}
            <section className="features-group card-stagger-2" aria-label={t.featuresGroupLabel}>
              <div className="features-group-header">
                <p className="section-label" style={{ margin: 0 }}>
                  {t.featuresGroupLabel}
                </p>
                <span className="features-count-pill" dir="ltr">
                  4
                </span>
              </div>

              {/* Feature 1: Solve Rubik */}
              <div className="card feature-block">
                <div className="feature-block-head">
                  <div className="feature-icon-box">
                    <Camera size={18} />
                  </div>
                  <div className="feature-head-text">
                    <h2 className="feature-title">{t.solveRubikTitle}</h2>
                    <p className="feature-desc">{t.solveRubikDesc}</p>
                  </div>
                </div>

                <div>
                  <p className="section-label" style={{ marginBottom: 8 }}>
                    {t.selectSize}
                  </p>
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
                  className="btn-primary"
                  onClick={() => {
                    setPartialCapture({});
                    handleStartScan();
                  }}
                >
                  <Camera size={18} />
                  <span>{t.scanSixSides(size)}</span>
                </button>

                <div className="btn-row">
                  <button type="button" className="btn-secondary" onClick={handleManualPaint}>
                    <Grid size={16} />
                    <span>{t.manualPaint}</span>
                  </button>
                  <button type="button" className="btn-secondary" onClick={handleDemoScramble}>
                    <Shuffle size={16} />
                    <span>{t.demoScramble}</span>
                  </button>
                </div>
              </div>

              {/* Feature 2: Rubik Training */}
              <button
                type="button"
                className="card feature-action-card"
                onClick={() => navigateTo('training')}
              >
                <div className="feature-block-head" style={{ margin: 0 }}>
                  <div className="feature-icon-box training">
                    <GraduationCap size={18} />
                  </div>
                  <div className="feature-head-text">
                    <div className="feature-title-row">
                      <h2 className="feature-title">{t.rubikTrainingBtn}</h2>
                      <span className="timer-entry-badge" dir="ltr">
                        CFOP · OLL · PLL
                      </span>
                    </div>
                    <p className="feature-desc">{t.rubikTrainingDesc}</p>
                  </div>
                  <ChevronRight size={18} className="feature-chevron" />
                </div>
              </button>

              {/* Feature 3: Rubik Playground */}
              <button
                type="button"
                className="card feature-action-card"
                onClick={() => navigateTo('playground')}
              >
                <div className="feature-block-head" style={{ margin: 0 }}>
                  <div className="feature-icon-box playground">
                    <Gamepad2 size={18} />
                  </div>
                  <div className="feature-head-text">
                    <div className="feature-title-row">
                      <h2 className="feature-title">{t.rubikPlaygroundBtn}</h2>
                      <span className="timer-entry-badge" dir="ltr">
                        Shake · Patterns
                      </span>
                    </div>
                    <p className="feature-desc">{t.rubikPlaygroundDesc}</p>
                  </div>
                  <ChevronRight size={18} className="feature-chevron" />
                </div>
              </button>

              {/* Feature 4: Rubik Timer */}
              <button
                type="button"
                className="card feature-action-card"
                onClick={() => navigateTo('timer')}
              >
                <div className="feature-block-head" style={{ margin: 0 }}>
                  <div className="feature-icon-box timer">
                    <Timer size={18} />
                  </div>
                  <div className="feature-head-text">
                    <div className="feature-title-row">
                      <h2 className="feature-title">{t.rubikTimerBtn}</h2>
                      <span className="timer-entry-badge" dir="ltr">
                        Ao5 · Ao12
                      </span>
                    </div>
                    <p className="feature-desc">{t.rubikTimerDesc}</p>
                  </div>
                  <ChevronRight size={18} className="feature-chevron" />
                </div>
              </button>
            </section>

            <div className="card card-stagger-3" style={{ padding: 14 }}>
              <p className="section-label">{t.howItWorks}</p>
              <ol
                style={{
                  margin: 0,
                  paddingInlineStart: 18,
                  fontSize: 13,
                  lineHeight: 1.6,
                  color: 'var(--text-secondary)'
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
            key={timerInitialScramble ? timerInitialScramble.join('-') : 'default-timer'}
            initialSize={size}
            initialScramble={timerInitialScramble}
            onSizeChange={(nextSize) => setSize(nextSize)}
            solves={timerSolves}
            onSolvesChange={setTimerSolves}
          />
        )}

        {screen === 'training' && <RubikTraining onBack={() => navigateTo('home')} />}

        {screen === 'playground' && (
          <RubikPlayground
            initialSize={size}
            onBack={() => navigateTo('home')}
            onOpenTimerWithScramble={handleOpenTimerWithScramble}
          />
        )}

        {screen === 'history' && (
          <RecentHistory
            items={recentSolves}
            onBack={() => setScreen('home')}
            onOpenScanSolve={handleOpenScanEntry}
            onDeleteItem={handleDeleteHistoryItem}
            onClearAll={handleClearHistory}
          />
        )}

        {screen === 'settings' && (
          <SettingsScreen
            theme={theme}
            onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
            onBack={() => setScreen(prevScreen === 'settings' ? 'home' : prevScreen)}
          />
        )}
        </div>

        {/* Persistent Footer (hidden in live camera scanner so viewfinder has max space) */}
        {screen !== 'scan' && (
          <footer className="app-footer">
            <span>{t.madeByFooter}</span>
          </footer>
        )}

        {/* Navigation Drawer */}
        {drawerOpen && (
          <div
            className="drawer-backdrop"
            onClick={() => setDrawerOpen(false)}
            role="presentation"
          >
            <aside
              className="drawer-panel"
              role="dialog"
              aria-modal="true"
              aria-label={t.menuAria}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="drawer-header">
                <div className="brand">
                  <div className="brand-mark" aria-hidden="true">
                    <span style={{ background: '#F8FAFC' }} />
                    <span style={{ background: '#DC2626' }} />
                    <span style={{ background: '#16A34A' }} />
                    <span style={{ background: '#2563EB' }} />
                  </div>
                  <span className="brand-title">{t.appTitle}</span>
                </div>
                <button
                  type="button"
                  className="icon-square-btn"
                  onClick={() => setDrawerOpen(false)}
                  aria-label={t.closeMenuAria}
                >
                  <X size={18} />
                </button>
              </div>

              <div className="drawer-body">
                <p className="section-label" style={{ paddingInline: 8 }}>
                  {t.drawerFeatures}
                </p>

                <button
                  type="button"
                  className={`drawer-nav-item ${screen === 'home' ? 'active' : ''}`}
                  onClick={() => navigateTo('home')}
                >
                  <Camera size={17} />
                  <span>{t.solveRubikTitle}</span>
                </button>

                <button
                  type="button"
                  className={`drawer-nav-item ${screen === 'training' ? 'active' : ''}`}
                  onClick={() => navigateTo('training')}
                >
                  <GraduationCap size={17} />
                  <span>{t.rubikTrainingBtn}</span>
                </button>

                <button
                  type="button"
                  className={`drawer-nav-item ${screen === 'playground' ? 'active' : ''}`}
                  onClick={() => navigateTo('playground')}
                >
                  <Gamepad2 size={17} />
                  <span>{t.rubikPlaygroundBtn}</span>
                </button>

                <button
                  type="button"
                  className={`drawer-nav-item ${screen === 'timer' ? 'active' : ''}`}
                  onClick={() => navigateTo('timer')}
                >
                  <Timer size={17} />
                  <span>{t.rubikTimerBtn}</span>
                </button>

                <div className="drawer-divider" />

                <p className="section-label" style={{ paddingInline: 8 }}>
                  {t.drawerPrefs}
                </p>

                <button
                  type="button"
                  className={`drawer-nav-item ${screen === 'settings' ? 'active' : ''}`}
                  onClick={() => navigateTo('settings')}
                >
                  <Settings size={17} />
                  <span>{t.settingsTitle}</span>
                </button>
              </div>

              <div className="drawer-donate-section">
                <div className="drawer-donate-card">
                  <div className="drawer-donate-head">
                    <div className="drawer-donate-title-row">
                      <Heart size={14} className="drawer-donate-icon" />
                      <strong>{t.drawerDonateTitle}</strong>
                    </div>
                    <span className="drawer-donate-badge">{t.drawerDonateBadge}</span>
                  </div>
                  <p className="drawer-donate-desc">{t.drawerDonateDesc}</p>
                </div>
              </div>

              <div className="drawer-footer">
                <span>{t.appTitle}</span>
                <strong>afthdev.ai</strong>
              </div>
            </aside>
          </div>
        )}
      </div>

      <span className="desktop-badge">{t.desktopBadge}</span>
    </div>
  );
};

export default App;
