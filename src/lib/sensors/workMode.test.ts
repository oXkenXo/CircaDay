import { describe, expect, it } from "vitest";
import {
  classifyWorkPosture,
  computeWorkSchedule,
  detectWorkTrigger,
  formatRemainingMinutes,
  median,
  nextWorkCheck,
  workTriggerMessage,
  type WorkPostureFrame,
} from "@/lib/sensors/workMode";

function frames(
  n: number,
  pitch: number,
  width: number,
  faceDetected = true,
): WorkPostureFrame[] {
  return Array.from({ length: n }, () => ({
    faceDetected,
    pitchDeg: pitch,
    faceWidthRatio: width,
  }));
}

describe("FR-49: klasifikasi postur Mode kerja", () => {
  it("median array ganjil & genap", () => {
    expect(median([3, 1, 2])).toBe(2);
    expect(median([4, 1, 3, 2])).toBe(2.5);
    expect(median([])).toBe(0);
  });

  it("kepala tegak (pitch 5°) → tidak menunduk", () => {
    const r = classifyWorkPosture(frames(20, 5, 0.3));
    expect(r.valid).toBe(true);
    expect(r.headDown).toBe(false);
    expect(r.tooClose).toBe(false);
  });

  it("menunduk: median pitch > 20° pada ≥60% frame → headDown true", () => {
    const r = classifyWorkPosture(frames(20, 28, 0.3));
    expect(r.medianPitch).toBeCloseTo(28, 1);
    expect(r.headDownRatio).toBe(1);
    expect(r.headDown).toBe(true);
  });

  it("median pitch > 20° tapi hanya 40% frame → bukan menunduk", () => {
    const mixed: WorkPostureFrame[] = [
      ...frames(8, 30, 0.3),
      ...frames(12, 5, 0.3),
    ];
    const r = classifyWorkPosture(mixed);
    expect(r.headDownRatio).toBeCloseTo(0.4, 2);
    expect(r.headDown).toBe(false);
  });

  it("terlalu dekat: lebar wajah > 45% pada ≥60% frame → tooClose true", () => {
    const r = classifyWorkPosture(frames(20, 5, 0.52));
    expect(r.tooCloseRatio).toBe(1);
    expect(r.tooClose).toBe(true);
  });

  it("lebar 45% persis (bukan > 45%) → tidak terlalu dekat", () => {
    const r = classifyWorkPosture(frames(20, 5, 0.45));
    expect(r.tooClose).toBe(false);
  });

  it("wajah jarang terdeteksi (<70%) → valid false", () => {
    const r = classifyWorkPosture(frames(20, 30, 0.6, false));
    expect(r.valid).toBe(false);
    expect(r.headDown).toBe(false);
  });

  it("pemicu jeda: F ≥ 60 lebih dulu, lalu menunduk, lalu terlalu dekat", () => {
    const posture = classifyWorkPosture(frames(20, 28, 0.52));
    expect(
      detectWorkTrigger({ fatigueScore: 65, posture }),
    ).toBe("fatigue");
    expect(
      detectWorkTrigger({ fatigueScore: 30, posture }),
    ).toBe("head_down");
    expect(
      detectWorkTrigger({
        fatigueScore: 30,
        posture: classifyWorkPosture(frames(20, 5, 0.52)),
      }),
    ).toBe("too_close");
    expect(
      detectWorkTrigger({
        fatigueScore: 30,
        posture: classifyWorkPosture(frames(20, 5, 0.3)),
      }),
    ).toBeNull();
  });

  it("pesan pemicu menyebut kepala menunduk untuk head_down", () => {
    expect(workTriggerMessage("head_down")).toContain("menunduk");
    expect(workTriggerMessage("too_close")).toContain("dekat");
    expect(workTriggerMessage("fatigue")).toContain("lelah");
  });
});

describe("FR-49: jadwal sesi Mode kerja", () => {
  const now = 1_000_000_000;

  it("cek pertama setelah interval; sesi berakhir setelah panjang sesi", () => {
    const s = computeWorkSchedule(now, 25, 50);
    expect(s.nextCheckAt).toBe(now + 25 * 60 * 1000);
    expect(s.endsAt).toBe(now + 50 * 60 * 1000);
  });

  it("cek pertama tidak pernah jatuh tepat di akhir sesi", () => {
    // Sesi 25 + jarak 25 → cek di menit 24, sesi berakhir di menit 25
    const s = computeWorkSchedule(now, 25, 25);
    expect(s.nextCheckAt).toBe(now + 24 * 60 * 1000);
    expect(nextWorkCheck(s, now + 24 * 60 * 1000, 25)).toBeNull();
  });

  it("cek berikutnya setelah cek selesai; cek penutup 1 menit sebelum akhir", () => {
    const s = computeWorkSchedule(now, 15, 25);
    // Cek menit 15 → menit 30 lewat akhir sesi (25), jadi cek penutup di menit 24 (9 menit lagi)
    expect(nextWorkCheck(s, now + 15 * 60 * 1000, 15)).toBe(now + 24 * 60 * 1000);
    // Sesi 50 + jarak 25: cek menit 25 → cek penutup menit 49
    const half = computeWorkSchedule(now, 25, 50);
    expect(nextWorkCheck(half, now + 25 * 60 * 1000, 25)).toBe(now + 49 * 60 * 1000);
    // Cek penutup yang kurang dari 5 menit lagi tidak diadakan
    expect(nextWorkCheck(s, now + 21 * 60 * 1000, 15)).toBeNull();
    // Sesi 50 menit dengan interval 15: cek 15 → berikutnya 30 (masih dalam sesi)
    const long = computeWorkSchedule(now, 15, 50);
    expect(nextWorkCheck(long, now + 15 * 60 * 1000, 15)).toBe(
      now + 30 * 60 * 1000,
    );
    expect(nextWorkCheck(long, now + 50 * 60 * 1000, 15)).toBeNull();
  });

  it("format sisa waktu", () => {
    expect(formatRemainingMinutes(38 * 60 * 1000)).toBe("38 menit");
    expect(formatRemainingMinutes(0)).toBe("0 menit");
  });
});
