import type { CmsRecoveryStep } from "@/lib/cms/fallback";
import type { PoseLandmarkPoint } from "@/lib/sensors/poseLandmarker";

/** Indeks landmark tubuh atas MediaPipe Pose (33 titik). */
export const POSE_IDX = {
  NOSE: 0,
  LEFT_SHOULDER: 11,
  RIGHT_SHOULDER: 12,
  LEFT_ELBOW: 13,
  RIGHT_ELBOW: 14,
  LEFT_WRIST: 15,
  RIGHT_WRIST: 16,
  LEFT_HIP: 23,
  RIGHT_HIP: 24,
} as const;

export const MIN_POSE_VISIBILITY = 0.5;
const ARMS_UP_NOSE_MARGIN = 0.03;

function isPointVisible(
  landmarks: readonly PoseLandmarkPoint[] | undefined,
  idx: number,
  minVis = MIN_POSE_VISIBILITY,
): PoseLandmarkPoint | null {
  const pt = landmarks?.[idx];
  if (!pt || !Number.isFinite(pt.x) || !Number.isFinite(pt.y)) return null;
  const vis = pt.visibility ?? 1;
  return vis >= minVis ? pt : null;
}

/**
 * Memastikan hidung (0) dan kedua bahu (11, 12) terlihat jelas (visibility >= 0.5).
 * Dipakai untuk menampilkan pesan "Badanmu belum terlihat, mundur sedikit".
 */
export function isUpperBodyVisible(
  landmarks: readonly PoseLandmarkPoint[] | undefined,
): boolean {
  return Boolean(
    isPointVisible(landmarks, POSE_IDX.NOSE) &&
      isPointVisible(landmarks, POSE_IDX.LEFT_SHOULDER) &&
      isPointVisible(landmarks, POSE_IDX.RIGHT_SHOULDER),
  );
}

/**
 * Cek `arms_up`: kedua pergelangan tangan (15, 16) berada di atas hidung (0) dengan margin.
 */
export function checkArmsUp(
  landmarks: readonly PoseLandmarkPoint[] | undefined,
  margin = ARMS_UP_NOSE_MARGIN,
): boolean {
  if (!isUpperBodyVisible(landmarks)) return false;
  const nose = isPointVisible(landmarks, POSE_IDX.NOSE);
  const leftWrist = isPointVisible(landmarks, POSE_IDX.LEFT_WRIST);
  const rightWrist = isPointVisible(landmarks, POSE_IDX.RIGHT_WRIST);
  if (!nose || !leftWrist || !rightWrist) return false;
  return (
    leftWrist.y <= nose.y - margin && rightWrist.y <= nose.y - margin
  );
}

/**
 * Menghitung sudut kemiringan garis bahu (11–12) terhadap garis horizontal dalam derajat.
 * Positif = condong ke kanan anatomis (bahu kanan 12 lebih rendah -> y_12 > y_11).
 * Negatif = condong ke kiri anatomis (bahu kiri 11 lebih rendah -> y_11 > y_12).
 */
export function computeShoulderTiltDeg(
  landmarks: readonly PoseLandmarkPoint[] | undefined,
): number | null {
  const left = isPointVisible(landmarks, POSE_IDX.LEFT_SHOULDER);
  const right = isPointVisible(landmarks, POSE_IDX.RIGHT_SHOULDER);
  if (!left || !right) return null;
  const dx = Math.abs(left.x - right.x);
  if (dx < 0.02) return 0;
  const dyRight = right.y - left.y;
  return (Math.atan2(dyRight, dx) * 180) / Math.PI;
}

/**
 * Cek `side_bend`: sudut garis bahu (11–12) terhadap horizontal >= minDeg ke arah `dir`.
 */
export function checkSideBend(
  landmarks: readonly PoseLandmarkPoint[] | undefined,
  dir: "left" | "right",
  minDeg = 15,
): boolean {
  if (!isUpperBodyVisible(landmarks)) return false;
  const tilt = computeShoulderTiltDeg(landmarks);
  if (tilt === null) return false;
  return dir === "right" ? tilt >= minDeg : -tilt >= minDeg;
}

