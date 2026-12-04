import React from 'react';
import { parseMove } from '../cube/engine';
import { COLOR_META, CubeFaces, CubeSize } from '../cube/types';

interface Cube3DPreviewProps {
  faces: CubeFaces;
  size: CubeSize;
  activeMove?: string | null;
  compact?: boolean;
}

/**
 * Pure declarative SVG isometric 3D renderer showing the U, F, and R faces
 * of an N x N cube, plus a clean directional arrow indicating activeMove.
 */
export const Cube3DPreview: React.FC<Cube3DPreviewProps> = ({
  faces,
  size,
  activeMove,
  compact = false
}) => {
  // Isometric basis vectors centered at (cx, cy)
  const cx = 130;
  const cy = 122;
  const unit = 82 / size;

  // Screen projections for U (top), F (front-left), R (front-right)
  // U axis vectors: right (+col) -> (+0.866, +0.5)? Wait: standard isometric:
  // Top face U: back-corner at top (cx, cy - 82*1.0), front-corner at (cx, cy)
  // Let's define 3D -> 2D isometric:
  // x: L -> R (+cos30, +sin30)
  // y: D -> U (0, -1)
  // z: B -> F (-cos30, +sin30)
  const cos30 = 0.866;
  const sin30 = 0.5;
  const L = 80; // cube half-to-full face edge length

  const project = (x: number, y: number, z: number): [number, number] => {
    const px = cx + (x - z) * cos30 * L;
    const py = cy + (x + z) * sin30 * L - y * L;
    return [px, py];
  };

  const polyPoints = (pts: [number, number][]) =>
    pts.map(([px, py]) => `${px.toFixed(1)},${py.toFixed(1)}`).join(' ');

  const quads: { key: string; points: string; fill: string; highlight: boolean }[] = [];

  let parsed: ReturnType<typeof parseMove> | null = null;
  if (activeMove) {
    try {
      parsed = parseMove(activeMove);
    } catch {
      parsed = null;
    }
  }

  const isHighlightedSticker = (face: 'U' | 'F' | 'R', r: number, c: number): boolean => {
    if (!parsed) return false;
    const { base, depth } = parsed;
    const d = Math.min(depth, size);
    if (base === 'U') return face === 'U' || ((face === 'F' || face === 'R') && r < d);
    if (base === 'D') return (face === 'F' || face === 'R') && r >= size - d;
    if (base === 'R') return face === 'R' || (face === 'U' && c >= size - d) || (face === 'F' && c >= size - d);
    if (base === 'L') return (face === 'U' && c < d) || (face === 'F' && c < d);
    if (base === 'F') return face === 'F' || (face === 'U' && r >= size - d) || (face === 'R' && c < d);
    if (base === 'B') return (face === 'U' && r < d) || (face === 'R' && c >= size - d);
    return false;
  };

  // U face: y = 1, x in [0..1] (L->R), z in [0..1] (B->F)
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const z0 = r / size;
      const z1 = (r + 1) / size;
      const x0 = c / size;
      const x1 = (c + 1) / size;
      // Slight inset for crisp sticker gap
      const pad = 0.04 / size;
      const pts = [
        project(x0 + pad, 1, z0 + pad),
        project(x1 - pad, 1, z0 + pad),
        project(x1 - pad, 1, z1 - pad),
        project(x0 + pad, 1, z1 - pad)
      ];
      // Note: U face center corner is (x=1, z=1) at front? Let's check:
      // At x=0, z=0 -> (cx, cy - L) (top-most back corner!)
      // At x=1, z=1 -> (cx, cy + L*2*0.5 - L) = (cx, cy)! (center front-top corner!)
      // At x=1, z=0 -> (cx + cos30*L, cy + sin30*L - L) (right-top corner!)
      // At x=0, z=1 -> (cx - cos30*L, cy + sin30*L - L) (left-top corner!)
      // Wait: if x=1, z=1 is front-top (UFR), then F is z=1, R is x=1!
      const color = faces.U[r * size + c];
      quads.push({
        key: `U-${r}-${c}`,
        points: polyPoints(pts),
        fill: COLOR_META[color].hex,
        highlight: isHighlightedSticker('U', r, c)
      });
    }
  }

  // F face: z = 1, x in [0..1] (L->R), y in [1..0] (U->D)
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const yTop = 1 - r / size;
      const yBot = 1 - (r + 1) / size;
      const x0 = c / size;
      const x1 = (c + 1) / size;
      const pad = 0.04 / size;
      const pts = [
        project(x0 + pad, yTop - pad, 1),
        project(x1 - pad, yTop - pad, 1),
        project(x1 - pad, yBot + pad, 1),
        project(x0 + pad, yBot + pad, 1)
      ];
      const color = faces.F[r * size + c];
      quads.push({
        key: `F-${r}-${c}`,
        points: polyPoints(pts),
        fill: COLOR_META[color].hex,
        highlight: isHighlightedSticker('F', r, c)
      });
    }
  }

  // R face: x = 1, z in [1..0] (F->B), y in [1..0] (U->D)
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const yTop = 1 - r / size;
      const yBot = 1 - (r + 1) / size;
      const z0 = 1 - c / size;
      const z1 = 1 - (c + 1) / size;
      const pad = 0.04 / size;
      const pts = [
        project(1, yTop - pad, z0 - pad),
        project(1, yTop - pad, z1 + pad),
        project(1, yBot + pad, z1 + pad),
        project(1, yBot + pad, z0 - pad)
      ];
      const color = faces.R[r * size + c];
      quads.push({
        key: `R-${r}-${c}`,
        points: polyPoints(pts),
        fill: COLOR_META[color].hex,
        highlight: isHighlightedSticker('R', r, c)
      });
    }
  }

  // Directional arrow overlay for activeMove
  const renderArrow = () => {
    if (!parsed) return null;
    const { base, quarterTurns } = parsed;
    const isCCW = quarterTurns === 3;
    const isDouble = quarterTurns === 2;
    let pStart: [number, number] = [0, 0];
    let pEnd: [number, number] = [0, 0];

    if (base === 'U' || base === 'D') {
      const y = base === 'U' ? 0.88 : 0.12;
      // U CW moves F -> L (or on F face, R -> L: x=0.85 -> x=0.15)
      // D CW moves L -> F -> R (on F face, L -> R: x=0.15 -> x=0.85)
      const left = project(0.16, y, 1.03);
      const right = project(0.84, y, 1.03);
      const cwLeftToRight = base === 'D';
      const dirLeftToRight = isCCW ? !cwLeftToRight : cwLeftToRight;
      pStart = dirLeftToRight ? left : right;
      pEnd = dirLeftToRight ? right : left;
    } else if (base === 'R' || base === 'L') {
      const x = base === 'R' ? 0.85 : 0.15;
      // R CW moves F -> U (bottom to top)
      // L CW moves U -> F (top to bottom)
      const bot = project(x, 0.16, 1.03);
      const top = project(x, 0.84, 1.03);
      const cwUp = base === 'R';
      const dirUp = isCCW ? !cwUp : cwUp;
      pStart = dirUp ? bot : top;
      pEnd = dirUp ? top : bot;
    } else if (base === 'F' || base === 'B') {
      const z = base === 'F' ? 0.88 : 0.12;
      // F CW moves U -> R (left-to-right on top, x=0.18 -> x=0.82)
      // B CW moves R -> U (right-to-left on top, x=0.82 -> x=0.18)
      const left = project(0.18, 1.04, z);
      const right = project(0.82, 1.04, z);
      const cwRight = base === 'F';
      const dirRight = isCCW ? !cwRight : cwRight;
      pStart = dirRight ? left : right;
      pEnd = dirRight ? right : left;
    }

    const dx = pEnd[0] - pStart[0];
    const dy = pEnd[1] - pStart[1];
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    const tipX = pEnd[0];
    const tipY = pEnd[1];
    const head1: [number, number] = [tipX - ux * 10 - uy * 6, tipY - uy * 10 + ux * 6];
    const head2: [number, number] = [tipX - ux * 10 + uy * 6, tipY - uy * 10 - ux * 6];

    return (
      <g>
        <line
          x1={pStart[0]}
          y1={pStart[1]}
          x2={tipX}
          y2={tipY}
          stroke="#0F172A"
          strokeWidth={6}
          strokeLinecap="round"
        />
        <line
          x1={pStart[0]}
          y1={pStart[1]}
          x2={tipX}
          y2={tipY}
          stroke="#FFFFFF"
          strokeWidth={3}
          strokeLinecap="round"
        />
        <polygon
          points={polyPoints([[tipX, tipY], head1, head2])}
          fill="#FFFFFF"
          stroke="#0F172A"
          strokeWidth={1.5}
          strokeLinejoin="round"
        />
        {isDouble && (
          <text
            x={(pStart[0] + tipX) / 2}
            y={(pStart[1] + tipY) / 2 - 8}
            textAnchor="middle"
            fontSize="11"
            fontWeight="800"
            fill="#FFFFFF"
            stroke="#0F172A"
            strokeWidth="3"
            paintOrder="stroke"
          >
            2×
          </text>
        )}
      </g>
    );
  };

  void unit;

  return (
    <svg
      viewBox="0 0 260 220"
      width="100%"
      style={{ maxWidth: compact ? 180 : 250, display: 'block', margin: '0 auto' }}
      aria-label="3D Rubik's Cube Preview"
    >
      {/* Subtle cube backing */}
      <polygon
        points={polyPoints([
          project(0, 1, 0),
          project(1, 1, 0),
          project(1, 0, 0),
          project(1, 0, 1),
          project(0, 0, 1),
          project(0, 1, 1)
        ])}
        fill="#1E293B"
        stroke="#0F172A"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {quads.map((q) => (
        <polygon
          key={q.key}
          points={q.points}
          fill={q.fill}
          stroke={q.highlight ? '#0F172A' : '#334155'}
          strokeWidth={q.highlight ? 1.8 : 0.8}
          opacity={parsed && !q.highlight ? 0.58 : 1}
        />
      ))}
      {renderArrow()}
      {/* Face orientation mini labels */}
      <text x="130" y="24" textAnchor="middle" fontSize="10" fontWeight="700" fill="#64748B">
        UP
      </text>
      <text x="48" y="182" textAnchor="middle" fontSize="10" fontWeight="700" fill="#64748B">
        FRONT
      </text>
      <text x="212" y="182" textAnchor="middle" fontSize="10" fontWeight="700" fill="#64748B">
        RIGHT
      </text>
    </svg>
  );
};
