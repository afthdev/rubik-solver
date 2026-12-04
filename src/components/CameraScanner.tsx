import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Flashlight,
  Grid,
  ImagePlus,
  RotateCcw
} from 'lucide-react';
import {
  CAPTURE_ORDER,
  COLOR_META,
  CapturedFace,
  CubeColor,
  CubeSize,
  FaceId,
  RgbColor
} from '../cube/types';
import { useI18n } from '../i18n/translations';
import { classifySingleRgb, sampleCubeGridFromImageData } from '../ocr/colorAnalyzer';

interface CameraScannerProps {
  size: CubeSize;
  initialCaptured?: Partial<Record<FaceId, CapturedFace>>;
  initialFace?: FaceId;
  onComplete: (captured: Record<FaceId, CapturedFace>) => void;
  onSwitchManual: (partial: Partial<Record<FaceId, CapturedFace>>) => void;
}

const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

function averageStableFrames(frames: RgbColor[][]): RgbColor[] {
  if (frames.length === 0) return [];
  const latest = frames[frames.length - 1];
  const stable = frames.filter((frame) => {
    if (frame.length !== latest.length) return false;
    for (let i = 0; i < latest.length; i++) {
      const dr = Math.abs(frame[i].r - latest[i].r);
      const dg = Math.abs(frame[i].g - latest[i].g);
      const db = Math.abs(frame[i].b - latest[i].b);
      if (dr > 26 || dg > 26 || db > 26) return false;
    }
    return true;
  });
  const pool = stable.length > 0 ? stable : [latest];
  return latest.map((_, idx) => {
    let r = 0;
    let g = 0;
    let b = 0;
    for (const f of pool) {
      r += f[idx].r;
      g += f[idx].g;
      b += f[idx].b;
    }
    return {
      r: Math.round(r / pool.length),
      g: Math.round(g / pool.length),
      b: Math.round(b / pool.length)
    };
  });
}

