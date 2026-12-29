import { describe, expect, it, vi } from 'vitest';
import { encode } from 'uqr';
import {
  cameraErrorReason,
  createBrowserQrBackend,
  decodeQrImage,
  hasCameraApi,
  startQrScanner,
  supportsQrBarcodeDetector,
  type QrBarcodeDetectorConstructor,
  type QrScannerBackend,
  type QrScannerEnvironment,
  type QrScannerStream,
  type QrScannerVideo,
} from '../src/ui/qr-scanner';

function flush(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

function fakeVideo() {
  const video: QrScannerVideo & { played: number } = {
    srcObject: null,
    played: 0,
    async play() {
      video.played += 1;
    },
  };
  return video;
}

function fakeStream(): { stream: QrScannerStream; tracks: { stops: number; stop(): void }[] } {
  const tracks = [
    {
      stops: 0,
      stop() {
        this.stops += 1;
      },
    },
  ];
  return { stream: { getTracks: () => tracks }, tracks };
}

function makeEnv(overrides: Partial<QrScannerEnvironment> = {}) {
  const frames: { id: number; run: () => void }[] = [];
  let nextId = 1;
  const env: QrScannerEnvironment = {
    hasCamera: () => true,
    openStream: async () => fakeStream().stream,
    createBackend: async () => ({ decode: async () => null }),
    requestFrame: (callback) => {
      const id = nextId++;
      frames.push({ id, run: callback });
      return id;
    },
    cancelFrame: (id) => {
      const index = frames.findIndex((entry) => entry.id === id);
      if (index >= 0) frames.splice(index, 1);
    },
    ...overrides,
  };
  return { env, frames };
}

function qrPixels(text: string): { data: Uint8ClampedArray; width: number; height: number } {
  const qr = encode(text);
  const scale = 8;
  const margin = 4;
  const dimension = (qr.size + margin * 2) * scale;
  const data = new Uint8ClampedArray(dimension * dimension * 4).fill(255);
  for (let y = 0; y < qr.size; y++) {
    for (let x = 0; x < qr.size; x++) {
      if (!qr.data[y][x]) continue;
      for (let dy = 0; dy < scale; dy++) {
        for (let dx = 0; dx < scale; dx++) {
          const px = (margin + x) * scale + dx;
          const py = (margin + y) * scale + dy;
          const index = (py * dimension + px) * 4;
          data[index] = 0;
          data[index + 1] = 0;
          data[index + 2] = 0;
          data[index + 3] = 255;
        }
      }
    }
  }
  return { data, width: dimension, height: dimension };
}

describe('camera availability and errors', () => {
  it('detects whether a camera API is available', () => {
    expect(hasCameraApi(undefined)).toBe(false);
    expect(hasCameraApi({})).toBe(false);
    expect(hasCameraApi({ mediaDevices: {} })).toBe(false);
    expect(hasCameraApi({ mediaDevices: { getUserMedia: () => Promise.resolve() } })).toBe(true);
  });

  it('maps camera failures to unavailable, denied, no-camera, and failed reasons', () => {
    const named = (name: string) => Object.assign(new Error(name), { name });
    expect(cameraErrorReason(named('NotAllowedError'))).toBe('denied');
    expect(cameraErrorReason(named('PermissionDeniedError'))).toBe('denied');
    expect(cameraErrorReason(named('SecurityError'))).toBe('denied');
    expect(cameraErrorReason(named('NotFoundError'))).toBe('no-camera');
    expect(cameraErrorReason(named('DevicesNotFoundError'))).toBe('no-camera');
    expect(cameraErrorReason(named('OverconstrainedError'))).toBe('no-camera');
    expect(cameraErrorReason(new Error('boom'))).toBe('failed');
    expect(cameraErrorReason(null)).toBe('failed');
  });
});

describe('QR decoder selection', () => {
  it('uses BarcodeDetector when it supports qr_code', async () => {
    const withFormats = (formats: string[] | null): QrBarcodeDetectorConstructor =>
      class {
        static async getSupportedFormats() {
          if (formats === null) throw new Error('unsupported');
          return formats;
        }
      } as unknown as QrBarcodeDetectorConstructor;
    expect(await supportsQrBarcodeDetector(undefined)).toBe(false);
    expect(
      await supportsQrBarcodeDetector(class {} as unknown as QrBarcodeDetectorConstructor),
    ).toBe(false);
    expect(await supportsQrBarcodeDetector(withFormats(['ean_13']))).toBe(false);
    expect(await supportsQrBarcodeDetector(withFormats(null))).toBe(false);
    expect(await supportsQrBarcodeDetector(withFormats(['qr_code', 'ean_13']))).toBe(true);
  });

  it('prefers BarcodeDetector for qr_code and falls back to the bundled decoder otherwise', async () => {
    const constructs: { formats: string[] }[] = [];
    const detect = vi
      .fn()
      .mockResolvedValueOnce([{ rawValue: '' }, { rawValue: 'SCANNED-CODE' }])
      .mockResolvedValueOnce([]);
    class SupportedDetector {
      static async getSupportedFormats() {
        return ['qr_code'];
      }
      constructor(options: { formats: string[] }) {
        constructs.push(options);
      }
      detect = detect;
    }

    const video = fakeVideo();
    const fallback = vi.fn(() => ({ decode: vi.fn(async () => 'FALLBACK') }));
    const backend = await createBrowserQrBackend(
      SupportedDetector as unknown as QrBarcodeDetectorConstructor,
      fallback,
    );
    expect(fallback).not.toHaveBeenCalled();
    expect(constructs).toEqual([{ formats: ['qr_code'] }]);
    expect(await backend.decode(video)).toBe('SCANNED-CODE');
    expect(detect).toHaveBeenCalledWith(video);
    expect(await backend.decode(video)).toBeNull();

    class UnsupportedDetector {
      static async getSupportedFormats() {
        return ['ean_13'];
      }
    }
    const fallbackBackend: QrScannerBackend = { decode: vi.fn(async () => 'FROM-JSQR') };
    const fallbackFactory = vi.fn(() => fallbackBackend);
    const chosen = await createBrowserQrBackend(
      UnsupportedDetector as unknown as QrBarcodeDetectorConstructor,
      fallbackFactory,
    );
    expect(fallbackFactory).toHaveBeenCalledTimes(1);
    expect(await chosen.decode(video)).toBe('FROM-JSQR');
  });

  it('decodes a rendered QR image into its exact payload with jsQR', () => {
    const code = '0094F-4V6V2-2R82N-019K9-00900';
    expect(decodeQrImage(qrPixels(code))).toBe(code);
    const blank = {
      data: new Uint8ClampedArray(16 * 16 * 4).fill(255),
      width: 16,
      height: 16,
    };
    expect(decodeQrImage(blank)).toBeNull();
  });
});

describe('camera scanner orchestration', () => {
  it('reports unavailable without opening the camera when camera APIs are missing', async () => {
    const video = fakeVideo();
    const errors: string[] = [];
    const openStream = vi.fn(async () => fakeStream().stream);
    const requestFrame = vi.fn(() => 1);
    const { env } = makeEnv({ hasCamera: () => false, openStream, requestFrame });
    startQrScanner(
      video,
      { onDetected: vi.fn(), onError: (reason) => errors.push(reason) },
      env,
    );
    await flush();
    expect(errors).toEqual(['unavailable']);
    expect(openStream).not.toHaveBeenCalled();
    expect(requestFrame).not.toHaveBeenCalled();
    expect(video.srcObject).toBeNull();
  });

  it.each([
    ['NotAllowedError', 'denied'],
    ['NotFoundError', 'no-camera'],
    ['OverconstrainedError', 'no-camera'],
    ['NotReadableError', 'failed'],
  ])('maps a %s camera failure to %s', async (name, expected) => {
    const { env } = makeEnv({
      openStream: async () => {
        throw Object.assign(new Error(name), { name });
      },
    });
    const errors: string[] = [];
    startQrScanner(
      fakeVideo(),
      { onDetected: vi.fn(), onError: (reason) => errors.push(reason) },
      env,
    );
    await flush();
    expect(errors).toEqual([expected]);
  });

  it('decodes frames, stops the stream, and reports a detected code once', async () => {
    const video = fakeVideo();
    const { stream, tracks } = fakeStream();
    const decode = vi
      .fn()
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce('0094F-4V6V2-2R82N-019K9-00900');
    const { env, frames } = makeEnv({
      openStream: vi.fn(async () => stream),
      createBackend: vi.fn(async () => ({ decode })),
    });
    const detected: string[] = [];
    const errors: string[] = [];
    const session = startQrScanner(
      video,
      { onDetected: (raw) => detected.push(raw), onError: (reason) => errors.push(reason) },
      env,
    );
    await flush();
    expect(video.srcObject).toBe(stream);
    expect(video.played).toBe(1);
    expect(frames).toHaveLength(1);

    frames.shift()!.run();
    await flush();
    expect(decode).toHaveBeenCalledTimes(1);
    expect(frames).toHaveLength(1);

    frames.shift()!.run();
    await flush();
    expect(detected).toEqual(['0094F-4V6V2-2R82N-019K9-00900']);
    expect(errors).toEqual([]);
    expect(tracks[0].stops).toBe(1);
    expect(video.srcObject).toBeNull();
    expect(frames).toHaveLength(0);

    session.stop();
    expect(tracks[0].stops).toBe(1);
  });

  it('keeps scanning when a single frame fails to decode', async () => {
    const decode = vi
      .fn()
      .mockRejectedValueOnce(new Error('bad frame'))
      .mockResolvedValueOnce('NEXT-CODE');
    const { env, frames } = makeEnv({ createBackend: async () => ({ decode }) });
    const detected: string[] = [];
    startQrScanner(
      fakeVideo(),
      { onDetected: (raw) => detected.push(raw), onError: vi.fn() },
      env,
    );
    await flush();
    frames.shift()!.run();
    await flush();
    expect(frames).toHaveLength(1);
    frames.shift()!.run();
    await flush();
    expect(detected).toEqual(['NEXT-CODE']);
  });

  it('stops the camera and the frame loop when the session is stopped while scanning', async () => {
    const video = fakeVideo();
    const { stream, tracks } = fakeStream();
    const decode = vi.fn(async () => null);
    const { env, frames } = makeEnv({
      openStream: async () => stream,
      createBackend: async () => ({ decode }),
    });
    const session = startQrScanner(video, { onDetected: vi.fn(), onError: vi.fn() }, env);
    await flush();
    expect(frames).toHaveLength(1);
    const pending = frames[0];

    session.stop();
    expect(tracks[0].stops).toBe(1);
    expect(video.srcObject).toBeNull();
    expect(frames).toHaveLength(0);

    pending.run();
    await flush();
    expect(decode).not.toHaveBeenCalled();
    expect(frames).toHaveLength(0);
  });

  it('stops tracks that arrive after the scanner was stopped', async () => {
    const { stream, tracks } = fakeStream();
    let resolveOpen!: (value: QrScannerStream) => void;
    const opening = new Promise<QrScannerStream>((resolve) => {
      resolveOpen = resolve;
    });
    const createBackend = vi.fn(async () => ({ decode: async () => null }));
    const { env, frames } = makeEnv({ openStream: () => opening, createBackend });
    const video = fakeVideo();
    const session = startQrScanner(video, { onDetected: vi.fn(), onError: vi.fn() }, env);

    session.stop();
    resolveOpen(stream);
    await flush();
    expect(tracks[0].stops).toBe(1);
    expect(video.srcObject).toBeNull();
    expect(createBackend).not.toHaveBeenCalled();
    expect(frames).toHaveLength(0);
  });

  it('reports a failed start and releases the camera when play rejects', async () => {
    const { stream, tracks } = fakeStream();
    const { env } = makeEnv({ openStream: async () => stream });
    const video: QrScannerVideo = {
      srcObject: null,
      async play() {
        throw new Error('play failed');
      },
    };
    const errors: string[] = [];
    startQrScanner(
      video,
      { onDetected: vi.fn(), onError: (reason) => errors.push(reason) },
      env,
    );
    await flush();
    expect(errors).toEqual(['failed']);
    expect(tracks[0].stops).toBe(1);
    expect(video.srcObject).toBeNull();
  });

  it('ignores a late play rejection after the scanner was stopped', async () => {
    const { stream, tracks } = fakeStream();
    const { env } = makeEnv({ openStream: async () => stream });
    let rejectPlay!: (error: Error) => void;
    const video: QrScannerVideo = {
      srcObject: null,
      play: () =>
        new Promise((_resolve, reject) => {
          rejectPlay = reject;
        }),
    };
    const errors: string[] = [];
    const session = startQrScanner(
      video,
      { onDetected: vi.fn(), onError: (reason) => errors.push(reason) },
      env,
    );
    await flush();
    session.stop();
    rejectPlay(Object.assign(new Error('aborted'), { name: 'AbortError' }));
    await flush();
    expect(errors).toEqual([]);
    expect(tracks[0].stops).toBe(1);
    expect(video.srcObject).toBeNull();
  });

  it('ignores a late decoder failure after the scanner was stopped', async () => {
    const { stream, tracks } = fakeStream();
    let rejectBackend!: (error: Error) => void;
    const { env } = makeEnv({
      openStream: async () => stream,
      createBackend: () =>
        new Promise((_resolve, reject) => {
          rejectBackend = reject;
        }),
    });
    const errors: string[] = [];
    const session = startQrScanner(
      fakeVideo(),
      { onDetected: vi.fn(), onError: (reason) => errors.push(reason) },
      env,
    );
    await flush();
    session.stop();
    rejectBackend(new Error('late failure'));
    await flush();
    expect(errors).toEqual([]);
    expect(tracks[0].stops).toBe(1);
  });

  it('reports a failed start and releases the camera when no decoder can be created', async () => {
    const { stream, tracks } = fakeStream();
    const { env } = makeEnv({
      openStream: async () => stream,
      createBackend: async () => {
        throw new Error('no decoder');
      },
    });
    const errors: string[] = [];
    const video = fakeVideo();
    startQrScanner(
      video,
      { onDetected: vi.fn(), onError: (reason) => errors.push(reason) },
      env,
    );
    await flush();
    expect(errors).toEqual(['failed']);
    expect(tracks[0].stops).toBe(1);
    expect(video.srcObject).toBeNull();
  });
});
