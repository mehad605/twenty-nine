import { useEffect, useRef, useState } from 'preact/hooks';
import jsQR from 'jsqr';
import { IconClose } from './Icons.js';

interface QrScannerModalProps {
  title?: string;
  onScan: (decodedText: string) => void;
  onClose: () => void;
}

interface NativeBarcodeDetector {
  detect: (source: ImageBitmapSource) => Promise<Array<{ rawValue?: string }>>;
}

function createNativeQrDetector(): NativeBarcodeDetector | null {
  try {
    const BD = (window as unknown as {
      BarcodeDetector?: new (opts: { formats: string[] }) => NativeBarcodeDetector;
    }).BarcodeDetector;
    if (!BD) return null;
    return new BD({ formats: ['qr_code'] });
  } catch {
    return null;
  }
}

/**
 * High-speed QR Scanner for both Android WebView and Web:
 * - Priority 1: Hardware-accelerated native BarcodeDetector API (zero canvas readback, <5ms)
 * - Priority 2: Throttled (~12 FPS) downscaled center-crop jsQR fallback with continuous autofocus
 * - Fast image-file decoding via native BarcodeDetector + jsQR fallback
 */
export function QrScannerModal({ title = 'Scan QR Code', onScan, onClose }: QrScannerModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const onScanRef = useRef(onScan);
  onScanRef.current = onScan;

  const [cameraError, setCameraError] = useState<string>('');
  const [status, setStatus] = useState<string>('Point camera at a QR code or pick an image');
  const [cameraActive, setCameraActive] = useState<boolean>(false);

  useEffect(() => {
    let cancelled = false;
    let stream: MediaStream | null = null;
    let timerId: number | null = null;
    let frameTick = 0;

    const nativeDetector = createNativeQrDetector();

    const startCamera = async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError('Camera not available in this browser. Use "Choose QR Picture" below.');
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: 'environment' },
            width: { ideal: 1280 },
            height: { ideal: 720 }
          },
          audio: false
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        // Enable continuous autofocus where supported (major speed boost on Android rear cameras)
        const track = stream.getVideoTracks()[0];
        if (track?.applyConstraints) {
          void track
            .applyConstraints({
              advanced: [{ focusMode: 'continuous' } as MediaTrackConstraintSet]
            })
            .catch(() => {});
        }

        const video = videoRef.current;
        if (video) {
          video.srcObject = stream;
          video.setAttribute('playsinline', 'true');
          await video.play().catch(() => {});
          if (cancelled) return;
          setCameraActive(true);
          setStatus(nativeDetector ? 'Scanning (fast hardware mode)...' : 'Scanning...');
          scheduleScan();
        }
      } catch (err) {
        if (!cancelled) {
          setCameraError(
            err instanceof Error
              ? `Camera unavailable (${err.message}). You can still choose a QR image below.`
              : 'Camera permission denied. You can still choose a QR image below.'
          );
        }
      }
    };

    const scheduleScan = () => {
      if (cancelled) return;
      timerId = window.setTimeout(() => {
        void scanFrame();
      }, nativeDetector ? 65 : 85);
    };

    const scanFrame = async () => {
      if (cancelled) return;
      const video = videoRef.current;
      if (video && video.readyState >= video.HAVE_CURRENT_DATA && video.videoWidth > 0) {
        // 1. Hardware-accelerated native detector (directly on <video>, zero pixel copy!)
        if (nativeDetector) {
          try {
            const results = await nativeDetector.detect(video);
            if (cancelled) return;
            const hit = results.find((r) => r.rawValue)?.rawValue;
            if (hit) {
              onScanRef.current(hit);
              return;
            }
            scheduleScan();
            return;
          } catch {
            // Fall through to canvas jsQR if native detect throws on a frame
          }
        }

        // 2. Efficient downscaled jsQR fallback (center crop on odd ticks, full frame on even ticks)
        const canvas = canvasRef.current;
        if (canvas) {
          const vw = video.videoWidth;
          const vh = video.videoHeight;
          const useCenterCrop = frameTick % 2 === 0;
          frameTick += 1;

          const sx = useCenterCrop ? Math.round(vw * 0.16) : 0;
          const sy = useCenterCrop ? Math.round(vh * 0.16) : 0;
          const sw = useCenterCrop ? Math.round(vw * 0.68) : vw;
          const sh = useCenterCrop ? Math.round(vh * 0.68) : vh;

          const maxScanDim = 480;
          const scale = Math.min(1, maxScanDim / Math.max(sw, sh));
          const dw = Math.max(1, Math.round(sw * scale));
          const dh = Math.max(1, Math.round(sh * scale));

          if (canvas.width !== dw || canvas.height !== dh) {
            canvas.width = dw;
            canvas.height = dh;
          }
          const ctx = canvas.getContext('2d', { willReadFrequently: true });
          if (ctx) {
            ctx.drawImage(video, sx, sy, sw, sh, 0, 0, dw, dh);
            const imageData = ctx.getImageData(0, 0, dw, dh);
            const code = jsQR(imageData.data, dw, dh, {
              inversionAttempts: 'dontInvert'
            });
            if (code?.data) {
              onScanRef.current(code.data);
              return;
            }
          }
        }
      }
      scheduleScan();
    };

    void startCamera();

    return () => {
      cancelled = true;
      if (timerId !== null) window.clearTimeout(timerId);
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const handlePickImage = async (e: Event) => {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;

    setStatus('Reading QR from image...');
    try {
      const url = URL.createObjectURL(file);
      const img = new Image();
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Failed to load image'));
        img.src = url;
      });
      URL.revokeObjectURL(url);

      // Try native hardware detector first on the loaded image
      const nativeDetector = createNativeQrDetector();
      if (nativeDetector) {
        try {
          const hits = await nativeDetector.detect(img);
          const raw = hits.find((h) => h.rawValue)?.rawValue;
          if (raw) {
            onScanRef.current(raw);
            return;
          }
        } catch {
          // Fall through to jsQR
        }
      }

      const maxDim = 960;
      const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
      const w = Math.max(1, Math.round(img.naturalWidth * scale));
      const h = Math.max(1, Math.round(img.naturalHeight * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) {
        setStatus('Could not decode image.');
        return;
      }
      ctx.drawImage(img, 0, 0, w, h);
      const imageData = ctx.getImageData(0, 0, w, h);
      const code = jsQR(imageData.data, w, h, { inversionAttempts: 'attemptBoth' });
      if (code?.data) {
        onScanRef.current(code.data);
      } else {
        setStatus('No QR code found in that image. Try a clearer crop.');
      }
    } catch {
      setStatus('Could not read that image.');
    }
  };

  return (
    <div class="modal-backdrop" onClick={onClose}>
      <div class="modal-card" onClick={(e) => e.stopPropagation()}>
        <div class="modal-header">
          <h3 class="modal-title">{title}</h3>
          <button type="button" class="btn btn-sm btn-ghost" onClick={onClose} aria-label="Close">
            <IconClose size={16} />
          </button>
        </div>

        <div class="qr-scanner-viewport">
          <video
            ref={videoRef}
            muted
            playsInline
            style={{
              width: '100%',
              maxHeight: '260px',
              objectFit: 'cover',
              borderRadius: '12px',
              display: cameraActive ? 'block' : 'none',
              background: '#000'
            }}
          />
          {cameraActive && <div class="qr-reticle" aria-hidden="true" />}
          <canvas ref={canvasRef} style={{ display: 'none' }} />
          {!cameraActive && (
            <div class="muted" style={{ padding: '1.2rem 0.5rem', textAlign: 'center' }}>
              {cameraError || 'Starting camera...'}
            </div>
          )}
        </div>

        <div class="notice-bar" style={{ justifyContent: 'center' }}>
          {status}
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          style={{ display: 'none' }}
          onChange={handlePickImage}
        />
        <button
          type="button"
          class="btn btn-primary"
          onClick={() => fileInputRef.current?.click()}
        >
          Choose QR Picture from Files
        </button>
      </div>
    </div>
  );
}

/**
 * Extracts a room code from either a full #join=CODE URL or a raw room code.
 */
export function extractRoomCodeFromQr(raw: string): string {
  const trimmed = raw.trim();
  const hashIdx = trimmed.indexOf('#join=');
  if (hashIdx >= 0) {
    return decodeURIComponent(trimmed.slice(hashIdx + '#join='.length)).trim();
  }
  return trimmed;
}