export const CameraScanner: React.FC<CameraScannerProps> = ({
  size,
  initialCaptured,
  initialFace,
  onComplete,
  onSwitchManual
}) => {
  const { t } = useI18n();
  const [activeFace, setActiveFace] = useState<FaceId>(initialFace ?? CAPTURE_ORDER[0]);
  const [captured, setCaptured] = useState<Partial<Record<FaceId, CapturedFace>>>(
    () => initialCaptured ?? {}
  );
  const [liveColors, setLiveColors] = useState<CubeColor[]>(() =>
    Array<CubeColor>(size * size).fill('W')
  );
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [torchOn, setTorchOn] = useState(false);
  const [torchSupported, setTorchSupported] = useState(false);
  const [flashMsg, setFlashMsg] = useState<string | null>(null);
  const [capturePulse, setCapturePulse] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const frameBoxRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const sampleBufferRef = useRef<RgbColor[][]>([]);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
  }, []);

  useEffect(() => {
    sampleBufferRef.current = [];
  }, [activeFace, size]);

  useEffect(() => {
    let cancelled = false;

    async function startCamera() {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError('UNAVAILABLE');
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: 'environment' },
            width: { ideal: 1280 },
            height: { ideal: 960 }
          },
          audio: false
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => undefined);
        }

        const track = stream.getVideoTracks()[0];
        if (track && typeof track.getCapabilities === 'function') {
          const caps = track.getCapabilities() as MediaTrackCapabilities & { torch?: boolean };
          setTorchSupported(Boolean(caps.torch));
        }
        setCameraError(null);
      } catch {
        if (!cancelled) {
          setCameraError('DENIED');
        }
      }
    }

    startCamera();
    return () => {
      cancelled = true;
      stopCamera();
    };
  }, [stopCamera]);

  const sampleCurrentVideoFrame = useCallback((): {
    samples: RgbColor[];
    colors: CubeColor[];
    previewUrl: string;
  } | null => {
    const video = videoRef.current;
    const box = frameBoxRef.current;
    if (!video || !box || video.videoWidth === 0 || video.videoHeight === 0) {
      return null;
    }

    const vRect = video.getBoundingClientRect();
    const bRect = box.getBoundingClientRect();
    if (vRect.width === 0 || vRect.height === 0 || bRect.width === 0 || bRect.height === 0) {
      return null;
    }

    if (!canvasRef.current) {
      canvasRef.current = document.createElement('canvas');
    }
    const canvas = canvasRef.current;
    const vw = video.videoWidth;
    const vh = video.videoHeight;

    // Map DOM .ocr-frame rect onto object-fit: cover video pixels
    const scale = Math.max(vRect.width / vw, vRect.height / vh);
    const renderedW = vw * scale;
    const renderedH = vh * scale;
    const offsetX = (renderedW - vRect.width) / 2;
    const offsetY = (renderedH - vRect.height) / 2;

    const sx = Math.max(0, (bRect.left - vRect.left + offsetX) / scale);
    const sy = Math.max(0, (bRect.top - vRect.top + offsetY) / scale);
    const sw = Math.min(vw - sx, bRect.width / scale);
    const sh = Math.min(vh - sy, bRect.height / scale);
    if (sw <= 0 || sh <= 0) return null;

    const outSize = 300;
    canvas.width = outSize;
    canvas.height = outSize;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;

    ctx.drawImage(video, sx, sy, sw, sh, 0, 0, outSize, outSize);
    const imgData = ctx.getImageData(0, 0, outSize, outSize);
    const rawSamples = sampleCubeGridFromImageData(imgData, size, {
      x: 0.035,
      y: 0.035,
      w: 0.93,
      h: 0.93
    });

    const buf = sampleBufferRef.current;
    buf.push(rawSamples);
    if (buf.length > 3) buf.shift();

    const samples = averageStableFrames(buf);
    const colors = samples.map(classifySingleRgb);
    const previewUrl = canvas.toDataURL('image/jpeg', 0.65);

    return { samples, colors, previewUrl };
  }, [size]);

  // Live OCR preview loop
  useEffect(() => {
    if (cameraError) return;
    const timer = window.setInterval(() => {
      const res = sampleCurrentVideoFrame();
      if (res) setLiveColors(res.colors);
    }, 160);
    return () => window.clearInterval(timer);
  }, [cameraError, sampleCurrentVideoFrame]);

  const commitCapturedFace = useCallback(
    (faceData: CapturedFace) => {
      const next = { ...captured, [faceData.face]: faceData };
      setCaptured(next);
      setFlashMsg(t.capturedFaceMsg(t.faceLabels[faceData.face].title));
      setCapturePulse(true);
      window.setTimeout(() => setCapturePulse(false), 320);

      const allDone = CAPTURE_ORDER.every((f) => Boolean(next[f]));
      if (allDone) {
        stopCamera();
        onComplete(next as Record<FaceId, CapturedFace>);
        return;
      }

      // Advance to next uncaptured face
      const curIdx = CAPTURE_ORDER.indexOf(faceData.face);
      for (let offset = 1; offset <= 6; offset++) {
        const candidate = CAPTURE_ORDER[(curIdx + offset) % 6];
        if (!next[candidate]) {
          setActiveFace(candidate);
          break;
        }
      }
    },
    [captured, onComplete, stopCamera, t]
  );

  const handleCapture = () => {
    const res = sampleCurrentVideoFrame();
    if (!res) {
      setFlashMsg(t.waitingFrame);
      return;
    }
    commitCapturedFace({
      face: activeFace,
      samples: res.samples,
      colors: res.colors,
      previewUrl: res.previewUrl
    });
  };

  const handleToggleTorch = async () => {
    const track = streamRef.current?.getVideoTracks()[0];
    if (!track) return;
    const nextTorch = !torchOn;
    try {
      await track.applyConstraints({
        advanced: [{ torch: nextTorch } as MediaTrackConstraintSet]
      });
      setTorchOn(nextTorch);
    } catch {
      setTorchSupported(false);
    }
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      setFlashMsg(t.invalidImageType);
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setFlashMsg(t.imageTooLarge);
      return;
    }

    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        const outSize = 300;
        canvas.width = outSize;
        canvas.height = outSize;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) return;

        // Crop centered square from uploaded photo
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, outSize, outSize);

        const imgData = ctx.getImageData(0, 0, outSize, outSize);
        const samples = sampleCubeGridFromImageData(imgData, size, {
          x: 0.08,
          y: 0.08,
          w: 0.84,
          h: 0.84
        });
        const colors = samples.map(classifySingleRgb);
        commitCapturedFace({
          face: activeFace,
          samples,
          colors,
          previewUrl: canvas.toDataURL('image/jpeg', 0.65)
        });
      } finally {
        URL.revokeObjectURL(url);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      setFlashMsg(t.imageDecodeError);
    };
    img.src = url;
  };

  const capturedCount = CAPTURE_ORDER.filter((f) => Boolean(captured[f])).length;
  const activeFaceLabel = t.faceLabels[activeFace];
  const cameraErrorText =
    cameraError === 'UNAVAILABLE'
      ? t.cameraUnavailable
      : cameraError === 'DENIED'
        ? t.cameraDenied
        : null;

  return (
    <div className="scanner-wrap screen-enter">
      {/* 6-Side Progress Bar */}
      <div className="scanner-progress" dir="ltr" role="tablist" aria-label="Cube faces">
        {CAPTURE_ORDER.map((face) => {
          const isDone = Boolean(captured[face]);
          const isActive = activeFace === face;
          return (
            <button
              key={face}
              type="button"
              role="tab"
              aria-selected={isActive}
              className={`face-pill ${isActive ? 'active' : ''} ${isDone ? 'done' : ''}`}
              onClick={() => {
                setFlashMsg(null);
                setActiveFace(face);
              }}
            >
              <span>{face}</span>
              {isDone && <Check size={12} strokeWidth={3} />}
            </button>
          );
        })}
      </div>

      {/* Camera Viewfinder + OCR Grid */}
      <div className="viewfinder-box">
        {!cameraError ? (
          <>
            <video
              ref={videoRef}
              className="viewfinder-video"
              playsInline
              muted
              autoPlay
            />
            <div className="ocr-overlay">
              <div
                ref={frameBoxRef}
                className={`ocr-frame ${capturePulse ? 'captured-flash' : ''}`}
                style={{ gridTemplateColumns: `repeat(${size}, 1fr)` }}
              >
                {liveColors.map((color, idx) => (
                  <div key={idx} className="ocr-cell">
                    <span
                      className="ocr-dot"
                      style={{
                        backgroundColor: COLOR_META[color].hex,
                        color: COLOR_META[color].textHex
                      }}
                    >
                      {color}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </>
        ) : (
          <div className="camera-fallback">
            <Camera size={36} style={{ opacity: 0.6, marginBottom: 10 }} />
            <p style={{ fontSize: 14, lineHeight: 1.5, color: '#cbd5e1', margin: '0 0 16px' }}>
              {cameraErrorText}
            </p>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => fileInputRef.current?.click()}
            >
              <ImagePlus size={16} />
              {t.uploadPhotoFor(activeFaceLabel.title)}
            </button>
          </div>
        )}
      </div>

      {/* Instruction Banner */}
      <div className="scanner-guide">
        <h3>
          {t.sideProgress(capturedCount < 6 ? capturedCount + 1 : 6)} · {activeFaceLabel.title}
        </h3>
        <p key={flashMsg ?? activeFace} className="guide-text-pop">
          {flashMsg ?? activeFaceLabel.guide}
        </p>
      </div>

      {/* Hidden Photo Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        style={{ display: 'none' }}
        onChange={handlePhotoUpload}
      />

      {/* Controls */}
      <div className="scanner-controls">
        <button
          type="button"
          className="cam-tool-btn"
          onClick={() => fileInputRef.current?.click()}
          title={t.uploadPhotoFor(activeFaceLabel.title)}
        >
          <ImagePlus size={16} />
          {t.photoBtn}
        </button>

        {!cameraError ? (
          <button
            type="button"
            className="shutter-btn"
            onClick={handleCapture}
            aria-label={t.captureAria(activeFaceLabel.title)}
          >
            <span className="shutter-btn-inner" />
          </button>
        ) : (
          <button
            type="button"
            className="cam-tool-btn"
            style={{ background: '#ffffff', color: '#0f172a', minWidth: 110 }}
            onClick={() => onSwitchManual(captured)}
          >
            <Grid size={16} />
            {t.manualNetBtn}
          </button>
        )}

        {torchSupported ? (
          <button
            type="button"
            className="cam-tool-btn"
            onClick={handleToggleTorch}
            style={torchOn ? { background: '#facc15', color: '#0f172a' } : undefined}
          >
            <Flashlight size={16} />
            {t.lightBtn}
          </button>
        ) : (
          <button
            type="button"
            className="cam-tool-btn"
            onClick={() => {
              stopCamera();
              onSwitchManual(captured);
            }}
          >
            <RotateCcw size={15} />
            {t.manualBtn}
          </button>
        )}
      </div>
    </div>
  );
};
