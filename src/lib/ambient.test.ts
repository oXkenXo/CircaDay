import { describe, expect, it } from "vitest";
import {
  ambientZoneVar,
  circadianConstellationBits,
  dataToColumns,
  decayCurvePaths,
  idleBitSlots,
  scanSweepCycleSec,
  zoneToAmbientZone,
} from "./ambient";

describe("Utilitas Lapisan Bit (src/lib/ambient.ts)", () => {
  it("memetakan zona engine ke token warna CSS tanpa hex", () => {
    expect(zoneToAmbientZone("Puncak")).toBe("segar");
    expect(zoneToAmbientZone("Stabil")).toBe("cukup");
    expect(zoneToAmbientZone("Rendah")).toBe("lelah");
    expect(zoneToAmbientZone("Kritis")).toBe("habis");
    expect(zoneToAmbientZone(null, "cukup")).toBe("cukup");

    expect(ambientZoneVar("segar")).toBe("var(--cell-segar)");
    expect(ambientZoneVar("cukup")).toBe("var(--cell-cukup)");
    expect(ambientZoneVar("lelah")).toBe("var(--cell-lelah)");
    expect(ambientZoneVar("habis")).toBe("var(--cell-habis)");
  });

  it("idleBitSlots deterministik per seed, 5-8 bit, durasi 3-6 detik", () => {
    const a = idleBitSlots("kartu-saran");
    const b = idleBitSlots("kartu-saran");
    const c = idleBitSlots("kartu-lain");

    expect(a).toEqual(b);
    expect(a).not.toEqual(c);
    expect(a.length).toBeGreaterThanOrEqual(5);
    expect(a.length).toBeLessThanOrEqual(8);
    for (const bit of a) {
      expect(bit.xPct).toBeGreaterThanOrEqual(0);
      expect(bit.xPct).toBeLessThanOrEqual(100);
      expect(bit.yPct).toBeGreaterThanOrEqual(0);
      expect(bit.yPct).toBeLessThanOrEqual(100);
      expect(bit.durationSec).toBeGreaterThanOrEqual(3);
      expect(bit.durationSec).toBeLessThanOrEqual(6);
    }
    // Maksimal keras 8 bit meskipun diminta lebih
    expect(idleBitSlots("test", 20).length).toBe(8);
  });

  it("dataToColumns(decay) menurun kiri->kanan sesuai caffeineAt dan memadat saat kopi ditambah", () => {
    const empty = dataToColumns({
      kind: "decay",
      entries: [],
      wakeHour: 7,
      bedTime: 23,
      nowClock: 13,
      halfLifeEff: 5,
      columns: 12,
    });
    expect(empty).toHaveLength(12);
    expect(empty.every((c) => c.intensity === 0)).toBe(true);

    const oneCoffee = dataToColumns({
      kind: "decay",
      entries: [{ time: 9, mg: 100 }],
      wakeHour: 7,
      bedTime: 23,
      nowClock: 11,
      halfLifeEff: 5,
      columns: 12,
    });
    expect(oneCoffee[0].intensity).toBeGreaterThan(oneCoffee[11].intensity);
    // Monoton menurun saat tidak ada kopi baru setelah nowClock
    for (let i = 1; i < oneCoffee.length; i++) {
      expect(oneCoffee[i].intensity).toBeLessThanOrEqual(
        oneCoffee[i - 1].intensity + 0.001,
      );
    }

    const withAfternoonCoffee = dataToColumns({
      kind: "decay",
      entries: [
        { time: 9, mg: 100 },
        { time: 16, mg: 110 },
      ],
      wakeHour: 7,
      bedTime: 23,
      nowClock: 11,
      halfLifeEff: 5,
      columns: 12,
    });
    // Tambah kopi sore membuat kolom sisi kanan jauh lebih padat
    expect(withAfternoonCoffee[11].intensity).toBeGreaterThan(
      oneCoffee[11].intensity,
    );
  });

  it("dataToColumns(ticks) menyalakan kolom sesuai jam dan menyorot tugas berat lebih terang", () => {
    const cols = dataToColumns({
      kind: "ticks",
      wakeHour: 7,
      bedTime: 23,
      columns: 24,
      ticks: [
        { clock: 10, weight: 1, heavy: true },
        { clock: 15, weight: 0.55, heavy: false },
      ],
    });
    expect(cols).toHaveLength(24);
    const lit = cols.filter((c) => c.intensity > 0);
    expect(lit).toHaveLength(2);
    const heavyCol = lit.find((c) => c.heavy);
    const mediumCol = lit.find((c) => !c.heavy);
    expect(heavyCol).toBeDefined();
    expect(mediumCol).toBeDefined();
    expect(heavyCol!.intensity).toBeGreaterThan(mediumCol!.intensity);
  });

  it("dataToColumns(progress) mengisi dari bangun sampai sekarang dengan tepat satu head aktif", () => {
    const cols = dataToColumns({
      kind: "progress",
      wakeHour: 7,
      bedTime: 23,
      nowClock: 15, // tepat tengah (8 dari 16 jam terjaga)
      columns: 24,
    });
    expect(cols).toHaveLength(24);
    const heads = cols.filter((c) => c.head);
    expect(heads).toHaveLength(1);
    const headIdx = heads[0].index;
    expect(headIdx).toBeGreaterThanOrEqual(10);
    expect(headIdx).toBeLessThanOrEqual(13);
    // Semua bit sebelum head terisi lebih terang daripada bit sesudah head
    expect(cols[0].intensity).toBeGreaterThan(cols[23].intensity);
    expect(cols[headIdx].intensity).toBe(1);
  });

  it("circadianConstellationBits menghasilkan 20-30 bit deterministik valid", () => {
    const bits = circadianConstellationBits(11, 26);
    expect(bits).toHaveLength(26);
    expect(bits).toEqual(circadianConstellationBits(11, 26));
    for (const b of bits) {
      expect(Number.isNaN(b.x)).toBe(false);
      expect(Number.isNaN(b.y)).toBe(false);
      expect(b.x).toBeGreaterThanOrEqual(0);
      expect(b.x).toBeLessThanOrEqual(320);
      expect(b.y).toBeGreaterThanOrEqual(0);
      expect(b.y).toBeLessThanOrEqual(140);
    }
    expect(circadianConstellationBits(1, 5).length).toBe(20);
    expect(circadianConstellationBits(1, 99).length).toBe(30);
  });

  it("scanSweepCycleSec deterministik dalam rentang 9 +/- 2 detik", () => {
    const sec = scanSweepCycleSec("hero");
    expect(sec).toBe(scanSweepCycleSec("hero"));
    expect(sec).toBeGreaterThanOrEqual(7);
    expect(sec).toBeLessThanOrEqual(11);
  });

  it("decayCurvePaths menghasilkan kurva SVG mulus ketika ada kafein dan kosong saat nol", () => {
    const emptyCols = dataToColumns({
      kind: "decay",
      entries: [],
      wakeHour: 7,
      bedTime: 23,
      nowClock: 11,
      halfLifeEff: 5,
    });
    expect(decayCurvePaths(emptyCols).hasData).toBe(false);

    const filledCols = dataToColumns({
      kind: "decay",
      entries: [{ time: 9, mg: 100 }],
      wakeHour: 7,
      bedTime: 23,
      nowClock: 11,
      halfLifeEff: 5,
    });
    const curve = decayCurvePaths(filledCols, 240, 40);
    expect(curve.hasData).toBe(true);
    expect(curve.linePath.startsWith("M ")).toBe(true);
    expect(curve.areaPath.endsWith("Z")).toBe(true);
    expect(curve.linePath.includes("NaN")).toBe(false);
  });
});
