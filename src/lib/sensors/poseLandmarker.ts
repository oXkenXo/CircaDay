export interface PoseLandmarkPoint {
  x: number;
  y: number;
  z?: number;
  visibility?: number;
}

export interface PoseLandmarkerDetection {
  landmarks?: PoseLandmarkPoint[][];
}

export interface PoseLandmarkerInstance {
  detectForVideo: (
    video: HTMLVideoElement,
    timestampMs: number,
  ) => PoseLandmarkerDetection;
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

function wrapPoseLandmarker(raw: PoseLandmarkerInstance): PoseLandmarkerInstance {
  return {
    detectForVideo: (video, timestampMs) =>
      withFilteredMediaPipeConsoleSync(() => raw.detectForVideo(video, timestampMs)),
    close: raw.close ? () => raw.close?.() : undefined,
  };
}

/**
 * Memuat MediaPipe PoseLandmarker secara lazy dari /public/mediapipe/.
 * Memakai wasm yang sudah ada di /mediapipe/wasm dan model pose_landmarker_lite.task.
 * Mencoba GPU lebih dulu lalu otomatis fallback ke CPU bila WebGL2 tidak mendukung.
 */
export async function createPoseLandmarker(): Promise<{
  landmarker: PoseLandmarkerInstance;
  delegate: "GPU" | "CPU";
}> {
  const vision = await import("@mediapipe/tasks-vision");
  const fileset = await vision.FilesetResolver.forVisionTasks("/mediapipe/wasm");

  const buildOptions = (delegate: "GPU" | "CPU") => ({
    baseOptions: {
      modelAssetPath: "/mediapipe/pose_landmarker_lite.task",
      delegate,
    },
    runningMode: "VIDEO" as const,
    numPoses: 1,
    minPoseDetectionConfidence: 0.5,
    minPosePresenceConfidence: 0.5,
    minTrackingConfidence: 0.5,
  });

  try {
    const landmarker = await withFilteredMediaPipeConsoleAsync(() =>
      vision.PoseLandmarker.createFromOptions(fileset, buildOptions("GPU")),
    );
    return { landmarker: wrapPoseLandmarker(landmarker), delegate: "GPU" };
  } catch {
    const landmarker = await withFilteredMediaPipeConsoleAsync(() =>
      vision.PoseLandmarker.createFromOptions(fileset, buildOptions("CPU")),
    );
    return { landmarker: wrapPoseLandmarker(landmarker), delegate: "CPU" };
  }
}
