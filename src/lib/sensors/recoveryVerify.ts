import type { CmsRecoveryStep } from "@/lib/cms/fallback";

export interface SensorReading {
  yawDeg?: number;
  pitchDeg?: number;
  blendshapes?: Record<string, number>;
  micDbfs?: number;
  micBaselineDbfs?: number;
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
      const name = step.check.name;
      const minVal = step.check.min ?? 0.5;
      if (!name || !reading.blendshapes) return false;
      const direct = reading.blendshapes[name];
      if (typeof direct === "number" && direct >= minVal) return true;
      // Gerakan lirik horizontal (eyeLookOut / eyeLookIn) bersifat konjugat: satu mata keluar, mata lain masuk
      const left = reading.blendshapes[`${name}Left`];
      const right = reading.blendshapes[`${name}Right`];
      if (typeof left === "number" || typeof right === "number") {
        if (name === "eyeLookOut" || name === "eyeLookIn") {
          return Math.max(left ?? 0, right ?? 0) >= minVal;
        }
        const avg =
          ((left ?? 0) + (right ?? 0)) /
          (left !== undefined && right !== undefined ? 2 : 1);
        return avg >= minVal;
      }
      return false;
    }
    case "mic_exhale": {
      const threshold = step.check.min_db_above_baseline ?? 10;
      if (
        typeof reading.micDbfs !== "number" ||
        typeof reading.micBaselineDbfs !== "number"
      ) {
        return false;
      }
      return reading.micDbfs - reading.micBaselineDbfs >= threshold;
    }
    default:
      return true;
  }
}
