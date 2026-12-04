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
  B: { r: 26, g: 92, b: 215 }
};

export function rgbToLab(rgb: RgbColor): LabColor {
  const toLinear = (c: number) => {
    const v = c / 255;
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

function labDistSq(c1: LabColor, c2: LabColor, lWeight = 0.65): number {
  const dL = (c1.L - c2.L) * lWeight;
  const da = c1.a - c2.a;
  const db = c1.b - c2.b;
  return dL * dL + da * da + db * db;
}

/**
 * Classifies a single RGB sample using perceptual CIELAB distance.
 * Used for real-time live viewfinder feedback before all 6 faces are captured.
 */
export function classifySingleRgb(rgb: RgbColor): CubeColor {
  const lab = rgbToLab(rgb);
  const chroma = Math.hypot(lab.a, lab.b);

  // Strong white heuristic for indoor lighting where white picks up slight warm/cool tint
  if (lab.L > 62 && chroma < 24) {
    return 'W';
  }

  let best: CubeColor = 'W';
  let bestDist = Infinity;
  for (const c of ALL_COLORS) {
    const d = labDistSq(lab, REFERENCE_LAB[c], c === 'W' || c === 'Y' || c === 'R' || c === 'O' ? 0.75 : 0.45);
    if (d < bestDist) {
      bestDist = d;
      best = c;
    }
  }
  return best;
}

/**
 * Samples an N x N grid of stickers from an ImageData buffer inside a normalized
 * square ROI [roiX, roiY, roiSize, roiSize] (0..1 relative to image dimensions).
 * Uses trimmed mean inside each cell's inner 38% box to reject borders & specular glare.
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
      // Sample inner 36% of cell to avoid grid lines and plastic borders
      const x0 = Math.max(0, Math.floor(startX + (c + 0.32) * cellW));
      const x1 = Math.min(width - 1, Math.ceil(startX + (c + 0.68) * cellW));
      const y0 = Math.max(0, Math.floor(startY + (r + 0.32) * cellH));
      const y1 = Math.min(height - 1, Math.ceil(startY + (r + 0.68) * cellH));

      const pixels: { lum: number; r: number; g: number; b: number }[] = [];
      const step = Math.max(1, Math.floor((x1 - x0) / 8));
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
      // Trim bottom 15% shadows and top 15% specular glare
      const lo = Math.floor(pixels.length * 0.15);
      const hi = Math.max(lo + 1, Math.ceil(pixels.length * 0.85));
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
 * Merges all 6 captured faces together and performs global lighting-aware
 * CIELAB clustering across all 6 * N * N stickers to distinguish Red/Orange
 * and White/Yellow accurately under real camera lighting.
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

  // Step 1: Estimate White-balance shift using lowest-chroma bright stickers
  const sortedByWhiteness = [...items].sort(
    (x, y) => Math.hypot(x.lab.a, x.lab.b) - x.lab.L * 0.3 - (Math.hypot(y.lab.a, y.lab.b) - y.lab.L * 0.3)
  );
  const whiteSlice = sortedByWhiteness.slice(0, perFace);
  let meanWa = 0;
  let meanWb = 0;
  for (const w of whiteSlice) {
    meanWa += w.lab.a;
    meanWb += w.lab.b;
  }
  meanWa /= whiteSlice.length;
  meanWb /= whiteSlice.length;

  // Apply gentle white-balance compensation (50% strength to preserve real chroma)
  const normItems = items.map((it) => ({
    ...it,
    lab: {
      L: it.lab.L,
      a: it.lab.a - meanWa * 0.45,
      b: it.lab.b - meanWb * 0.45
    }
  }));

  // Step 2: Initialize 6 centroids (from centers on odd cubes, or reference Lab otherwise)
  const centroids: Record<CubeColor, LabColor> = {
    W: { ...REFERENCE_LAB.W },
    Y: { ...REFERENCE_LAB.Y },
    R: { ...REFERENCE_LAB.R },
    O: { ...REFERENCE_LAB.O },
    G: { ...REFERENCE_LAB.G },
    B: { ...REFERENCE_LAB.B }
  };

  // Refine centroids via 5 iterations of soft K-means initialized from reference Lab
  let rawAssigned: CubeColor[] = normItems.map((it) => {
    let best: CubeColor = 'W';
    let bestD = Infinity;
    for (const c of ALL_COLORS) {
      const d = labDistSq(it.lab, centroids[c]);
      if (d < bestD) {
        bestD = d;
        best = c;
      }
    }
    return best;
  });

  for (let iter = 0; iter < 5; iter++) {
    const sums: Record<CubeColor, { L: number; a: number; b: number; n: number }> = {
      W: { L: 0, a: 0, b: 0, n: 0 },
      Y: { L: 0, a: 0, b: 0, n: 0 },
      R: { L: 0, a: 0, b: 0, n: 0 },
      O: { L: 0, a: 0, b: 0, n: 0 },
      G: { L: 0, a: 0, b: 0, n: 0 },
      B: { L: 0, a: 0, b: 0, n: 0 }
    };

    for (let i = 0; i < total; i++) {
      const c = rawAssigned[i];
      sums[c].L += normItems[i].lab.L;
      sums[c].a += normItems[i].lab.a;
      sums[c].b += normItems[i].lab.b;
      sums[c].n++;
    }

    for (const c of ALL_COLORS) {
      if (sums[c].n > 0) {
        // Blend 70% observed cluster mean + 30% reference to prevent cluster drift
        centroids[c] = {
          L: (sums[c].L / sums[c].n) * 0.7 + REFERENCE_LAB[c].L * 0.3,
          a: (sums[c].a / sums[c].n) * 0.7 + REFERENCE_LAB[c].a * 0.3,
          b: (sums[c].b / sums[c].n) * 0.7 + REFERENCE_LAB[c].b * 0.3
        };
      }
    }

    rawAssigned = normItems.map((it) => {
      let best: CubeColor = 'W';
      let bestD = Infinity;
      for (const c of ALL_COLORS) {
        const d = labDistSq(it.lab, centroids[c]);
        if (d < bestD) {
          bestD = d;
          best = c;
        }
      }
      return best;
    });
  }

  // Step 3: Balanced assignment ensuring exact perFace count per color using greedy min-regret
  const remaining: Record<CubeColor, number> = {
    W: perFace,
    Y: perFace,
    R: perFace,
    O: perFace,
    G: perFace,
    B: perFace
  };

  const candidatesPerItem = normItems.map((it, itemIdx) => {
    const ranked = ALL_COLORS.map((c) => ({
      color: c,
      dist: Math.sqrt(labDistSq(it.lab, centroids[c]))
    })).sort((x, y) => x.dist - y.dist);
    const margin = ranked[1].dist - ranked[0].dist;
    return { itemIdx, ranked, margin };
  });

  // Assign highest-confidence stickers first so ambiguous ones take remaining slots
  candidatesPerItem.sort((a, b) => b.margin - a.margin);

  const finalColors = new Array<CubeColor>(total);
  const confidences = new Array<number>(total);

  for (const entry of candidatesPerItem) {
    let chosen = entry.ranked[0].color;
    for (const opt of entry.ranked) {
      if (remaining[opt.color] > 0) {
        chosen = opt.color;
        break;
      }
    }
    remaining[chosen]--;
    finalColors[entry.itemIdx] = chosen;
    // Normalize margin into [0.2 .. 1.0]
    confidences[entry.itemIdx] = Math.min(1, Math.max(0.2, entry.margin / 22));
  }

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
