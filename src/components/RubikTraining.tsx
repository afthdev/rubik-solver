import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  GraduationCap,
  Layers,
  Pause,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  X
} from 'lucide-react';
import { applyMoves, invertMove } from '../cube/engine';
import { CubeFaces } from '../cube/types';
import { useI18n } from '../i18n/translations';
import {
  BEGINNER_STEPS,
  CFOP_STAGES,
  createSetupStateForAlg,
  F2L_CASES,
  OLL_CASES,
  OllCase,
  OllGroup,
  PLL_CASES,
  PllCase,
  PllGroup,
  splitAlg
} from '../training/trainingData';
import { Cube3DPreview, CubeTurnTransition } from './Cube3DPreview';
import { OllDiagram, PllDiagram } from './OllPllDiagram';

interface RubikTrainingProps {
  onBack: () => void;
}

type TrainingTab = 'roadmap' | 'f2l' | 'oll' | 'pll';

interface PracticeTarget {
  kind: 'method' | 'oll' | 'pll';
  title: string;
  subtitle: string;
  alg: string;
  tip?: string;
}

const OLL_GROUPS: ('all' | '2look' | OllGroup)[] = [
  'all',
  '2look',
  'OCLL',
  'Dot',
  'Line',
  'T',
  'Square',
  'C',
  'W',
  'P',
  'Fish',
  'Knight',
  'Bolt',
  'Awkward',
  'Corners'
];

const PLL_GROUPS: ('all' | '2look' | PllGroup)[] = [
  'all',
  '2look',
  'Edges',
  'Corners',
  'Adjacent',
  'Diagonal',
  'G-Perms'
];

