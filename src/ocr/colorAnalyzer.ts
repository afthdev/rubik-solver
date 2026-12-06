import { CapturedFace, CubeColor, CubeFaces, CubeSize, FACE_ORDER, FaceId, RgbColor } from '../cube/types';

export interface LabColor {
  L: number;
  a: number;
  b: number;
}

const ALL_COLORS: CubeColor[] = ['W', 'Y', 'R', 'O', 'G', 'B'];

// Reference sRGB -> Lab prototypes under neutral D65 illumination
const REFERENCE_RGB: Record<CubeColor, RgbColor> = {
  W: { r: 245, g: 245, b: 245 },
  Y: { r: 245, g: 215, b: 30 },
  R: { r: 205, g: 32, b: 38 },
  O: { r: 245, g: 112, b: 22 },
  G: { r: 25, g: 165, b: 68 },
  B: { r: 30, g: 108, b: 215 }
};

export function rgbToLab(rgb: RgbColor): LabColor {
  const toLinear = (c: number) => {
    const v = Math.min(255, Math.max(0, c)) / 255;
    return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  const r = toLinear(rgb.r);
  const g = toLinear(rgb.g);
  const b = toLinear(rgb.b);

  // sRGB D65 -> XYZ
  const x = (r * 0.4124564 + g * 0.3575761 + b * 0.1804375) / 0.95047;
  const y = (r * 0.2126729 + g * 0.7151522 + b * 0.0721750) / 1.0;
  const z = (r * 0.0193339 + g * 0.1191920 + b * 0.9503041) / 1.08883;

  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const fx = f(x);
  const fy = f(y);
  const fz = f(z);

  return {
    L: 116 * fy - 16,
    a: 500 * (fx - fy),
    b: 200 * (fy - fz)
  };
}

const REFERENCE_LAB: Record<CubeColor, LabColor> = {
  W: rgbToLab(REFERENCE_RGB.W),
  Y: rgbToLab(REFERENCE_RGB.Y),
  R: rgbToLab(REFERENCE_RGB.R),
  O: rgbToLab(REFERENCE_RGB.O),
  G: rgbToLab(REFERENCE_RGB.G),
  B: rgbToLab(REFERENCE_RGB.B)
};

function labDistSq(c1: LabColor, c2: LabColor, lWeight = 0.55): number {
  const dL = (c1.L - c2.L) * lWeight;
  const da = c1.a - c2.a;
  const db = c1.b - c2.b;
  return dL * dL + da * da + db * db;
}

function labChroma(c: LabColor): number {
  return Math.hypot(c.a, c.b);
}

function labHueDeg(c: LabColor): number {
  return (Math.atan2(c.b, c.a) * 180) / Math.PI;
}

function hueDiffDeg(h1: number, h2: number): number {
  let d = Math.abs(h1 - h2) % 360;
  if (d > 180) d = 360 - d;
  return d;
}

function isBlueHueLab(c: LabColor): boolean {
  return c.b < -11 && c.a > -22 && c.a < 45;
}

function perceptualCostSq(
  sample: LabColor,
  target: LabColor,
  isWhite: boolean,
  isBlue = false
): number {
  const c1 = labChroma(sample);
  const c2 = labChroma(target);

  if (isWhite) {
    const base = labDistSq(sample, target, 0.65);
    // Strongly penalize chromatic and blue-tinted samples from matching White
    const bluePenalty =
      sample.b < -11 ? Math.pow(-sample.b - 10, 2) * (sample.L < 82 ? 3.5 : 1.5) : 0;
    return base + c1 * c1 * 0.72 + bluePenalty;
  }

  // Tolerate lighter/glare-washed blue stickers as long as hue stays in the blue sector
  if (isBlue && isBlueHueLab(sample) && c1 > 12) {
    const dL = (sample.L - target.L) * 0.45;
    const da = (sample.a - target.a) * 0.7;
    const db = (sample.b - target.b) * 0.4;
    const hDiff = hueDiffDeg(labHueDeg(sample), labHueDeg(target));
    return dL * dL + da * da + db * db + hDiff * hDiff * 0.35;
  }

  const base = labDistSq(sample, target, 0.5);
  if (c1 > 16 && c2 > 16) {
    const hDiff = hueDiffDeg(labHueDeg(sample), labHueDeg(target));
    return base + hDiff * hDiff * 0.35;
  }
  return base;
}

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1
    ? sorted[mid]
    : (sorted[mid - 1] + sorted[mid]) / 2;
}

