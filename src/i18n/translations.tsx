import React, { createContext, useContext, useEffect, useState } from "react";
import { CubeColor, CubeSize, FaceId } from "../cube/types";

export type LanguageCode = "en" | "id" | "ja" | "ru" | "ar";

export interface LanguageOption {
  code: LanguageCode;
  short: string;
  label: string;
  dir: "ltr" | "rtl";
}

export const SUPPORTED_LANGUAGES: readonly LanguageOption[] = [
  { code: "en", short: "EN", label: "English", dir: "ltr" },
  { code: "id", short: "ID", label: "Indonesia", dir: "ltr" },
  { code: "ja", short: "JA", label: "日本語", dir: "ltr" },
  { code: "ru", short: "RU", label: "Русский", dir: "ltr" },
  { code: "ar", short: "AR", label: "العربية", dir: "rtl" },
] as const;

export interface TranslationBundle {
  appTitle: string;
  homeBtn: string;
  notationBtn: string;
  languageLabel: string;
  desktopBadge: string;

  // Home
  homeEyebrow: string;
  homeTitle: string;
  homeDesc: string;
  selectSize: string;
  sizeTags: Record<CubeSize, string>;
  scanSixSides: (size: CubeSize) => string;
  manualPaint: string;
  demoScramble: string;
  howItWorks: string;
  howSteps: [string, string, string];

  // Camera Scanner
  cameraUnavailable: string;
  cameraDenied: string;
  uploadPhotoFor: (faceTitle: string) => string;
  invalidImageType: string;
  imageTooLarge: string;
  imageDecodeError: string;
  waitingFrame: string;
  capturedFaceMsg: (faceTitle: string) => string;
  sideProgress: (current: number) => string;
  photoBtn: string;
  manualNetBtn: string;
  lightBtn: string;
  manualBtn: string;
  captureAria: (faceTitle: string) => string;
  faceLabels: Record<FaceId, { title: string; guide: string }>;

  // Colors
  colors: Record<CubeColor, string>;

  // Review
  mergedStateTitle: (size: CubeSize) => string;
  reviewHint: string;
  rescanFace: (face: FaceId) => string;
  autoBalanceOcr: string;
  paintBrushColor: string;
  allStickersBalanced: (count: number) => string;
  computeSolve: string;
  unableToSolve: string;
  missingFaceError: (face: FaceId, expected: number) => string;
  colorCountMismatch: (
    colorName: string,
    actual: number,
    expected: number,
  ) => string;
  duplicateCenterError: (colorName: string) => string;

  // 3D Preview & Solution Player
  dragCubeHint: string;
  resetAngle: string;
  cube3DAria: string;
  holdCube: string;
  frontLabel: string;
  topLabel: string;
  alreadySolved: string;
  zeroMoves: string;
  completeBadge: string;
  cubeSolvedTitle: string;
  allMovesExecuted: (total: number) => string;
  replayBtn: string;
  stepProgress: (step: number, total: number, phase: string) => string;
  hintBtn: string;
  fullAlgorithm: (total: number) => string;
  speedFast: string;
  speedNormal: string;
  speedSlow: string;
  playbackSpeedLabel: string;
  copyBtn: string;
  copiedBtn: string;
  prevBtn: string;
  playBtn: string;
  pauseBtn: string;
  restartBtn: string;
  nextBtn: string;
  editRescanBtn: string;

  // Phases & Moves
  phases: Record<string, string>;
  describeMove: (move: string) => string;

  // Notation Guide
  backBtn: string;
  guideTitle: string;
  sec1Title: string;
  sec1Intro: string;
  modNoSymbolTitle: string;
  modNoSymbolDesc: string;
  modPrimeTitle: string;
  modPrimeDesc: string;
  modDoubleTitle: string;
  modDoubleDesc: string;
  sec2Title: string;
  basicFaces: Record<
    "R" | "L" | "U" | "D" | "F" | "B",
    { title: string; desc: string }
  >;
  sec3Title: string;
  sec3Desc: string;
  svgRLabel: string;
  svgRwLabel: string;
  sec4Title: string;
  ocrTips: [string, string, string, string];

  // Rubik Timer
  rubikTimerBtn: string;
  scrambleSection: string;
  newScrambleBtn: string;
  scrambleHoldHint: string;
  howToScrambleBtn: string;
  finalPatternBtn: string;
  scrambleStepProgress: (step: number, total: number) => string;
  scrambleSolvedLabel: string;
  scrambleDoneLabel: string;
  tapToStart: string;
  holdReleaseStart: string;
  tapToStop: string;
  bestLabel: string;
  ao5Label: string;
  ao12Label: string;
  finishHistoryTitle: (count: number) => string;
  noFinishesYet: string;
  clearAllBtn: string;
  deleteSolveAria: string;

  // Features Group, Drawer, Settings, History & Footer
  featuresGroupLabel: string;
  solveRubikTitle: string;
  solveRubikDesc: string;
  rubikTimerDesc: string;
  menuAria: string;
  closeMenuAria: string;
  drawerFeatures: string;
  drawerPrefs: string;
  drawerDonateTitle: string;
  drawerDonateDesc: string;
  drawerDonateBadge: string;
  settingsTitle: string;
  appearanceSection: string;
  darkModeLabel: string;
  darkModeDesc: string;
  languageSection: string;
  madeByFooter: string;
  recentSolvesTitle: string;
  filterAll: string;
  filterScan: string;
  filterTimer: string;
  scanFlag: string;
  timerFlag: string;
  noRecentSolves: string;
  movesCountLabel: (n: number) => string;
  viewStepsBtn: string;
  clearHistoryBtn: string;

  // Landing Hero Showcase
  heroCubeTapHint: string;
  heroScrambleBtn: string;
  heroPatternCycleBtn: string;

  // Rubik Training
  rubikTrainingBtn: string;
  rubikTrainingDesc: string;
  trainingTitle: string;
  trainingHeroTitle: string;
  trainingHeroDesc: string;
  trainingTabRoadmap: string;
  trainingBeginnerLabel: string;
  trainingCfopLabel: string;
  trainingQuickJump: string;
  trainingF2lIntro: string;
  trainingSearchOll: string;
  trainingSearchPll: string;
  trainingTwoLookBadge: string;
  trainingTwoLookShort: string;
  trainingPreview3dBtn: string;

  // Rubik Playground
  rubikPlaygroundBtn: string;
  rubikPlaygroundDesc: string;
  playgroundTitle: string;
  playgroundHeroTitle: string;
  playgroundHeroDesc: string;
  playgroundTabShake: string;
  playgroundTabPatterns: string;
  shakeSensorReady: string;
  shakeSensorPrompt: string;
  shakeSensorFallback: string;
  enableShakeBtn: string;
  beforeShakeLabel: string;
  afterShakeLabel: string;
  shakeReadyHint: string;
  shakeCubeBtn: string;
  resetSolvedBtn: string;
  scrambleNotationLabel: string;
  openInTimerBtn: string;
  animatePatternBtn: string;
  patternCollectionLabel: (count: number) => string;
}

const EN_MOVE_TARGET = {
  U: "Top layer",
  D: "Bottom layer",
  R: "Right layer",
  L: "Left layer",
  F: "Front layer",
  B: "Back layer",
  Uw: "Top 2 layers",
  Dw: "Bottom 2 layers",
  Rw: "Right 2 layers",
  Lw: "Left 2 layers",
  Fw: "Front 2 layers",
  Bw: "Back 2 layers",
  M: "Middle (M) slice",
  E: "Equatorial (E) slice",
  S: "Standing (S) slice",
  x: "Entire cube (x)",
  y: "Entire cube (y)",
  z: "Entire cube (z)",
} as const;

type MoveBaseKey = keyof typeof EN_MOVE_TARGET;

