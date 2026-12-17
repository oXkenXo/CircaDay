import type { CmsRecoveryStep } from "@/lib/cms/fallback";
import type { PoseLandmarkPoint } from "@/lib/sensors/poseLandmarker";
import {
  checkArmsUp,
  checkSideBend,
  isUpperBodyVisible,
} from "@/lib/sensors/poseVerify";

export const EXHALE_MIN_SUSTAINED_MS = 1500;
export const EXHALE_MAX_GAP_MS = 300;
export const CAMERA_LOST_RESET_MS = 2000;

export interface ExhaleTrackerState {
  startedAtMs: number | null;
  lastAboveAtMs: number | null;
  sustained: boolean;
  sustainedMs: number;
}

export function createExhaleTrackerState(): ExhaleTrackerState {
  return {
    startedAtMs: null,
    lastAboveAtMs: null,
    sustained: false,
    sustainedMs: 0,
  };
}

/**
 * Pelacak hembusan berkelanjutan untuk langkah `mic_exhale`:
 * - Wajib di atas ambang >= 1.500 ms tanpa putus > 300 ms.
 * - Lonjakan pendek (tepukan tangan, satu kata) tidak pernah membuat `sustained = true`.
 */
export function updateExhaleTracker(
  state: ExhaleTrackerState,
  aboveThreshold: boolean,
  nowMs: number,
  minSustainedMs = EXHALE_MIN_SUSTAINED_MS,
  maxGapMs = EXHALE_MAX_GAP_MS,
): ExhaleTrackerState {
  if (aboveThreshold) {
    const withinGap =
      state.startedAtMs !== null &&
      state.lastAboveAtMs !== null &&
      nowMs - state.lastAboveAtMs <= maxGapMs;
    const startedAtMs = withinGap ? state.startedAtMs! : nowMs;
    const sustainedMs = Math.max(0, nowMs - startedAtMs);
    return {
      startedAtMs,
      lastAboveAtMs: nowMs,
      sustainedMs,
      sustained: sustainedMs >= minSustainedMs,
    };
  }

  // Masih di bawah toleransi putus <= 300 ms: tahan keadaan terakhir
  if (
    state.startedAtMs !== null &&
    state.lastAboveAtMs !== null &&
    nowMs - state.lastAboveAtMs <= maxGapMs
  ) {
    return state;
  }

  // Putus > 300 ms -> reset ke nol
  return createExhaleTrackerState();
}

export interface CameraHoldState {
  holdSec: number;
  lostSinceMs: number | null;
  wasReset: boolean;
}

export function createCameraHoldState(): CameraHoldState {
  return { holdSec: 0, lostSinceMs: null, wasReset: false };
}

/**
 * Memperbarui progres hold langkah kamera:
 * - Jika wajah/badan hilang > 2.000 ms, `holdSec` di-reset ke 0 (bukan hanya berhenti).
 * - Jika target terlihat & kondisi terpenuhi, `holdSec` bertambah `dtSec`.
 */
export function updateCameraHoldState(
  state: CameraHoldState,
  targetPresent: boolean,
  conditionMet: boolean,
  nowMs: number,
  dtSec: number,
  maxLostMs = CAMERA_LOST_RESET_MS,
): CameraHoldState {
  if (!targetPresent) {
    const lostSinceMs = state.lostSinceMs ?? nowMs;
    if (nowMs - lostSinceMs > maxLostMs) {
      return {
        holdSec: 0,
        lostSinceMs,
        wasReset: state.holdSec > 0 || state.wasReset,
      };
    }
    return {
      holdSec: state.holdSec,
      lostSinceMs,
      wasReset: false,
    };
  }

  return {
    holdSec: conditionMet ? state.holdSec + dtSec : state.holdSec,
    lostSinceMs: null,
    wasReset: false,
  };
}

export interface SensorReading {
  yawDeg?: number;
  pitchDeg?: number;
  blendshapes?: Record<string, number>;
  /** Apakah wajah terdeteksi pada frame FaceLandmarker terbaru. */
  faceDetected?: boolean;
  micDbfs?: number;
  micBaselineDbfs?: number;
  /** Hasil pelacak hembusan berkelanjutan (>= 1,5 dtk tanpa putus > 300 ms). */
  micExhaleSustained?: boolean;
  /** Durasi hembusan berkelanjutan saat ini (ms). */
  micExhaleDurationMs?: number;
  poseLandmarks?: PoseLandmarkPoint[];
  shrugReps?: number;
}

/**
 * Mengecek apakah target kamera (wajah atau tubuh bagian atas) terlihat untuk langkah ini.
 */
export function isCameraTargetPresent(
  step: CmsRecoveryStep,
  reading: SensorReading,
): boolean {
  switch (step.check.type) {
    case "yaw":
    case "pitch":
    case "blendshape":
      if (typeof reading.faceDetected === "boolean") {
        return reading.faceDetected;
      }
      return (
        typeof reading.yawDeg === "number" ||
        typeof reading.pitchDeg === "number" ||
        Boolean(reading.blendshapes)
      );
    case "arms_up":
    case "side_bend":
    case "shoulder_shrug_reps":
      return isUpperBodyVisible(reading.poseLandmarks);
    default:
      return true;
  }
}