function generatePermutations<T>(arr: readonly T[]): T[][] {
  if (arr.length <= 1) return [[...arr]];
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i++) {
    const rest = [...arr.slice(0, i), ...arr.slice(i + 1)];
    for (const sub of generatePermutations(rest)) {
      out.push([arr[i], ...sub]);
    }
  }
  return out;
}

const ALL_COLOR_PERMUTATIONS = generatePermutations(ALL_COLORS);

/**
 * Classifies a single RGB sample using perceptual CIELAB + hue-aware distance.
 * Used for real-time live viewfinder feedback before all 6 faces are captured.
 */
export function classifySingleRgb(rgb: RgbColor): CubeColor {
  const lab = rgbToLab(rgb);
  const chroma = labChroma(lab);
  const blueExcess = rgb.b - Math.max(rgb.r, rgb.g);

  // White heuristic for dim/warm indoor lighting, guarded so cool/glare blue never snaps to White
  const notBlueTinted = lab.b > -11 && blueExcess < 22;
  if (notBlueTinted && ((lab.L > 48 && chroma < 15) || (lab.L > 68 && chroma < 22))) {
    return 'W';
  }

  let best: CubeColor = 'W';
  let bestDist = Infinity;
  for (const c of ALL_COLORS) {
    const d = perceptualCostSq(lab, REFERENCE_LAB[c], c === 'W', c === 'B');
    if (d < bestDist) {
      bestDist = d;
      best = c;
    }
  }
  return best;
}

/**
 * Samples an N x N grid of stickers from an ImageData buffer inside a normalized
 * square ROI [roi.x, roi.y, roi.w, roi.h] (0..1 relative to image dimensions).
 * Uses glare-biased trimmed mean inside each cell's inner 40% box to reject borders & specular glare.
 */
export function sampleCubeGridFromImageData(
  imageData: ImageData,
  size: CubeSize,
  roi = { x: 0.15, y: 0.15, w: 0.7, h: 0.7 }
): RgbColor[] {
  const { width, height, data } = imageData;
  const startX = roi.x * width;
  const startY = roi.y * height;
  const cellW = (roi.w * width) / size;
  const cellH = (roi.h * height) / size;

  const samples: RgbColor[] = [];

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      // Sample inner 40% of cell to avoid grid lines and plastic borders
      const x0 = Math.max(0, Math.floor(startX + (c + 0.3) * cellW));
      const x1 = Math.min(width - 1, Math.ceil(startX + (c + 0.7) * cellW));
      const y0 = Math.max(0, Math.floor(startY + (r + 0.3) * cellH));
      const y1 = Math.min(height - 1, Math.ceil(startY + (r + 0.7) * cellH));

      const pixels: { lum: number; r: number; g: number; b: number }[] = [];
      const step = Math.max(1, Math.floor((x1 - x0) / 10));
      for (let y = y0; y <= y1; y += step) {
        for (let x = x0; x <= x1; x += step) {
          const idx = (y * width + x) * 4;
          const pr = data[idx];
          const pg = data[idx + 1];
          const pb = data[idx + 2];
          const lum = 0.2126 * pr + 0.7152 * pg + 0.0722 * pb;
          pixels.push({ lum, r: pr, g: pg, b: pb });
        }
      }

      if (pixels.length === 0) {
        samples.push({ r: 128, g: 128, b: 128 });
        continue;
      }

      pixels.sort((a, b) => a.lum - b.lum);
      // Trim bottom 20% shadows/seams and top 28% specular glare highlights
      const lo = Math.floor(pixels.length * 0.2);
      const hi = Math.max(lo + 1, Math.ceil(pixels.length * 0.72));
      let sumR = 0;
      let sumG = 0;
      let sumB = 0;
      for (let i = lo; i < hi; i++) {
        sumR += pixels[i].r;
        sumG += pixels[i].g;
        sumB += pixels[i].b;
      }
      const count = hi - lo;
      samples.push({
        r: Math.round(sumR / count),
        g: Math.round(sumG / count),
        b: Math.round(sumB / count)
      });
    }
  }

  return samples;
}

export interface MergeAnalysisResult {
  faces: CubeFaces;
  /** Confidence 0..1 for each sticker per face */
  confidence: Record<FaceId, number[]>;
  /** True if balanced global clustering matched N^2 counts cleanly */
  autoBalanced: boolean;
}

