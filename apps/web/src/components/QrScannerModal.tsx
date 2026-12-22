import { useEffect, useRef, useState } from 'preact/hooks';
import jsQR from 'jsqr';
import { IconClose } from './Icons.js';

interface QrScannerModalProps {
  title?: string;
  onScan: (decodedText: string) => void;
  onClose: () => void;
}

/**
 * Integrated QR Scanner for both Android WebView and Web:
 * - Live rear-camera scanning via getUserMedia + jsQR
 * - "Choose QR Image" file picker to decode QR codes from screenshots/photos
 */
export function QrScannerModal({ title = 'Scan QR Code', onScan, onClose }: QrScannerModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [cameraError, setCameraError] = useState<string>('');
  const [status, setStatus] = useState<string>('Point camera at a QR code or pick an image');
  const [cameraActive, setCameraActive] = useState<boolean>(false);

  useEffect(() => {
    let cancelled = false;
    let stream: MediaStream | null = null;
    let rafId = 0;

    const startCamera = async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError('Camera not available in this browser. Use "Choose QR Picture" below.');
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' }, width: { ideal: 640 }, height: { ideal: 480 } },
          audio: false
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        const video = videoRef.current;
        if (video) {
          video.srcObject = stream;
          video.setAttribute('playsinline', 'true');
          await video.play().catch(() => {});
          setCameraActive(true);
          setStatus('Scanning...');
          scanLoop();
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

    const scanLoop = () => {
      if (cancelled) return;
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (video && canvas && video.readyState === video.HAVE_ENOUGH_DATA && video.videoWidth > 0) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (ctx) {
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const code = jsQR(imageData.data, imageData.width, imageData.height, {
            inversionAttempts: 'dontInvert'
          });
          if (code?.data) {
            onScan(code.data);
            return;
          }
        }
      }
      rafId = requestAnimationFrame(scanLoop);
    };

    void startCamera();

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
      }
    };
  }, [onScan]);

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

      const maxDim = 1024;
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
        onScan(code.data);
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
