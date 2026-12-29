import jsQR from 'jsqr';

export type ScannerErrorReason = 'unavailable' | 'denied' | 'no-camera' | 'failed';

export interface CameraNavigatorLike {
  mediaDevices?: {
    getUserMedia?: unknown;
  };
}

export function hasCameraApi(nav: CameraNavigatorLike | undefined): boolean {
  return typeof nav?.mediaDevices?.getUserMedia === 'function';
}

export function cameraErrorReason(error: unknown): ScannerErrorReason {
  const name =
    typeof error === 'object' && error !== null && 'name' in error
      ? String((error as { name: unknown }).name)
      : '';
  if (name === 'NotAllowedError' || name === 'PermissionDeniedError' || name === 'SecurityError') {
    return 'denied';
  }
  if (
    name === 'NotFoundError' ||
    name === 'DevicesNotFoundError' ||
    name === 'OverconstrainedError'
  ) {
    return 'no-camera';
  }
  return 'failed';
}

export interface QrScannerStream {
  getTracks(): Array<{ stop(): void }>;
}

export interface QrScannerVideo {
  srcObject: unknown;
  readonly videoWidth?: number;
  readonly videoHeight?: number;
  readonly readyState?: number;
  play(): Promise<void>;
}

export interface QrScannerBackend {
  /** Decodes one frame; resolves to the raw QR payload or null. */
  decode(video: QrScannerVideo): Promise<string | null>;
  dispose?(): void;
}

export interface QrScannerEnvironment {
  hasCamera(): boolean;
  /** Opens the rear-preferred camera stream; rejects like getUserMedia. */
  openStream(): Promise<QrScannerStream>;
  /** Picks BarcodeDetector when it supports qr_code, else the bundled decoder. */
  createBackend(): Promise<QrScannerBackend>;
  requestFrame(callback: () => void): number;
  cancelFrame(handle: number): void;
}

export interface QrScannerCallbacks {
  onDetected(raw: string): void;
  onError(reason: ScannerErrorReason): void;
}

export interface QrScannerSession {
  stop(): void;
}

export interface QrImageData {
  data: Uint8ClampedArray;
  width: number;
  height: number;
}

/** Decodes a raw QR image with the bundled jsQR fallback decoder. */
export function decodeQrImage(image: QrImageData): string | null {
  const result = jsQR(image.data, image.width, image.height);
  const raw = result?.data;
  return raw && raw.length > 0 ? raw : null;
}

export interface QrBarcodeDetection {
  rawValue?: unknown;
}

export interface QrBarcodeDetector {
  detect(source: unknown): Promise<ReadonlyArray<QrBarcodeDetection>>;
}

export interface QrBarcodeDetectorConstructor {
  new (options: { formats: string[] }): QrBarcodeDetector;
  getSupportedFormats?: () => Promise<string[]>;
}

export async function supportsQrBarcodeDetector(
  detector: QrBarcodeDetectorConstructor | undefined,
): Promise<boolean> {
  if (typeof detector !== 'function' || typeof detector.getSupportedFormats !== 'function') {
    return false;
  }
  try {
    const formats = await detector.getSupportedFormats();
    return Array.isArray(formats) && formats.includes('qr_code');
  } catch {
    return false;
  }
}

const MAX_SCAN_DIMENSION = 720;

function defaultBarcodeDetector(): QrBarcodeDetectorConstructor | undefined {
  const scope = globalThis as { BarcodeDetector?: unknown };
  return typeof scope.BarcodeDetector === 'function'
    ? (scope.BarcodeDetector as QrBarcodeDetectorConstructor)
    : undefined;
}

function createCanvasJsQrBackend(): QrScannerBackend {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error('2D canvas is not available for QR scanning');
  return {
    async decode(video: QrScannerVideo): Promise<string | null> {
      const source = video as unknown as HTMLVideoElement;
      const width = source.videoWidth ?? 0;
      const height = source.videoHeight ?? 0;
      if (width <= 0 || height <= 0) return null;
      if ((source.readyState ?? 0) < 2) return null;
      const scale = Math.min(1, MAX_SCAN_DIMENSION / Math.max(width, height));
      const targetWidth = Math.max(1, Math.round(width * scale));
      const targetHeight = Math.max(1, Math.round(height * scale));
      if (canvas.width !== targetWidth) canvas.width = targetWidth;
      if (canvas.height !== targetHeight) canvas.height = targetHeight;
      context.drawImage(source, 0, 0, targetWidth, targetHeight);
      const image = context.getImageData(0, 0, targetWidth, targetHeight);
      return decodeQrImage(image);
    },
  };
}

