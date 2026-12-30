import React, { useMemo, useState } from 'react';
import { AlertCircle, Camera, CheckCircle2, Sparkles } from 'lucide-react';
import {
  COLOR_META,
  CubeColor,
  CubeFaces,
  CubeSize,
  FACE_ORDER,
  FaceId
} from '../cube/types';
import { validateCubeCounts } from '../cube/validator';
import { useI18n } from '../i18n/translations';
import { Cube3DPreview } from './Cube3DPreview';

interface CubeReviewProps {
  size: CubeSize;
  faces: CubeFaces;
  confidence?: Record<FaceId, number[]> | null;
  hasRawSamples: boolean;
  solveError: string | null;
  onChangeFaces: (next: CubeFaces) => void;
  onRescanFace: (face: FaceId) => void;
  onRebalance: () => void;
  onSolve: () => void;
}

const COLORS: CubeColor[] = ['W', 'R', 'G', 'Y', 'O', 'B'];

const NET_SLOTS: { face: FaceId; col: number; row: number }[] = [
  { face: 'U', col: 2, row: 1 },
  { face: 'L', col: 1, row: 2 },
  { face: 'F', col: 2, row: 2 },
  { face: 'R', col: 3, row: 2 },
  { face: 'B', col: 4, row: 2 },
  { face: 'D', col: 2, row: 3 }
];

