import { describe, expect, it } from "vitest";
import type { CmsRecoveryStep } from "@/lib/cms/fallback";
import { cmsRecoveryProtocolCreateSchema } from "@/lib/schemas/cms";
import type { PoseLandmarkPoint } from "@/lib/sensors/poseLandmarker";
import {
  checkArmsUp,
  checkSideBend,
  createShrugRepState,
  getPoseCoachingCue,
  isUpperBodyVisible,
  POSE_IDX,
  updateShrugRepState,
} from "@/lib/sensors/poseVerify";
import { isStepConditionMet } from "@/lib/sensors/recoveryVerify";

function makePose(
  overrides: Partial<Record<number, PoseLandmarkPoint>> = {},
): PoseLandmarkPoint[] {
  const pts: PoseLandmarkPoint[] = Array.from({ length: 33 }, () => ({
    x: 0.5,
    y: 0.5,
    visibility: 0.9,
  }));
  // Pose duduk tegak normal (wajah menghadap kamera):
  // hidung di (0.5, 0.30), bahu kiri (0.62, 0.50), bahu kanan (0.38, 0.50)
  pts[POSE_IDX.NOSE] = { x: 0.5, y: 0.3, visibility: 0.95 };
  pts[POSE_IDX.LEFT_SHOULDER] = { x: 0.62, y: 0.5, visibility: 0.95 };
  pts[POSE_IDX.RIGHT_SHOULDER] = { x: 0.38, y: 0.5, visibility: 0.95 };
  pts[POSE_IDX.LEFT_ELBOW] = { x: 0.66, y: 0.68, visibility: 0.9 };
  pts[POSE_IDX.RIGHT_ELBOW] = { x: 0.34, y: 0.68, visibility: 0.9 };
  pts[POSE_IDX.LEFT_WRIST] = { x: 0.66, y: 0.82, visibility: 0.9 };
  pts[POSE_IDX.RIGHT_WRIST] = { x: 0.34, y: 0.82, visibility: 0.9 };
  pts[POSE_IDX.LEFT_HIP] = { x: 0.58, y: 0.88, visibility: 0.9 };
  pts[POSE_IDX.RIGHT_HIP] = { x: 0.42, y: 0.88, visibility: 0.9 };

  for (const [k, v] of Object.entries(overrides)) {
    if (v) pts[Number(k)] = v;
  }
  return pts;
}