// =========================================================================
// Pelacak repetisi angkat bahu (shoulder_shrug_reps) murni + tahan jitter
// =========================================================================

export interface ShrugRepState {
  startMs: number | null;
  baselineSamplesY: number[];
  baselineSamplesW: number[];
  baselineY: number | null;
  baselineWidth: number | null;
  phase: "calibrating" | "down" | "up";
  reps: number;
  smoothedLift: number;
  consecAbove: number;
  consecBelow: number;
  lastRepAtMs: number | null;
}

export interface ShrugRepConfig {
  /** Durasi pengumpulan median baseline awal (ms), bawaan 1000ms */
  baselineMs?: number;
  /** Ambang naik sebagai fraksi lebar bahu (bawaan 0.13) */
  upThreshold?: number;
  /** Jumlah frame berturut-turut untuk menahan jitter sesaat (bawaan 2) */
  debounceFrames?: number;
}

export function createShrugRepState(): ShrugRepState {
  return {
    startMs: null,
    baselineSamplesY: [],
    baselineSamplesW: [],
    baselineY: null,
    baselineWidth: null,
    phase: "calibrating",
    reps: 0,
    smoothedLift: 0,
    consecAbove: 0,
    consecBelow: 0,
    lastRepAtMs: null,
  };
}

function median(values: readonly number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1
    ? sorted[mid]
    : (sorted[mid - 1] + sorted[mid]) / 2;
}

/**
 * Memperbarui state pelacak repetisi angkat bahu secara murni.
 * - 1 detik pertama: kumpulkan median posisi bahu sebagai baseline.
 * - Setelah terkalibrasi: histeresis naik >= upThreshold lalu turun <= upThreshold / 2 = 1 rep.
 * - Menggunakan EMA + debounce frame agar jitter kamera tidak menambah repetisi.
 */
export function updateShrugRepState(
  prev: ShrugRepState,
  landmarks: readonly PoseLandmarkPoint[] | undefined,
  timestampMs: number,
  config: ShrugRepConfig = {},
): ShrugRepState {
  const baselineMs = config.baselineMs ?? 1000;
  const upThreshold = config.upThreshold ?? 0.13;
  const downThreshold = upThreshold / 2;
  const debounceFrames = config.debounceFrames ?? 2;

  if (!isUpperBodyVisible(landmarks)) {
    return { ...prev, consecAbove: 0, consecBelow: 0 };
  }

  const left = isPointVisible(landmarks, POSE_IDX.LEFT_SHOULDER)!;
  const right = isPointVisible(landmarks, POSE_IDX.RIGHT_SHOULDER)!;
  const shoulderY = (left.y + right.y) / 2;
  const shoulderWidth = Math.max(
    0.1,
    Math.hypot(left.x - right.x, left.y - right.y),
  );

  if (prev.phase === "calibrating") {
    const startMs = prev.startMs ?? timestampMs;
    const samplesY = [...prev.baselineSamplesY, shoulderY];
    const samplesW = [...prev.baselineSamplesW, shoulderWidth];
    if (timestampMs - startMs >= baselineMs && samplesY.length >= 3) {
      return {
        ...prev,
        startMs,
        baselineSamplesY: samplesY,
        baselineSamplesW: samplesW,
        baselineY: median(samplesY),
        baselineWidth: median(samplesW),
        phase: "down",
        smoothedLift: 0,
        consecAbove: 0,
        consecBelow: 0,
      };
    }
    return {
      ...prev,
      startMs,
      baselineSamplesY: samplesY,
      baselineSamplesW: samplesW,
    };
  }

  const baseY = prev.baselineY ?? shoulderY;
  const baseW = prev.baselineWidth ?? shoulderWidth;
  // Bahu naik berarti koordinat y mengecil
  const rawLift = (baseY - shoulderY) / Math.max(0.1, baseW);
  const smoothedLift = prev.smoothedLift * 0.45 + rawLift * 0.55;

  if (prev.phase === "down") {
    if (smoothedLift >= upThreshold) {
      const nextAbove = prev.consecAbove + 1;
      if (nextAbove >= debounceFrames) {
        return {
          ...prev,
          phase: "up",
          smoothedLift,
          consecAbove: 0,
          consecBelow: 0,
        };
      }
      return { ...prev, smoothedLift, consecAbove: nextAbove, consecBelow: 0 };
    }
    return { ...prev, smoothedLift, consecAbove: 0, consecBelow: 0 };
  }

  // phase === "up"
  if (smoothedLift <= downThreshold) {
    const nextBelow = prev.consecBelow + 1;
    if (nextBelow >= debounceFrames) {
      return {
        ...prev,
        phase: "down",
        reps: prev.reps + 1,
        smoothedLift,
        consecAbove: 0,
        consecBelow: 0,
        lastRepAtMs: timestampMs,
      };
    }
    return { ...prev, smoothedLift, consecAbove: 0, consecBelow: nextBelow };
  }
  return { ...prev, smoothedLift, consecAbove: 0, consecBelow: 0 };
}

