import { describe, expect, it } from "vitest";
import { DEFAULT_RECOVERY_PROTOCOLS } from "@/lib/cms/fallback";
import { DEFAULT_CONSTANTS } from "@/lib/engine/engine";
import { useDayStore } from "@/lib/stores/dayStore";
import {
  computeRecoveryBonus,
  formatRecoveryCompletion,
  formatRecoveryPreview,
} from "./recoveryBonus";

const PROTO_LEHER = { id: "rec-1", energy_boost: 5, sensor_type: "camera" as const };
const PROTO_MATA = { id: "rec-2", energy_boost: 4, sensor_type: "camera" as const };
const PROTO_POSE = { id: "rec-4", energy_boost: 6, sensor_type: "camera_pose" as const };

describe("computeRecoveryBonus()", () => {
  it("memberikan bonus penuh di jam bangun saat belum ada sesi sebelumnya", () => {
    const res = computeRecoveryBonus({
      entries: [],
      protocol: PROTO_LEHER,
      nowClock: 10,
      wakeHour: 7,
      bedTime: 23,
      manual: false,
      K: DEFAULT_CONSTANTS,
    });
    expect(res.boost).toBe(5);
    expect(res.reasonCode).toBe("penuh");
    expect(formatRecoveryPreview(res)).toBe("+5% sekarang");
  });

  it("mengembalikan 0 dan reason di_luar_jam_bangun sebelum wakeHour atau setelah bedTime (termasuk wrap tengah malam)", () => {
    const beforeWake = computeRecoveryBonus({
      entries: [],
      protocol: PROTO_LEHER,
      nowClock: 6.5,
      wakeHour: 7,
      bedTime: 23,
      manual: false,
    });
    expect(beforeWake.boost).toBe(0);
    expect(beforeWake.reason).toBe("di_luar_jam_bangun");

    const afterBed = computeRecoveryBonus({
      entries: [],
      protocol: PROTO_LEHER,
      nowClock: 23.5,
      wakeHour: 7,
      bedTime: 23,
      manual: false,
    });
    expect(afterBed.boost).toBe(0);
    expect(afterBed.reason).toBe("di_luar_jam_bangun");

    // Tidur lewat tengah malam (bangun 07.00, tidur 01.00): 00.30 masih terjaga, 01.30 sudah tidur
    const awakeLate = computeRecoveryBonus({
      entries: [],
      protocol: PROTO_POSE,
      nowClock: 0.5,
      wakeHour: 7,
      bedTime: 1,
      manual: false,
    });
    expect(awakeLate.boost).toBe(6);

    const asleepAfterMidnight = computeRecoveryBonus({
      entries: [],
      protocol: PROTO_POSE,
      nowClock: 1.5,
      wakeHour: 7,
      bedTime: 1,
      manual: false,
    });
    expect(asleepAfterMidnight.boost).toBe(0);
    expect(asleepAfterMidnight.reason).toBe("di_luar_jam_bangun");
  });

  it("jarak < 20 menit mengembalikan 0 dengan reason terlalu_dekat dan jam jeda berikutnya", () => {
    const res = computeRecoveryBonus({
      entries: [{ time: 14, boost: 5, protocol_id: "rec-1", verified: true }],
      protocol: PROTO_MATA,
      nowClock: 14.25, // 15 menit lalu
      wakeHour: 7,
      bedTime: 23,
      manual: false,
    });
    expect(res.boost).toBe(0);
    expect(res.reason).toBe("terlalu_dekat");
    expect(res.minutesSinceLast).toBe(15);
    expect(res.nextBonusClock).toBeCloseTo(14 + 20 / 60, 5);

    const completion = formatRecoveryCompletion(res, "Senam mata", 20);
    expect(completion.toast).toContain("14.20");
    expect(completion.toast).not.toContain("+");
  });

  it("jarak 20–60 menit memberi 50%, dan protokol sama berturut-turut dikali 0.5 lagi", () => {
    const diffProto = computeRecoveryBonus({
      entries: [{ time: 14, boost: 5, protocol_id: "rec-1", verified: true }],
      protocol: PROTO_POSE, // 6 * 0.5 = 3
      nowClock: 14.5, // 30 menit lalu
      wakeHour: 7,
      bedTime: 23,
      manual: false,
    });
    expect(diffProto.boost).toBe(3);
    expect(diffProto.reasonCode).toBe("jeda_singkat");

    const sameProto = computeRecoveryBonus({
      entries: [{ time: 14, boost: 6, protocol_id: "rec-4", verified: true }],
      protocol: PROTO_POSE, // 6 * 0.5 * 0.5 = 1.5 -> 2
      nowClock: 14.5,
      wakeHour: 7,
      bedTime: 23,
      manual: false,
    });
    expect(sameProto.boost).toBe(2);
    expect(sameProto.reasonCode).toBe("protokol_sama");

    // Setelah >= 60 menit protokol sama kembali 100%
    const afterOneHour = computeRecoveryBonus({
      entries: [{ time: 14, boost: 6, protocol_id: "rec-4", verified: true }],
      protocol: PROTO_POSE,
      nowClock: 15.0,
      wakeHour: 7,
      bedTime: 23,
      manual: false,
    });
    expect(afterOneHour.boost).toBe(6);
    expect(afterOneHour.reasonCode).toBe("penuh");
  });

  it("mode manual memberi setengah (dibulatkan) dan reason menyebut tanpa verifikasi", () => {
    const res = computeRecoveryBonus({
      entries: [],
      protocol: PROTO_POSE, // 6 * 0.5 = 3
      nowClock: 11,
      wakeHour: 7,
      bedTime: 23,
      manual: true,
    });
    expect(res.boost).toBe(3);
    expect(res.reason).toContain("tanpa verifikasi");

    const resOdd = computeRecoveryBonus({
      entries: [],
      protocol: PROTO_LEHER, // 5 * 0.5 = 2.5 -> 3
      nowClock: 11,
      wakeHour: 7,
      bedTime: 23,
      manual: true,
    });
    expect(resOdd.boost).toBe(3);
    expect(resOdd.reason).toContain("tanpa verifikasi");
  });

  it("menjepit bonus ke sisa kuota R_harian_max (20) dan 0 saat penuh", () => {
    const almostFull = computeRecoveryBonus({
      entries: [
        { time: 9, boost: 6, protocol_id: "rec-4" },
        { time: 11, boost: 6, protocol_id: "rec-4" },
        { time: 13, boost: 6, protocol_id: "rec-4" },
      ], // terpakai 18 dari 20
      protocol: PROTO_POSE,
      nowClock: 15,
      wakeHour: 7,
      bedTime: 23,
      manual: false,
      K: { R_harian_max: 20 },
    });
    expect(almostFull.boost).toBe(2);
    expect(almostFull.remainingCap).toBe(2);

    const full = computeRecoveryBonus({
      entries: [
        { time: 9, boost: 5, protocol_id: "rec-1" },
        { time: 11, boost: 5, protocol_id: "rec-3" },
        { time: 13, boost: 4, protocol_id: "rec-2" },
        { time: 15, boost: 6, protocol_id: "rec-4" },
      ], // terpakai 20 dari 20
      protocol: PROTO_LEHER,
      nowClock: 17,
      wakeHour: 7,
      bedTime: 23,
      manual: false,
      K: { R_harian_max: 20 },
    });
    expect(full.boost).toBe(0);
    expect(full.reason).toBe("kuota_habis");
    expect(formatRecoveryCompletion(full, "Peregangan leher", 20).toast).toContain("20%");
    expect(formatRecoveryCompletion(full, "Peregangan leher", 20).toast).not.toContain("+");
  });

  it("nap & walk berbagi kuota R_harian_max tapi tidak memicu aturan jarak 20 menit sesi pemulihan", () => {
    const res = computeRecoveryBonus({
      entries: [
        { time: 13.0, boost: 8, kind: "nap", minutes: 20, verified: true },
        { time: 13.05, boost: 4, kind: "walk", minutes: 15, verified: true },
      ],
      protocol: PROTO_LEHER, // 5%
      nowClock: 13.1, // hanya 3–6 menit setelah nap/walk, tapi bukan sesi 30 detik
      wakeHour: 7,
      bedTime: 23,
      manual: false,
      K: { R_harian_max: 20 },
    });
    expect(res.boost).toBe(5);
    expect(res.reasonCode).toBe("penuh");
    expect(res.remainingCap).toBe(8); // 20 - (8 + 4) = 8
  });

  it("sesi relaksasi 0% tidak memperpanjang cooldown 20 menit dari sesi sebelumnya", () => {
    const res = computeRecoveryBonus({
      entries: [
        { time: 13.0, boost: 5, protocol_id: "rec-1", verified: true, kind: "session" },
        { time: 13.25, boost: 0, protocol_id: "rec-2", verified: true, kind: "session" },
      ],
      protocol: PROTO_POSE, // 6%
      nowClock: 13.5, // 30 menit dari sesi 13.00 (50% = 3%), meski baru 15 mnt dari relaksasi 0%
      wakeHour: 7,
      bedTime: 23,
      manual: false,
      K: { R_harian_max: 20 },
    });
    expect(res.boost).toBe(3);
    expect(res.reasonCode).toBe("jeda_singkat");
  });
});