describe("poseVerify — cek gerakan tubuh atas (rec-4 camera_pose)", () => {
  it("upper_body_visible memeriksa hidung dan kedua bahu dengan visibility >= 0.5", () => {
    expect(isUpperBodyVisible(makePose())).toBe(true);
    expect(isUpperBodyVisible(undefined)).toBe(false);
    expect(
      isUpperBodyVisible(
        makePose({ [POSE_IDX.NOSE]: { x: 0.5, y: 0.3, visibility: 0.3 } }),
      ),
    ).toBe(false);
    expect(
      isUpperBodyVisible(
        makePose({
          [POSE_IDX.LEFT_SHOULDER]: { x: 0.62, y: 0.5, visibility: 0.49 },
        }),
      ),
    ).toBe(false);
  });

  it("arms_up lolos hanya jika kedua pergelangan di atas hidung dengan margin dan terlihat", () => {
    // Lolos: kedua pergelangan di y=0.22 (hidung y=0.30, margin 0.03 -> <= 0.27)
    const up = makePose({
      [POSE_IDX.LEFT_WRIST]: { x: 0.62, y: 0.22, visibility: 0.9 },
      [POSE_IDX.RIGHT_WRIST]: { x: 0.38, y: 0.22, visibility: 0.9 },
    });
    expect(checkArmsUp(up)).toBe(true);

    // Gagal: tangan masih di bawah
    expect(checkArmsUp(makePose())).toBe(false);

    // Gagal: hanya satu tangan yang naik
    const oneArm = makePose({
      [POSE_IDX.LEFT_WRIST]: { x: 0.62, y: 0.2, visibility: 0.9 },
      [POSE_IDX.RIGHT_WRIST]: { x: 0.38, y: 0.55, visibility: 0.9 },
    });
    expect(checkArmsUp(oneArm)).toBe(false);

    // Gagal: pergelangan setinggi hidung tanpa margin cukup (0.29 > 0.27)
    const tooClose = makePose({
      [POSE_IDX.LEFT_WRIST]: { x: 0.62, y: 0.29, visibility: 0.9 },
      [POSE_IDX.RIGHT_WRIST]: { x: 0.38, y: 0.29, visibility: 0.9 },
    });
    expect(checkArmsUp(tooClose)).toBe(false);

    // Gagal: pergelangan tidak terlihat (visibility < 0.5)
    const hidden = makePose({
      [POSE_IDX.LEFT_WRIST]: { x: 0.62, y: 0.2, visibility: 0.2 },
      [POSE_IDX.RIGHT_WRIST]: { x: 0.38, y: 0.2, visibility: 0.9 },
    });
    expect(checkArmsUp(hidden)).toBe(false);
  });

  it("side_bend mendeteksi kemiringan bahu >= 15 derajat ke kanan dan ke kiri secara terpisah", () => {
    // Tegak 0° -> gagal keduanya
    expect(checkSideBend(makePose(), "right", 15)).toBe(false);
    expect(checkSideBend(makePose(), "left", 15)).toBe(false);

    // Condong ke kanan: bahu kanan (12) lebih rendah (y=0.55), bahu kiri (11) lebih tinggi (y=0.45)
    // dy = 0.10, dx = 0.24 -> atan2(0.10, 0.24) ≈ 22.6° >= 15°
    const rightBend = makePose({
      [POSE_IDX.LEFT_SHOULDER]: { x: 0.62, y: 0.45, visibility: 0.95 },
      [POSE_IDX.RIGHT_SHOULDER]: { x: 0.38, y: 0.55, visibility: 0.95 },
    });
    expect(checkSideBend(rightBend, "right", 15)).toBe(true);
    expect(checkSideBend(rightBend, "left", 15)).toBe(false);

    // Condong ke kiri: bahu kiri (11) lebih rendah (y=0.55), bahu kanan (12) lebih tinggi (y=0.45)
    const leftBend = makePose({
      [POSE_IDX.LEFT_SHOULDER]: { x: 0.62, y: 0.55, visibility: 0.95 },
      [POSE_IDX.RIGHT_SHOULDER]: { x: 0.38, y: 0.45, visibility: 0.95 },
    });
    expect(checkSideBend(leftBend, "left", 15)).toBe(true);
    expect(checkSideBend(leftBend, "right", 15)).toBe(false);

    // Tidak terlihat -> gagal
    const hidden = makePose({
      [POSE_IDX.RIGHT_SHOULDER]: { x: 0.38, y: 0.55, visibility: 0.3 },
    });
    expect(checkSideBend(hidden, "right", 15)).toBe(false);
  });

  it("shoulder_shrug_reps menghitung 5 repetisi dengan histeresis dan tahan terhadap jitter", () => {
    let state = createShrugRepState();
    let t = 0;

    // 1 detik kalibrasi baseline pada y=0.50 (lebar bahu 0.24)
    for (let i = 0; i <= 12; i++) {
      state = updateShrugRepState(state, makePose(), t);
      t += 100;
    }
    expect(state.phase).toBe("down");
    expect(state.baselineY).toBeCloseTo(0.5, 2);
    expect(state.reps).toBe(0);

    // Jitter kecil di sekitar baseline (+-0.012 = 5% lebar bahu) TIDAK boleh menambah rep
    for (let i = 0; i < 20; i++) {
      const jitter = i % 2 === 0 ? -0.012 : 0.012;
      const pose = makePose({
        [POSE_IDX.LEFT_SHOULDER]: { x: 0.62, y: 0.5 + jitter, visibility: 0.95 },
        [POSE_IDX.RIGHT_SHOULDER]: { x: 0.38, y: 0.5 + jitter, visibility: 0.95 },
      });
      state = updateShrugRepState(state, pose, t);
      t += 60;
    }
    expect(state.reps).toBe(0);

    // Lonjakan 1 frame tunggal (outlier jitter) TIDAK boleh memicu fase naik
    const spikePose = makePose({
      [POSE_IDX.LEFT_SHOULDER]: { x: 0.62, y: 0.44, visibility: 0.95 },
      [POSE_IDX.RIGHT_SHOULDER]: { x: 0.38, y: 0.44, visibility: 0.95 },
    });
    state = updateShrugRepState(state, spikePose, t);
    t += 60;
    state = updateShrugRepState(state, makePose(), t);
    t += 60;
    expect(state.reps).toBe(0);

    // 5 repetisi penuh naik (y=0.44 -> liftRatio 0.25 >= 0.13) lalu turun (y=0.50 -> liftRatio 0 <= 0.065)
    for (let rep = 1; rep <= 5; rep++) {
      for (let f = 0; f < 4; f++) {
        state = updateShrugRepState(state, spikePose, t);
        t += 60;
      }
      expect(state.phase).toBe("up");
      for (let f = 0; f < 4; f++) {
        state = updateShrugRepState(state, makePose(), t);
        t += 60;
      }
      expect(state.phase).toBe("down");
      expect(state.reps).toBe(rep);
    }
    expect(state.lastRepAtMs).not.toBeNull();
  });

  it("isStepConditionMet & Zod schema mendukung arms_up, side_bend, dan shoulder_shrug_reps", () => {
    const armsStep: CmsRecoveryStep = {
      text: "Rentangkan kedua tangan ke atas",
      check: { type: "arms_up" },
      hold_sec: 5,
    };
    const bendStep: CmsRecoveryStep = {
      text: "Condongkan badan ke kanan",
      check: { type: "side_bend", dir: "right", min_deg: 15 },
      hold_sec: 3,
    };
    const shrugStep: CmsRecoveryStep = {
      text: "Angkat bahu ke telinga, 5 kali",
      check: { type: "shoulder_shrug_reps", count: 5 },
      hold_sec: 14,
    };

    expect(isStepConditionMet(armsStep, { poseLandmarks: makePose() }, false)).toBe(false);
    expect(isStepConditionMet(armsStep, { poseLandmarks: makePose() }, true)).toBe(true);
    expect(
      isStepConditionMet(
        armsStep,
        {
          poseLandmarks: makePose({
            [POSE_IDX.LEFT_WRIST]: { x: 0.62, y: 0.2, visibility: 0.9 },
            [POSE_IDX.RIGHT_WRIST]: { x: 0.38, y: 0.2, visibility: 0.9 },
          }),
        },
        false,
      ),
    ).toBe(true);

    expect(
      isStepConditionMet(
        bendStep,
        {
          poseLandmarks: makePose({
            [POSE_IDX.LEFT_SHOULDER]: { x: 0.62, y: 0.45, visibility: 0.95 },
            [POSE_IDX.RIGHT_SHOULDER]: { x: 0.38, y: 0.55, visibility: 0.95 },
          }),
        },
        false,
      ),
    ).toBe(true);

    expect(isStepConditionMet(shrugStep, { shrugReps: 4 }, false)).toBe(false);
    expect(isStepConditionMet(shrugStep, { shrugReps: 5 }, false)).toBe(true);

    // Validasi skema Zod CMS untuk camera_pose
    const parsed = cmsRecoveryProtocolCreateSchema.safeParse({
      title: "Regangkan badan",
      category: "neck",
      sensor_type: "camera_pose",
      duration_sec: 30,
      energy_boost: 10,
      steps: [armsStep, bendStep, shrugStep],
    });
    expect(parsed.success).toBe(true);
  });

  it("getPoseCoachingCue memberikan pesan langsung sesuai kondisi postur", () => {
    const armsStep: CmsRecoveryStep = {
      text: "Rentangkan kedua tangan ke atas",
      check: { type: "arms_up" },
      hold_sec: 5,
    };
    const bendStep: CmsRecoveryStep = {
      text: "Condongkan badan ke kanan",
      check: { type: "side_bend", dir: "right", min_deg: 15 },
      hold_sec: 3,
    };

    expect(getPoseCoachingCue(armsStep, undefined, false)).toBe(
      "Badanmu belum terlihat, mundur sedikit",
    );
    expect(getPoseCoachingCue(armsStep, makePose(), true)).toBe("Pas, tahan");
    expect(
      getPoseCoachingCue(
        armsStep,
        makePose({
          [POSE_IDX.LEFT_WRIST]: { x: 0.62, y: 0.36, visibility: 0.9 },
          [POSE_IDX.RIGHT_WRIST]: { x: 0.38, y: 0.36, visibility: 0.9 },
        }),
        false,
      ),
    ).toBe("Angkat lebih tinggi");
    expect(
      getPoseCoachingCue(
        bendStep,
        makePose({
          [POSE_IDX.LEFT_SHOULDER]: { x: 0.62, y: 0.48, visibility: 0.95 },
          [POSE_IDX.RIGHT_SHOULDER]: { x: 0.38, y: 0.52, visibility: 0.95 },
        }),
        false,
      ),
    ).toBe("Sedikit lagi");
  });
});
