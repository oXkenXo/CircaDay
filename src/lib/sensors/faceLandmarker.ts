export interface FaceLandmarkerDetection {
  faceLandmarks?: { x: number; y: number }[][];
  faceBlendshapes?: { categories: { categoryName: string; score: number }[] }[];
  facialTransformationMatrixes?: { data: Float32Array | number[] }[];
}

export interface FaceLandmarkerInstance {
  detectForVideo: (
    video: HTMLVideoElement,
    timestampMs: number,
  ) => FaceLandmarkerDetection;
  close?: () => void;
}

const BENIGN_MEDIAPIPE_LOG_REGEX = /^(?:INFO:\s*Created TensorFlow Lite|[IW]0000\s)/;

function withFilteredMediaPipeConsoleSync<T>(fn: () => T): T {
  if (typeof console === "undefined") return fn();
  const origError = console.error;
  console.error = (...args: unknown[]) => {
    if (typeof args[0] === "string" && BENIGN_MEDIAPIPE_LOG_REGEX.test(args[0])) {
      return;
    }
    origError.apply(console, args);
  };
  try {
    return fn();
  } finally {
    console.error = origError;
  }
}

async function withFilteredMediaPipeConsoleAsync<T>(fn: () => Promise<T>): Promise<T> {
  if (typeof console === "undefined") return fn();
  const origError = console.error;
  console.error = (...args: unknown[]) => {
    if (typeof args[0] === "string" && BENIGN_MEDIAPIPE_LOG_REGEX.test(args[0])) {
      return;
    }
    origError.apply(console, args);
  };
  try {
    return await fn();
  } finally {
    console.error = origError;
  }
}

function wrapLandmarker(raw: FaceLandmarkerInstance): FaceLandmarkerInstance {
  return {
    detectForVideo: (video, timestampMs) =>
      withFilteredMediaPipeConsoleSync(() => raw.detectForVideo(video, timestampMs)),
    close: raw.close ? () => raw.close?.() : undefined,
  };
}

/**
 * Memuat MediaPipe FaceLandmarker secara lazy dari /public/mediapipe/.
 * Mencoba delegasi GPU lebih dulu lalu otomatis fallback ke CPU bila WebGL2/driver tidak mendukung.
 */
export async function createFaceLandmarker(): Promise<{
  landmarker: FaceLandmarkerInstance;
  delegate: "GPU" | "CPU";
}> {
  const vision = await import("@mediapipe/tasks-vision");
  const fileset = await vision.FilesetResolver.forVisionTasks("/mediapipe/wasm");

  const buildOptions = (delegate: "GPU" | "CPU") => ({
    baseOptions: {
      modelAssetPath: "/mediapipe/face_landmarker.task",
      delegate,
    },
    outputFaceBlendshapes: true,
    outputFacialTransformationMatrixes: true,
    runningMode: "VIDEO" as const,
    numFaces: 1,
  });

  try {
    const landmarker = await withFilteredMediaPipeConsoleAsync(() =>
      vision.FaceLandmarker.createFromOptions(fileset, buildOptions("GPU")),
    );
    return { landmarker: wrapLandmarker(landmarker), delegate: "GPU" };
  } catch {
    const landmarker = await withFilteredMediaPipeConsoleAsync(() =>
      vision.FaceLandmarker.createFromOptions(fileset, buildOptions("CPU")),
    );
    return { landmarker: wrapLandmarker(landmarker), delegate: "CPU" };
  }
}

/**
 * Menunggu elemen <video> ter-mount setelah transisi state React
 * agar tidak gagal pada perangkat lambat dalam satu frame rAF.
 */
export async function waitForVideoElement(
  getEl: () => HTMLVideoElement | null,
  timeoutMs = 2000,
): Promise<HTMLVideoElement | null> {
  const existing = getEl();
  if (existing) return existing;

  const deadline =
    typeof performance !== "undefined" ? performance.now() + timeoutMs : Date.now() + timeoutMs;

  return new Promise((resolve) => {
    const check = () => {
      const el = getEl();
      if (el) {
        resolve(el);
        return;
      }
      const now = typeof performance !== "undefined" ? performance.now() : Date.now();
      if (now >= deadline) {
        resolve(null);
        return;
      }
      requestAnimationFrame(check);
    };
    requestAnimationFrame(check);
  });
}