function parseStandardMove(
  move: string,
): { key: MoveBaseKey; dir: "cw" | "ccw" | "double" } | null {
  const m = /^([UDRLFB]w?|[MESxyz])(['2]?)$/.exec(move.trim());
  if (!m) return null;
  const key = m[1] as MoveBaseKey;
  if (!(key in EN_MOVE_TARGET)) return null;
  const dir = m[2] === "2" ? "double" : m[2] === "'" ? "ccw" : "cw";
  return { key, dir };
}

const en: TranslationBundle = {
  appTitle: "Play Rubik",
  homeBtn: "Home",
  notationBtn: "Notation",
  languageLabel: "Language",
  desktopBadge:
    "Mobile-first viewport · Requires phone camera for live OCR scanning",

  homeEyebrow: "Mobile Camera Cube Solver",
  homeTitle: "Scan 6 sides. Solve step by step.",
  homeDesc:
    "Point your phone camera at each face to capture colors, merge all 6 sides, and get a clean algorithm to solve it yourself.",
  selectSize: "Select Cube Size",
  sizeTags: { 2: "Pocket", 3: "Classic", 4: "Revenge", 5: "Professor" },
  scanSixSides: (s) => `Scan 6 Sides (${s}×${s})`,
  manualPaint: "Manual Paint",
  demoScramble: "Demo Scramble",
  howItWorks: "How It Works",
  howSteps: [
    "Capture all 6 sides (F → R → B → L → U → D) using the OCR grid.",
    "Review the merged cube and tap any sticker if lighting caused a misread.",
    "Follow the visual 3D step-by-step moves to solve on your own.",
  ],

  cameraUnavailable:
    "Camera API is unavailable in this browser context. Use Upload Photo or Manual Paint below.",
  cameraDenied:
    "Camera permission denied or no camera found. You can upload a photo of each face or paint colors manually.",
  uploadPhotoFor: (faceTitle) => `Upload Photo for ${faceTitle}`,
  invalidImageType: "Please upload a JPEG, PNG, or WebP image.",
  imageTooLarge: "Image is too large (max 10 MB).",
  imageDecodeError: "Could not decode uploaded image.",
  waitingFrame: "Waiting for camera frame...",
  capturedFaceMsg: (faceTitle) => `Captured ${faceTitle}`,
  sideProgress: (current) => `Side ${current}/6`,
  photoBtn: "Photo",
  manualNetBtn: "Manual Net",
  lightBtn: "Light",
  manualBtn: "Manual",
  captureAria: (faceTitle) => `Capture ${faceTitle}`,
  faceLabels: {
    F: {
      title: "Front (F)",
      guide:
        "Hold your cube upright and point the Front face straight at the camera.",
    },
    R: {
      title: "Right (R)",
      guide: "Turn the cube 90° left so the Right side now faces the camera.",
    },
    B: {
      title: "Back (B)",
      guide: "Turn the cube 90° left again so the Back side faces the camera.",
    },
    L: {
      title: "Left (L)",
      guide: "Turn the cube 90° left again so the Left side faces the camera.",
    },
    U: {
      title: "Top / Up (U)",
      guide: "Return to Front, then tilt the Top face down toward the camera.",
    },
    D: {
      title: "Bottom / Down (D)",
      guide: "Return to Front, then tilt the Bottom face up toward the camera.",
    },
  },

  colors: {
    W: "White",
    R: "Red",
    G: "Green",
    Y: "Yellow",
    O: "Orange",
    B: "Blue",
  },

  mergedStateTitle: (s) => `Merged 6-Side State (${s}×${s})`,
  reviewHint: "Pick a color below, then tap any sticker to correct it.",
  rescanFace: (f) => `Re-scan ${f}`,
  autoBalanceOcr: "Auto-Balance OCR",
  paintBrushColor: "Paint Brush Color",
  allStickersBalanced: (n) =>
    `All ${n} stickers balanced. Ready to compute solution.`,
  computeSolve: "Compute Solve Algorithm",
  unableToSolve: "Unable to solve this cube state.",
  missingFaceError: (f, exp) => `Face ${f} does not have ${exp} stickers.`,
  colorCountMismatch: (c, act, exp) =>
    `${c} has ${act} stickers (expected ${exp}).`,
  duplicateCenterError: (c) => `Center color ${c} appears on multiple faces.`,

  dragCubeHint: "Drag cube to inspect all sides",
  resetAngle: "Reset Angle",
  cube3DAria: "3D Rubik's Cube Preview",
  holdCube: "Hold Cube:",
  frontLabel: "Front",
  topLabel: "Top",
  alreadySolved: "Already Solved",
  zeroMoves: "0 moves",
  completeBadge: "Complete",
  cubeSolvedTitle: "Cube Solved!",
  allMovesExecuted: (n) => `All ${n} moves executed.`,
  replayBtn: "Replay",
  stepProgress: (step, total, phase) => `Step ${step}/${total} · ${phase}`,
  hintBtn: "Hint",
  fullAlgorithm: (n) => `Full Algorithm (${n} moves)`,
  speedFast: "Fast",
  speedNormal: "Normal",
  speedSlow: "Slow",
  playbackSpeedLabel: "Playback Speed",
  copyBtn: "Copy",
  copiedBtn: "Copied",
  prevBtn: "Prev",
  playBtn: "Play",
  pauseBtn: "Pause",
  restartBtn: "Restart",
  nextBtn: "Next",
  editRescanBtn: "Edit / Re-scan Cube",

  phases: {
    "Optimal Solve": "Optimal Solve",
    "Two-Phase Solve": "Two-Phase Solve",
    "1. Solve Centers": "1. Solve Centers",
    "2. Pair Edges": "2. Pair Edges",
    "2. Pair Tredges": "2. Pair Tredges",
    "3. Fix 4×4 Parity": "3. Fix 4×4 Parity",
    "3. Solve as 3×3": "3. Solve as 3×3",
    "4. Solve as 3×3": "4. Solve as 3×3",
  },
  describeMove: (move) => {
    const parsed = parseStandardMove(move);
    if (!parsed) return `Execute move ${move}`;
    const target = EN_MOVE_TARGET[parsed.key];
    if (parsed.dir === "double") return `Turn ${target} 180°`;
    if (parsed.dir === "ccw") return `Turn ${target} counter-clockwise 90°`;
    return `Turn ${target} clockwise 90°`;
  },

  backBtn: "Back",
  guideTitle: "Notation & Camera Guide",
  sec1Title: "1. Reading Turn Symbols",
  sec1Intro:
    "Imagine looking straight at the face being turned. Every letter means a 90° turn:",
  modNoSymbolTitle: "No symbol:",
  modNoSymbolDesc: "Turn 90° Clockwise.",
  modPrimeTitle: "Apostrophe ('):",
  modPrimeDesc: "Turn 90° Counter-Clockwise (prime).",
  modDoubleTitle: "Number 2:",
  modDoubleDesc: "Turn 180° (half-turn, either direction).",
  sec2Title: "2. The 6 Faces (2×2 to 5×5)",
  basicFaces: {
    R: {
      title: "Right",
      desc: "Turn the Right layer clockwise (away from you).",
    },
    L: { title: "Left", desc: "Turn the Left layer clockwise (toward you)." },
    U: {
      title: "Up (Top)",
      desc: "Turn the Top layer clockwise (right-to-left in front).",
    },
    D: {
      title: "Down (Bottom)",
      desc: "Turn the Bottom layer clockwise (left-to-right in front).",
    },
    F: {
      title: "Front",
      desc: "Turn the Front face clockwise (like a clock facing you).",
    },
    B: {
      title: "Back",
      desc: "Turn the Back face clockwise (looking from behind).",
    },
  },
  sec3Title: '3. Wide Moves for 4×4 & 5×5 ("w")',
  sec3Desc:
    "Big cubes use wide turns marked with a lowercase w (e.g. Rw, Uw', Dw2). Turn the outer 2 layers together as one block:",
  svgRLabel: "R (outer 1 layer)",
  svgRwLabel: "Rw (outer 2 layers)",
  sec4Title: "4. Tips for Accurate OCR Capture",
  ocrTips: [
    "Align the cube face squarely inside the camera grid box.",
    "Avoid strong reflections or glare on glossy stickers — tilt slightly if needed.",
    "Follow the 6-side order (F → R → B → L → U → D) without twisting your grip randomly.",
    "After scanning, tap any mismatched sticker on the Review screen before solving.",
  ],

  rubikTimerBtn: "Timer",
  scrambleSection: "Scramble Pattern & Algorithm",
  newScrambleBtn: "New Scramble",
  scrambleHoldHint: "Start solved · White Top · Green Front",
  howToScrambleBtn: "How to Scramble",
  finalPatternBtn: "Final Pattern",
  scrambleStepProgress: (step, total) => `Scramble ${step}/${total}`,
  scrambleSolvedLabel: "Start from solved cube",
  scrambleDoneLabel: "Cube scrambled! Ready to solve.",
  tapToStart: "Tap timer or hold Space to start",
  holdReleaseStart: "Release to start!",
  tapToStop: "Tap timer or press any key to stop",
  bestLabel: "Best",
  ao5Label: "Ao5",
  ao12Label: "Ao12",
  finishHistoryTitle: (n) => `Finish History (${n})`,
  noFinishesYet:
    "No finishes recorded yet. Scramble your cube and start the timer!",
  clearAllBtn: "Clear",
  deleteSolveAria: "Delete finish",

  featuresGroupLabel: "Features",
  solveRubikTitle: "Scan",
  solveRubikDesc:
    "Scan 6 sides with your camera or paint stickers to get 3D solving steps.",
  rubikTimerDesc:
    "Scramble generator, 3D pattern guide, speed timer, Ao5 & Ao12.",
  menuAria: "Open menu",
  closeMenuAria: "Close menu",
  drawerFeatures: "Features",
  drawerPrefs: "Preferences",
  drawerDonateTitle: "Support Play Rubik",
  drawerDonateDesc: "Enjoying the app? Donation options will be available here soon.",
  drawerDonateBadge: "Coming Soon",
  settingsTitle: "Settings",
  appearanceSection: "Appearance",
  darkModeLabel: "Dark Mode",
  darkModeDesc: "Use dark colors for low-light solving",
  languageSection: "Language",
  madeByFooter: "Crafted by afthdev.ai",
  recentSolvesTitle: "Recent Solves",
  filterAll: "All",
  filterScan: "Scan",
  filterTimer: "Timer",
  scanFlag: "Scan",
  timerFlag: "Timer",
  noRecentSolves:
    "No solves recorded yet. Scan a cube or stop the timer to log solves!",
  movesCountLabel: (n) => `${n} moves`,
  viewStepsBtn: "View Steps",
  clearHistoryBtn: "Clear All",

  heroCubeTapHint: "Interactive 3D · Drag or tap twist",
  heroScrambleBtn: "Scramble",
  heroPatternCycleBtn: "Twist",

  rubikTrainingBtn: "Training",
  rubikTrainingDesc:
    "Zero-to-hero guide, CFOP, F2L, and all 57 OLL & 21 PLL previews.",
  trainingTitle: "Training",
  trainingHeroTitle: "Zero to Hero Speedcubing",
  trainingHeroDesc:
    "Master beginner layers, intuitive F2L, and full 57 OLL + 21 PLL algorithms with 3D playback.",
  trainingTabRoadmap: "Methods",
  trainingBeginnerLabel: "Beginner (Zero)",
  trainingCfopLabel: "CFOP (Hero)",
  trainingQuickJump: "CFOP Shortcuts",
  trainingF2lIntro:
    "Pair a white corner and its middle-layer edge together in U, then insert into the Front-Right slot.",
  trainingSearchOll: "Search OLL # or name (e.g. Sune, 27)...",
  trainingSearchPll: "Search PLL name (e.g. T Perm, Ua)...",
  trainingTwoLookBadge: "2-Look Essential",
  trainingTwoLookShort: "2-Look",
  trainingPreview3dBtn: "Tap for 3D",

  rubikPlaygroundBtn: "Playground",
  rubikPlaygroundDesc:
    "Shake phone to scramble, copy notation, and explore iconic 3D patterns.",
  playgroundTitle: "Playground",
  playgroundHeroTitle: "Mini Games & Patterns",
  playgroundHeroDesc:
    "Shake your device for instant scrambles or apply classic geometric patterns in 3D.",
  playgroundTabShake: "Shake Scramble",
  playgroundTabPatterns: "Rubik Patterns",
  shakeSensorReady: "Motion sensor active · Shake phone!",
  shakeSensorPrompt: "Tap button to enable shake sensor",
  shakeSensorFallback: "Tap Shake Cube below (or shake on mobile)",
  enableShakeBtn: "Enable Shake",
  beforeShakeLabel: "Before Shake",
  afterShakeLabel: "After Shake",
  shakeReadyHint: "Shake your phone or tap Shake Cube to scramble!",
  shakeCubeBtn: "Shake Cube",
  resetSolvedBtn: "Reset",
  scrambleNotationLabel: "Scrambled Notation (Copy)",
  openInTimerBtn: "Open in Rubik Timer",
  animatePatternBtn: "Watch Steps",
  patternCollectionLabel: (n) => `Pattern Collection (${n})`,
};

const ID_MOVE_TARGET: Record<MoveBaseKey, string> = {
  U: "Lapisan Atas",
  D: "Lapisan Bawah",
  R: "Lapisan Kanan",
  L: "Lapisan Kiri",
  F: "Lapisan Depan",
  B: "Lapisan Belakang",
  Uw: "2 lapisan Atas",
  Dw: "2 lapisan Bawah",
  Rw: "2 lapisan Kanan",
  Lw: "2 lapisan Kiri",
  Fw: "2 lapisan Depan",
  Bw: "2 lapisan Belakang",
  M: "Lapisan Tengah (M)",
  E: "Lapisan Ekuator (E)",
  S: "Lapisan Tengah Depan (S)",
  x: "Seluruh kubus (x)",
  y: "Seluruh kubus (y)",
  z: "Seluruh kubus (z)",
};

const id: TranslationBundle = {
  appTitle: "Play Rubik",
  homeBtn: "Beranda",
  notationBtn: "Notasi",
  languageLabel: "Bahasa",
  desktopBadge:
    "Tampilan mobile · Memerlukan kamera HP untuk pemindaian OCR langsung",

  homeEyebrow: "Pemecah Kubus Kamera Seluler",
  homeTitle: "Pindai 6 sisi. Selesaikan langkah demi langkah.",
  homeDesc:
    "Arahkan kamera ponsel ke tiap sisi untuk menangkap warna, gabungkan semua 6 sisi, dan dapatkan algoritma langkah penyelesaiannya.",
  selectSize: "Pilih Ukuran Kubus",
  sizeTags: { 2: "Saku", 3: "Klasik", 4: "Revenge", 5: "Profesor" },
  scanSixSides: (s) => `Pindai 6 Sisi (${s}×${s})`,
  manualPaint: "Isi Manual",
  demoScramble: "Acak Demo",
  howItWorks: "Cara Kerja",
  howSteps: [
    "Tangkap semua 6 sisi (F → R → B → L → U → D) menggunakan kisi OCR.",
    "Periksa gabungan kubus dan ketuk stiker mana pun jika pencahayaan salah baca.",
    "Ikuti gerakan visual 3D langkah demi langkah untuk menyelesaikannya sendiri.",
  ],

  cameraUnavailable:
    "API Kamera tidak tersedia di browser ini. Gunakan Unggah Foto atau Isi Manual di bawah.",
  cameraDenied:
    "Izin kamera ditolak atau kamera tidak ditemukan. Anda dapat mengunggah foto tiap sisi atau mewarnai manual.",
  uploadPhotoFor: (faceTitle) => `Unggah Foto untuk ${faceTitle}`,
  invalidImageType: "Silakan unggah gambar JPEG, PNG, atau WebP.",
  imageTooLarge: "Ukuran gambar terlalu besar (maks 10 MB).",
  imageDecodeError: "Tidak dapat membaca gambar yang diunggah.",
  waitingFrame: "Menunggu frame kamera...",
  capturedFaceMsg: (faceTitle) => `${faceTitle} berhasil ditangkap`,
  sideProgress: (current) => `Sisi ${current}/6`,
  photoBtn: "Foto",
  manualNetBtn: "Jaring Manual",
  lightBtn: "Lampu",
  manualBtn: "Manual",
  captureAria: (faceTitle) => `Tangkap ${faceTitle}`,
  faceLabels: {
    F: {
      title: "Depan (F)",
      guide: "Pegang kubus tegak dan arahkan sisi Depan lurus ke kamera.",
    },
    R: {
      title: "Kanan (R)",
      guide: "Putar kubus 90° ke kiri agar sisi Kanan menghadap kamera.",
    },
    B: {
      title: "Belakang (B)",
      guide:
        "Putar kubus 90° ke kiri lagi agar sisi Belakang menghadap kamera.",
    },
    L: {
      title: "Kiri (L)",
      guide: "Putar kubus 90° ke kiri lagi agar sisi Kiri menghadap kamera.",
    },
    U: {
      title: "Atas / Up (U)",
      guide:
        "Kembali ke Depan, lalu miringkan sisi Atas turun menghadap kamera.",
    },
    D: {
      title: "Bawah / Down (D)",
      guide:
        "Kembali ke Depan, lalu miringkan sisi Bawah naik menghadap kamera.",
    },
  },

  colors: {
    W: "Putih",
    R: "Merah",
    G: "Hijau",
    Y: "Kuning",
    O: "Oranye",
    B: "Biru",
  },

  mergedStateTitle: (s) => `Gabungan 6 Sisi (${s}×${s})`,
  reviewHint: "Pilih warna di bawah, lalu ketuk stiker untuk memperbaiki.",
  rescanFace: (f) => `Pindai Ulang ${f}`,
  autoBalanceOcr: "Seimbangkan OCR",
  paintBrushColor: "Warna Kuas",
  allStickersBalanced: (n) =>
    `Semua ${n} stiker seimbang. Siap menghitung solusi.`,
  computeSolve: "Hitung Algoritma Solusi",
  unableToSolve: "Tidak dapat menyelesaikan konfigurasi kubus ini.",
  missingFaceError: (f, exp) => `Sisi ${f} tidak memiliki ${exp} stiker.`,
  colorCountMismatch: (c, act, exp) =>
    `Warna ${c} berjumlah ${act} stiker (seharusnya ${exp}).`,
  duplicateCenterError: (c) =>
    `Warna tengah ${c} muncul di lebih dari satu sisi.`,

  dragCubeHint: "Geser kubus untuk melihat semua sisi",
  resetAngle: "Reset Sudut",
  cube3DAria: "Pratinjau Kubus Rubik 3D",
  holdCube: "Pegang Kubus:",
  frontLabel: "Depan",
  topLabel: "Atas",
  alreadySolved: "Sudah Terselesaikan",
  zeroMoves: "0 langkah",
  completeBadge: "Selesai",
  cubeSolvedTitle: "Kubus Selesai!",
  allMovesExecuted: (n) => `Semua ${n} langkah telah dijalankan.`,
  replayBtn: "Ulangi",
  stepProgress: (step, total, phase) => `Langkah ${step}/${total} · ${phase}`,
  hintBtn: "Panduan",
  fullAlgorithm: (n) => `Algoritma Lengkap (${n} langkah)`,
  speedFast: "Cepat",
  speedNormal: "Normal",
  speedSlow: "Lambat",
  playbackSpeedLabel: "Kecepatan Putar",
  copyBtn: "Salin",
  copiedBtn: "Tersalin",
  prevBtn: "Mundur",
  playBtn: "Putar",
  pauseBtn: "Jeda",
  restartBtn: "Ulang",
  nextBtn: "Lanjut",
  editRescanBtn: "Edit / Pindai Ulang",

  phases: {
    "Optimal Solve": "Solusi Optimal",
    "Two-Phase Solve": "Solusi Dua Fase",
    "1. Solve Centers": "1. Selesaikan Tengah",
    "2. Pair Edges": "2. Pasangkan Tepi",
    "2. Pair Tredges": "2. Pasangkan Tepi 3-Bagian",
    "3. Fix 4×4 Parity": "3. Perbaiki Paritas 4×4",
    "3. Solve as 3×3": "3. Selesaikan sebagai 3×3",
    "4. Solve as 3×3": "4. Selesaikan sebagai 3×3",
  },
  describeMove: (move) => {
    const parsed = parseStandardMove(move);
    if (!parsed) return `Jalankan gerakan ${move}`;
    const target = ID_MOVE_TARGET[parsed.key];
    if (parsed.dir === "double") return `Putar ${target} 180°`;
    if (parsed.dir === "ccw") return `Putar ${target} berlawanan jarum jam 90°`;
    return `Putar ${target} searah jarum jam 90°`;
  },

  backBtn: "Kembali",
  guideTitle: "Panduan Notasi & Kamera",
  sec1Title: "1. Membaca Simbol Putaran",
  sec1Intro:
    "Bayangkan melihat lurus ke sisi yang diputar. Setiap huruf berarti putaran 90°:",
  modNoSymbolTitle: "Tanpa simbol:",
  modNoSymbolDesc: "Putar 90° Searah Jarum Jam.",
  modPrimeTitle: "Apostrof ('):",
  modPrimeDesc: "Putar 90° Berlawanan Jarum Jam (aksen).",
  modDoubleTitle: "Angka 2:",
  modDoubleDesc: "Putar 180° (setengah putaran, ke arah mana saja).",
  sec2Title: "2. 6 Sisi Kubus (2×2 hingga 5×5)",
  basicFaces: {
    R: {
      title: "Kanan (Right)",
      desc: "Putar lapisan Kanan searah jarum jam (menjauh dari Anda).",
    },
    L: {
      title: "Kiri (Left)",
      desc: "Putar lapisan Kiri searah jarum jam (mendekat ke Anda).",
    },
    U: {
      title: "Atas (Up)",
      desc: "Putar lapisan Atas searah jarum jam (kanan ke kiri di depan).",
    },
    D: {
      title: "Bawah (Down)",
      desc: "Putar lapisan Bawah searah jarum jam (kiri ke kanan di depan).",
    },
    F: {
      title: "Depan (Front)",
      desc: "Putar sisi Depan searah jarum jam (seperti jam di depan Anda).",
    },
    B: {
      title: "Belakang (Back)",
      desc: "Putar sisi Belakang searah jarum jam (dilihat dari belakang).",
    },
  },
  sec3Title: '3. Putaran Lebar 4×4 & 5×5 ("w")',
  sec3Desc:
    "Kubus besar memakai putaran lebar bertanda huruf w kecil (mis. Rw, Uw', Dw2). Putar 2 lapisan terluar bersamaan:",
  svgRLabel: "R (1 lapisan luar)",
  svgRwLabel: "Rw (2 lapisan luar)",
  sec4Title: "4. Tips Pemindaian OCR Akurat",
  ocrTips: [
    "Posisikan sisi kubus tepat lurus di dalam kotak kisi kamera.",
    "Hindari pantulan lampu berlebih pada stiker mengilap — miringkan sedikit jika perlu.",
    "Ikuti urutan 6 sisi (F → R → B → L → U → D) tanpa memutar genggaman secara acak.",
    "Setelah memindai, ketuk stiker yang kurang sesuai di layar Tinjauan sebelum menyelesaikan.",
  ],

  rubikTimerBtn: "Timer",
  scrambleSection: "Pola Acak & Algoritma",
  newScrambleBtn: "Acak Baru",
  scrambleHoldHint: "Mulai terpecahkan · Putih Atas · Hijau Depan",
  howToScrambleBtn: "Cara Mengacak",
  finalPatternBtn: "Pola Akhir",
  scrambleStepProgress: (step, total) => `Acak ${step}/${total}`,
  scrambleSolvedLabel: "Mulai dari kubus rapi",
  scrambleDoneLabel: "Kubus teracak! Siap mulai timer.",
  tapToStart: "Ketuk timer atau tahan Spasi untuk mulai",
  holdReleaseStart: "Lepaskan untuk mulai!",
  tapToStop: "Ketuk timer atau tekan tombol apa saja untuk berhenti",
  bestLabel: "Terbaik",
  ao5Label: "Ao5",
  ao12Label: "Ao12",
  finishHistoryTitle: (n) => `Daftar Waktu Selesai (${n})`,
  noFinishesYet: "Belum ada catatan selesai. Acak kubus lalu jalankan timer!",
  clearAllBtn: "Hapus",
  deleteSolveAria: "Hapus catatan",

  featuresGroupLabel: "Fitur",
  solveRubikTitle: "Pindai",
  solveRubikDesc:
    "Pindai 6 sisi dengan kamera atau isi warna untuk langkah solusi 3D.",
  rubikTimerDesc:
    "Acak pola, panduan 3D, timer cepat, serta statistik Ao5 & Ao12.",
  menuAria: "Buka menu",
  closeMenuAria: "Tutup menu",
  drawerFeatures: "Fitur",
  drawerPrefs: "Preferensi",
  drawerDonateTitle: "Dukung Play Rubik",
  drawerDonateDesc: "Suka aplikasi ini? Opsi donasi akan segera tersedia di sini.",
  drawerDonateBadge: "Segera Hadir",
  settingsTitle: "Pengaturan",
  appearanceSection: "Tampilan",
  darkModeLabel: "Mode Gelap",
  darkModeDesc: "Gunakan tema gelap agar nyaman di ruangan redup",
  languageSection: "Bahasa",
  madeByFooter: "Dibuat oleh afthdev.ai",
  recentSolvesTitle: "Riwayat Solusi",
  filterAll: "Semua",
  filterScan: "Pindai",
  filterTimer: "Timer",
  scanFlag: "Pindai",
  timerFlag: "Timer",
  noRecentSolves:
    "Belum ada riwayat. Pindai kubus atau hentikan timer untuk mencatat!",
  movesCountLabel: (n) => `${n} langkah`,
  viewStepsBtn: "Lihat Langkah",
  clearHistoryBtn: "Hapus Semua",

  heroCubeTapHint: "3D Interaktif · Geser atau ketuk putar",
  heroScrambleBtn: "Acak",
  heroPatternCycleBtn: "Putar",

  rubikTrainingBtn: "Latihan",
  rubikTrainingDesc:
    "Panduan pemula hingga mahir, CFOP, F2L, serta 57 OLL & 21 PLL.",
  trainingTitle: "Latihan",
  trainingHeroTitle: "Panduan Zero to Hero",
  trainingHeroDesc:
    "Kuasai metode pemula, F2L, serta seluruh 57 OLL & 21 PLL dengan simulasi 3D.",
  trainingTabRoadmap: "Metode",
  trainingBeginnerLabel: "Pemula (Zero)",
  trainingCfopLabel: "CFOP (Hero)",
  trainingQuickJump: "Pintasan CFOP",
  trainingF2lIntro:
    "Pasangkan sudut putih dan tepi lapisan tengah di atas (U), lalu masukkan ke slot Depan-Kanan.",
  trainingSearchOll: "Cari OLL atau nama (mis. Sune, 27)...",
  trainingSearchPll: "Cari nama PLL (mis. T Perm, Ua)...",
  trainingTwoLookBadge: "Wajib 2-Look",
  trainingTwoLookShort: "2-Look",
  trainingPreview3dBtn: "Ketuk 3D",

  rubikPlaygroundBtn: "Playground",
  rubikPlaygroundDesc:
    "Goyangkan HP untuk mengacak kubus & jelajahi koleksi pola unik 3D.",
  playgroundTitle: "Playground",
  playgroundHeroTitle: "Mini Game & Pola Unik",
  playgroundHeroDesc:
    "Goyangkan ponsel untuk acakan instan atau terapkan berbagai pola geometris pada kubus 3D.",
  playgroundTabShake: "Acak Goyangan",
  playgroundTabPatterns: "Pola Rubik",
  shakeSensorReady: "Sensor gerak aktif · Goyangkan HP!",
  shakeSensorPrompt: "Ketuk tombol untuk mengaktifkan sensor goyang",
  shakeSensorFallback: "Ketuk tombol Goyangkan di bawah",
  enableShakeBtn: "Aktifkan Sensor",
  beforeShakeLabel: "Sebelum Digoyang",
  afterShakeLabel: "Sesudah Digoyang",
  shakeReadyHint: "Goyangkan HP atau ketuk tombol di bawah untuk mengacak!",
  shakeCubeBtn: "Goyangkan Kubus",
  resetSolvedBtn: "Reset",
  scrambleNotationLabel: "Notasi Acakan (Salin)",
  openInTimerBtn: "Buka di Timer Rubik",
  animatePatternBtn: "Lihat Langkah",
  patternCollectionLabel: (n) => `Koleksi Pola (${n})`,
};

const JA_MOVE_TARGET: Record<MoveBaseKey, string> = {
  U: "上面",
  D: "下面",
  R: "右面",
  L: "左面",
  F: "前面",
  B: "背面",
  Uw: "上2層",
  Dw: "下2層",
  Rw: "右2層",
  Lw: "左2層",
  Fw: "前2層",
  Bw: "後2層",
  M: "中央縦列 (M)",
  E: "中央横列 (E)",
  S: "中央前層 (S)",
  x: "キューブ全体 (x)",
  y: "キューブ全体 (y)",
  z: "キューブ全体 (z)",
};

const ja: TranslationBundle = {
  appTitle: "Play Rubik",
  homeBtn: "ホーム",
  notationBtn: "記号",
  languageLabel: "言語",
  desktopBadge:
    "モバイル向け画面 · ライブOCRスキャンにはスマホカメラが必要です",

  homeEyebrow: "モバイルカメラ ルービックソルバー",
  homeTitle: "6面をスキャン。手順通りに解法。",
  homeDesc:
    "各面にカメラを向けて色を読み取り、6面を統合して自分で解けるわかりやすい手順を表示します。",
  selectSize: "キューブのサイズを選択",
  sizeTags: { 2: "2×2", 3: "定番", 4: "リベンジ", 5: "プロ" },
  scanSixSides: (s) => `6面をスキャン (${s}×${s})`,
  manualPaint: "手動入力",
  demoScramble: "デモスクランブル",
  howItWorks: "使い方",
  howSteps: [
    "OCRグリッドに合わせて6面 (F → R → B → L → U → D) を順番に撮影します。",
    "統合された展開図を確認し、照明で誤認識したステッカーがあればタップで修正します。",
    "3Dアニメーションの手順に従って自分の手で完成させます。",
  ],

  cameraUnavailable:
    "このブラウザ環境ではカメラAPIを利用できません。写真アップロードまたは手動入力をご利用ください。",
  cameraDenied:
    "カメラの許可が拒否されたかカメラが見つかりません。各面の写真をアップロードするか手動で色を設定できます。",
  uploadPhotoFor: (faceTitle) => `${faceTitle} の写真をアップロード`,
  invalidImageType: "JPEG、PNG、または WebP 画像をアップロードしてください。",
  imageTooLarge: "画像サイズが大きすぎます（最大 10 MB）。",
  imageDecodeError: "アップロードされた画像を読み込めませんでした。",
  waitingFrame: "カメラ映像を待機中...",
  capturedFaceMsg: (faceTitle) => `${faceTitle} を取得しました`,
  sideProgress: (current) => `面 ${current}/6`,
  photoBtn: "写真",
  manualNetBtn: "手動展開図",
  lightBtn: "ライト",
  manualBtn: "手動",
  captureAria: (faceTitle) => `${faceTitle} を撮影`,
  faceLabels: {
    F: {
      title: "前面 (F)",
      guide: "キューブをまっすぐ持ち、前面をカメラに正面から向けてください。",
    },
    R: {
      title: "右面 (R)",
      guide: "キューブを左に90°回し、右面をカメラに向けてください。",
    },
    B: {
      title: "背面 (B)",
      guide: "さらに左に90°回し、背面をカメラに向けてください。",
    },
    L: {
      title: "左面 (L)",
      guide: "さらに左に90°回し、左面をカメラに向けてください。",
    },
    U: {
      title: "上面 (U)",
      guide: "前面に戻してから、上面を手前に傾けてカメラに向けてください。",
    },
    D: {
      title: "下面 (D)",
      guide: "前面に戻してから、下面を上向きに傾けてカメラに向けてください。",
    },
  },

  colors: {
    W: "白",
    R: "赤",
    G: "緑",
    Y: "黄",
    O: "オレンジ",
    B: "青",
  },

  mergedStateTitle: (s) => `統合済み6面 (${s}×${s})`,
  reviewHint: "下の色を選び、修正したいステッカーをタップしてください。",
  rescanFace: (f) => `${f} を再スキャン`,
  autoBalanceOcr: "OCR自動補正",
  paintBrushColor: "ブラシの色",
  allStickersBalanced: (n) =>
    `全 ${n} 枚のステッカーが揃いました。解法を計算できます。`,
  computeSolve: "解法を計算する",
  unableToSolve: "このキューブの状態は解けませんでした。",
  missingFaceError: (f, exp) =>
    `面 ${f} のステッカー数が ${exp} 枚ではありません。`,
  colorCountMismatch: (c, act, exp) =>
    `${c} が ${act} 枚あります（必要: ${exp} 枚）。`,
  duplicateCenterError: (c) => `センター色 ${c} が複数の面に重複しています。`,

  dragCubeHint: "ドラッグして全面を確認",
  resetAngle: "角度をリセット",
  cube3DAria: "3Dルービックキューブ プレビュー",
  holdCube: "持ち方:",
  frontLabel: "前",
  topLabel: "上",
  alreadySolved: "すでに完成しています",
  zeroMoves: "0 手",
  completeBadge: "完了",
  cubeSolvedTitle: "完成しました！",
  allMovesExecuted: (n) => `全 ${n} 手が完了しました。`,
  replayBtn: "最初から",
  stepProgress: (step, total, phase) => `手順 ${step}/${total} · ${phase}`,
  hintBtn: "ヒント",
  fullAlgorithm: (n) => `全手順 (${n} 手)`,
  speedFast: "速い",
  speedNormal: "標準",
  speedSlow: "遅い",
  playbackSpeedLabel: "再生速度",
  copyBtn: "コピー",
  copiedBtn: "コピー済",
  prevBtn: "前へ",
  playBtn: "再生",
  pauseBtn: "一時停止",
  restartBtn: "やり直す",
  nextBtn: "次へ",
  editRescanBtn: "編集 / 再スキャン",

  phases: {
    "Optimal Solve": "最短解法",
    "Two-Phase Solve": "2段階解法",
    "1. Solve Centers": "1. センター揃え",
    "2. Pair Edges": "2. エッジペアリング",
    "2. Pair Tredges": "2. 3連エッジ揃え",
    "3. Fix 4×4 Parity": "3. 4×4 パリティ補正",
    "3. Solve as 3×3": "3. 3×3 として完成",
    "4. Solve as 3×3": "4. 3×3 として完成",
  },
  describeMove: (move) => {
    const parsed = parseStandardMove(move);
    if (!parsed) return `手順 ${move} を実行`;
    const target = JA_MOVE_TARGET[parsed.key];
    if (parsed.dir === "double") return `${target}を 180° 回す`;
    if (parsed.dir === "ccw") return `${target}を反時計回りに 90° 回す`;
    return `${target}を時計回りに 90° 回す`;
  },

  backBtn: "戻る",
  guideTitle: "回転記号と撮影ガイド",
  sec1Title: "1. 回転記号の読み方",
  sec1Intro:
    "回転させる面を正面から見たときの動きです。各文字は90°回転を表します:",
  modNoSymbolTitle: "記号なし:",
  modNoSymbolDesc: "時計回りに 90° 回転。",
  modPrimeTitle: "プライム ('):",
  modPrimeDesc: "反時計回りに 90° 回転。",
  modDoubleTitle: "数字 2:",
  modDoubleDesc: "180° 回転（どちら向きでも同じ）。",
  sec2Title: "2. 6つの面 (2×2 〜 5×5)",
  basicFaces: {
    R: { title: "右面 (Right)", desc: "右層を時計回り（奥向き）に回します。" },
    L: { title: "左面 (Left)", desc: "左層を時計回り（手前向き）に回します。" },
    U: {
      title: "上面 (Up)",
      desc: "上層を時計回り（手前で右から左）に回します。",
    },
    D: {
      title: "下面 (Down)",
      desc: "下層を時計回り（手前で左から右）に回します。",
    },
    F: {
      title: "前面 (Front)",
      desc: "前面を正面から見て時計回りに回します。",
    },
    B: { title: "背面 (Back)", desc: "背面を後ろから見て時計回りに回します。" },
  },
  sec3Title: '3. 4×4・5×5の2層回し ("w")',
  sec3Desc:
    "大きいキューブでは小文字の w が付くワイド回転（例: Rw, Uw', Dw2）を使い、外側の2層をまとめて回します:",
  svgRLabel: "R（外側1層）",
  svgRwLabel: "Rw（外側2層）",
  sec4Title: "4. 正確なOCR撮影のコツ",
  ocrTips: [
    "カメラのグリッド枠にキューブの面をまっすぐ合わせてください。",
    "光沢のあるステッカーの強い反射を避け、必要なら少し傾けて撮影してください。",
    "持ち方を崩さずに 6面順 (F → R → B → L → U → D) で撮影してください。",
    "撮影後、色が違う箇所があれば確認画面でタップして修正してから解法を計算してください。",
  ],

  rubikTimerBtn: "タイマー",
  scrambleSection: "スクランブル模様と手順",
  newScrambleBtn: "新しい手順",
  scrambleHoldHint: "完成状態から · 白が上 · 緑が前",
  howToScrambleBtn: "混ぜ方の手順",
  finalPatternBtn: "完成後の模様",
  scrambleStepProgress: (step, total) => `手順 ${step}/${total}`,
  scrambleSolvedLabel: "揃った状態から開始",
  scrambleDoneLabel: "スクランブル完了！計測できます。",
  tapToStart: "タップまたは Space 長押しで開始",
  holdReleaseStart: "離すとスタート！",
  tapToStop: "タップまたは任意のキーで停止",
  bestLabel: "ベスト",
  ao5Label: "Ao5",
  ao12Label: "Ao12",
  finishHistoryTitle: (n) => `タイム履歴 (${n})`,
  noFinishesYet:
    "まだ記録がありません。キューブを混ぜてタイマーを開始しましょう！",
  clearAllBtn: "全消去",
  deleteSolveAria: "記録を削除",

  featuresGroupLabel: "機能",
  solveRubikTitle: "スキャン",
  solveRubikDesc:
    "カメラで6面をスキャン、または手動入力して3D手順を表示します。",
  rubikTimerDesc: "スクランブル生成、3D手順ガイド、タイマー、Ao5 / Ao12 記録。",
  menuAria: "メニューを開く",
  closeMenuAria: "メニューを閉じる",
  drawerFeatures: "機能一覧",
  drawerPrefs: "環境設定",
  drawerDonateTitle: "開発を支援する",
  drawerDonateDesc: "アプリを気に入っていただけましたか？寄付機能は近日公開予定です。",
  drawerDonateBadge: "近日公開",
  settingsTitle: "設定",
  appearanceSection: "外観",
  darkModeLabel: "ダークモード",
  darkModeDesc: "暗い場所でも見やすい配色に切り替えます",
  languageSection: "言語",
  madeByFooter: "作成: afthdev.ai",
  recentSolvesTitle: "最近の履歴",
  filterAll: "すべて",
  filterScan: "スキャン",
  filterTimer: "タイマー",
  scanFlag: "スキャン",
  timerFlag: "タイマー",
  noRecentSolves:
    "まだ記録がありません。スキャン解法またはタイマーで記録されます。",
  movesCountLabel: (n) => `${n} 手`,
  viewStepsBtn: "手順を見る",
  clearHistoryBtn: "すべて削除",

  heroCubeTapHint: "3D操作 · ドラッグやタップで回転",
  heroScrambleBtn: "混ぜる",
  heroPatternCycleBtn: "回す",

  rubikTrainingBtn: "トレーニング",
  rubikTrainingDesc:
    "初心者からCFOP・F2L・全57 OLL・全21 PLLを図解と3Dで習得。",
  trainingTitle: "トレーニング",
  trainingHeroTitle: "ゼロから達人へのガイド",
  trainingHeroDesc:
    "初心者手順、CFOP・F2L、全57種OLLと全21種PLLを3D再生付きで学べます。",
  trainingTabRoadmap: "解法メソッド",
  trainingBeginnerLabel: "初心者 (Zero)",
  trainingCfopLabel: "CFOP (Hero)",
  trainingQuickJump: "CFOPショートカット",
  trainingF2lIntro:
    "白コーナーと中段エッジを上面でペアにしてから、手前右スロットに入れます。",
  trainingSearchOll: "OLL番号や名前を検索 (例: Sune, 27)...",
  trainingSearchPll: "PLL名を検索 (例: T Perm, Ua)...",
  trainingTwoLookBadge: "2-Look 必須",
  trainingTwoLookShort: "2-Look",
  trainingPreview3dBtn: "3Dで見る",

  rubikPlaygroundBtn: "プレイグラウンド",
  rubikPlaygroundDesc:
    "スマホを振ってスクランブル生成＆定番模様を3Dで楽しめます。",
  playgroundTitle: "プレイグラウンド",
  playgroundHeroTitle: "ミニゲーム＆模様",
  playgroundHeroDesc:
    "端末を振って即座にスクランブルしたり、有名な幾何学模様を3Dで試せます。",
  playgroundTabShake: "シェイク混ぜ",
  playgroundTabPatterns: "模様カタログ",
  shakeSensorReady: "センサー有効 · スマホを振ってください！",
  shakeSensorPrompt: "タップしてシェイクセンサーを有効化",
  shakeSensorFallback: "下のボタンを押すか、スマホを振ってください",
  enableShakeBtn: "センサー有効化",
  beforeShakeLabel: "シェイク前",
  afterShakeLabel: "シェイク後",
  shakeReadyHint: "スマホを振るかボタンを押すとスクランブルされます！",
  shakeCubeBtn: "シェイクする",
  resetSolvedBtn: "リセット",
  scrambleNotationLabel: "スクランブル記号（コピー）",
  openInTimerBtn: "タイマーで計測する",
  animatePatternBtn: "手順を見る",
  patternCollectionLabel: (n) => `模様コレクション (${n})`,
};

const RU_MOVE_TARGET: Record<MoveBaseKey, string> = {
  U: "верхний слой",
  D: "нижний слой",
  R: "правый слой",
  L: "левый слой",
  F: "передний слой",
  B: "задний слой",
  Uw: "верхние 2 слоя",
  Dw: "нижние 2 слоя",
  Rw: "правые 2 слоя",
  Lw: "левые 2 слоя",
  Fw: "передние 2 слоя",
  Bw: "задние 2 слоя",
  M: "средний слой (M)",
  E: "экваториальный слой (E)",
  S: "срединный слой (S)",
  x: "весь кубик (x)",
  y: "весь кубик (y)",
  z: "весь кубик (z)",
};

const ru: TranslationBundle = {
  appTitle: "Play Rubik",
  homeBtn: "Главная",
  notationBtn: "Нотация",
  languageLabel: "Язык",
  desktopBadge:
    "Мобильный интерфейс · Для OCR-сканирования нужна камера телефона",

  homeEyebrow: "Сканер кубика Рубика с камеры",
  homeTitle: "Сканируйте 6 граней. Соберите по шагам.",
  homeDesc:
    "Наведите камеру телефона на каждую грань, объедините все 6 сторон и получите понятный пошаговый алгоритм сборки.",
  selectSize: "Выберите размер кубика",
  sizeTags: { 2: "Карманный", 3: "Классика", 4: "Реванш", 5: "Профессор" },
  scanSixSides: (s) => `Сканировать 6 граней (${s}×${s})`,
  manualPaint: "Вручную",
  demoScramble: "Демо-скрамбл",
  howItWorks: "Как это работает",
  howSteps: [
    "Снимите все 6 граней (F → R → B → L → U → D) по сетке OCR.",
    "Проверьте развёртку и нажмите на любую наклейку, если освещение исказило цвет.",
    "Повторяйте 3D-анимацию ходов шаг за шагом, чтобы собрать кубик.",
  ],

  cameraUnavailable:
    "API камеры недоступен в этом браузере. Загрузите фото или задайте цвета вручную ниже.",
  cameraDenied:
    "Доступ к камере запрещён или камера не найдена. Вы можете загрузить фото каждой грани или раскрасить вручную.",
  uploadPhotoFor: (faceTitle) => `Загрузить фото для ${faceTitle}`,
  invalidImageType: "Загрузите изображение JPEG, PNG или WebP.",
  imageTooLarge: "Файл слишком большой (макс. 10 МБ).",
  imageDecodeError: "Не удалось декодировать загруженное изображение.",
  waitingFrame: "Ожидание кадра с камеры...",
  capturedFaceMsg: (faceTitle) => `Снято: ${faceTitle}`,
  sideProgress: (current) => `Грань ${current}/6`,
  photoBtn: "Фото",
  manualNetBtn: "Развёртка",
  lightBtn: "Свет",
  manualBtn: "Вручную",
  captureAria: (faceTitle) => `Снять ${faceTitle}`,
  faceLabels: {
    F: {
      title: "Перед (F)",
      guide: "Держите кубик прямо и направьте переднюю грань точно в камеру.",
    },
    R: {
      title: "Право (R)",
      guide:
        "Поверните кубик на 90° влево, чтобы правая грань смотрела в камеру.",
    },
    B: {
      title: "Зад (B)",
      guide:
        "Поверните кубик ещё на 90° влево, чтобы задняя грань смотрела в камеру.",
    },
    L: {
      title: "Лево (L)",
      guide:
        "Поверните кубик ещё на 90° влево, чтобы левая грань смотрела в камеру.",
    },
    U: {
      title: "Верх (U)",
      guide:
        "Вернитесь к передней грани, затем наклоните верхнюю грань к камере.",
    },
    D: {
      title: "Низ (D)",
      guide:
        "Вернитесь к передней грани, затем наклоните нижнюю грань к камере.",
    },
  },

  colors: {
    W: "Белый",
    R: "Красный",
    G: "Зелёный",
    Y: "Жёлтый",
    O: "Оранжевый",
    B: "Синий",
  },

  mergedStateTitle: (s) => `Объединённый кубик (${s}×${s})`,
  reviewHint: "Выберите цвет ниже и нажмите на любую наклейку для исправления.",
  rescanFace: (f) => `Переснять ${f}`,
  autoBalanceOcr: "Автобаланс OCR",
  paintBrushColor: "Цвет кисти",
  allStickersBalanced: (n) =>
    `Все ${n} наклеек сбалансированы. Можно искать решение.`,
  computeSolve: "Найти решение",
  unableToSolve: "Невозможно решить данное состояние кубика.",
  missingFaceError: (f, exp) => `На грани ${f} не ${exp} наклеек.`,
  colorCountMismatch: (c, act, exp) =>
    `Цвет «${c}»: ${act} накл. (ожидалось ${exp}).`,
  duplicateCenterError: (c) =>
    `Центральный цвет «${c}» встречается на нескольких гранях.`,

  dragCubeHint: "Потяните кубик для обзора со всех сторон",
  resetAngle: "Сброс угла",
  cube3DAria: "3D-просмотр кубика Рубика",
  holdCube: "Держать кубик:",
  frontLabel: "Перед",
  topLabel: "Верх",
  alreadySolved: "Уже собран",
  zeroMoves: "0 ходов",
  completeBadge: "Готово",
  cubeSolvedTitle: "Кубик собран!",
  allMovesExecuted: (n) => `Выполнено ходов: ${n}.`,
  replayBtn: "Сначала",
  stepProgress: (step, total, phase) => `Шаг ${step}/${total} · ${phase}`,
  hintBtn: "Справка",
  fullAlgorithm: (n) => `Весь алгоритм (${n} ходов)`,
  speedFast: "Быстро",
  speedNormal: "Обычно",
  speedSlow: "Медленно",
  playbackSpeedLabel: "Скорость воспроизведения",
  copyBtn: "Копия",
  copiedBtn: "Скопировано",
  prevBtn: "Назад",
  playBtn: "Старт",
  pauseBtn: "Пауза",
  restartBtn: "Заново",
  nextBtn: "Далее",
  editRescanBtn: "Править / Переснять",

  phases: {
    "Optimal Solve": "Оптимальное решение",
    "Two-Phase Solve": "Двухфазное решение",
    "1. Solve Centers": "1. Сборка центров",
    "2. Pair Edges": "2. Сборка рёбер",
    "2. Pair Tredges": "2. Сборка тройных рёбер",
    "3. Fix 4×4 Parity": "3. Исправление паритета 4×4",
    "3. Solve as 3×3": "3. Сборка как 3×3",
    "4. Solve as 3×3": "4. Сборка как 3×3",
  },
  describeMove: (move) => {
    const parsed = parseStandardMove(move);
    if (!parsed) return `Выполните ход ${move}`;
    const target = RU_MOVE_TARGET[parsed.key];
    if (parsed.dir === "double") return `Поверните ${target} на 180°`;
    if (parsed.dir === "ccw")
      return `Поверните ${target} против часовой на 90°`;
    return `Поверните ${target} по часовой на 90°`;
  },

  backBtn: "Назад",
  guideTitle: "Нотация и советы по камере",
  sec1Title: "1. Чтение символов поворота",
  sec1Intro:
    "Представьте, что смотрите прямо на поворачиваемую грань. Буква означает поворот на 90°:",
  modNoSymbolTitle: "Без знака:",
  modNoSymbolDesc: "Поворот на 90° по часовой стрелке.",
  modPrimeTitle: "Апостроф ('):",
  modPrimeDesc: "Поворот на 90° против часовой стрелки.",
  modDoubleTitle: "Цифра 2:",
  modDoubleDesc: "Поворот на 180° (в любую сторону).",
  sec2Title: "2. 6 граней (от 2×2 до 5×5)",
  basicFaces: {
    R: {
      title: "Правая (R)",
      desc: "Поверните правый слой по часовой стрелке (от себя).",
    },
    L: {
      title: "Левая (L)",
      desc: "Поверните левый слой по часовой стрелке (на себя).",
    },
    U: {
      title: "Верхняя (U)",
      desc: "Поверните верхний слой по часовой (справа налево спереди).",
    },
    D: {
      title: "Нижняя (D)",
      desc: "Поверните нижний слой по часовой (слева направо спереди).",
    },
    F: {
      title: "Передняя (F)",
      desc: "Поверните переднюю грань по часовой (как циферблат).",
    },
    B: {
      title: "Задняя (B)",
      desc: "Поверните заднюю грань по часовой (глядя сзади).",
    },
  },
  sec3Title: '3. Широкие ходы для 4×4 и 5×5 ("w")',
  sec3Desc:
    "Большие кубы используют широкие повороты со строчной w (напр. Rw, Uw', Dw2). Поворачивайте 2 внешних слоя вместе:",
  svgRLabel: "R (1 внешний слой)",
  svgRwLabel: "Rw (2 внешних слоя)",
  sec4Title: "4. Советы для точного OCR-скана",
  ocrTips: [
    "Совмещайте грань кубика ровно внутри рамки сетки камеры.",
    "Избегайте ярких бликов на глянцевых наклейках — слегка наклоните куб при необходимости.",
    "Следуйте порядку 6 граней (F → R → B → L → U → D), не меняя произвольно хват.",
    "После сканирования проверьте цвета на экране обзора и исправьте ошибки нажатием.",
  ],

  rubikTimerBtn: "Таймер",
  scrambleSection: "Скрамбл и схема сборки",
  newScrambleBtn: "Новый скрамбл",
  scrambleHoldHint: "Из собранного · Белый сверху · Зелёный спереди",
  howToScrambleBtn: "Как запутать",
  finalPatternBtn: "Итоговый узор",
  scrambleStepProgress: (step, total) => `Ход ${step}/${total}`,
  scrambleSolvedLabel: "Начните с собранного кубика",
  scrambleDoneLabel: "Кубик запутан! Можно запускать таймер.",
  tapToStart: "Нажмите или удерживайте Пробел для старта",
  holdReleaseStart: "Отпустите для старта!",
  tapToStop: "Нажмите экран или любую клавишу для стопа",
  bestLabel: "Лучшее",
  ao5Label: "Ao5",
  ao12Label: "Ao12",
  finishHistoryTitle: (n) => `История финишей (${n})`,
  noFinishesYet: "Пока нет результатов. Запутайте кубик и запустите таймер!",
  clearAllBtn: "Очистить",
  deleteSolveAria: "Удалить результат",

  featuresGroupLabel: "Функции",
  solveRubikTitle: "Скан",
  solveRubikDesc:
    "Сканируйте 6 граней камерой или раскрасьте вручную для 3D-решения.",
  rubikTimerDesc: "Скрамблы, 3D-инструкция, секундомер, Ao5 и Ao12.",
  menuAria: "Открыть меню",
  closeMenuAria: "Закрыть меню",
  drawerFeatures: "Разделы",
  drawerPrefs: "Настройки",
  drawerDonateTitle: "Поддержать проект",
  drawerDonateDesc: "Нравится приложение? Раздел поддержки скоро появится здесь.",
  drawerDonateBadge: "Скоро",
  settingsTitle: "Настройки",
  appearanceSection: "Оформление",
  darkModeLabel: "Тёмная тема",
  darkModeDesc: "Тёмные цвета для комфортной сборки при слабом свете",
  languageSection: "Язык",
  madeByFooter: "Создано afthdev.ai",
  recentSolvesTitle: "Недавние сборки",
  filterAll: "Все",
  filterScan: "Скан",
  filterTimer: "Таймер",
  scanFlag: "Скан",
  timerFlag: "Таймер",
  noRecentSolves: "Пока нет записей. Отсканируйте кубик или остановите таймер!",
  movesCountLabel: (n) => `${n} ходов`,
  viewStepsBtn: "Шаги",
  clearHistoryBtn: "Очистить всё",

  heroCubeTapHint: "Интерактивный 3D · Крутите и нажимайте",
  heroScrambleBtn: "Запутать",
  heroPatternCycleBtn: "Поворот",

  rubikTrainingBtn: "Обучение",
  rubikTrainingDesc:
    "От новичка до профи: CFOP, F2L, все 57 OLL и 21 PLL с 3D-превью.",
  trainingTitle: "Обучение",
  trainingHeroTitle: "Путь от новичка до профи",
  trainingHeroDesc:
    "Пошаговая база, CFOP, F2L и полная таблица из 57 OLL и 21 PLL с 3D-анимацией.",
  trainingTabRoadmap: "Методы",
  trainingBeginnerLabel: "Новичок (Zero)",
  trainingCfopLabel: "CFOP (Hero)",
  trainingQuickJump: "Разделы CFOP",
  trainingF2lIntro:
    "Объедините белый угол и ребро среднего слоя наверху, затем вставьте в передний правый слот.",
  trainingSearchOll: "Поиск OLL (напр. Sune, 27)...",
  trainingSearchPll: "Поиск PLL (напр. T Perm, Ua)...",
  trainingTwoLookBadge: "База 2-Look",
  trainingTwoLookShort: "2-Look",
  trainingPreview3dBtn: "В 3D",

  rubikPlaygroundBtn: "Игры",
  rubikPlaygroundDesc:
    "Встряхните телефон для скрамбла и примеряйте уникальные 3D-узоры.",
  playgroundTitle: "Игры",
  playgroundHeroTitle: "Мини-игры и узоры",
  playgroundHeroDesc:
    "Встряхните смартфон для перемешивания или соберите эффектные узоры на 3D-кубе.",
  playgroundTabShake: "Шейк-скрамбл",
  playgroundTabPatterns: "Узоры кубика",
  shakeSensorReady: "Датчик активен · Встряхните телефон!",
  shakeSensorPrompt: "Нажмите, чтобы включить датчик встряхивания",
  shakeSensorFallback: "Нажмите кнопку ниже (или встряхните телефон)",
  enableShakeBtn: "Включить датчик",
  beforeShakeLabel: "До встряхивания",
  afterShakeLabel: "После встряхивания",
  shakeReadyHint:
    "Встряхните телефон или нажмите кнопку, чтобы запутать кубик!",
  shakeCubeBtn: "Встряхнуть",
  resetSolvedBtn: "Сброс",
  scrambleNotationLabel: "Нотация скрамбла (копировать)",
  openInTimerBtn: "Открыть в Таймере",
  animatePatternBtn: "По шагам",
  patternCollectionLabel: (n) => `Коллекция узоров (${n})`,
};

const AR_MOVE_TARGET: Record<MoveBaseKey, string> = {
  U: "الطبقة العلوية",
  D: "الطبقة السفلية",
  R: "الطبقة اليمنى",
  L: "الطبقة اليسرى",
  F: "الطبقة الأمامية",
  B: "الطبقة الخلفية",
  Uw: "الطبقتين العلويتين",
  Dw: "الطبقتين السفليتين",
  Rw: "الطبقتين اليمنيين",
  Lw: "الطبقتين اليسريين",
  Fw: "الطبقتين الأماميتين",
  Bw: "الطبقتين الخلفيتين",
  M: "الطبقة الوسطى (M)",
  E: "الطبقة الاستوائية (E)",
  S: "الطبقة الوسطى الأمامية (S)",
  x: "المكعب بالكامل (x)",
  y: "المكعب بالكامل (y)",
  z: "المكعب بالكامل (z)",
};

const ar: TranslationBundle = {
  appTitle: "Play Rubik",
  homeBtn: "الرئيسية",
  notationBtn: "الرموز",
  languageLabel: "اللغة",
  desktopBadge: "واجهة مخصصة للهاتف · يتطلب كاميرا الهاتف للمسح المباشر",

  homeEyebrow: "حلال مكعب روبيك بكاميرا الهاتف",
  homeTitle: "امسح 6 أوجه. وحل خطوة بخطوة.",
  homeDesc:
    "وجّه كاميرا هاتفك نحو كل وجه لالتقاط الألوان، ادمج الأوجه الستة، واحصل على خوارزمية واضحة للحل بنفسك.",
  selectSize: "اختر حجم المكعب",
  sizeTags: { 2: "جيبي", 3: "كلاسيكي", 4: "ريفنج", 5: "بروفيسور" },
  scanSixSides: (s) => `مسح 6 أوجه (${s}×${s})`,
  manualPaint: "تلوين يدوي",
  demoScramble: "خلط تجريبي",
  howItWorks: "طريقة العمل",
  howSteps: [
    "التقط جميع الأوجه الستة (F → R → B → L → U → D) باستخدام شبكة الكاميرا.",
    "راجع المكعب المدمج واضغط على أي مربع لتعديله إذا أثرت الإضاءة على اللون.",
    "اتبع حركات العرض ثلاثي الأبعاد خطوة بخطوة لحل المكعب بنفسك.",
  ],

  cameraUnavailable:
    "واجهة الكاميرا غير متاحة في هذا المتصفح. استخدم رفع صورة أو التلوين اليدوي بالأسفل.",
  cameraDenied:
    "تم رفض إذن الكاميرا أو لم يتم العثور على كاميرا. يمكنك رفع صورة لكل وجه أو التلوين يدوياً.",
  uploadPhotoFor: (faceTitle) => `رفع صورة للوجه ${faceTitle}`,
  invalidImageType: "يرجى رفع صورة بصيغة JPEG أو PNG أو WebP.",
  imageTooLarge: "حجم الصورة كبير جداً (الحد الأقصى 10 ميجابايت).",
  imageDecodeError: "تعذر قراءة الصورة المرفوعة.",
  waitingFrame: "جارٍ انتظار إطار الكاميرا...",
  capturedFaceMsg: (faceTitle) => `تم التقاط ${faceTitle}`,
  sideProgress: (current) => `الوجه ${current}/6`,
  photoBtn: "صورة",
  manualNetBtn: "شبكة يدوية",
  lightBtn: "فلاش",
  manualBtn: "يدوي",
  captureAria: (faceTitle) => `التقاط ${faceTitle}`,
  faceLabels: {
    F: {
      title: "الأمامي (F)",
      guide: "أمسك المكعب بشكل مستقيم ووجّه الوجه الأمامي مباشرة نحو الكاميرا.",
    },
    R: {
      title: "الأيمن (R)",
      guide: "أدر المكعب 90° لليسار ليواجه الوجه الأيمن الكاميرا.",
    },
    B: {
      title: "الخلفي (B)",
      guide: "أدر المكعب 90° لليسار مرة أخرى ليواجه الوجه الخلفي الكاميرا.",
    },
    L: {
      title: "الأيسر (L)",
      guide: "أدر المكعب 90° لليسار مرة أخرى ليواجه الوجه الأيسر الكاميرا.",
    },
    U: {
      title: "العلوي (U)",
      guide: "عد إلى الوجه الأمامي، ثم أمِل الوجه العلوي للأسفل نحو الكاميرا.",
    },
    D: {
      title: "السفلي (D)",
      guide: "عد إلى الوجه الأمامي، ثم أمِل الوجه السفلي للأعلى نحو الكاميرا.",
    },
  },

  colors: {
    W: "أبيض",
    R: "أحمر",
    G: "أخضر",
    Y: "أصفر",
    O: "برتقالي",
    B: "أزرق",
  },

  mergedStateTitle: (s) => `حالة الأوجه الستة (${s}×${s})`,
  reviewHint: "اختر لوناً بالأسفل ثم اضغط على أي مربع لتصحيحه.",
  rescanFace: (f) => `إعادة مسح ${f}`,
  autoBalanceOcr: "موازنة الألوان تلقائياً",
  paintBrushColor: "لون الفرشاة",
  allStickersBalanced: (n) => `جميع المربعات (${n}) متوازنة. جاهز لحساب الحل.`,
  computeSolve: "احسب خوارزمية الحل",
  unableToSolve: "تعذر حل حالة المكعب الحالية.",
  missingFaceError: (f, exp) => `الوجه ${f} لا يحتوي على ${exp} مربعاً.`,
  colorCountMismatch: (c, act, exp) =>
    `اللون ${c} له ${act} مربعاً (المتوقع ${exp}).`,
  duplicateCenterError: (c) => `لون المركز ${c} مكرر على أكثر من وجه.`,

  dragCubeHint: "اسحب المكعب لمعاينة جميع الجوانب",
  resetAngle: "إعادة الزاوية",
  cube3DAria: "معاينة مكعب روبيك ثلاثي الأبعاد",
  holdCube: "أمسك المكعب:",
  frontLabel: "الأمام",
  topLabel: "الأعلى",
  alreadySolved: "محلول بالفعل",
  zeroMoves: "0 حركة",
  completeBadge: "مكتمل",
  cubeSolvedTitle: "تم حل المكعب!",
  allMovesExecuted: (n) => `تم تنفيذ جميع الحركات (${n}).`,
  replayBtn: "إعادة",
  stepProgress: (step, total, phase) => `خطوة ${step}/${total} · ${phase}`,
  hintBtn: "تلميح",
  fullAlgorithm: (n) => `الخوارزمية الكاملة (${n} حركة)`,
  speedFast: "سريع",
  speedNormal: "عادي",
  speedSlow: "بطيء",
  playbackSpeedLabel: "سرعة التشغيل",
  copyBtn: "نسخ",
  copiedBtn: "تم النسخ",
  prevBtn: "السابق",
  playBtn: "تشغيل",
  pauseBtn: "إيقاف",
  restartBtn: "إعادة البدء",
  nextBtn: "التالي",
  editRescanBtn: "تعديل / إعادة المسح",

  phases: {
    "Optimal Solve": "الحل الأمثل",
    "Two-Phase Solve": "حل المرحلتين",
    "1. Solve Centers": "1. حل المراكز",
    "2. Pair Edges": "2. تجميع الحواف",
    "2. Pair Tredges": "2. تجميع الحواف الثلاثية",
    "3. Fix 4×4 Parity": "3. إصلاح التكافؤ 4×4",
    "3. Solve as 3×3": "3. الحل كمكعب 3×3",
    "4. Solve as 3×3": "4. الحل كمكعب 3×3",
  },
  describeMove: (move) => {
    const parsed = parseStandardMove(move);
    if (!parsed) return `نفّذ الحركة ${move}`;
    const target = AR_MOVE_TARGET[parsed.key];
    if (parsed.dir === "double") return `أدر ${target} بمقدار 180°`;
    if (parsed.dir === "ccw") return `أدر ${target} عكس عقارب الساعة 90°`;
    return `أدر ${target} مع عقارب الساعة 90°`;
  },

  backBtn: "رجوع",
  guideTitle: "دليل الرموز والكاميرا",
  sec1Title: "1. قراءة رموز الدوران",
  sec1Intro:
    "تخيل أنك تنظر مباشرة إلى الوجه المراد تدويره. كل حرف يعني دورة 90°:",
  modNoSymbolTitle: "بدون رمز:",
  modNoSymbolDesc: "دوران 90° مع عقارب الساعة.",
  modPrimeTitle: "فاصلة عليا ('):",
  modPrimeDesc: "دوران 90° عكس عقارب الساعة.",
  modDoubleTitle: "الرقم 2:",
  modDoubleDesc: "دوران 180° (نصف دورة في أي اتجاه).",
  sec2Title: "2. الأوجه الستة (2×2 إلى 5×5)",
  basicFaces: {
    R: {
      title: "الأيمن (R)",
      desc: "أدر الطبقة اليمنى مع عقارب الساعة (بعيداً عنك).",
    },
    L: {
      title: "الأيسر (L)",
      desc: "أدر الطبقة اليسرى مع عقارب الساعة (باتجاهك).",
    },
    U: {
      title: "العلوي (U)",
      desc: "أدر الطبقة العلوية مع عقارب الساعة (من اليمين لليسار في الأمام).",
    },
    D: {
      title: "السفلي (D)",
      desc: "أدر الطبقة السفلية مع عقارب الساعة (من اليسار لليمين في الأمام).",
    },
    F: {
      title: "الأمامي (F)",
      desc: "أدر الوجه الأمامي مع عقارب الساعة (كعقارب الساعة أمامك).",
    },
    B: {
      title: "الخلفي (B)",
      desc: "أدر الوجه الخلفي مع عقارب الساعة (بالنظر من الخلف).",
    },
  },
  sec3Title: '3. الحركات الواسعة لمكعب 4×4 و 5×5 ("w")',
  sec3Desc:
    "المكعبات الكبيرة تستخدم حركات واسعة بحرف w صغير (مثل Rw, Uw', Dw2). أدر الطبقتين الخارجيتين معاً ككتلة واحدة:",
  svgRLabel: "R (الطبقة الخارجية 1)",
  svgRwLabel: "Rw (الطبقتان الخارجيتان 2)",
  sec4Title: "4. نصائح لالتقاط دقيق بالكاميرا",
  ocrTips: [
    "اضبط وجه المكعب بشكل مستقيم داخل مربع شبكة الكاميرا.",
    "تجنب الانعكاسات القوية والوهج على المربعات اللامعة — أمِل المكعب قليلاً عند الحاجة.",
    "اتبع ترتيب الأوجه الستة (F → R → B → L → U → D) دون تدوير المكعب عشوائياً.",
    "بعد المسح، اضغط على أي مربع غير متطابق في شاشة المراجعة لتصحيحه قبل الحل.",
  ],

  rubikTimerBtn: "المؤقت",
  scrambleSection: "نمط الخلط والخوارزمية",
  newScrambleBtn: "خلط جديد",
  scrambleHoldHint: "ابدأ محلولاً · الأبيض أعلى · الأخضر أمام",
  howToScrambleBtn: "خطوات الخلط",
  finalPatternBtn: "النمط النهائي",
  scrambleStepProgress: (step, total) => `خلط ${step}/${total}`,
  scrambleSolvedLabel: "ابدأ من مكعب محلول",
  scrambleDoneLabel: "تم الخلط! جاهز لبدء المؤقت.",
  tapToStart: "اضغط المؤقت أو استمر بالضغط على Space للبدء",
  holdReleaseStart: "اترك للبدء!",
  tapToStop: "اضغط المؤقت أو أي زر للإيقاف",
  bestLabel: "الأفضل",
  ao5Label: "Ao5",
  ao12Label: "Ao12",
  finishHistoryTitle: (n) => `سجل الإنهاء (${n})`,
  noFinishesYet: "لا توجد نتائج بعد. اخلط المكعب ثم ابدأ المؤقت!",
  clearAllBtn: "مسح الكل",
  deleteSolveAria: "حذف النتيجة",

  featuresGroupLabel: "الميزات",
  solveRubikTitle: "مسح",
  solveRubikDesc:
    "امسح 6 أوجه بالكاميرا أو لوّنها يدوياً للحصول على خطوات الحل ثلاثية الأبعاد.",
  rubikTimerDesc: "مولد خلط، دليل ثلاثي الأبعاد، مؤقت سرعة، وحساب Ao5 و Ao12.",
  menuAria: "فتح القائمة",
  closeMenuAria: "إغلاق القائمة",
  drawerFeatures: "الميزات",
  drawerPrefs: "التفضيلات",
  drawerDonateTitle: "دعم التطبيق",
  drawerDonateDesc: "هل أعجبك التطبيق؟ ستتوفر خيارات التبرع هنا قريباً.",
  drawerDonateBadge: "قريباً",
  settingsTitle: "الإعدادات",
  appearanceSection: "المظهر",
  darkModeLabel: "الوضع الداكن",
  darkModeDesc: "استخدم ألواناً داكنة للراحة في الإضاءة المنخفضة",
  languageSection: "اللغة",
  madeByFooter: "تطوير afthdev.ai",
  recentSolvesTitle: "السجل الأخير",
  filterAll: "الكل",
  filterScan: "مسح",
  filterTimer: "مؤقت",
  scanFlag: "مسح",
  timerFlag: "مؤقت",
  noRecentSolves: "لا توجد نتائج مسجلة بعد. امسح مكعباً أو أوقف المؤقت للحفظ!",
  movesCountLabel: (n) => `${n} حركة`,
  viewStepsBtn: "عرض الخطوات",
  clearHistoryBtn: "مسح الكل",

  heroCubeTapHint: "مكعب 3D تفاعلي · اسحب أو اضغط للّف",
  heroScrambleBtn: "خلط",
  heroPatternCycleBtn: "تدوير",

  rubikTrainingBtn: "التدريب",
  rubikTrainingDesc:
    "دليل من الصفر للاحتراف، CFOP و F2L وجميع 57 OLL و 21 PLL.",
  trainingTitle: "التدريب",
  trainingHeroTitle: "دليل من الصفر إلى الاحتراف",
  trainingHeroDesc:
    "تعلّم طريقة المبتدئين و F2L وجميع خوارزميات OLL (57) و PLL (21) بالمعاينة ثلاثية الأبعاد.",
  trainingTabRoadmap: "الطرق",
  trainingBeginnerLabel: "المبتدئين (Zero)",
  trainingCfopLabel: "CFOP (Hero)",
  trainingQuickJump: "اختصارات CFOP",
  trainingF2lIntro:
    "اجمع الزاوية البيضاء مع الحافة الوسطى في الأعلى ثم أدخلهما في الخانة الأمامية اليمنى.",
  trainingSearchOll: "ابحث عن OLL أو الاسم (مثل Sune, 27)...",
  trainingSearchPll: "ابحث عن PLL (مثل T Perm, Ua)...",
  trainingTwoLookBadge: "أساسي 2-Look",
  trainingTwoLookShort: "2-Look",
  trainingPreview3dBtn: "معاينة 3D",

  rubikPlaygroundBtn: "الملعب",
  rubikPlaygroundDesc:
    "هزّ الهاتف لخلط المكعب واكتشف أنماطاً فريدة ثلاثية الأبعاد.",
  playgroundTitle: "الملعب",
  playgroundHeroTitle: "ألعاب وأنماط المكعب",
  playgroundHeroDesc:
    "هزّ جهازك لخلط فوري مع نسخ الرموز أو جرّب أروع الأنماط الهندسية على المكعب.",
  playgroundTabShake: "خلط بالهزّ",
  playgroundTabPatterns: "أنماط المكعب",
  shakeSensorReady: "مستشعر الحركة نشط · هزّ الهاتف!",
  shakeSensorPrompt: "اضغط لتفعيل مستشعر الهزّ",
  shakeSensorFallback: "اضغط زر الهزّ أدناه (أو هزّ هاتفك)",
  enableShakeBtn: "تفعيل الهزّ",
  beforeShakeLabel: "قبل الهزّ",
  afterShakeLabel: "بعد الهزّ",
  shakeReadyHint: "هزّ هاتفك أو اضغط الزر لخلط المكعب!",
  shakeCubeBtn: "هزّ المكعب",
  resetSolvedBtn: "إعادة",
  scrambleNotationLabel: "رموز الخلط (نسخ)",
  openInTimerBtn: "افتح في مؤقت روبيك",
  animatePatternBtn: "عرض الخطوات",
  patternCollectionLabel: (n) => `مجموعة الأنماط (${n})`,
};

export const TRANSLATIONS: Record<LanguageCode, TranslationBundle> = {
  en,
  id,
  ja,
  ru,
  ar,
};

const STORAGE_KEY = "play-rubik-lang";
const LEGACY_STORAGE_KEY = "rubik-solver-lang";

interface I18nContextValue {
  lang: LanguageCode;
  setLang: (next: LanguageCode) => void;
  t: TranslationBundle;
  dir: "ltr" | "rtl";
}

const I18nContext = createContext<I18nContextValue>({
  lang: "en",
  setLang: () => {},
  t: en,
  dir: "ltr",
});

function readInitialLanguage(): LanguageCode {
  if (typeof window === "undefined") return "en";
  try {
    const saved = (window.localStorage.getItem(STORAGE_KEY) ??
      window.localStorage.getItem(LEGACY_STORAGE_KEY)) as LanguageCode | null;
    if (saved && saved in TRANSLATIONS) return saved;
  } catch {
    // Ignore storage access errors
  }
  return "en";
}

export const I18nProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [lang, setLangState] = useState<LanguageCode>(readInitialLanguage);

  const setLang = (next: LanguageCode) => {
    if (!(next in TRANSLATIONS)) return;
    setLangState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage access errors
    }
  };

  const option =
    SUPPORTED_LANGUAGES.find((item) => item.code === lang) ??
    SUPPORTED_LANGUAGES[0];

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.lang = lang;
      document.documentElement.dir = option.dir;
    }
  }, [lang, option.dir]);

  return (
    <I18nContext.Provider
      value={{
        lang,
        setLang,
        t: TRANSLATIONS[lang],
        dir: option.dir,
      }}
    >
      {children}
    </I18nContext.Provider>
  );
};

export function useI18n(): I18nContextValue {
  return useContext(I18nContext);
}
