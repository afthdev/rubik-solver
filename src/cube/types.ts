export type CubeSize = 2 | 3 | 4 | 5;

export type FaceId = 'U' | 'R' | 'F' | 'D' | 'L' | 'B';

export type CubeColor = 'W' | 'R' | 'G' | 'Y' | 'O' | 'B';

export type CubeFaces = Record<FaceId, CubeColor[]>;

export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

export interface CapturedFace {
  face: FaceId;
  /** Raw sampled RGB values per sticker (row-major, length size * size) */
  samples: RgbColor[];
  /** Classified colors (can be manually adjusted by user) */
  colors: CubeColor[];
  /** Optional small thumbnail data URL from camera frame */
  previewUrl?: string;
}

export interface SolveStep {
  move: string;
  phase: string;
  description: string;
}

export interface SolvePhaseSummary {
  name: string;
  startIndex: number;
  count: number;
}

export interface SolveResult {
  size: CubeSize;
  moves: string[];
  steps: SolveStep[];
  phases: SolvePhaseSummary[];
  totalMoves: number;
  /** Which colors should be facing Front and Up when executing */
  orientationHint: {
    frontColor: CubeColor;
    upColor: CubeColor;
  };
}

export interface ValidationIssue {
  code: string;
  message: string;
  meta?: {
    face?: FaceId;
    color?: CubeColor;
    actual?: number;
    expected?: number;
  };
}

export const FACE_ORDER: readonly FaceId[] = ['U', 'R', 'F', 'D', 'L', 'B'] as const;

/** Guided capture order designed for natural phone camera ergonomics */
export const CAPTURE_ORDER: readonly FaceId[] = ['F', 'R', 'B', 'L', 'U', 'D'] as const;

export const COLOR_META: Record<
  CubeColor,
  { name: string; hex: string; textHex: string; defaultFace: FaceId }
> = {
  W: { name: 'White', hex: '#F8FAFC', textHex: '#0F172A', defaultFace: 'U' },
  R: { name: 'Red', hex: '#DC2626', textHex: '#FFFFFF', defaultFace: 'R' },
  G: { name: 'Green', hex: '#16A34A', textHex: '#FFFFFF', defaultFace: 'F' },
  Y: { name: 'Yellow', hex: '#FACC15', textHex: '#0F172A', defaultFace: 'D' },
  O: { name: 'Orange', hex: '#EA580C', textHex: '#FFFFFF', defaultFace: 'L' },
  B: { name: 'Blue', hex: '#2563EB', textHex: '#FFFFFF', defaultFace: 'B' }
};

export const FACE_LABELS: Record<FaceId, { title: string; guide: string }> = {
  F: {
    title: 'Front (F)',
    guide: 'Hold your cube upright and point the Front face straight at the camera.'
  },
  R: {
    title: 'Right (R)',
    guide: 'Turn the cube 90° left so the Right side now faces the camera.'
  },
  B: {
    title: 'Back (B)',
    guide: 'Turn the cube 90° left again so the Back side faces the camera.'
  },
  L: {
    title: 'Left (L)',
    guide: 'Turn the cube 90° left again so the Left side faces the camera.'
  },
  U: {
    title: 'Top / Up (U)',
    guide: 'Return to Front, then tilt the Top face down toward the camera.'
  },
  D: {
    title: 'Bottom / Down (D)',
    guide: 'Return to Front, then tilt the Bottom face up toward the camera.'
  }
};
