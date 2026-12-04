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

describe('OCR Color Analyzer & Six-Face Merger', () => {
  it('classifies single RGB colors accurately under warm indoor lighting', () => {
    expect(classifySingleRgb(WARM_LIGHT_RGB.W)).toBe('W');
    expect(classifySingleRgb(WARM_LIGHT_RGB.Y)).toBe('Y');
    expect(classifySingleRgb(WARM_LIGHT_RGB.R)).toBe('R');
    expect(classifySingleRgb(WARM_LIGHT_RGB.O)).toBe('O');
    expect(classifySingleRgb(WARM_LIGHT_RGB.G)).toBe('G');
    expect(classifySingleRgb(WARM_LIGHT_RGB.B)).toBe('B');
  });

  it('samples N x N sticker grid from synthetic ImageData', () => {
    const width = 90;
    const height = 90;
    const data = new Uint8ClampedArray(width * height * 4);
    const expectedGrid: CubeColor[] = ['W', 'R', 'G', 'Y', 'O', 'B', 'W', 'R', 'G'];

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const r = Math.min(2, Math.floor(y / 30));
        const c = Math.min(2, Math.floor(x / 30));
        const color = expectedGrid[r * 3 + c];
        const rgb = WARM_LIGHT_RGB[color];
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
});
