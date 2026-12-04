import React from 'react';
import { ArrowLeft, Camera, Layers, RotateCw } from 'lucide-react';

interface NotationGuideProps {
  onBack: () => void;
}

const BASIC_FACES = [
  { code: 'R', title: 'Right', desc: 'Turn the Right layer clockwise (away from you).' },
  { code: 'L', title: 'Left', desc: 'Turn the Left layer clockwise (toward you).' },
  { code: 'U', title: 'Up (Top)', desc: 'Turn the Top layer clockwise (right-to-left in front).' },
  { code: 'D', title: 'Down (Bottom)', desc: 'Turn the Bottom layer clockwise (left-to-right in front).' },
  { code: 'F', title: 'Front', desc: 'Turn the Front face clockwise (like a clock facing you).' },
  { code: 'B', title: 'Back', desc: 'Turn the Back face clockwise (looking from behind).' }
] as const;

export const NotationGuide: React.FC<NotationGuideProps> = ({ onBack }) => {
  return (
    <div className="screen-body screen-enter">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <button
          type="button"
          className="icon-pill-btn"
          onClick={onBack}
        >
          <ArrowLeft size={15} />
          Back
        </button>
        <span className="section-label" style={{ margin: 0 }}>
          Notation &amp; Camera Guide
        </span>
      </div>

      {/* Turn Modifiers */}
      <div className="card">
        <p className="section-label">1. Reading Turn Symbols</p>
        <p className="muted-text" style={{ marginBottom: 12 }}>
          Imagine looking straight at the face being turned. Every letter means a 90° turn:
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div className="notation-item" style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <span className="notation-code" style={{ minWidth: 42 }}>R</span>
            <span className="notation-desc">
              <strong>No symbol:</strong> Turn <strong>90° Clockwise</strong>.
            </span>
          </div>
          <div className="notation-item" style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <span className="notation-code" style={{ minWidth: 42 }}>R&apos;</span>
            <span className="notation-desc">
              <strong>Apostrophe (&apos;):</strong> Turn <strong>90° Counter-Clockwise</strong> (prime).
            </span>
          </div>
          <div className="notation-item" style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <span className="notation-code" style={{ minWidth: 42 }}>R2</span>
            <span className="notation-desc">
              <strong>Number 2:</strong> Turn <strong>180°</strong> (half-turn, either direction).
            </span>
          </div>
        </div>
      </div>

      {/* 6 Faces */}
      <div className="card">
        <p className="section-label">2. The 6 Faces (2×2 to 5×5)</p>
        <div className="notation-grid">
          {BASIC_FACES.map((item) => (
            <div key={item.code} className="notation-item">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span className="notation-code">{item.code}</span>
                <RotateCw size={14} color="#64748b" />
              </div>
              <strong style={{ fontSize: 13 }}>{item.title}</strong>
              <span className="notation-desc">{item.desc}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Wide Moves for 4x4 & 5x5 */}
      <div className="card">
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
          <Layers size={15} />
          <p className="section-label" style={{ margin: 0 }}>
            3. Wide Moves for 4×4 &amp; 5×5 (&quot;w&quot;)
          </p>
        </div>
        <p className="muted-text" style={{ marginBottom: 10 }}>
          Big cubes use <strong>wide turns</strong> marked with a lowercase <strong>w</strong> (e.g.{' '}
          <code>Rw</code>, <code>Uw&apos;</code>, <code>Dw2</code>). Turn the{' '}
          <strong>outer 2 layers together</strong> as one block:
        </p>

        {/* Minimalist SVG diagram comparing R vs Rw */}
        <svg
          viewBox="0 0 280 86"
          width="100%"
          style={{ background: '#f8fafc', borderRadius: 10, border: '1px solid #e2e8f0' }}
          aria-label="Comparison of R and Rw wide moves"
        >
          {/* R (1 layer) */}
          <text x="68" y="18" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a">
            R (outer 1 layer)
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
          <text x="208" y="18" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a">
            Rw (outer 2 layers)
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
      <div className="card">
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
          <Camera size={15} />
          <p className="section-label" style={{ margin: 0 }}>
            4. Tips for Accurate OCR Capture
          </p>
        </div>
        <ul
          style={{
            margin: 0,
            paddingLeft: 18,
            fontSize: 13,
            lineHeight: 1.55,
            color: '#475569'
          }}
        >
          <li>Align the cube face squarely inside the camera grid box.</li>
          <li>Avoid strong reflections or glare on glossy stickers — tilt slightly if needed.</li>
          <li>Follow the 6-side order (F → R → B → L → U → D) without twisting your grip randomly.</li>
          <li>After scanning, tap any mismatched sticker on the Review screen before solving.</li>
        </ul>
      </div>
    </div>
  );
};
