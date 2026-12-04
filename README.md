# Rubik Solver

A minimalist, mobile-first web app for scanning, analyzing, and solving **2×2**, **3×3**, **4×4**, and **5×5** Rubik's cubes using your phone camera.

Rather than solving the cube automatically for you, it captures all 6 sides via camera OCR, merges and validates the colors, and walks you through the exact step-by-step algorithm so you can execute the solve yourself.

---

## Features

- **Mobile-First Minimalist UI**: Designed for thumb-friendly single-hand mobile use (`100dvh`, `max-width: 440px` shell with a centered phone frame preview on desktop).
- **Camera OCR Capture (6 Sides)**:
  - Guided `F → R → B → L → U → D` capture sequence using the device's rear camera (`getUserMedia`).
  - Live `N×N` target grid overlay with real-time per-sticker color preview dots.
  - Torch/flashlight toggle (on supported mobile browsers), photo upload fallback (JPEG, PNG, WebP up to 10 MB), and manual sticker painting.
- **6-Side Color Merging & Calibration**:
  - Samples an anti-glare trimmed mean inside each grid cell and converts RGB to perceptual CIELAB (`L*a*b*`).
  - Runs white-balance compensation and balanced 6-cluster assignment across all `6 × N²` stickers (`mergeAndAnalyzeSixFaces`) to separate similar colors (e.g., Red/Orange, White/Yellow) under indoor lighting.
  - Interactive 6-face review net with tap-to-fix color editing, confidence indicators, and single-face re-scan.
- **Built-In Solvers for 2×2 – 5×5**:
  - **2×2**: Optimal `<U, R, F>` meet-in-the-middle solver (≤ 11 moves).
  - **3×3**: Kociemba two-phase solver with corner/edge orientation & permutation parity validation.
  - **4×4 & 5×5**: Phased Reduction Method (Centers → Edge/Tredge Pairing → Parity Resolution → 3×3 Stage).
  - Supports arbitrary held orientations (tells you which color to hold in **Front** and on **Top**) and verifies every generated solution against the internal cube simulator before displaying it.
- **Interactive 3D Playback & Notation Guide**:
  - Isometric 3D SVG cube preview showing the live state and directional turn arrows for every move.
  - `Prev` / `Play` / `Pause` / `Next` controls, adjustable playback speed (`Slow`, `Normal`, `Fast`), clickable move strip, and copy-to-clipboard.
  - Built-in **Notation** guide explaining face turns (`R, L, U, D, F, B`), modifiers (`'`, `2`), wide turns (`Rw, Uw, Fw, Lw, Dw, Bw`) for 4×4 & 5×5, and camera scanning tips.

---

## Tech Stack

- **React 19** + **TypeScript** + **Vite**
- **Lucide React** for UI icons
- **Vitest** for unit tests
- Zero backend required — all OCR processing and cube solving run locally in the browser.

---

## Project Structure

```text
rubik-solver/
├── index.html                        # Mobile viewport & CSP headers
├── vite.config.ts                    # Vite config & security headers
├── src/
│   ├── App.tsx                       # Main app flow (Home, Scan, Review, Solve, Guide)
│   ├── main.tsx                      # Entrypoint
│   ├── styles/app.css                # Minimalist mobile-first stylesheet
│   ├── cube/
│   │   ├── types.ts                  # Cube types, colors, face metadata
│   │   ├── engine.ts                 # N×N move simulator, parser, simplifier, scrambler
│   │   ├── validator.ts              # Sticker counts, corner chirality & orientation mapping
│   │   ├── solver.ts                 # Unified solver entry point & verification
│   │   ├── solver2x2.ts              # 2×2 optimal meet-in-the-middle solver
│   │   ├── solver3x3.ts              # 3×3 Kociemba two-phase solver
│   │   ├── solver4x4.ts              # 4×4 reduction + OLL/PLL parity solver
│   │   ├── solver5x5.ts              # 5×5 reduction + edge parity solver
│   │   └── __tests__/solver.test.ts  # Unit tests for 2×2–5×5 engine & solvers
│   ├── ocr/
│   │   ├── colorAnalyzer.ts          # ROI sampling, CIELAB conversion & 6-face merger
│   │   └── __tests__/colorAnalyzer.test.ts
│   └── components/
│       ├── CameraScanner.tsx         # Live rear-camera OCR scanner & photo fallback
│       ├── CubeReview.tsx            # Merged 6-face net editor & validation UI
│       ├── SolutionPlayer.tsx        # Step-by-step algorithm playback
│       ├── Cube3DPreview.tsx         # Pure-SVG isometric 3D cube & move arrows
│       └── NotationGuide.tsx         # Interactive notation & scanning docs
```

---

## Getting Started

### Prerequisites

- Node.js 18+ (tested with Node 24) and npm

### Install & Run

```bash
cd rubik-solver
npm install
npm run dev
```

> **Camera Access on Mobile**: Mobile browsers (iOS Safari / Android Chrome) require **HTTPS** (or `localhost`) to access `navigator.mediaDevices.getUserMedia`. When testing on a physical phone over your local network, serve via HTTPS or use a local TLS tunnel; otherwise you can test with **Upload Photo**, **Manual Paint**, or **Demo Scramble**.

### Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite development server on `127.0.0.1:5173` |
| `npm run build` | Type-check (`tsc -b`) and build production bundle to `dist/` |
| `npm run preview` | Preview production build on `127.0.0.1:4173` |
| `npm test` | Run all Vitest unit tests |
