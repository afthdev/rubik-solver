import { describe, expect, it } from 'vitest';
import { applyMoves, createSolvedCube } from '../../cube/engine';
import { CapturedFace, CubeColor, FACE_ORDER, FaceId, RgbColor } from '../../cube/types';
import { validateCubeCounts } from '../../cube/validator';
import {
  classifySingleRgb,
  mergeAndAnalyzeSixFaces,
  sampleCubeGridFromImageData
} from '../colorAnalyzer';

const WARM_LIGHT_RGB: Record<CubeColor, RgbColor> = {
  W: { r: 242, g: 232, b: 208 }, // Warm indoor white (slightly yellow!)
  Y: { r: 244, g: 205, b: 36 },
  R: { r: 196, g: 38, b: 35 },
  O: { r: 245, g: 122, b: 28 },
  G: { r: 35, g: 162, b: 66 },
  B: { r: 32, g: 92, b: 205 }
};

// Challenging dim + warm lighting where Red/Orange & White/Yellow are close
const CHALLENGING_INDOOR_RGB: Record<CubeColor, RgbColor> = {
  W: { r: 168, g: 158, b: 136 }, // Dim warm gray-white
  Y: { r: 205, g: 175, b: 32 },
  R: { r: 185, g: 48, b: 22 },   // Warm-shifted coral red
  O: { r: 215, g: 102, b: 24 },  // Dimmer orange
  G: { r: 32, g: 135, b: 62 },
  B: { r: 28, g: 78, b: 175 }
};