export async function createBrowserQrBackend(
  detector: QrBarcodeDetectorConstructor | undefined = defaultBarcodeDetector(),
  fallback: () => QrScannerBackend = createCanvasJsQrBackend,
): Promise<QrScannerBackend> {
  if (detector && (await supportsQrBarcodeDetector(detector))) {
    const instance = new detector({ formats: ['qr_code'] });
    return {
      async decode(video: QrScannerVideo): Promise<string | null> {
        const results = await instance.detect(video);
        for (const result of results ?? []) {
          if (typeof result.rawValue === 'string' && result.rawValue.length > 0) {
            return result.rawValue;
          }
        }
        return null;
      },
    };
  }
  return fallback();
}

function browserScannerEnvironment(): QrScannerEnvironment {
  return {
    hasCamera: () => hasCameraApi(typeof navigator === 'undefined' ? undefined : navigator),
    openStream: () =>
      navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      }),
    createBackend: () => createBrowserQrBackend(),
    requestFrame: (callback) => window.requestAnimationFrame(callback),
    cancelFrame: (handle) => window.cancelAnimationFrame(handle),
  };
}

/**
 * Starts scanning QR codes from the camera into `video`. The camera is opened
 * immediately; the returned session stops the frame loop, releases every media
 * track, and clears the video source when stopped (also after a detection).
 */
export function startQrScanner(
  video: QrScannerVideo,
  callbacks: QrScannerCallbacks,
  env: QrScannerEnvironment = browserScannerEnvironment(),
): QrScannerSession {
  let stopped = false;
  let stream: QrScannerStream | null = null;
  let backend: QrScannerBackend | null = null;
  let frameHandle: number | null = null;
  let decoding = false;

  const stopTracks = (target: QrScannerStream | null): void => {
    if (!target) return;
    for (const track of target.getTracks()) track.stop();
  };

  const stop = (): void => {
    if (stopped) return;
    stopped = true;
    if (frameHandle !== null) {
      env.cancelFrame(frameHandle);
      frameHandle = null;
    }
    stopTracks(stream);
    stream = null;
    backend?.dispose?.();
    backend = null;
    video.srcObject = null;
  };

  if (!env.hasCamera()) {
    void Promise.resolve().then(() => {
      if (stopped) return;
      stopped = true;
      callbacks.onError('unavailable');
    });
    return { stop };
  }

  const schedule = (): void => {
    if (stopped) return;
    frameHandle = env.requestFrame(() => {
      frameHandle = null;
      void tick();
    });
  };

  const tick = async (): Promise<void> => {
    if (stopped || !backend || decoding) return;
    decoding = true;
    let raw: string | null = null;
    try {
      raw = await backend.decode(video);
    } catch {
      raw = null;
    }
    decoding = false;
    if (stopped) return;
    if (raw) {
      stop();
      callbacks.onDetected(raw);
      return;
    }
    schedule();
  };

  let opening: Promise<QrScannerStream>;
  try {
    opening = Promise.resolve(env.openStream());
  } catch (error) {
    opening = Promise.reject(error);
  }
  void opening.then(
    async (opened) => {
      if (stopped) {
        stopTracks(opened);
        return;
      }
      stream = opened;
      try {
        video.srcObject = opened;
        await video.play();
      } catch {
        stop();
        callbacks.onError('failed');
        return;
      }
      if (stopped) return;
      try {
        backend = await env.createBackend();
      } catch {
        stop();
        callbacks.onError('failed');
        return;
      }
      if (stopped) {
        backend?.dispose?.();
        backend = null;
        return;
      }
      schedule();
    },
    (error: unknown) => {
      if (stopped) return;
      stopped = true;
      callbacks.onError(cameraErrorReason(error));
    },
  );

  return { stop };
}