export const CubeReview: React.FC<CubeReviewProps> = ({
  size,
  faces,
  confidence,
  hasRawSamples,
  solveError,
  onChangeFaces,
  onRescanFace,
  onRebalance,
  onSolve
}) => {
  const { t } = useI18n();
  const [selectedBrush, setSelectedBrush] = useState<CubeColor>('W');
  const [activeFace, setActiveFace] = useState<FaceId>('F');

  const expected = size * size;
  const counts = useMemo(() => {
    const map: Record<CubeColor, number> = { W: 0, R: 0, G: 0, Y: 0, O: 0, B: 0 };
    for (const f of FACE_ORDER) {
      for (const c of faces[f]) map[c]++;
    }
    return map;
  }, [faces]);

  const issues = useMemo(() => validateCubeCounts(faces, size), [faces, size]);

  const formatIssue = (issue: (typeof issues)[number]) => {
    if (issue.code === 'MISSING_FACE' && issue.meta?.face && issue.meta.expected !== undefined) {
      return t.missingFaceError(issue.meta.face, issue.meta.expected);
    }
    if (
      issue.code === 'COLOR_COUNT_MISMATCH' &&
      issue.meta?.color &&
      issue.meta.actual !== undefined &&
      issue.meta.expected !== undefined
    ) {
      return t.colorCountMismatch(t.colors[issue.meta.color], issue.meta.actual, issue.meta.expected);
    }
    if (issue.code === 'DUPLICATE_CENTER' && issue.meta?.color) {
      return t.duplicateCenterError(t.colors[issue.meta.color]);
    }
    return issue.message;
  };

  const handleStickerTap = (face: FaceId, idx: number) => {
    setActiveFace(face);
    const next: CubeFaces = {
      ...faces,
      [face]: faces[face].map((c, i) => (i === idx ? selectedBrush : c))
    };
    onChangeFaces(next);
  };

  return (
    <div className="screen-body screen-enter">
      <div className="card card-stagger-1" style={{ padding: '12px 14px' }}>
        <div className="review-header-row">
          <div className="review-header-text">
            <p className="section-label" style={{ marginBottom: 4 }}>
              {t.mergedStateTitle(size)}
            </p>
            <span className="muted-text" style={{ fontSize: 12 }}>
              {t.reviewHint}
            </span>
          </div>
          <Cube3DPreview faces={faces} size={size} compact />
        </div>
      </div>

      {/* Unfolded 6-face Net */}
      <div className="card card-stagger-2" style={{ padding: 14 }}>
        <div className="net-grid" dir="ltr">
          {NET_SLOTS.map(({ face, col, row }) => (
            <div
              key={face}
              className="face-net-box"
              style={{ gridColumn: col, gridRow: row }}
            >
              <button
                type="button"
                className={`face-net-label-btn ${activeFace === face ? 'active' : ''}`}
                onClick={() => setActiveFace(face)}
                aria-pressed={activeFace === face}
              >
                {face}
              </button>
              <div
                className={`face-sticker-grid ${activeFace === face ? 'active-face' : ''}`}
                style={{ gridTemplateColumns: `repeat(${size}, 1fr)` }}
              >
                {faces[face].map((color, idx) => {
                  const lowConf = confidence ? confidence[face][idx] < 0.42 : false;
                  return (
                    <button
                      key={idx}
                      type="button"
                      className={`sticker-btn ${lowConf ? 'low-conf' : ''}`}
                      style={{ backgroundColor: COLOR_META[color].hex }}
                      onClick={() => handleStickerTap(face, idx)}
                      aria-label={`${face} ${idx + 1}: ${t.colors[color]}`}
                    />
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Precision Single-Face Zoom Editor (especially comfortable on 4×4 and 5×5 mobile) */}
        <div className="active-face-editor">
          <div className="active-face-editor-head">
            <span className="section-label" style={{ margin: 0 }}>
              {t.faceLabels[activeFace].title}
            </span>
            <div className="active-face-pills" role="group" aria-label={t.selectSize}>
              {FACE_ORDER.map((f) => (
                <button
                  key={f}
                  type="button"
                  className={`mini-size-pill ${activeFace === f ? 'active' : ''}`}
                  aria-pressed={activeFace === f}
                  onClick={() => setActiveFace(f)}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>
          <div
            className="active-face-zoom-grid"
            dir="ltr"
            style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
          >
            {faces[activeFace].map((color, idx) => {
              const lowConf = confidence ? confidence[activeFace][idx] < 0.42 : false;
              return (
                <button
                  key={`zoom-${activeFace}-${idx}`}
                  type="button"
                  className={`sticker-btn zoom-sticker-btn ${lowConf ? 'low-conf' : ''}`}
                  style={{
                    backgroundColor: COLOR_META[color].hex,
                    color: COLOR_META[color].textHex
                  }}
                  onClick={() => handleStickerTap(activeFace, idx)}
                  aria-label={`${activeFace} ${idx + 1}: ${t.colors[color]}`}
                >
                  <span>{color}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="review-actions-bar">
          <button
            type="button"
            className="btn-secondary btn-compact"
            onClick={() => onRescanFace(activeFace)}
          >
            <Camera size={14} />
            <span>{t.rescanFace(activeFace)}</span>
          </button>

          {hasRawSamples && (
            <button
              type="button"
              className="btn-secondary btn-compact"
              onClick={onRebalance}
            >
              <Sparkles size={14} />
              <span>{t.autoBalanceOcr}</span>
            </button>
          )}
        </div>
      </div>

      {/* Color Brush Palette */}
      <div className="card card-stagger-3" style={{ padding: 12 }}>
        <p className="section-label">{t.paintBrushColor}</p>
        <div className="palette-bar" dir="ltr" role="group" aria-label={t.paintBrushColor}>
          {COLORS.map((c) => {
            const meta = COLOR_META[c];
            const isSelected = selectedBrush === c;
            return (
              <button
                key={c}
                type="button"
                className={`swatch-btn ${isSelected ? 'selected' : ''}`}
                style={{ backgroundColor: meta.hex, color: meta.textHex }}
                aria-label={t.colors[c]}
                aria-pressed={isSelected}
                onClick={() => setSelectedBrush(c)}
              >
                <span>{c}</span>
              </button>
            );
          })}
        </div>

        {/* Sticker Counts */}
        <div className="count-badges" style={{ marginTop: 12 }}>
          {COLORS.map((c) => {
            const ok = counts[c] === expected;
            return (
              <span key={c} className={`count-chip ${ok ? '' : 'mismatch'}`}>
                <span className="count-dot" style={{ backgroundColor: COLOR_META[c].hex }} />
                {counts[c]}/{expected}
              </span>
            );
          })}
        </div>
      </div>

      {/* Validation & Solve Errors */}
      {(issues.length > 0 || solveError) && (
        <div className="alert-box error" role="alert">
          <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
          <div>{solveError ?? formatIssue(issues[0])}</div>
        </div>
      )}

      {issues.length === 0 && !solveError && (
        <div className="alert-box info">
          <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: 1 }} />
          <div>{t.allStickersBalanced(6 * expected)}</div>
        </div>
      )}

      <button
        type="button"
        className="btn-primary"
        disabled={issues.length > 0}
        onClick={onSolve}
      >
        {t.computeSolve}
      </button>
    </div>
  );
};
