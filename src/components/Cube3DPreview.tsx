import React, { useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { parseMove } from '../cube/engine';
import { COLOR_META, CubeColor, CubeFaces, CubeSize } from '../cube/types';
import { useI18n } from '../i18n/translations';

export interface CubeTurnTransition {
  fromFaces: CubeFaces;
  move: string;
  id: number;
}

interface Cube3DPreviewProps {
  faces: CubeFaces;
  size: CubeSize;
  activeMove?: string | null;
  transition?: CubeTurnTransition | null;
  durationMs?: number;
  compact?: boolean;
  interactive?: boolean;
  celebrate?: boolean;
  shaking?: boolean;
}

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

interface ProjectedQuad {
  pts: [number, number][];
  depth: number;
  fill: string;
  stroke: string;
  strokeWidth: number;
  isSticker: boolean;
  dimmed: boolean;
}

const DEFAULT_YAW = -0.66; // ~ -38 deg (shows Front on left, Right on right)
const DEFAULT_PITCH = 0.48; // ~ +27.5 deg (shows Up on top)
const CAM_DIST = 8.5;

const FACE_SHADE: Record<string, number> = {
  U: 1.04,
  F: 0.98,
  R: 0.9,
  L: 0.88,
  B: 0.84,
  D: 0.8
};

function shadeHex(hex: string, factor: number): string {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return `rgb(${clamp(r * factor)}, ${clamp(g * factor)}, ${clamp(b * factor)})`;
}

function easeOutSpring(t: number): number {
  if (t >= 1) return 1;
  if (t <= 0) return 0;
  const c1 = 1.25;
  const c3 = c1 + 1;
  const x = t - 1;
  return 1 + c3 * x * x * x + c1 * x * x;
}

function rotatePointAxis(p: Vec3, axis: 'x' | 'y' | 'z', angle: number): Vec3 {
  if (angle === 0) return p;
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  if (axis === 'x') {
    return { x: p.x, y: p.y * c - p.z * s, z: p.y * s + p.z * c };
  }
  if (axis === 'y') {
    return { x: p.x * c + p.z * s, y: p.y, z: -p.x * s + p.z * c };
  }
  return { x: p.x * c - p.y * s, y: p.x * s + p.y * c, z: p.z };
}

function toCameraSpace(p: Vec3, yaw: number, pitch: number): Vec3 {
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const x1 = p.x * cy + p.z * sy;
  const z1 = -p.x * sy + p.z * cy;

  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  const y2 = p.y * cp - z1 * sp;
  const z2 = p.y * sp + z1 * cp;
  return { x: x1, y: y2, z: z2 };
}

function projectToScreen(
  cam: Vec3,
  cx: number,
  cy: number,
  scale: number
): [number, number] {
  const persp = CAM_DIST / (CAM_DIST - cam.z);
  return [cx + cam.x * scale * persp, cy - cam.y * scale * persp];
}

function getTurnSpec(
  move: string,
  size: CubeSize
): {
  axis: 'x' | 'y' | 'z';
  angle: number;
  sliceSide: number;
  isSliceMove: boolean;
  matchesCubie: (ix: number, iy: number, iz: number) => boolean;
} | null {
  let parsed: ReturnType<typeof parseMove>;
  try {
    parsed = parseMove(move);
  } catch {
    return null;
  }
  const { base, depth, quarterTurns } = parsed;
  const d = Math.min(depth, size);
  const mult = quarterTurns === 3 ? -1 : quarterTurns;
  const q = Math.PI / 2;

  switch (base) {
    case 'U':
      return {
        axis: 'y',
        angle: -q * mult,
        sliceSide: 1,
        isSliceMove: d < size,
        matchesCubie: (_, iy) => iy >= size - d
      };
    case 'D':
      return {
        axis: 'y',
        angle: q * mult,
        sliceSide: -1,
        isSliceMove: d < size,
        matchesCubie: (_, iy) => iy < d
      };
    case 'R':
      return {
        axis: 'x',
        angle: -q * mult,
        sliceSide: 1,
        isSliceMove: d < size,
        matchesCubie: (ix) => ix >= size - d
      };
    case 'L':
      return {
        axis: 'x',
        angle: q * mult,
        sliceSide: -1,
        isSliceMove: d < size,
        matchesCubie: (ix) => ix < d
      };
    case 'F':
      return {
        axis: 'z',
        angle: -q * mult,
        sliceSide: 1,
        isSliceMove: d < size,
        matchesCubie: (_, __, iz) => iz >= size - d
      };
    case 'B':
      return {
        axis: 'z',
        angle: q * mult,
        sliceSide: -1,
        isSliceMove: d < size,
        matchesCubie: (_, __, iz) => iz < d
      };
    case 'M': {
      const mid = Math.floor(size / 2);
      return {
        axis: 'x',
        angle: q * mult,
        sliceSide: 0,
        isSliceMove: false,
        matchesCubie: (ix) => ix === mid
      };
    }
    case 'E': {
      const mid = Math.floor(size / 2);
      return {
        axis: 'y',
        angle: q * mult,
        sliceSide: 0,
        isSliceMove: false,
        matchesCubie: (_, iy) => iy === mid
      };
    }
    case 'S': {
      const mid = Math.floor(size / 2);
      return {
        axis: 'z',
        angle: -q * mult,
        sliceSide: 0,
        isSliceMove: false,
        matchesCubie: (_, __, iz) => iz === mid
      };
    }
    case 'x':
      return {
        axis: 'x',
        angle: -q * mult,
        sliceSide: 0,
        isSliceMove: false,
        matchesCubie: () => true
      };
    case 'y':
      return {
        axis: 'y',
        angle: -q * mult,
        sliceSide: 0,
        isSliceMove: false,
        matchesCubie: () => true
      };
    case 'z':
      return {
        axis: 'z',
        angle: -q * mult,
        sliceSide: 0,
        isSliceMove: false,
        matchesCubie: () => true
      };
  }
}

function drawRoundedQuad(
  ctx: CanvasRenderingContext2D,
  pts: [number, number][],
  radius: number
) {
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    const pPrev = pts[(i + 3) % 4];
    const pCurr = pts[i];
    const pNext = pts[(i + 1) % 4];

    const v1x = pPrev[0] - pCurr[0];
    const v1y = pPrev[1] - pCurr[1];
    const v2x = pNext[0] - pCurr[0];
    const v2y = pNext[1] - pCurr[1];
    const len1 = Math.hypot(v1x, v1y) || 1;
    const len2 = Math.hypot(v2x, v2y) || 1;
    const r = Math.min(radius, len1 * 0.28, len2 * 0.28);

    const sx = pCurr[0] + (v1x / len1) * r;
    const sy = pCurr[1] + (v1y / len1) * r;
    const ex = pCurr[0] + (v2x / len2) * r;
    const ey = pCurr[1] + (v2y / len2) * r;

    if (i === 0) ctx.moveTo(sx, sy);
    else ctx.lineTo(sx, sy);
    ctx.quadraticCurveTo(pCurr[0], pCurr[1], ex, ey);
  }
  ctx.closePath();
}