export const RubikTraining: React.FC<RubikTrainingProps> = ({ onBack }) => {
  const { t } = useI18n();

  const [tab, setTab] = useState<TrainingTab>('roadmap');
  const [roadmapTrack, setRoadmapTrack] = useState<'beginner' | 'cfop'>('beginner');
  const [ollFilter, setOllFilter] = useState<'all' | '2look' | OllGroup>('all');
  const [pllFilter, setPllFilter] = useState<'all' | '2look' | PllGroup>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Interactive 3D Practice Modal State
  const [practice, setPractice] = useState<PracticeTarget | null>(null);
  const [stepIdx, setStepIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [turnAnim, setTurnAnim] = useState<CubeTurnTransition | null>(null);
  const animCounterRef = useRef(1);
  const practiceStripRef = useRef<HTMLDivElement | null>(null);

  const practiceMoves = useMemo(
    () => (practice ? splitAlg(practice.alg) : []),
    [practice]
  );

  const practiceStates = useMemo(() => {
    if (!practice) return [] as CubeFaces[];
    const setup = createSetupStateForAlg(practice.alg);
    const list: CubeFaces[] = [setup];
    let cur = setup;
    for (const mv of practiceMoves) {
      cur = applyMoves(cur, 3, [mv]);
      list.push(cur);
    }
    return list;
  }, [practice, practiceMoves]);

  useEffect(() => {
    if (!isPlaying || !practice) return;
    if (stepIdx >= practiceMoves.length) {
      setIsPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setTurnAnim({
        fromFaces: practiceStates[stepIdx],
        move: practiceMoves[stepIdx],
        id: animCounterRef.current++
      });
      setStepIdx((s) => s + 1);
    }, 820);
    return () => window.clearTimeout(timer);
  }, [isPlaying, practice, stepIdx, practiceMoves, practiceStates]);

  useEffect(() => {
    if (!practice) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsPlaying(false);
        setPractice(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [practice]);

  useEffect(() => {
    if (!practice) return;
    const activeChip = practiceStripRef.current?.querySelector('.alg-chip.current');
    if (activeChip && typeof activeChip.scrollIntoView === 'function') {
      activeChip.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [stepIdx, practice]);

  const openPractice = (target: PracticeTarget) => {
    setIsPlaying(false);
    setTurnAnim(null);
    setStepIdx(0);
    setPractice(target);
  };

  const handleCopyAlg = async (id: string, alg: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    try {
      await navigator.clipboard?.writeText(alg);
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId((cur) => (cur === id ? null : cur));
      }, 1500);
    } catch {
      // Clipboard unavailable
    }
  };

  const filteredOlls = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return OLL_CASES.filter((item) => {
      if (ollFilter === '2look' && !item.twoLook) return false;
      if (ollFilter !== 'all' && ollFilter !== '2look' && item.group !== ollFilter) return false;
      if (!q) return true;
      return (
        item.id.toLowerCase().includes(q) ||
        item.name.toLowerCase().includes(q) ||
        item.alg.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q)
      );
    });
  }, [ollFilter, searchQuery]);

  const filteredPlls = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return PLL_CASES.filter((item) => {
      if (pllFilter === '2look' && !item.twoLook) return false;
      if (pllFilter !== 'all' && pllFilter !== '2look' && item.group !== pllFilter) return false;
      if (!q) return true;
      return (
        item.id.toLowerCase().includes(q) ||
        item.name.toLowerCase().includes(q) ||
        item.alg.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q)
      );
    });
  }, [pllFilter, searchQuery]);

  const handleStepNext = () => {
    if (!practice || stepIdx >= practiceMoves.length) return;
    setIsPlaying(false);
    setTurnAnim({
      fromFaces: practiceStates[stepIdx],
      move: practiceMoves[stepIdx],
      id: animCounterRef.current++
    });
    setStepIdx((s) => s + 1);
  };

  const handleStepPrev = () => {
    if (!practice || stepIdx <= 0) return;
    setIsPlaying(false);
    setTurnAnim({
      fromFaces: practiceStates[stepIdx],
      move: invertMove(practiceMoves[stepIdx - 1]),
      id: animCounterRef.current++
    });
    setStepIdx((s) => s - 1);
  };

  const handlePracticeReset = () => {
    setIsPlaying(false);
    setTurnAnim(null);
    setStepIdx(0);
  };

  const renderOllCard = (item: OllCase) => (
    <article key={item.id} className="alg-card">
      <button
        type="button"
        className="alg-card-launch"
        onClick={() =>
          openPractice({
            kind: 'oll',
            title: `${item.id} · ${item.name}`,
            subtitle: item.twoLook ? t.trainingTwoLookBadge : item.group,
            alg: item.alg
          })
        }
      >
        <div className="alg-card-head">
          <span className="alg-id-badge" dir="ltr">
            {item.id}
          </span>
          {item.twoLook && <span className="two-look-pill">{t.trainingTwoLookShort}</span>}
        </div>

        <div className="alg-diagram-box">
          <OllDiagram alg={item.alg} size={74} />
        </div>

        <strong className="alg-card-name">{item.name}</strong>
        <code className="alg-card-notation" dir="ltr">
          {item.alg}
        </code>
      </button>

      <div className="alg-card-actions">
        <button
          type="button"
          className="mini-action-btn"
          onClick={() => handleCopyAlg(item.id, item.alg)}
        >
          {copiedId === item.id ? <Check size={11} /> : <Copy size={11} />}
          <span>{copiedId === item.id ? t.copiedBtn : t.copyBtn}</span>
        </button>
        <button
          type="button"
          className="mini-action-btn alg-3d-btn"
          onClick={() =>
            openPractice({
              kind: 'oll',
              title: `${item.id} · ${item.name}`,
              subtitle: item.twoLook ? t.trainingTwoLookBadge : item.group,
              alg: item.alg
            })
          }
        >
          <Play size={11} />
          <span>{t.trainingPreview3dBtn}</span>
        </button>
      </div>
    </article>
  );

  const renderPllCard = (item: PllCase) => (
    <article key={item.id} className="alg-card">
      <button
        type="button"
        className="alg-card-launch"
        onClick={() =>
          openPractice({
            kind: 'pll',
            title: item.name,
            subtitle: item.twoLook ? t.trainingTwoLookBadge : item.group,
            alg: item.alg
          })
        }
      >
        <div className="alg-card-head">
          <span className="alg-id-badge" dir="ltr">
            {item.id}
          </span>
          {item.twoLook && <span className="two-look-pill">{t.trainingTwoLookShort}</span>}
        </div>

        <div className="alg-diagram-box">
          <PllDiagram alg={item.alg} size={74} />
        </div>

        <strong className="alg-card-name">{item.name}</strong>
        <code className="alg-card-notation" dir="ltr">
          {item.alg}
        </code>
      </button>

      <div className="alg-card-actions">
        <button
          type="button"
          className="mini-action-btn"
          onClick={() => handleCopyAlg(item.id, item.alg)}
        >
          {copiedId === item.id ? <Check size={11} /> : <Copy size={11} />}
          <span>{copiedId === item.id ? t.copiedBtn : t.copyBtn}</span>
        </button>
        <button
          type="button"
          className="mini-action-btn alg-3d-btn"
          onClick={() =>
            openPractice({
              kind: 'pll',
              title: item.name,
              subtitle: item.twoLook ? t.trainingTwoLookBadge : item.group,
              alg: item.alg
            })
          }
        >
          <Play size={11} />
          <span>{t.trainingPreview3dBtn}</span>
        </button>
      </div>
    </article>
  );

  return (
    <>
      <main className="screen-body screen-enter">
      <div className="subscreen-top-row">
        <button type="button" className="icon-pill-btn" onClick={onBack}>
          <ArrowLeft size={15} />
          <span>{t.backBtn}</span>
        </button>
        <span className="section-label" style={{ margin: 0 }}>
          {t.trainingTitle}
        </span>
      </div>

      {/* Hero Banner */}
      <div className="card card-stagger-1" style={{ padding: '13px 15px' }}>
        <div className="feature-block-head" style={{ margin: 0 }}>
          <div className="feature-icon-box training">
            <GraduationCap size={18} />
          </div>
          <div className="feature-head-text">
            <h1 className="feature-title" style={{ fontSize: 16 }}>
              {t.trainingHeroTitle}
            </h1>
            <p className="feature-desc">{t.trainingHeroDesc}</p>
          </div>
        </div>
      </div>

      {/* Section Tabs */}
      <div className="training-tabs card-stagger-2" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'roadmap'}
          className={`training-tab-btn ${tab === 'roadmap' ? 'active' : ''}`}
          onClick={() => setTab('roadmap')}
        >
          {t.trainingTabRoadmap}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'f2l'}
          className={`training-tab-btn ${tab === 'f2l' ? 'active' : ''}`}
          onClick={() => setTab('f2l')}
        >
          F2L
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'oll'}
          className={`training-tab-btn ${tab === 'oll' ? 'active' : ''}`}
          onClick={() => {
            setTab('oll');
            setSearchQuery('');
          }}
        >
          OLL (57)
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'pll'}
          className={`training-tab-btn ${tab === 'pll' ? 'active' : ''}`}
          onClick={() => {
            setTab('pll');
            setSearchQuery('');
          }}
        >
          PLL (21)
        </button>
      </div>

      {/* TAB 1: ZERO TO HERO ROADMAP (BEGINNER + CFOP) */}
      {tab === 'roadmap' && (
        <div className="training-stack card-stagger-3">
          <div className="roadmap-switch">
            <button
              type="button"
              className={`mode-tab-btn ${roadmapTrack === 'beginner' ? 'active' : ''}`}
              onClick={() => setRoadmapTrack('beginner')}
            >
              {t.trainingBeginnerLabel}
            </button>
            <button
              type="button"
              className={`mode-tab-btn ${roadmapTrack === 'cfop' ? 'active' : ''}`}
              onClick={() => setRoadmapTrack('cfop')}
            >
              {t.trainingCfopLabel}
            </button>
          </div>

          {roadmapTrack === 'cfop' && (
            <div className="card" style={{ padding: '12px 14px' }}>
              <p className="section-label" style={{ marginBottom: 8 }}>
                {t.trainingQuickJump}
              </p>
              <div className="cfop-jump-grid">
                <button
                  type="button"
                  className="mini-action-btn"
                  onClick={() => setTab('f2l')}
                >
                  <Layers size={12} />
                  <span>F2L (12)</span>
                </button>
                <button
                  type="button"
                  className="mini-action-btn"
                  onClick={() => {
                    setOllFilter('2look');
                    setTab('oll');
                  }}
                >
                  <Sparkles size={12} />
                  <span>2-Look OLL</span>
                </button>
                <button
                  type="button"
                  className="mini-action-btn"
                  onClick={() => {
                    setPllFilter('2look');
                    setTab('pll');
                  }}
                >
                  <Sparkles size={12} />
                  <span>2-Look PLL</span>
                </button>
              </div>
            </div>
          )}

          {(roadmapTrack === 'beginner' ? BEGINNER_STEPS : CFOP_STAGES).map((step) => (
            <div key={step.id} className="card method-step-card">
              <div className="method-step-top">
                <div style={{ minWidth: 0, flex: 1 }}>
                  <h3 className="method-step-title">{step.title}</h3>
                  <p className="method-step-sub">{step.subtitle}</p>
                </div>
                <button
                  type="button"
                  className="icon-pill-btn compact-pill"
                  onClick={() =>
                    openPractice({
                      kind: 'method',
                      title: step.title,
                      subtitle: step.subtitle,
                      alg: step.alg,
                      tip: step.tip
                    })
                  }
                >
                  <Play size={12} />
                  <span>3D</span>
                </button>
              </div>

              <p className="muted-text" style={{ fontSize: 12.5 }}>
                {step.goal}
              </p>

              <div className="method-alg-bar">
                <code dir="ltr">{step.alg}</code>
                <button
                  type="button"
                  className="mini-action-btn"
                  onClick={() => handleCopyAlg(step.id, step.alg)}
                >
                  {copiedId === step.id ? <Check size={11} /> : <Copy size={11} />}
                  <span>{copiedId === step.id ? t.copiedBtn : t.copyBtn}</span>
                </button>
              </div>

              <p className="method-tip-note">{step.tip}</p>
            </div>
          ))}
        </div>
      )}

      {/* TAB 2: F2L */}
      {tab === 'f2l' && (
        <div className="training-stack card-stagger-3">
          <div className="alert-box info">
            <Layers size={16} style={{ flexShrink: 0, marginTop: 1 }} />
            <span>{t.trainingF2lIntro}</span>
          </div>

          {F2L_CASES.map((item) => (
            <div key={item.id} className="card method-step-card">
              <div className="method-step-top">
                <div style={{ minWidth: 0, flex: 1 }}>
                  <h3 className="method-step-title">{item.title}</h3>
                  <p className="method-step-sub">{item.subtitle}</p>
                </div>
                <button
                  type="button"
                  className="icon-pill-btn compact-pill"
                  onClick={() =>
                    openPractice({
                      kind: 'method',
                      title: item.title,
                      subtitle: item.subtitle,
                      alg: item.alg,
                      tip: item.tip
                    })
                  }
                >
                  <Play size={12} />
                  <span>3D</span>
                </button>
              </div>

              <p className="muted-text" style={{ fontSize: 12.5 }}>
                {item.goal}
              </p>

              <div className="method-alg-bar">
                <code dir="ltr">{item.alg}</code>
                <button
                  type="button"
                  className="mini-action-btn"
                  onClick={() => handleCopyAlg(item.id, item.alg)}
                >
                  {copiedId === item.id ? <Check size={11} /> : <Copy size={11} />}
                  <span>{copiedId === item.id ? t.copiedBtn : t.copyBtn}</span>
                </button>
              </div>

              <p className="method-tip-note">{item.tip}</p>
            </div>
          ))}
        </div>
      )}

      {/* TAB 3 & 4: OLL (57) & PLL (21) */}
      {(tab === 'oll' || tab === 'pll') && (
        <div className="training-stack card-stagger-3">
          <div className="training-search-box">
            <Search size={14} className="training-search-icon" aria-hidden="true" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={tab === 'oll' ? t.trainingSearchOll : t.trainingSearchPll}
              aria-label={tab === 'oll' ? t.trainingSearchOll : t.trainingSearchPll}
              className="training-search-input"
            />
          </div>

          <div className="filter-chip-strip" role="group" aria-label={tab === 'oll' ? 'OLL groups' : 'PLL groups'}>
            {(tab === 'oll' ? OLL_GROUPS : PLL_GROUPS).map((g) => {
              const active = (tab === 'oll' ? ollFilter : pllFilter) === g;
              const label =
                g === 'all'
                  ? t.filterAll
                  : g === '2look'
                    ? t.trainingTwoLookShort
                    : g;
              return (
                <button
                  key={g}
                  type="button"
                  aria-pressed={active}
                  className={`filter-chip ${active ? 'active' : ''}`}
                  onClick={() =>
                    tab === 'oll'
                      ? setOllFilter(g as typeof ollFilter)
                      : setPllFilter(g as typeof pllFilter)
                  }
                >
                  {label}
                </button>
              );
            })}
          </div>

          {(tab === 'oll' ? filteredOlls : filteredPlls).length === 0 ? (
            <div className="card training-empty-state">
              <p className="muted-text">
                No {tab.toUpperCase()} cases match &ldquo;{searchQuery.trim()}&rdquo;.
              </p>
              <button
                type="button"
                className="btn-secondary btn-compact"
                onClick={() => {
                  setSearchQuery('');
                  if (tab === 'oll') setOllFilter('all');
                  else setPllFilter('all');
                }}
              >
                <RotateCcw size={13} />
                <span>{t.filterAll}</span>
              </button>
            </div>
          ) : (
            <div className="alg-grid">
              {tab === 'oll' ? filteredOlls.map(renderOllCard) : filteredPlls.map(renderPllCard)}
            </div>
          )}
        </div>
      )}
      </main>

      {/* Interactive 3D Practice Modal */}
      {practice && (
        <div
          className="modal-backdrop"
          onClick={() => {
            setIsPlaying(false);
            setPractice(null);
          }}
          role="presentation"
        >
          <div
            className="modal-sheet"
            role="dialog"
            aria-modal="true"
            aria-label={practice.title}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-sheet-head">
              <div style={{ minWidth: 0, flex: 1 }}>
                <span className="phase-badge" style={{ marginBottom: 3 }}>
                  {practice.subtitle}
                </span>
                <h3 className="modal-sheet-title">{practice.title}</h3>
              </div>
              <button
                type="button"
                className="icon-square-btn"
                onClick={() => {
                  setIsPlaying(false);
                  setPractice(null);
                }}
                aria-label={t.closeMenuAria}
              >
                <X size={17} />
              </button>
            </div>

            <div className="modal-cube-stage">
              <Cube3DPreview
                faces={practiceStates[Math.min(stepIdx, practiceStates.length - 1)]}
                size={3}
                activeMove={
                  stepIdx < practiceMoves.length ? practiceMoves[stepIdx] : null
                }
                transition={turnAnim}
                durationMs={340}
                interactive
                celebrate={stepIdx >= practiceMoves.length}
              />
            </div>

            <div className="alg-strip" dir="ltr" ref={practiceStripRef} style={{ marginBottom: 8 }}>
              {practiceMoves.map((mv, idx) => (
                <button
                  key={`${mv}-${idx}`}
                  type="button"
                  className={`alg-chip ${
                    idx < stepIdx ? 'done' : idx === stepIdx ? 'current' : ''
                  }`}
                  onClick={() => {
                    setIsPlaying(false);
                    setTurnAnim(null);
                    setStepIdx(idx);
                  }}
                >
                  {mv}
                </button>
              ))}
            </div>

            <p className="muted-text" style={{ fontSize: 12.5, textAlign: 'center', marginBottom: 10 }}>
              {stepIdx >= practiceMoves.length
                ? t.cubeSolvedTitle
                : t.describeMove(practiceMoves[stepIdx])}
            </p>

            {practice.tip && (
              <p className="method-tip-note" style={{ marginBottom: 10 }}>
                {practice.tip}
              </p>
            )}

            <div className="player-controls">
              <button
                type="button"
                className="btn-secondary"
                disabled={stepIdx <= 0}
                onClick={handleStepPrev}
              >
                <ChevronLeft size={15} />
                <span>{t.prevBtn}</span>
              </button>

              <button
                type="button"
                className="btn-primary"
                style={{ minHeight: 44 }}
                onClick={() => {
                  if (stepIdx >= practiceMoves.length) {
                    handlePracticeReset();
                    setIsPlaying(true);
                  } else {
                    setIsPlaying((p) => !p);
                  }
                }}
              >
                {isPlaying ? <Pause size={15} /> : <Play size={15} />}
                <span>
                  {stepIdx >= practiceMoves.length
                    ? t.replayBtn
                    : isPlaying
                      ? t.pauseBtn
                      : t.playBtn}
                </span>
              </button>

              <button
                type="button"
                className="btn-secondary"
                disabled={stepIdx >= practiceMoves.length}
                onClick={handleStepNext}
              >
                <span>{t.nextBtn}</span>
                <ChevronRight size={15} />
              </button>
            </div>

            <div className="btn-row" style={{ marginTop: 8 }}>
              <button
                type="button"
                className="btn-secondary"
                style={{ minHeight: 38, fontSize: 12.5 }}
                onClick={handlePracticeReset}
              >
                <RotateCcw size={13} />
                <span>{t.restartBtn}</span>
              </button>
              <button
                type="button"
                className="btn-secondary"
                style={{ minHeight: 38, fontSize: 12.5 }}
                onClick={() => handleCopyAlg('modal', practice.alg)}
              >
                {copiedId === 'modal' ? <Check size={13} /> : <Copy size={13} />}
                <span>{copiedId === 'modal' ? t.copiedBtn : t.copyBtn}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