/**
 * Solves exact minimum-cost balanced assignment of `total` items into 6 color
 * buckets of capacity `perFace` using successive shortest augmenting paths on
 * the 6-node residual color graph.
 */
function solveExactBalancedAssignment(
  costs: Record<CubeColor, number>[],
  perFace: number
): CubeColor[] {
  const total = costs.length;
  const assigned = new Array<CubeColor>(total);
  const counts: Record<CubeColor, number> = { W: 0, Y: 0, R: 0, O: 0, G: 0, B: 0 };

  for (let i = 0; i < total; i++) {
    let bestC: CubeColor = 'W';
    let bestCost = Infinity;
    for (const c of ALL_COLORS) {
      if (costs[i][c] < bestCost) {
        bestCost = costs[i][c];
        bestC = c;
      }
    }
    assigned[i] = bestC;
    counts[bestC]++;
  }

  // Augment along shortest paths in the 6-color residual graph until all counts === perFace
  while (true) {
    const overColor = ALL_COLORS.find((c) => counts[c] > perFace);
    if (!overColor) break;

    const edgeCost: Record<CubeColor, Record<CubeColor, number>> = {
      W: { W: Infinity, Y: Infinity, R: Infinity, O: Infinity, G: Infinity, B: Infinity },
      Y: { W: Infinity, Y: Infinity, R: Infinity, O: Infinity, G: Infinity, B: Infinity },
      R: { W: Infinity, Y: Infinity, R: Infinity, O: Infinity, G: Infinity, B: Infinity },
      O: { W: Infinity, Y: Infinity, R: Infinity, O: Infinity, G: Infinity, B: Infinity },
      G: { W: Infinity, Y: Infinity, R: Infinity, O: Infinity, G: Infinity, B: Infinity },
      B: { W: Infinity, Y: Infinity, R: Infinity, O: Infinity, G: Infinity, B: Infinity }
    };
    const edgeItem: Record<CubeColor, Record<CubeColor, number>> = {
      W: { W: -1, Y: -1, R: -1, O: -1, G: -1, B: -1 },
      Y: { W: -1, Y: -1, R: -1, O: -1, G: -1, B: -1 },
      R: { W: -1, Y: -1, R: -1, O: -1, G: -1, B: -1 },
      O: { W: -1, Y: -1, R: -1, O: -1, G: -1, B: -1 },
      G: { W: -1, Y: -1, R: -1, O: -1, G: -1, B: -1 },
      B: { W: -1, Y: -1, R: -1, O: -1, G: -1, B: -1 }
    };

    for (let i = 0; i < total; i++) {
      const u = assigned[i];
      const baseCost = costs[i][u];
      for (const v of ALL_COLORS) {
        if (v === u) continue;
        const delta = costs[i][v] - baseCost;
        if (delta < edgeCost[u][v]) {
          edgeCost[u][v] = delta;
          edgeItem[u][v] = i;
        }
      }
    }

    // Bellman-Ford on 6 vertices from overColor
    const dist: Record<CubeColor, number> = {
      W: Infinity,
      Y: Infinity,
      R: Infinity,
      O: Infinity,
      G: Infinity,
      B: Infinity
    };
    const prev: Partial<Record<CubeColor, CubeColor>> = {};
    dist[overColor] = 0;

    for (let iter = 0; iter < 5; iter++) {
      for (const u of ALL_COLORS) {
        if (!Number.isFinite(dist[u])) continue;
        for (const v of ALL_COLORS) {
          if (u === v || !Number.isFinite(edgeCost[u][v])) continue;
          const nd = dist[u] + edgeCost[u][v];
          if (nd < dist[v] - 1e-9) {
            dist[v] = nd;
            prev[v] = u;
          }
        }
      }
    }

    let bestTarget: CubeColor | null = null;
    let bestTargetDist = Infinity;
    for (const c of ALL_COLORS) {
      if (counts[c] < perFace && dist[c] < bestTargetDist) {
        bestTargetDist = dist[c];
        bestTarget = c;
      }
    }

    if (!bestTarget) break;

    // Apply moves along the shortest augmenting path
    const path: CubeColor[] = [];
    let cur: CubeColor | undefined = bestTarget;
    while (cur) {
      path.push(cur);
      if (cur === overColor) break;
      cur = prev[cur];
    }
    path.reverse();

    for (let k = 0; k < path.length - 1; k++) {
      const u = path[k];
      const v = path[k + 1];
      const itemIdx = edgeItem[u][v];
      if (itemIdx >= 0) {
        assigned[itemIdx] = v;
      }
    }
    counts[overColor]--;
    counts[bestTarget]++;
  }

  return assigned;
}