/**
 * Memeriksa apakah kondisi sensor memenuhi langkah protokol pemulihan (README 5.3).
 * Fungsi murni agar mudah diuji unit (FRONTEND.md 17).
 */
export function isStepConditionMet(
  step: CmsRecoveryStep,
  reading: SensorReading,
  manualMode: boolean,
): boolean {
  if (manualMode || step.check.type === "timer") {
    return true;
  }

  switch (step.check.type) {
    case "yaw": {
      if (reading.faceDetected === false) return false;
      const yaw = reading.yawDeg;
      if (typeof yaw !== "number") return false;
      if (typeof step.check.min_deg === "number" && yaw < step.check.min_deg) {
        return false;
      }
      if (typeof step.check.max_deg === "number" && yaw > step.check.max_deg) {
        return false;
      }
      return true;
    }
    case "pitch": {
      if (reading.faceDetected === false) return false;
      const pitch = reading.pitchDeg;
      if (typeof pitch !== "number") return false;
      if (typeof step.check.min_deg === "number" && pitch < step.check.min_deg) {
        return false;
      }
      if (typeof step.check.max_deg === "number" && pitch > step.check.max_deg) {
        return false;
      }
      return true;
    }
    case "blendshape": {
      if (reading.faceDetected === false) return false;
      const name = step.check.name;
      const minVal = step.check.min ?? 0.5;
      if (!name || !reading.blendshapes) return false;
      const bs = reading.blendshapes;
      const direct = bs[name];
      if (typeof direct === "number" && direct >= minVal) return true;

      // Gerakan lirik horizontal bersifat konjugat berarah (MediaPipe memakai kiri/kanan anatomis
      // pengguna pada frame video mentah sebelum dicerminkan CSS):
      // - eyeLookOut ("Lirik ke kiri"): mata kiri melirik keluar (eyeLookOutLeft) + mata kanan masuk (eyeLookInRight)
      // - eyeLookIn ("Lirik ke kanan"): mata kanan melirik keluar (eyeLookOutRight) + mata kiri masuk (eyeLookInLeft)
      if (name === "eyeLookOut" || name === "eyeLookIn") {
        const primary = name === "eyeLookOut" ? bs.eyeLookOutLeft : bs.eyeLookOutRight;
        const conjugate = name === "eyeLookOut" ? bs.eyeLookInRight : bs.eyeLookInLeft;
        const oppositePrimary =
          name === "eyeLookOut" ? bs.eyeLookOutRight : bs.eyeLookOutLeft;
        const oppositeConjugate =
          name === "eyeLookOut" ? bs.eyeLookInLeft : bs.eyeLookInRight;

        if (typeof primary !== "number" && typeof conjugate !== "number") {
          return false;
        }
        const pairAvg =
          typeof primary === "number" && typeof conjugate === "number"
            ? (primary + conjugate) / 2
            : (primary ?? conjugate ?? 0);
        const bothActive =
          typeof primary === "number" && typeof conjugate === "number"
            ? primary >= minVal * 0.6 && conjugate >= minVal * 0.6
            : pairAvg >= minVal;
        const oppositeAvg =
          ((oppositePrimary ?? 0) + (oppositeConjugate ?? 0)) / 2;
        return bothActive && pairAvg >= minVal && pairAvg > oppositeAvg;
      }

      const left = bs[`${name}Left`];
      const right = bs[`${name}Right`];
      if (typeof left === "number" || typeof right === "number") {
        const avg =
          ((left ?? 0) + (right ?? 0)) /
          (left !== undefined && right !== undefined ? 2 : 1);
        return avg >= minVal;
      }
      return false;
    }
    case "mic_exhale": {
      // Wajib hembusan berkelanjutan >= 1,5 detik tanpa putus > 300 ms
      if (typeof reading.micExhaleSustained === "boolean") {
        return reading.micExhaleSustained;
      }
      if (typeof reading.micExhaleDurationMs === "number") {
        const threshold = step.check.min_db_above_baseline ?? 10;
        const above =
          typeof reading.micDbfs === "number" &&
          typeof reading.micBaselineDbfs === "number"
            ? reading.micDbfs - reading.micBaselineDbfs >= threshold
            : true;
        return above && reading.micExhaleDurationMs >= EXHALE_MIN_SUSTAINED_MS;
      }
      // Lonjakan sesaat tanpa konfirmasi durasi berkelanjutan tidak dihitung
      return false;
    }
    case "arms_up": {
      return checkArmsUp(reading.poseLandmarks, step.check.margin);
    }
    case "side_bend": {
      const dir = step.check.dir === "left" ? "left" : "right";
      const minDeg = step.check.min_deg ?? 15;
      return checkSideBend(reading.poseLandmarks, dir, minDeg);
    }
    case "shoulder_shrug_reps": {
      const target = step.check.count ?? 5;
      return (reading.shrugReps ?? 0) >= target;
    }
    default:
      return true;
  }
}