/**
 * Menghasilkan petunjuk langsung yang ringkas di bawah instruksi langkah `camera_pose`.
 */
export function getPoseCoachingCue(
  step: CmsRecoveryStep,
  landmarks: readonly PoseLandmarkPoint[] | undefined,
  conditionMet: boolean,
  shrugState?: ShrugRepState,
): string {
  if (step.check.type === "timer") {
    return "Tarik napas pelan, bahu rileks";
  }
  if (!isUpperBodyVisible(landmarks)) {
    return "Badanmu belum terlihat, mundur sedikit";
  }

  switch (step.check.type) {
    case "arms_up": {
      if (conditionMet) return "Pas, tahan";
      const nose = isPointVisible(landmarks, POSE_IDX.NOSE);
      const lw = isPointVisible(landmarks, POSE_IDX.LEFT_WRIST);
      const rw = isPointVisible(landmarks, POSE_IDX.RIGHT_WRIST);
      if (!lw || !rw) return "Angkat kedua tangan hingga terlihat kamera";
      if (nose && (lw.y <= nose.y + 0.14 || rw.y <= nose.y + 0.14)) {
        return "Angkat lebih tinggi";
      }
      return "Angkat kedua tangan ke atas";
    }
    case "side_bend": {
      if (conditionMet) return "Pas, tahan";
      const dir = step.check.dir === "left" ? "left" : "right";
      const minDeg = step.check.min_deg ?? 15;
      const tilt = computeShoulderTiltDeg(landmarks) ?? 0;
      const directed = dir === "right" ? tilt : -tilt;
      if (directed >= minDeg * 0.5) return "Sedikit lagi";
      return dir === "right"
        ? "Condongkan badan sedikit ke kanan"
        : "Condongkan badan sedikit ke kiri";
    }
    case "shoulder_shrug_reps": {
      const target = step.check.count ?? 5;
      if (!shrugState || shrugState.phase === "calibrating") {
        return "Diam sebentar, mengukur posisi bahu…";
      }
      if (shrugState.reps >= target) return "Pas, tahan";
      if (shrugState.phase === "up") return "Turunkan bahu perlahan";
      if (shrugState.smoothedLift >= 0.06) return "Angkat lebih tinggi";
      return "Angkat bahu ke arah telinga";
    }
    default:
      return conditionMet ? "Pas, tahan" : "Ikuti gerakan di atas";
  }
}

// =========================================================================
// Overlay kerangka tubuh atas di <canvas> (token CSS murni, tanpa hex)
// =========================================================================

export interface PoseOverlayColors {
  muted: string;
  highlight: string;
  met: string;
  guide: string;
}

/** Membaca token CSS sekali saat sesi mulai / tema berubah (tanpa hex di komponen). */
export function readPoseOverlayColors(): PoseOverlayColors {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return {
      muted: "currentColor",
      highlight: "currentColor",
      met: "currentColor",
      guide: "currentColor",
    };
  }
  const style = getComputedStyle(document.documentElement);
  const pick = (token: string, fallbackToken: string) =>
    style.getPropertyValue(token).trim() ||
    style.getPropertyValue(fallbackToken).trim() ||
    "currentColor";

  return {
    muted: pick("--on-stage-2", "--ink-2"),
    highlight: pick("--accent", "--accent-text"),
    met: pick("--stage-segar", "--cell-segar"),
    guide: pick("--on-stage-2", "--ink-2"),
  };
}