export const Cube3DPreview: React.FC<Cube3DPreviewProps> = ({
  faces,
  size,
  activeMove,
  transition,
  durationMs = 380,
  compact = false,
  interactive = false,
  celebrate = false,
  shaking = false
}) => {
  const { t } = useI18n();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const viewRef = useRef({ yaw: DEFAULT_YAW, pitch: DEFAULT_PITCH });
  const dragRef = useRef<{ active: boolean; x: number; y: number }>({
    active: false,
    x: 0,
    y: 0
  });
  const [hasOrbited, setHasOrbited] = useState(false);

  const animRef = useRef<{
    id: number;
    fromFaces: CubeFaces;
    move: string;
    startTime: number;
    duration: number;
    active: boolean;
  }>({
    id: -1,
    fromFaces: faces,
    move: '',
    startTime: 0,
    duration: durationMs,
    active: false
  });

  const celebrateRef = useRef<{ active: boolean; startTime: number }>({
    active: false,
    startTime: 0
  });
  const shakeRef = useRef<{ active: boolean; startTime: number }>({
    active: false,
    startTime: 0
  });
  const renderOnceRef = useRef<() => void>(() => {});

  useEffect(() => {
    if (transition && transition.id !== animRef.current.id) {
      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      animRef.current = {
        id: transition.id,
        fromFaces: transition.fromFaces,
        move: transition.move,
        startTime: performance.now(),
        duration: prefersReduced ? 1 : durationMs,
        active: !prefersReduced
      };
    }
  }, [transition, durationMs]);

  useEffect(() => {
    if (celebrate) {
      celebrateRef.current = { active: true, startTime: performance.now() };
    } else {
      celebrateRef.current.active = false;
    }
  }, [celebrate]);

  useEffect(() => {
    if (shaking) {
      shakeRef.current = { active: true, startTime: performance.now() };
    } else {
      shakeRef.current.active = false;
    }
  }, [shaking]);

  useEffect(() => {
    let rafId = 0;

    const renderFrame = (now: number) => {
      rafId = 0;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const cssWidth = compact ? 168 : 264;
      const cssHeight = compact ? 148 : 228;
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      if (canvas.width !== Math.round(cssWidth * dpr) || canvas.height !== Math.round(cssHeight * dpr)) {
        canvas.width = Math.round(cssWidth * dpr);
        canvas.height = Math.round(cssHeight * dpr);
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, cssWidth, cssHeight);

      let drawFaces = faces;
      let turnAxis: 'x' | 'y' | 'z' | null = null;
      let turnAngle = 0;
      let turnSpec: ReturnType<typeof getTurnSpec> = null;
      let isAnimatingTurn = false;

      if (animRef.current.active) {
        const elapsed = now - animRef.current.startTime;
        const rawT = Math.min(1, elapsed / animRef.current.duration);
        if (rawT >= 1) {
          animRef.current.active = false;
        } else {
          turnSpec = getTurnSpec(animRef.current.move, size);
          if (turnSpec) {
            isAnimatingTurn = true;
            drawFaces = animRef.current.fromFaces;
            turnAxis = turnSpec.axis;
            turnAngle = turnSpec.angle * easeOutSpring(rawT);
          } else {
            animRef.current.active = false;
          }
        }
      }

      let extraYaw = 0;
      let extraPitch = 0;
      let shiftX = 0;
      let liftY = 0;
      let bounceScale = 1;
      let keepLooping = isAnimatingTurn;

      if (shakeRef.current.active) {
        keepLooping = true;
        const se = (now - shakeRef.current.startTime) / 1000;
        extraYaw = Math.sin(se * 44) * 0.28 + Math.cos(se * 19) * 0.12;
        extraPitch = Math.cos(se * 38) * 0.2;
        shiftX = Math.sin(se * 52) * (compact ? 6 : 10);
        liftY = Math.abs(Math.sin(se * 29)) * (compact ? 7 : 11);
        bounceScale = 1 + Math.sin(se * 34) * 0.05;
      } else if (celebrateRef.current.active) {
        const ce = (now - celebrateRef.current.startTime) / 1000;
        if (ce < 1.1) {
          keepLooping = true;
          const decay = Math.exp(-ce * 4.2);
          bounceScale = 1 + Math.sin(ce * 14) * 0.06 * decay;
          liftY = Math.sin(ce * 10) * 6 * decay;
          extraYaw = Math.sin(ce * 6.5) * 0.14 * decay;
        } else {
          celebrateRef.current.active = false;
        }
      }

      const yaw = viewRef.current.yaw + extraYaw;
      const pitch = viewRef.current.pitch + extraPitch;
      const cx = cssWidth / 2 + shiftX;
      const cy = cssHeight / 2 + (compact ? 2 : 4) - liftY;
      const scale = (compact ? 42 : 66) * bounceScale;

      // Soft ground shadow
      const isDark =
        typeof document !== 'undefined' && document.documentElement.dataset.theme === 'dark';
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(
        cx,
        cy + scale * 1.48,
        scale * 1.08,
        scale * 0.24,
        0,
        0,
        Math.PI * 2
      );
      ctx.fillStyle = isDark ? 'rgba(0, 0, 0, 0.34)' : 'rgba(15, 23, 42, 0.09)';
      ctx.fill();
      ctx.restore();

      let nextMoveSpec: ReturnType<typeof getTurnSpec> = null;
      if (!isAnimatingTurn && activeMove) {
        nextMoveSpec = getTurnSpec(activeMove, size);
      }

      const cell = 2 / size;
      const half = (cell * 0.94) / 2;
      const stickerInset = half * 0.82;
      const stickerPop = 0.004;

      const buildGroupQuads = (targetRotatingSlice: boolean): ProjectedQuad[] => {
        const quads: ProjectedQuad[] = [];
        const angle = targetRotatingSlice && turnAxis ? turnAngle : 0;

        for (let ix = 0; ix < size; ix++) {
          for (let iy = 0; iy < size; iy++) {
            for (let iz = 0; iz < size; iz++) {
              // Skip hidden interior cubies
              if (
                ix > 0 &&
                ix < size - 1 &&
                iy > 0 &&
                iy < size - 1 &&
                iz > 0 &&
                iz < size - 1
              ) {
                continue;
              }

              const inSlice = turnSpec ? turnSpec.matchesCubie(ix, iy, iz) : false;
              if (isAnimatingTurn && inSlice !== targetRotatingSlice) continue;
              if (!isAnimatingTurn && targetRotatingSlice) continue;

              const highlightCubie =
                !isAnimatingTurn && nextMoveSpec
                  ? nextMoveSpec.matchesCubie(ix, iy, iz)
                  : true;

              const bx = -1 + (ix + 0.5) * cell;
              const by = -1 + (iy + 0.5) * cell;
              const bz = -1 + (iz + 0.5) * cell;

              const cubieFaces: {
                faceKey: string;
                normal: Vec3;
                corners: Vec3[];
                stickerColor: CubeColor | null;
              }[] = [
                {
                  faceKey: 'U',
                  normal: { x: 0, y: 1, z: 0 },
                  corners: [
                    { x: bx - half, y: by + half, z: bz - half },
                    { x: bx + half, y: by + half, z: bz - half },
                    { x: bx + half, y: by + half, z: bz + half },
                    { x: bx - half, y: by + half, z: bz + half }
                  ],
                  stickerColor:
                    iy === size - 1 ? drawFaces.U[iz * size + ix] : null
                },
                {
                  faceKey: 'D',
                  normal: { x: 0, y: -1, z: 0 },
                  corners: [
                    { x: bx - half, y: by - half, z: bz + half },
                    { x: bx + half, y: by - half, z: bz + half },
                    { x: bx + half, y: by - half, z: bz - half },
                    { x: bx - half, y: by - half, z: bz - half }
                  ],
                  stickerColor:
                    iy === 0 ? drawFaces.D[(size - 1 - iz) * size + ix] : null
                },
                {
                  faceKey: 'F',
                  normal: { x: 0, y: 0, z: 1 },
                  corners: [
                    { x: bx - half, y: by + half, z: bz + half },
                    { x: bx + half, y: by + half, z: bz + half },
                    { x: bx + half, y: by - half, z: bz + half },
                    { x: bx - half, y: by - half, z: bz + half }
                  ],
                  stickerColor:
                    iz === size - 1 ? drawFaces.F[(size - 1 - iy) * size + ix] : null
                },
                {
                  faceKey: 'B',
                  normal: { x: 0, y: 0, z: -1 },
                  corners: [
                    { x: bx + half, y: by + half, z: bz - half },
                    { x: bx - half, y: by + half, z: bz - half },
                    { x: bx - half, y: by - half, z: bz - half },
                    { x: bx + half, y: by - half, z: bz - half }
                  ],
                  stickerColor:
                    iz === 0
                      ? drawFaces.B[(size - 1 - iy) * size + (size - 1 - ix)]
                      : null
                },
                {
                  faceKey: 'R',
                  normal: { x: 1, y: 0, z: 0 },
                  corners: [
                    { x: bx + half, y: by + half, z: bz + half },
                    { x: bx + half, y: by + half, z: bz - half },
                    { x: bx + half, y: by - half, z: bz - half },
                    { x: bx + half, y: by - half, z: bz + half }
                  ],
                  stickerColor:
                    ix === size - 1
                      ? drawFaces.R[(size - 1 - iy) * size + (size - 1 - iz)]
                      : null
                },
                {
                  faceKey: 'L',
                  normal: { x: -1, y: 0, z: 0 },
                  corners: [
                    { x: bx - half, y: by + half, z: bz - half },
                    { x: bx - half, y: by + half, z: bz + half },
                    { x: bx - half, y: by - half, z: bz + half },
                    { x: bx - half, y: by - half, z: bz - half }
                  ],
                  stickerColor:
                    ix === 0 ? drawFaces.L[(size - 1 - iy) * size + iz] : null
                }
              ];

              for (const cf of cubieFaces) {
                const rotNormal = turnAxis
                  ? rotatePointAxis(cf.normal, turnAxis, angle)
                  : cf.normal;
                const camNormal = toCameraSpace(rotNormal, yaw, pitch);

                const rotCorners = cf.corners.map((pt) =>
                  turnAxis ? rotatePointAxis(pt, turnAxis, angle) : pt
                );
                const camCorners = rotCorners.map((pt) => toCameraSpace(pt, yaw, pitch));
                const centerCam = {
                  x:
                    (camCorners[0].x + camCorners[1].x + camCorners[2].x + camCorners[3].x) /
                    4,
                  y:
                    (camCorners[0].y + camCorners[1].y + camCorners[2].y + camCorners[3].y) /
                    4,
                  z:
                    (camCorners[0].z + camCorners[1].z + camCorners[2].z + camCorners[3].z) /
                    4
                };

                // Perspective backface culling
                const viewDot =
                  -centerCam.x * camNormal.x -
                  centerCam.y * camNormal.y +
                  (CAM_DIST - centerCam.z) * camNormal.z;
                if (viewDot <= 0) continue;

                const projPts = camCorners.map((c) => projectToScreen(c, cx, cy, scale));
                quads.push({
                  pts: projPts,
                  depth: centerCam.z,
                  fill: '#1e293b',
                  stroke: '#0f172a',
                  strokeWidth: 0.7,
                  isSticker: false,
                  dimmed: false
                });

                if (cf.stickerColor) {
                  // Compute sticker corners inset toward face center + nudged slightly outward
                  const sPts: [number, number][] = [0, 1, 2, 3].map((idx) => {
                    const corner = rotCorners[idx];
                    const centerWorld = {
                      x:
                        (rotCorners[0].x +
                          rotCorners[1].x +
                          rotCorners[2].x +
                          rotCorners[3].x) /
                        4,
                      y:
                        (rotCorners[0].y +
                          rotCorners[1].y +
                          rotCorners[2].y +
                          rotCorners[3].y) /
                        4,
                      z:
                        (rotCorners[0].z +
                          rotCorners[1].z +
                          rotCorners[2].z +
                          rotCorners[3].z) /
                        4
                    };
                    const ratio = stickerInset / half;
                    const worldPt = {
                      x:
                        centerWorld.x +
                        (corner.x - centerWorld.x) * ratio +
                        rotNormal.x * stickerPop,
                      y:
                        centerWorld.y +
                        (corner.y - centerWorld.y) * ratio +
                        rotNormal.y * stickerPop,
                      z:
                        centerWorld.z +
                        (corner.z - centerWorld.z) * ratio +
                        rotNormal.z * stickerPop
                    };
                    return projectToScreen(toCameraSpace(worldPt, yaw, pitch), cx, cy, scale);
                  });

                  const baseHex = COLOR_META[cf.stickerColor].hex;
                  const shade = FACE_SHADE[cf.faceKey] ?? 0.94;
                  quads.push({
                    pts: sPts,
                    depth: centerCam.z + 0.005,
                    fill: shadeHex(baseHex, shade),
                    stroke: highlightCubie ? 'rgba(15, 23, 42, 0.45)' : 'rgba(15, 23, 42, 0.25)',
                    strokeWidth: 0.6,
                    isSticker: true,
                    dimmed: !highlightCubie
                  });
                }
              }
            }
          }
        }

        quads.sort((a, b) => a.depth - b.depth);
        return quads;
      };

      const drawQuads = (list: ProjectedQuad[]) => {
        const cornerR = Math.max(1.5, (compact ? 3.5 : 5.5) / size);
        for (const q of list) {
          ctx.save();
          if (q.dimmed) {
            ctx.globalAlpha = 0.56;
          }
          drawRoundedQuad(ctx, q.pts, q.isSticker ? cornerR : cornerR * 0.6);
          ctx.fillStyle = q.fill;
          ctx.fill();
          ctx.lineWidth = q.strokeWidth;
          ctx.strokeStyle = q.stroke;
          ctx.stroke();
          ctx.restore();
        }
      };

      if (isAnimatingTurn && turnSpec && turnSpec.isSliceMove) {
        // Separating plane guarantees exact occlusion order between rotating slice & stationary body
        const axisVec: Vec3 =
          turnSpec.axis === 'x'
            ? { x: turnSpec.sliceSide, y: 0, z: 0 }
            : turnSpec.axis === 'y'
              ? { x: 0, y: turnSpec.sliceSide, z: 0 }
              : { x: 0, y: 0, z: turnSpec.sliceSide };
        const camDir = toCameraSpace(axisVec, yaw, pitch);
        const sliceQuads = buildGroupQuads(true);
        const restQuads = buildGroupQuads(false);

        if (camDir.z >= 0) {
          drawQuads(restQuads);
          drawQuads(sliceQuads);
        } else {
          drawQuads(sliceQuads);
          drawQuads(restQuads);
        }
      } else if (isAnimatingTurn) {
        drawQuads(buildGroupQuads(true));
      } else {
        drawQuads(buildGroupQuads(false));
      }

      // Draw crisp 3D directional arrow for the active next move
      if (!isAnimatingTurn && activeMove) {
        try {
          const parsed = parseMove(activeMove);
          const { base, quarterTurns } = parsed;
          const isCCW = quarterTurns === 3;
          const isDouble = quarterTurns === 2;

          let pStartW: Vec3 | null = null;
          let pEndW: Vec3 | null = null;

          if (base === 'U' || base === 'D') {
            const y = base === 'U' ? 0.72 : -0.72;
            const left: Vec3 = { x: -0.68, y, z: 1.09 };
            const right: Vec3 = { x: 0.68, y, z: 1.09 };
            const cwL2R = base === 'D';
            const dirL2R = isCCW ? !cwL2R : cwL2R;
            pStartW = dirL2R ? left : right;
            pEndW = dirL2R ? right : left;
          } else if (base === 'R' || base === 'L') {
            const x = base === 'R' ? 0.72 : -0.72;
            const bot: Vec3 = { x, y: -0.68, z: 1.09 };
            const top: Vec3 = { x, y: 0.68, z: 1.09 };
            const cwUp = base === 'R';
            const dirUp = isCCW ? !cwUp : cwUp;
            pStartW = dirUp ? bot : top;
            pEndW = dirUp ? top : bot;
          } else if (base === 'F' || base === 'B') {
            const z = base === 'F' ? 0.72 : -0.72;
            const left: Vec3 = { x: -0.64, y: 1.09, z };
            const right: Vec3 = { x: 0.64, y: 1.09, z };
            const cwR = base === 'F';
            const dirR = isCCW ? !cwR : cwR;
            pStartW = dirR ? left : right;
            pEndW = dirR ? right : left;
          }

          if (pStartW && pEndW) {
            const p1 = projectToScreen(toCameraSpace(pStartW, yaw, pitch), cx, cy, scale);
            const p2 = projectToScreen(toCameraSpace(pEndW, yaw, pitch), cx, cy, scale);
            const dx = p2[0] - p1[0];
            const dy = p2[1] - p1[1];
            const len = Math.hypot(dx, dy) || 1;
            const ux = dx / len;
            const uy = dy / len;

            ctx.save();
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';

            ctx.beginPath();
            ctx.moveTo(p1[0], p1[1]);
            ctx.lineTo(p2[0], p2[1]);
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 6.5;
            ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(p1[0], p1[1]);
            ctx.lineTo(p2[0], p2[1]);
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 3.2;
            ctx.stroke();

            const head1: [number, number] = [
              p2[0] - ux * 11 - uy * 6.5,
              p2[1] - uy * 11 + ux * 6.5
            ];
            const head2: [number, number] = [
              p2[0] - ux * 11 + uy * 6.5,
              p2[1] - uy * 11 - ux * 6.5
            ];
            ctx.beginPath();
            ctx.moveTo(p2[0], p2[1]);
            ctx.lineTo(head1[0], head1[1]);
            ctx.lineTo(head2[0], head2[1]);
            ctx.closePath();
            ctx.fillStyle = '#ffffff';
            ctx.fill();
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 1.6;
            ctx.stroke();

            if (isDouble) {
              const mx = (p1[0] + p2[0]) / 2;
              const my = (p1[1] + p2[1]) / 2 - 10;
              ctx.font = '800 11px -apple-system, BlinkMacSystemFont, sans-serif';
              ctx.textAlign = 'center';
              ctx.lineWidth = 3.5;
              ctx.strokeStyle = '#0f172a';
              ctx.strokeText('2×', mx, my);
              ctx.fillStyle = '#ffffff';
              ctx.fillText('2×', mx, my);
            }
            ctx.restore();
          }
        } catch {
          // Ignore non-standard notation arrow
        }
      }

      ctx.restore();

      if (keepLooping) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    renderOnceRef.current = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame((ts) => {
          rafId = 0;
          renderFrame(ts);
        });
      }
    };

    rafId = window.requestAnimationFrame((ts) => {
      rafId = 0;
      renderFrame(ts);
    });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [faces, size, activeMove, transition, durationMs, compact, celebrate, shaking]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!interactive) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = { active: true, x: e.clientX, y: e.clientY };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!interactive || !dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.x;
    const dy = e.clientY - dragRef.current.y;
    dragRef.current.x = e.clientX;
    dragRef.current.y = e.clientY;
    viewRef.current.yaw += dx * 0.012;
    viewRef.current.pitch = Math.max(
      -1.15,
      Math.min(1.15, viewRef.current.pitch + dy * 0.012)
    );
    if (!hasOrbited) setHasOrbited(true);
    renderOnceRef.current();
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!interactive) return;
    dragRef.current.active = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if already released
    }
  };

  const handleResetView = () => {
    viewRef.current = { yaw: DEFAULT_YAW, pitch: DEFAULT_PITCH };
    setHasOrbited(false);
    renderOnceRef.current();
  };

  return (
    <div className="cube-3d-wrap" dir="ltr">
      <canvas
        ref={canvasRef}
        className={`cube-3d-canvas ${compact ? 'compact' : 'standard'} ${interactive ? 'interactive' : ''}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        aria-label={t.cube3DAria}
      />
      {interactive && (
        <div className="cube-3d-footer">
          <span className="cube-3d-hint">{t.dragCubeHint}</span>
          {hasOrbited && (
            <button
              type="button"
              className="icon-pill-btn cube-reset-btn"
              onClick={handleResetView}
            >
              <RotateCcw size={11} />
              {t.resetAngle}
            </button>
          )}
        </div>
      )}
    </div>
  );
};
