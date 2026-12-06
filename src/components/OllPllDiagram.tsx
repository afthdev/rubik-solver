import React, { useId, useMemo } from 'react';
import { COLOR_META } from '../cube/types';
import { computeOllDiagram, computePllDiagram } from '../training/trainingData';

interface OllDiagramProps {
  alg: string;
  size?: number;
}

export const OllDiagram: React.FC<OllDiagramProps> = ({ alg, size = 76 }) => {
  const data = useMemo(() => computeOllDiagram(alg), [alg]);

  // Grid spans x: 16..84, y: 16..84 (each cell 20x20 with 2px gap)
  const cellPos = (i: number) => 17 + i * 23;
  const barThickness = 7;

  return (
    <svg
      viewBox="0 0 100 100"
      width={size}
      height={size}
      className="diagram-svg"
      aria-hidden="true"
    >
      {/* Top side bars (B row) */}
      {data.topSide.map((on, i) => (
        <rect
          key={`t-${i}`}
          x={cellPos(i)}
          y={7}
          width={20}
          height={barThickness}
          rx={2.5}
          fill={on ? '#FACC15' : '#475569'}
          opacity={on ? 1 : 0.45}
        />
      ))}

      {/* Bottom side bars (F row) */}
      {data.bottomSide.map((on, i) => (
        <rect
          key={`b-${i}`}
          x={cellPos(i)}
          y={86}
          width={20}
          height={barThickness}
          rx={2.5}
          fill={on ? '#FACC15' : '#475569'}
          opacity={on ? 1 : 0.45}
        />
      ))}

      {/* Left side bars (L col) */}
      {data.leftSide.map((on, i) => (
        <rect
          key={`l-${i}`}
          x={7}
          y={cellPos(i)}
          width={barThickness}
          height={20}
          rx={2.5}
          fill={on ? '#FACC15' : '#475569'}
          opacity={on ? 1 : 0.45}
        />
      ))}

      {/* Right side bars (R col) */}
      {data.rightSide.map((on, i) => (
        <rect
          key={`r-${i}`}
          x={86}
          y={cellPos(i)}
          width={barThickness}
          height={20}
          rx={2.5}
          fill={on ? '#FACC15' : '#475569'}
          opacity={on ? 1 : 0.45}
        />
      ))}

      {/* Dark backing plate */}
      <rect x={15} y={15} width={70} height={70} rx={6} fill="#0f172a" />

      {/* 3x3 U Face stickers */}
      {data.uMask.map((on, idx) => {
        const r = Math.floor(idx / 3);
        const c = idx % 3;
        return (
          <rect
            key={`u-${idx}`}
            x={cellPos(c)}
            y={cellPos(r)}
            width={20}
            height={20}
            rx={3}
            fill={on ? '#FACC15' : '#334155'}
          />
        );
      })}
    </svg>
  );
};

interface PllDiagramProps {
  alg: string;
  size?: number;
}

export const PllDiagram: React.FC<PllDiagramProps> = ({ alg, size = 76 }) => {
  const uid = useId().replace(/:/g, '');
  const data = useMemo(() => computePllDiagram(alg), [alg]);

  const cellPos = (i: number) => 17 + i * 23;
  const centerOf = (idx: number): [number, number] => {
    const r = Math.floor(idx / 3);
    const c = idx % 3;
    return [cellPos(c) + 10, cellPos(r) + 10];
  };

  // Detect bidirectional 2-swaps so opposing arrows offset slightly side-by-side
  const hasReverse = (fromIdx: number, toIdx: number) =>
    data.arrows.some((a) => a.fromIdx === toIdx && a.toIdx === fromIdx);

  return (
    <svg
      viewBox="0 0 100 100"
      width={size}
      height={size}
      className="diagram-svg"
      aria-hidden="true"
    >
      <defs>
        <marker
          id={`arr-c-${uid}`}
          viewBox="0 0 10 10"
          refX="7"
          refY="5"
          markerWidth="4.2"
          markerHeight="4.2"
          orient="auto-start-reverse"
        >
          <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#0f172a" />
        </marker>
        <marker
          id={`arr-e-${uid}`}
          viewBox="0 0 10 10"
          refX="7"
          refY="5"
          markerWidth="4.2"
          markerHeight="4.2"
          orient="auto-start-reverse"
        >
          <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#dc2626" />
        </marker>
      </defs>

      {/* Top side bars */}
      {data.topColors.map((col, i) => (
        <rect
          key={`t-${i}`}
          x={cellPos(i)}
          y={7}
          width={20}
          height={7}
          rx={2.5}
          fill={COLOR_META[col].hex}
          stroke="rgba(15,23,42,0.28)"
          strokeWidth={0.7}
        />
      ))}

      {/* Bottom side bars */}
      {data.bottomColors.map((col, i) => (
        <rect
          key={`b-${i}`}
          x={cellPos(i)}
          y={86}
          width={20}
          height={7}
          rx={2.5}
          fill={COLOR_META[col].hex}
          stroke="rgba(15,23,42,0.28)"
          strokeWidth={0.7}
        />
      ))}

      {/* Left side bars */}
      {data.leftColors.map((col, i) => (
        <rect
          key={`l-${i}`}
          x={7}
          y={cellPos(i)}
          width={7}
          height={20}
          rx={2.5}
          fill={COLOR_META[col].hex}
          stroke="rgba(15,23,42,0.28)"
          strokeWidth={0.7}
        />
      ))}

      {/* Right side bars */}
      {data.rightColors.map((col, i) => (
        <rect
          key={`r-${i}`}
          x={86}
          y={cellPos(i)}
          width={7}
          height={20}
          rx={2.5}
          fill={COLOR_META[col].hex}
          stroke="rgba(15,23,42,0.28)"
          strokeWidth={0.7}
        />
      ))}

      {/* Dark backing plate & solved Yellow U face */}
      <rect x={15} y={15} width={70} height={70} rx={6} fill="#0f172a" />
      {Array.from({ length: 9 }, (_, idx) => {
        const r = Math.floor(idx / 3);
        const c = idx % 3;
        return (
          <rect
            key={`u-${idx}`}
            x={cellPos(c)}
            y={cellPos(r)}
            width={20}
            height={20}
            rx={3}
            fill="#FACC15"
          />
        );
      })}

      {/* Permutation arrows */}
      {data.arrows.map((arrow, i) => {
        const [x1, y1] = centerOf(arrow.fromIdx);
        const [x2, y2] = centerOf(arrow.toIdx);
        const dx = x2 - x1;
        const dy = y2 - y1;
        const len = Math.hypot(dx, dy) || 1;
        const ux = dx / len;
        const uy = dy / len;
        // Normal offset for bidirectional swaps
        const offset = hasReverse(arrow.fromIdx, arrow.toIdx) ? 3.2 : 0;
        const nx = -uy * offset;
        const ny = ux * offset;

        const padStart = 4.5;
        const padEnd = 5.5;
        const sx = x1 + ux * padStart + nx;
        const sy = y1 + uy * padStart + ny;
        const ex = x2 - ux * padEnd + nx;
        const ey = y2 - uy * padEnd + ny;

        const isEdge = arrow.kind === 'edge';
        return (
          <line
            key={`arr-${i}`}
            x1={sx}
            y1={sy}
            x2={ex}
            y2={ey}
            stroke={isEdge ? '#dc2626' : '#0f172a'}
            strokeWidth={2.4}
            strokeLinecap="round"
            markerEnd={`url(#${isEdge ? 'arr-e' : 'arr-c'}-${uid})`}
          />
        );
      })}
    </svg>
  );
};