describe('OCR Color Analyzer & Six-Face Merger', () => {
  it('classifies single RGB colors accurately under warm indoor lighting', () => {
    expect(classifySingleRgb(WARM_LIGHT_RGB.W)).toBe('W');
    expect(classifySingleRgb(WARM_LIGHT_RGB.Y)).toBe('Y');
    expect(classifySingleRgb(WARM_LIGHT_RGB.R)).toBe('R');
    expect(classifySingleRgb(WARM_LIGHT_RGB.O)).toBe('O');
    expect(classifySingleRgb(WARM_LIGHT_RGB.G)).toBe('G');
    expect(classifySingleRgb(WARM_LIGHT_RGB.B)).toBe('B');
  });

  it('classifies dim indoor white without confusing it with colored stickers', () => {
    expect(classifySingleRgb(CHALLENGING_INDOOR_RGB.W)).toBe('W');
  });

  it('distinguishes glare-washed, pale, and sky blue from cool daylight white', () => {
    // Glare / overexposed / warm-pale / sky blue stickers that previously misread as White
    expect(classifySingleRgb({ r: 130, g: 165, b: 210 })).toBe('B');
    expect(classifySingleRgb({ r: 100, g: 145, b: 200 })).toBe('B');
    expect(classifySingleRgb({ r: 115, g: 135, b: 168 })).toBe('B');
    expect(classifySingleRgb({ r: 145, g: 165, b: 195 })).toBe('B');
    expect(classifySingleRgb({ r: 35, g: 130, b: 195 })).toBe('B');
    expect(classifySingleRgb({ r: 65, g: 92, b: 135 })).toBe('B');

    // Cool / shaded white stickers must still classify as White
    expect(classifySingleRgb({ r: 215, g: 225, b: 238 })).toBe('W');
    expect(classifySingleRgb({ r: 195, g: 208, b: 225 })).toBe('W');
    expect(classifySingleRgb({ r: 160, g: 162, b: 165 })).toBe('W');
  });

  it('merges 6 faces accurately when Blue stickers are glare-washed and White is cool', () => {
    const mixed = applyMoves(createSolvedCube(3), 3, ['R', 'U', "F'", 'L2', 'D', 'B']);
    const glareBluePalette: Record<CubeColor, RgbColor> = {
      W: { r: 210, g: 220, b: 232 },
      Y: { r: 235, g: 205, b: 42 },
      R: { r: 198, g: 45, b: 42 },
      O: { r: 238, g: 118, b: 36 },
      G: { r: 38, g: 162, b: 74 },
      B: { r: 122, g: 158, b: 205 }
    };
    const captured = {} as Record<FaceId, CapturedFace>;
    for (const f of FACE_ORDER) {
      const colors = mixed[f];
      const samples = colors.map((c) => ({ ...glareBluePalette[c] }));
      captured[f] = { face: f, samples, colors };
    }
    const merged = mergeAndAnalyzeSixFaces(captured, 3);
    expect(validateCubeCounts(merged.faces, 3)).toEqual([]);
    for (const f of FACE_ORDER) {
      expect(merged.faces[f]).toEqual(mixed[f]);
    }
  });

  it('samples N x N sticker grid and rejects specular white glare', () => {
    const width = 90;
    const height = 90;
    const data = new Uint8ClampedArray(width * height * 4);
    const expectedGrid: CubeColor[] = ['W', 'R', 'G', 'Y', 'O', 'B', 'W', 'R', 'G'];

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const r = Math.min(2, Math.floor(y / 30));
        const c = Math.min(2, Math.floor(x / 30));
        const color = expectedGrid[r * 3 + c];
        // Add a specular white glare patch to top-left 20% of each cell
        const localY = y % 30;
        const localX = x % 30;
        const isGlare = localY >= 9 && localY <= 12 && localX >= 9 && localX <= 12;
        const rgb = isGlare ? { r: 255, g: 255, b: 255 } : WARM_LIGHT_RGB[color];
        const idx = (y * width + x) * 4;
        data[idx] = rgb.r;
        data[idx + 1] = rgb.g;
        data[idx + 2] = rgb.b;
        data[idx + 3] = 255;
      }
    }

    const fakeImageData = { width, height, data } as unknown as ImageData;
    const samples = sampleCubeGridFromImageData(fakeImageData, 3, {
      x: 0,
      y: 0,
      w: 1,
      h: 1
    });
    expect(samples).toHaveLength(9);
    expect(samples.map(classifySingleRgb)).toEqual(expectedGrid);
  });

  it('merges all 6 captured faces into a balanced valid 3x3 cube', () => {
    const mixed = applyMoves(createSolvedCube(3), 3, ['R', 'U', "F'", 'D2', 'L', 'B']);
    const captured = {} as Record<FaceId, CapturedFace>;

    for (const f of FACE_ORDER) {
      const colors = mixed[f];
      const samples = colors.map((c, idx) => ({
        r: WARM_LIGHT_RGB[c].r + ((idx % 3) - 1) * 4,
        g: WARM_LIGHT_RGB[c].g + ((idx % 3) - 1) * 3,
        b: WARM_LIGHT_RGB[c].b
      }));
      captured[f] = { face: f, samples, colors };
    }

    const merged = mergeAndAnalyzeSixFaces(captured, 3);
    expect(validateCubeCounts(merged.faces, 3)).toEqual([]);
    for (const f of FACE_ORDER) {
      expect(merged.faces[f]).toEqual(mixed[f]);
    }
  });

  it('accurately recovers 3x3 stickers under dim warm indoor lighting with per-face exposure drift', () => {
    const mixed = applyMoves(createSolvedCube(3), 3, ['U', 'R2', 'F', "L'", 'D', 'B2']);
    const captured = {} as Record<FaceId, CapturedFace>;

    FACE_ORDER.forEach((f, fIdx) => {
      const colors = mixed[f];
      const exposureShift = (fIdx - 2.5) * 4;
      const samples = colors.map((c) => ({
        r: Math.min(255, Math.max(0, CHALLENGING_INDOOR_RGB[c].r + exposureShift)),
        g: Math.min(255, Math.max(0, CHALLENGING_INDOOR_RGB[c].g + exposureShift)),
        b: Math.min(255, Math.max(0, CHALLENGING_INDOOR_RGB[c].b + exposureShift))
      }));
      captured[f] = { face: f, samples, colors };
    });

    const merged = mergeAndAnalyzeSixFaces(captured, 3);
    expect(validateCubeCounts(merged.faces, 3)).toEqual([]);
    for (const f of FACE_ORDER) {
      expect(merged.faces[f]).toEqual(mixed[f]);
    }
  });

  it('merges 2x2 and 4x4 even cubes accurately without center anchors', () => {
    for (const size of [2, 4] as const) {
      const mixed = applyMoves(createSolvedCube(size), size, ['R', 'U', "F'", 'D']);
      const captured = {} as Record<FaceId, CapturedFace>;
      for (const f of FACE_ORDER) {
        const colors = mixed[f];
        const samples = colors.map((c) => ({ ...CHALLENGING_INDOOR_RGB[c] }));
        captured[f] = { face: f, samples, colors };
      }
      const merged = mergeAndAnalyzeSixFaces(captured, size);
      expect(validateCubeCounts(merged.faces, size)).toEqual([]);
      for (const f of FACE_ORDER) {
        expect(merged.faces[f]).toEqual(mixed[f]);
      }
    }
  });
});