const UPPER_BODY_EDGES: readonly [number, number, "shoulder" | "arm" | "torso"][] = [
  [POSE_IDX.LEFT_SHOULDER, POSE_IDX.RIGHT_SHOULDER, "shoulder"],
  [POSE_IDX.LEFT_SHOULDER, POSE_IDX.LEFT_ELBOW, "arm"],
  [POSE_IDX.LEFT_ELBOW, POSE_IDX.LEFT_WRIST, "arm"],
  [POSE_IDX.RIGHT_SHOULDER, POSE_IDX.RIGHT_ELBOW, "arm"],
  [POSE_IDX.RIGHT_ELBOW, POSE_IDX.RIGHT_WRIST, "arm"],
  [POSE_IDX.LEFT_SHOULDER, POSE_IDX.LEFT_HIP, "torso"],
  [POSE_IDX.RIGHT_SHOULDER, POSE_IDX.RIGHT_HIP, "torso"],
];

const UPPER_BODY_JOINTS: readonly number[] = [
  POSE_IDX.LEFT_SHOULDER,
  POSE_IDX.RIGHT_SHOULDER,
  POSE_IDX.LEFT_ELBOW,
  POSE_IDX.RIGHT_ELBOW,
  POSE_IDX.LEFT_WRIST,
  POSE_IDX.RIGHT_WRIST,
  POSE_IDX.LEFT_HIP,
  POSE_IDX.RIGHT_HIP,
];

export interface DrawPoseOverlayOptions {
  canvas: HTMLCanvasElement;
  videoWidth: number;
  videoHeight: number;
  landmarks: readonly PoseLandmarkPoint[] | undefined;
  step: CmsRecoveryStep;
  conditionMet: boolean;
  colors: PoseOverlayColors;
  nowMs: number;
  lastRepAtMs: number | null;
  reducedMotion: boolean;
}

/**
 * Menggambar kerangka tubuh atas tipis (bahu, lengan, bahu-pinggul) + panduan target putus-putus
 * pada canvas DPR-aware dengan proyeksi `object-cover` identik dengan elemen `<video>`.
 */