describe("dayStore.setFatigue() — perata-rataan 30 menit", () => {
  it("merata-ratakan skor bila scan ulang <= 30 menit lalu, dan menimpa bila > 30 menit", () => {
    const store = useDayStore.getState();
    store.resetAllLogs();

    store.setFatigue("2026-12-17", 80, 10.0);
    expect(useDayStore.getState().logs["2026-12-17"].fatigue_score).toBe(80);

    // 15 menit kemudian scan lagi dengan skor 20 -> rata-rata (80+20)/2 = 50
    useDayStore.getState().setFatigue("2026-12-17", 20, 10.25);
    expect(useDayStore.getState().logs["2026-12-17"].fatigue_score).toBe(50);

    // 45 menit kemudian scan lagi dengan skor 30 -> menimpa langsung jadi 30
    useDayStore.getState().setFatigue("2026-12-17", 30, 11.0);
    expect(useDayStore.getState().logs["2026-12-17"].fatigue_score).toBe(30);
  });

  it("P1-3: bonus protokol 30 detik realistis 2-3% (< tidur siang 20 menit 8%)", () => {
    const byId = Object.fromEntries(
      DEFAULT_RECOVERY_PROTOCOLS.map((p) => [p.id, p.energy_boost]),
    );
    expect(byId["rec-1"]).toBe(2);
    expect(byId["rec-2"]).toBe(2);
    expect(byId["rec-3"]).toBe(3);
    expect(byId["rec-4"]).toBe(3);
  });
});
