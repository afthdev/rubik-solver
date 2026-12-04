import React from 'react';
import { ArrowLeft, Camera, Layers, RotateCw } from 'lucide-react';
import { useI18n } from '../i18n/translations';

interface NotationGuideProps {
  onBack: () => void;
}

const FACE_CODES = ['R', 'L', 'U', 'D', 'F', 'B'] as const;

export const NotationGuide: React.FC<NotationGuideProps> = ({ onBack }) => {
  const { t } = useI18n();

  return (
    <div className="screen-body screen-enter">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <button type="button" className="icon-pill-btn" onClick={onBack}>
          <ArrowLeft size={15} />
          {t.backBtn}
        </button>
        <span className="section-label" style={{ margin: 0 }}>
          {t.guideTitle}
        </span>
      </div>

      {/* Turn Modifiers */}
      <div className="card card-stagger-1">
        <p className="section-label">{t.sec1Title}</p>
        <p className="muted-text" style={{ marginBottom: 12 }}>
          {t.sec1Intro}
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div className="notation-item" style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <span className="notation-code" dir="ltr" style={{ minWidth: 42 }}>
              R
            </span>
            <span className="notation-desc">
              <strong>{t.modNoSymbolTitle}</strong> {t.modNoSymbolDesc}
            </span>
          </div>
          <div className="notation-item" style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <span className="notation-code" dir="ltr" style={{ minWidth: 42 }}>
              R&apos;
            </span>
            <span className="notation-desc">
              <strong>{t.modPrimeTitle}</strong> {t.modPrimeDesc}
            </span>
          </div>
          <div className="notation-item" style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <span className="notation-code" dir="ltr" style={{ minWidth: 42 }}>
              R2
            </span>
            <span className="notation-desc">
              <strong>{t.modDoubleTitle}</strong> {t.modDoubleDesc}
            </span>
          </div>
        </div>
      </div>

      {/* 6 Faces */}
      <div className="card card-stagger-2">
        <p className="section-label">{t.sec2Title}</p>
        <div className="notation-grid">
          {FACE_CODES.map((code) => {
            const item = t.basicFaces[code];
            return (
              <div key={code} className="notation-item">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span className="notation-code" dir="ltr">
                    {code}
                  </span>
                  <RotateCw size={14} color="#64748b" />
                </div>
                <strong style={{ fontSize: 13 }}>{item.title}</strong>
                <span className="notation-desc">{item.desc}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Wide Moves for 4x4 & 5x5 */}
      <div className="card card-stagger-3">
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
          <Layers size={15} />
          <p className="section-label" style={{ margin: 0 }}>
            {t.sec3Title}
          </p>
        </div>
        <p className="muted-text" style={{ marginBottom: 10 }}>
          {t.sec3Desc}
        </p>

        {/* Minimalist SVG diagram comparing R vs Rw */}
        <svg
          viewBox="0 0 280 86"
          width="100%"
          style={{
            background: '#f8fafc',
            borderRadius: 10,
            border: '1px solid #e2e8f0',
            direction: 'ltr'
          }}
          aria-label="Comparison of R and Rw wide moves"
        >
          {/* R (1 layer) */}
          <text x="68" y="18" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#0f172a">
            {t.svgRLabel}
          </text>
          {[0, 1, 2, 3].map((c) =>
            [0, 1, 2, 3].map((r) => (
              <rect
                key={`r-${r}-${c}`}
                x={36 + c * 16}
                y={26 + r * 12}
                width="14"
                height="10"
                rx="2"
                fill={c === 3 ? '#0f172a' : '#e2e8f0'}
              />
            ))
          )}

          {/* Rw (2 layers) */}
          <text x="208" y="18" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#0f172a">
            {t.svgRwLabel}
          </text>
          {[0, 1, 2, 3].map((c) =>
            [0, 1, 2, 3].map((r) => (
              <rect
                key={`rw-${r}-${c}`}
                x={176 + c * 16}
                y={26 + r * 12}
                width="14"
                height="10"
                rx="2"
                fill={c >= 2 ? '#2563eb' : '#e2e8f0'}
              />
            ))
          )}
        </svg>
      </div>

      {/* Camera OCR Tips */}
      <div className="card card-stagger-4">
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
          <Camera size={15} />
          <p className="section-label" style={{ margin: 0 }}>
            {t.sec4Title}
          </p>
        </div>
        <ul
          style={{
            margin: 0,
            paddingInlineStart: 18,
            fontSize: 13,
            lineHeight: 1.55,
            color: '#475569'
          }}
        >
          {t.ocrTips.map((tip, idx) => (
            <li key={idx}>{tip}</li>
          ))}
        </ul>
      </div>
    </div>
  );
};