export function drawPoseOverlay({
  canvas,
  videoWidth,
  videoHeight,
  landmarks,
  step,
  conditionMet,
  colors,
  nowMs,
  lastRepAtMs,
  reducedMotion,
}: DrawPoseOverlayOptions): void {
  const rect = canvas.getBoundingClientRect();
  const boxW = Math.max(1, rect.width || canvas.clientWidth || 480);
  const boxH = Math.max(1, rect.height || canvas.clientHeight || 360);
  const dpr =
    typeof window !== "undefined" ? Math.min(2, window.devicePixelRatio || 1) : 1;
  const targetW = Math.round(boxW * dpr);
  const targetH = Math.round(boxH * dpr);

  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, boxW, boxH);

  if (!landmarks || landmarks.length === 0) {
    ctx.restore();
    return;
  }

  // Proyeksi identik dengan `object-cover` agar kerangka menempel presisi di badan
  const srcW = Math.max(1, videoWidth);
  const srcH = Math.max(1, videoHeight);
  const scale = Math.max(boxW / srcW, boxH / srcH);
  const offsetX = (boxW - srcW * scale) / 2;
  const offsetY = (boxH - srcH * scale) / 2;
  const toXY = (pt: PoseLandmarkPoint) => ({
    x: offsetX + pt.x * srcW * scale,
    y: offsetY + pt.y * srcH * scale,
  });

  // Denyut lebar garis 1x <= 200ms saat repetisi shrug baru tercatat (mati saat reducedMotion)
  const repElapsed =
    !reducedMotion && lastRepAtMs !== null ? nowMs - lastRepAtMs : -1;
  const repPulseBoost =
    repElapsed >= 0 && repElapsed <= 180
      ? Math.sin((repElapsed / 180) * Math.PI) * 2.5
      : 0;

  // 1. Panduan target putus-putus samar (hilang saat kondisi terpenuhi)
  const leftSh = isPointVisible(landmarks, POSE_IDX.LEFT_SHOULDER);
  const rightSh = isPointVisible(landmarks, POSE_IDX.RIGHT_SHOULDER);

  if (!conditionMet && leftSh && rightSh) {
    const pL = toXY(leftSh);
    const pR = toXY(rightSh);
    const shDist = Math.hypot(pL.x - pR.x, pL.y - pR.y);

    ctx.save();
    ctx.strokeStyle = colors.guide;
    ctx.globalAlpha = 0.42;
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.lineCap = "round";

    if (step.check.type === "arms_up") {
      const reach = Math.max(70, shDist * 1.15);
      ctx.beginPath();
      ctx.moveTo(pL.x, pL.y);
      ctx.lineTo(pL.x, Math.max(12, pL.y - reach));
      ctx.moveTo(pR.x, pR.y);
      ctx.lineTo(pR.x, Math.max(12, pR.y - reach));
      ctx.stroke();
    } else if (step.check.type === "side_bend") {
      const mx = (pL.x + pR.x) / 2;
      const my = (pL.y + pR.y) / 2;
      const half = shDist / 2;
      const rad = ((step.check.min_deg ?? 15) * Math.PI) / 180;
      const dirSign = step.check.dir === "left" ? -1 : 1; // +1 = kanan turun (y_R > y_L)
      const xSign = pL.x >= pR.x ? 1 : -1;
      const lx = mx + xSign * half * Math.cos(rad);
      const ly = my - dirSign * half * Math.sin(rad);
      const rx = mx - xSign * half * Math.cos(rad);
      const ry = my + dirSign * half * Math.sin(rad);
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(rx, ry);
      ctx.stroke();
    }

    ctx.restore();
  }

  // 2. Koneksi kerangka tubuh atas
  const activeGroup: "arm" | "shoulder" | null =
    step.check.type === "arms_up"
      ? "arm"
      : step.check.type === "side_bend" ||
          step.check.type === "shoulder_shrug_reps"
        ? "shoulder"
        : null;

  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  for (const [aIdx, bIdx, group] of UPPER_BODY_EDGES) {
    const pa = isPointVisible(landmarks, aIdx);
    const pb = isPointVisible(landmarks, bIdx);
    if (!pa || !pb) continue;
    const a = toXY(pa);
    const b = toXY(pb);

    const isHighlighted = activeGroup !== null && group === activeGroup;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);

    if (conditionMet) {
      ctx.strokeStyle = colors.met;
      ctx.globalAlpha = 0.95;
      ctx.lineWidth = 3 + repPulseBoost;
    } else if (isHighlighted) {
      ctx.strokeStyle = colors.highlight;
      ctx.globalAlpha = 0.95;
      ctx.lineWidth = 3 + repPulseBoost;
    } else {
      ctx.strokeStyle = colors.muted;
      ctx.globalAlpha = 0.6;
      ctx.lineWidth = 2;
    }
    ctx.stroke();
  }

  // 3. Sendi = titik r 4px
  for (const idx of UPPER_BODY_JOINTS) {
    const pt = isPointVisible(landmarks, idx);
    if (!pt) continue;
    const { x, y } = toXY(pt);
    const isShoulder =
      idx === POSE_IDX.LEFT_SHOULDER || idx === POSE_IDX.RIGHT_SHOULDER;
    const isArm =
      isShoulder ||
      idx === POSE_IDX.LEFT_ELBOW ||
      idx === POSE_IDX.RIGHT_ELBOW ||
      idx === POSE_IDX.LEFT_WRIST ||
      idx === POSE_IDX.RIGHT_WRIST;
    const isHighlighted =
      (activeGroup === "arm" && isArm) ||
      (activeGroup === "shoulder" && isShoulder);

    ctx.beginPath();
    ctx.arc(x, y, 4, 0, Math.PI * 2);
    if (conditionMet) {
      ctx.fillStyle = colors.met;
      ctx.globalAlpha = 0.98;
    } else if (isHighlighted) {
      ctx.fillStyle = colors.highlight;
      ctx.globalAlpha = 0.98;
    } else {
      ctx.fillStyle = colors.muted;
      ctx.globalAlpha = 0.72;
    }
    ctx.fill();
  }

  ctx.restore();
}
