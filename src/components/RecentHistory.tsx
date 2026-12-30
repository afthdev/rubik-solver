import React, { useMemo, useState } from 'react';
import { ArrowLeft, Camera, Check, Play, Timer, Trash2, X } from 'lucide-react';
import { RecentSolveItem, ScanSolveEntry } from '../history/solveHistory';
import { useI18n } from '../i18n/translations';
import { formatSolveDisplay } from '../timer/stats';

interface RecentHistoryProps {
  items: RecentSolveItem[];
  onBack: () => void;
  onOpenScanSolve: (entry: ScanSolveEntry) => void;
  onDeleteItem: (item: RecentSolveItem) => void;
  onClearAll: () => void;
}

type HistoryFilter = 'all' | 'scan' | 'timer';

function formatRelativeStamp(ts: number): string {
  try {
    const d = new Date(ts);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

export const RecentHistory: React.FC<RecentHistoryProps> = ({
  items,
  onBack,
  onOpenScanSolve,
  onDeleteItem,
  onClearAll
}) => {
  const { t } = useI18n();
  const [filter, setFilter] = useState<HistoryFilter>('all');
  const [confirmClear, setConfirmClear] = useState(false);

  const filtered = useMemo(() => {
    if (filter === 'all') return items;
    return items.filter((item) => item.source === filter);
  }, [items, filter]);

  const scanCount = useMemo(
    () => items.filter((item) => item.source === 'scan').length,
    [items]
  );
  const timerCount = useMemo(
    () => items.filter((item) => item.source === 'timer').length,
    [items]
  );

  return (
    <main className="screen-body screen-enter">
      <div className="subscreen-top-row">
        <button type="button" className="icon-pill-btn" onClick={onBack}>
          <ArrowLeft size={15} />
          <span>{t.backBtn}</span>
        </button>

        <span className="section-label" style={{ margin: 0 }}>
          {t.recentSolvesTitle}
        </span>

        {items.length > 0 &&
          (!confirmClear ? (
            <button
              type="button"
              className="icon-pill-btn compact-pill"
              onClick={() => setConfirmClear(true)}
            >
              <Trash2 size={12} />
              <span>{t.clearHistoryBtn}</span>
            </button>
          ) : (
            <div className="inline-confirm-group" role="group" aria-label={t.clearHistoryBtn}>
              <button
                type="button"
                className="icon-pill-btn compact-pill danger-pill"
                onClick={() => {
                  onClearAll();
                  setConfirmClear(false);
                }}
              >
                <Check size={12} />
                <span>{t.clearHistoryBtn}?</span>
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

      {/* Filter Tabs: All / Scan / Timer */}
      <div className="history-filter-bar card-stagger-1" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={filter === 'all'}
          className={`history-filter-btn ${filter === 'all' ? 'active' : ''}`}
          onClick={() => setFilter('all')}
        >
          {t.filterAll} ({items.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={filter === 'scan'}
          className={`history-filter-btn ${filter === 'scan' ? 'active' : ''}`}
          onClick={() => setFilter('scan')}
        >
          <Camera size={12} />
          {t.filterScan} ({scanCount})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={filter === 'timer'}
          className={`history-filter-btn ${filter === 'timer' ? 'active' : ''}`}
          onClick={() => setFilter('timer')}
        >
          <Timer size={12} />
          {t.filterTimer} ({timerCount})
        </button>
      </div>

      {filtered.length === 0 ? (
        <div className="card card-stagger-2" style={{ textAlign: 'center', padding: 24 }}>
          <p className="muted-text">{t.noRecentSolves}</p>
        </div>
      ) : (
        <ul className="recent-history-list card-stagger-2">
          {filtered.map((item) => {
            if (item.source === 'scan') {
              return (
                <li key={`scan-${item.id}`} className="recent-history-card">
                  <div className="recent-card-top">
                    <div className="recent-badges">
                      <span className="source-flag flag-scan">
                        <Camera size={11} />
                        {t.scanFlag}
                      </span>
                      <span className="size-tag-chip" dir="ltr">
                        {item.size}×{item.size}
                      </span>
                      <span className="recent-time-stamp" dir="ltr">
                        {formatRelativeStamp(item.createdAt)}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="penalty-btn delete"
                      aria-label={t.deleteSolveAria}
                      onClick={() => onDeleteItem(item)}
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>

                  <div className="recent-card-body">
                    <div className="recent-primary-metric">
                      <strong>{t.movesCountLabel(item.solution.totalMoves)}</strong>
                      <span className="recent-alg-preview" dir="ltr">
                        {item.solution.moves.length > 0
                          ? item.solution.moves.slice(0, 8).join(' ') +
                            (item.solution.moves.length > 8 ? ' …' : '')
                          : t.alreadySolved}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="icon-pill-btn compact-pill"
                      onClick={() => onOpenScanSolve(item)}
                    >
                      <Play size={12} />
                      <span>{t.viewStepsBtn}</span>
                    </button>
                  </div>
                </li>
              );
            }

            return (
              <li key={`timer-${item.id}`} className="recent-history-card">
                <div className="recent-card-top">
                  <div className="recent-badges">
                    <span className="source-flag flag-timer">
                      <Timer size={11} />
                      {t.timerFlag}
                    </span>
                    <span className="size-tag-chip" dir="ltr">
                      {item.size}×{item.size}
                    </span>
                    <span className="recent-time-stamp" dir="ltr">
                      {formatRelativeStamp(item.createdAt)}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="penalty-btn delete"
                    aria-label={t.deleteSolveAria}
                    onClick={() => onDeleteItem(item)}
                  >
                    <Trash2 size={12} />
                  </button>
                </div>

                <div className="recent-card-body">
                  <div className="recent-primary-metric">
                    <strong
                      dir="ltr"
                      className={item.solve.penalty === 'DNF' ? 'dnf-text' : undefined}
                    >
                      {formatSolveDisplay(item.solve)}
                    </strong>
                    <span className="recent-alg-preview" dir="ltr">
                      {item.solve.scramble.slice(0, 8).join(' ')}
                      {item.solve.scramble.length > 8 ? ' …' : ''}
                    </span>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
};
