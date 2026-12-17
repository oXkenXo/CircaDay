import { describe, expect, it } from "vitest";
import {
  createCameraHoldState,
  createExhaleTrackerState,
  isStepConditionMet,
  updateCameraHoldState,
  updateExhaleTracker,
} from "./recoveryVerify";

const EXHALE_STEP = {
  text: "Hembuskan ke arah mikrofon",
  check: { type: "mic_exhale" as const, min_db_above_baseline: 10 },
  hold_sec: 4,
};

describe("recoveryVerify.ts — hembusan berkelanjutan & reset kamera hilang", () => {
  it("lonjakan pendek (tepukan tangan / satu kata) tidak dihitung sebagai hembusan", () => {
    let state = createExhaleTrackerState();

    // Tepuk tangan 200 ms lalu hening
    state = updateExhaleTracker(state, true, 0);
    state = updateExhaleTracker(state, true, 200);
    expect(state.sustained).toBe(false);
    expect(
      isStepConditionMet(
        EXHALE_STEP,
        { micDbfs: -30, micBaselineDbfs: -55, micExhaleSustained: state.sustained },
        false,
      ),
    ).toBe(false);

    // Beberapa kata pendek diselingi jeda 400 ms (> 300 ms) tetap reset dan tidak lolos
    for (const [t, above] of [
      [500, false],
      [900, true],
      [1400, true], // 500 ms
      [1850, false], // jeda 450 ms -> reset
      [1900, true],
      [2500, true], // 600 ms
    ] as const) {
      state = updateExhaleTracker(state, above, t);
      expect(state.sustained).toBe(false);
    }

    // Bacaan sesaat tanpa durasi berkelanjutan juga ditolak
    expect(
      isStepConditionMet(
        EXHALE_STEP,
        { micDbfs: -30, micBaselineDbfs: -55 },
        false,
      ),
    ).toBe(false);
  });

  it("hembusan berkelanjutan >= 1,5 detik (dengan jeda kecil <= 300 ms) lolos, putus > 300 ms reset", () => {
    let state = createExhaleTrackerState();

    // Hembusan masuk tiap 100 ms dari 1000 -> 1600
    for (let t = 1000; t <= 1600; t += 100) {
      state = updateExhaleTracker(state, true, t);
    }
    // Jeda mikro 250 ms (<= 300 ms) tidak mereset
    state = updateExhaleTracker(state, false, 1750);
    state = updateExhaleTracker(state, false, 1850);
    state = updateExhaleTracker(state, true, 1900);
    expect(state.sustained).toBe(false);

    // Lanjut hembusan tiap 100 ms sampai mencapai 1.500 ms (1000 -> 2500)
    for (let t = 2000; t <= 2500; t += 100) {
      state = updateExhaleTracker(state, true, t);
    }
    expect(state.sustained).toBe(true);
    expect(state.sustainedMs).toBe(1500);
    expect(
      isStepConditionMet(
        EXHALE_STEP,
        {
          micDbfs: -38,
          micBaselineDbfs: -52,
          micExhaleSustained: state.sustained,
          micExhaleDurationMs: state.sustainedMs,
        },
        false,
      ),
    ).toBe(true);

    // Hening > 300 ms (2500 -> 2851) -> reset ke false
    state = updateExhaleTracker(state, false, 2851);
    expect(state.sustained).toBe(false);
    expect(state.sustainedMs).toBe(0);
  });

  it("langkah kamera mereset hold ke 0 jika wajah/badan hilang > 2 detik, tapi hanya jeda jika <= 2 detik", () => {
    let hold = createCameraHoldState();
    hold = updateCameraHoldState(hold, true, true, 0, 1.0);
    hold = updateCameraHoldState(hold, true, true, 1000, 1.0);
    expect(hold.holdSec).toBe(2.0);

    // Hilang 1,5 detik (<= 2 detik): progres tetap 2.0
    hold = updateCameraHoldState(hold, false, false, 1200, 0.2);
    hold = updateCameraHoldState(hold, false, false, 2700, 0.2);
    expect(hold.holdSec).toBe(2.0);
    expect(hold.wasReset).toBe(false);

    // Hilang > 2 detik (sejak 1200 -> 3400 = 2.200 ms): hold di-reset ke 0
    hold = updateCameraHoldState(hold, false, false, 3400, 0.2);
    expect(hold.holdSec).toBe(0);
    expect(hold.wasReset).toBe(true);
  });

  it("senam mata rec-2 membedakan arah lirik kiri vs kanan (tidak lolos ke arah berlawanan)", () => {
    const lookLeftStep = {
      text: "Lirik ke kiri tanpa menggerakkan kepala",
      check: { type: "blendshape" as const, name: "eyeLookOut", min: 0.5 },
      hold_sec: 2,
    };
    const lookRightStep = {
      text: "Lirik ke kanan tanpa menggerakkan kepala",
      check: { type: "blendshape" as const, name: "eyeLookIn", min: 0.5 },
      hold_sec: 2,
    };

    const gazingLeft = {
      faceDetected: true,
      blendshapes: {
        eyeLookOutLeft: 0.76,
        eyeLookInRight: 0.68,
        eyeLookOutRight: 0.04,
        eyeLookInLeft: 0.03,
      },
    };
    const gazingRight = {
      faceDetected: true,
      blendshapes: {
        eyeLookOutRight: 0.78,
        eyeLookInLeft: 0.66,
        eyeLookOutLeft: 0.03,
        eyeLookInRight: 0.04,
      },
    };
    const gazingStraight = {
      faceDetected: true,
      blendshapes: {
        eyeLookOutLeft: 0.05,
        eyeLookInRight: 0.05,
        eyeLookOutRight: 0.05,
        eyeLookInLeft: 0.05,
      },
    };

    // Lirik kiri hanya lolos saat benar-benar melirik kiri
    expect(isStepConditionMet(lookLeftStep, gazingLeft, false)).toBe(true);
    expect(isStepConditionMet(lookLeftStep, gazingRight, false)).toBe(false);
    expect(isStepConditionMet(lookLeftStep, gazingStraight, false)).toBe(false);

    // Lirik kanan hanya lolos saat benar-benar melirik kanan
    expect(isStepConditionMet(lookRightStep, gazingRight, false)).toBe(true);
    expect(isStepConditionMet(lookRightStep, gazingLeft, false)).toBe(false);
    expect(isStepConditionMet(lookRightStep, gazingStraight, false)).toBe(false);
  });
});