/**
 * Merges all 6 captured faces together and performs global lighting-aware
 * CIELAB clustering, optimal 1-to-1 cluster-to-color matching, and exact
 * min-cost balanced assignment across all 6 * N * N stickers.
 */
export function mergeAndAnalyzeSixFaces(
  captured: Record<FaceId, CapturedFace>,
  size: CubeSize
): MergeAnalysisResult {
  const perFace = size * size;
  const total = 6 * perFace;

  interface Item {
    face: FaceId;
    idx: number;
    lab: LabColor;
  }

  const items: Item[] = [];
  for (const f of FACE_ORDER) {
    const samples = captured[f].samples;
    for (let i = 0; i < perFace; i++) {
      items.push({ face: f, idx: i, lab: rgbToLab(samples[i]) });
    }
  }

  // Step 1: Robust White-Balance & Exposure Normalization via median of whitest stickers
  const whitenessScore = (lab: LabColor) =>
    labChroma(lab) + Math.max(0, -lab.b - 8) * 1.1 - lab.L * 0.35;
  const sortedByWhiteness = [...items].sort(
    (x, y) => whitenessScore(x.lab) - whitenessScore(y.lab)
  );
  const whiteSlice = sortedByWhiteness.slice(0, perFace);
  const medWa = median(whiteSlice.map((w) => w.lab.a));
  const medWb = median(whiteSlice.map((w) => w.lab.b));
  const medWL = median(whiteSlice.map((w) => w.lab.L));
  const lScale = Math.min(1.35, Math.max(0.85, 92 / Math.max(45, medWL)));

  const normItems = items.map((it) => ({
    ...it,
    lab: {
      L: Math.min(100, it.lab.L * lScale),
      a: it.lab.a - medWa * 0.78,
      b: it.lab.b - medWb * 0.78
    }
  }));

  // Step 2: Unsupervised 6-Cluster Discovery
  const isOddCube = size % 2 === 1;
  const midIdx = Math.floor(perFace / 2);
  const centerIndices = isOddCube
    ? FACE_ORDER.map((_, fIdx) => fIdx * perFace + midIdx)
    : [];

  let centersDistinct = false;
  if (isOddCube) {
    let minCenterDistSq = Infinity;
    for (let i = 0; i < 6; i++) {
      for (let j = i + 1; j < 6; j++) {
        const d = labDistSq(
          normItems[centerIndices[i]].lab,
          normItems[centerIndices[j]].lab,
          0.55
        );
        if (d < minCenterDistSq) minCenterDistSq = d;
      }
    }
    centersDistinct = minCenterDistSq > 120;
  }

  const clusterCentroids: LabColor[] = [];
  const pinnedCluster = new Map<number, number>();

  if (centersDistinct) {
    for (let k = 0; k < 6; k++) {
      const idx = centerIndices[k];
      clusterCentroids.push({ ...normItems[idx].lab });
      pinnedCluster.set(idx, k);
    }
  } else {
    // K-means++ farthest-point initialization starting from whitest sticker
    let whitestIdx = 0;
    let bestWhiteScore = Infinity;
    for (let i = 0; i < total; i++) {
      const s = whitenessScore(normItems[i].lab);
      if (s < bestWhiteScore) {
        bestWhiteScore = s;
        whitestIdx = i;
      }
    }
    clusterCentroids.push({ ...normItems[whitestIdx].lab });

    for (let k = 1; k < 6; k++) {
      let farthestIdx = 0;
      let maxMinD = -1;
      for (let i = 0; i < total; i++) {
        let minD = Infinity;
        for (let j = 0; j < clusterCentroids.length; j++) {
          const d = labDistSq(normItems[i].lab, clusterCentroids[j], 0.55);
          if (d < minD) minD = d;
        }
        if (minD > maxMinD) {
          maxMinD = minD;
          farthestIdx = i;
        }
      }
      clusterCentroids.push({ ...normItems[farthestIdx].lab });
    }
  }

  const clusterAssign = new Array<number>(total).fill(0);
  for (let iter = 0; iter < 7; iter++) {
    const sums = Array.from({ length: 6 }, () => ({ L: 0, a: 0, b: 0, n: 0 }));

    for (let i = 0; i < total; i++) {
      const pinned = pinnedCluster.get(i);
      let bestK = pinned ?? 0;
      if (pinned === undefined) {
        let bestD = Infinity;
        for (let k = 0; k < 6; k++) {
          const d = labDistSq(normItems[i].lab, clusterCentroids[k], 0.55);
          if (d < bestD) {
            bestD = d;
            bestK = k;
          }
        }
      }
      clusterAssign[i] = bestK;
      sums[bestK].L += normItems[i].lab.L;
      sums[bestK].a += normItems[i].lab.a;
      sums[bestK].b += normItems[i].lab.b;
      sums[bestK].n++;
    }

    // Re-seed any empty cluster from the sticker farthest from its current centroid
    for (let k = 0; k < 6; k++) {
      if (sums[k].n === 0) {
        let splitIdx = 0;
        let maxErr = -1;
        for (let i = 0; i < total; i++) {
          if (pinnedCluster.has(i)) continue;
          const err = labDistSq(normItems[i].lab, clusterCentroids[clusterAssign[i]], 0.55);
          if (err > maxErr) {
            maxErr = err;
            splitIdx = i;
          }
        }
        clusterCentroids[k] = { ...normItems[splitIdx].lab };
      } else {
        clusterCentroids[k] = {
          L: sums[k].L / sums[k].n,
          a: sums[k].a / sums[k].n,
          b: sums[k].b / sums[k].n
        };
      }
    }
  }

  // Step 3: Optimal 1-to-1 Bijection (6! = 720) from discovered clusters to CubeColors
  const costMatrix = clusterCentroids.map((cent) => {
    const row = {} as Record<CubeColor, number>;
    for (const c of ALL_COLORS) {
      row[c] = perceptualCostSq(cent, REFERENCE_LAB[c], c === 'W', c === 'B');
    }
    return row;
  });

  let bestPerm = ALL_COLOR_PERMUTATIONS[0];
  let bestPermCost = Infinity;
  for (const perm of ALL_COLOR_PERMUTATIONS) {
    let totalCost = 0;
    for (let k = 0; k < 6; k++) {
      totalCost += costMatrix[k][perm[k]];
    }
    if (totalCost < bestPermCost) {
      bestPermCost = totalCost;
      bestPerm = perm;
    }
  }

  const centroids = {} as Record<CubeColor, LabColor>;
  for (let k = 0; k < 6; k++) {
    const color = bestPerm[k];
    // Blend 85% observed cluster centroid + 15% neutral reference
    centroids[color] = {
      L: clusterCentroids[k].L * 0.85 + REFERENCE_LAB[color].L * 0.15,
      a: clusterCentroids[k].a * 0.85 + REFERENCE_LAB[color].a * 0.15,
      b: clusterCentroids[k].b * 0.85 + REFERENCE_LAB[color].b * 0.15
    };
  }

  // Step 4: Exact Min-Cost Balanced Assignment (N^2 per color)
  const itemCosts: Record<CubeColor, number>[] = normItems.map((it, idx) => {
    const pinnedK = pinnedCluster.get(idx);
    const row = {} as Record<CubeColor, number>;
    if (pinnedK !== undefined) {
      const pinnedColor = bestPerm[pinnedK];
      for (const c of ALL_COLORS) {
        row[c] = c === pinnedColor ? 0 : 1e6;
      }
      return row;
    }
    for (const c of ALL_COLORS) {
      row[c] = Math.sqrt(perceptualCostSq(it.lab, centroids[c], c === 'W', c === 'B'));
    }
    return row;
  });

  const finalColors = solveExactBalancedAssignment(itemCosts, perFace);

  const confidences = itemCosts.map((row, idx) => {
    if (pinnedCluster.has(idx)) return 1;
    const chosen = finalColors[idx];
    let secondBest = Infinity;
    for (const c of ALL_COLORS) {
      if (c === chosen) continue;
      if (row[c] < secondBest) secondBest = row[c];
    }
    const margin = secondBest - row[chosen];
    return Math.min(1, Math.max(0.2, (margin + 6) / 26));
  });

  const faces = {} as CubeFaces;
  const confidence = {} as Record<FaceId, number[]>;
  let ptr = 0;
  for (const f of FACE_ORDER) {
    faces[f] = finalColors.slice(ptr, ptr + perFace);
    confidence[f] = confidences.slice(ptr, ptr + perFace);
    ptr += perFace;
  }

  return {
    faces,
    confidence,
    autoBalanced: true
  };
}
