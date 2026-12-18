import { describe, expect, it } from "vitest";
import fixture from "./engine.fixture.json";
import {
  applyWhatIf, caffeineCutoff, DEFAULT_CONSTANTS, EngineInput, placeTasks, simulate, zoneOf,
} from "./engine";

type Case = { input: EngineInput; expected: Record<string, number | number[]> };
const cases = fixture as unknown as Record<string, Case>;
const DIGITS = 9;

describe("simulate() identik dengan engine_reference.py", () => {
  for (const [name, { input, expected }] of Object.entries(cases)) {
    it(name, () => {
      const r = simulate(input);
      const scalars: [string, number][] = [
        ["E0", r.E0], ["awakeHours", r.awakeHours], ["energyAtBed", r.energyAtBed],
        ["caffeineAtBed", r.caffeineAtBed], ["sleepReadiness", r.sleepReadiness],
        ["screenPenalty", r.screenPenalty], ["caffeineCutoff", r.caffeineCutoff], ["avgEnergy", r.avgEnergy],
      ];
      for (const [k, v] of scalars) expect(v, k).toBeCloseTo(expected[k] as number, DIGITS);
      const arrays: [string, number[]][] = [
        ["E", r.E], ["drain", r.rows.map((x) => x.drain)], ["boost", r.rows.map((x) => x.boost)],
        ["caffeineLevel", r.rows.map((x) => x.caffeineMg)],
      ];
      for (const [k, arr] of arrays) {
        const exp = expected[k] as number[];
        expect(arr.length, k).toBe(exp.length);
        arr.forEach((v, i) => expect(v, `${k}[${i}]`).toBeCloseTo(exp[i], DIGITS));
      }
    });
  }
});

describe("aturan PRD v2.1", () => {
  it("Tabel 8: begadang turun ke Kritis mulai 16.00", () => {
    const r = simulate(cases.begadang.input);
    const at16 = r.rows.find((x) => x.clock === 16)!;
    const at15 = r.rows.find((x) => x.clock === 15)!;
    expect(at15.zone).toBe("Rendah");
    expect(at16.zone).toBe("Kritis");
  });

  it("energi selalu di rentang 0-100 dan skor tidur tidak negatif", () => {
    for (const { input } of Object.values(cases)) {
      const r = simulate(input);
      r.E.forEach((e) => { expect(e).toBeGreaterThanOrEqual(0); expect(e).toBeLessThanOrEqual(100); });
      expect(r.sleepReadiness).toBeGreaterThanOrEqual(0);
      expect(r.sleepReadiness).toBeLessThanOrEqual(100);
    }
  });

  it("lepas layar setelah target tidur memberi penalti maksimal (bug wrap-around)", () => {
    const r = simulate({ ...cases.begadang.input, bedTime: 23, screenOffTime: 23.5 });
    expect(r.screenPenalty).toBe(DEFAULT_CONSTANTS.P_layar_0);
  });

  it("penalti layar bertingkat 0 / 10 / 20", () => {
    const base = { ...cases.ideal.input, bedTime: 22 };
    expect(simulate({ ...base, screenOffTime: 21 }).screenPenalty).toBe(0);
    expect(simulate({ ...base, screenOffTime: 21.5 }).screenPenalty).toBe(10);
    expect(simulate({ ...base, screenOffTime: 21.75 }).screenPenalty).toBe(20);
  });

  it("t_cut minuman <= 50 mg sama dengan jam tidur; > 50 mg paling lambat min(waktu paruh, bedTime - 8 jam)", () => {
    expect(caffeineCutoff(22, 5, 30)).toBe(22);
    expect(caffeineCutoff(22, 5, 50)).toBe(22);
    // Waktu paruh 5 jam < 8 jam -> batas minimal 8 jam sebelum tidur
    expect(caffeineCutoff(22, 5, 100)).toBeCloseTo(14, 12);
    expect(caffeineCutoff(0, 5, 100)).toBeCloseTo(16, 12);
    expect(caffeineCutoff(1, 5, 100)).toBeCloseTo(17, 12);
    // Waktu paruh lebih panjang (sensitivitas tinggi 7 jam, 200 mg -> 14 jam) -> tetap ikut waktu paruh
    expect(caffeineCutoff(23, 7, 200)).toBeCloseTo(9, 12);
  });

  it("target tidur dari profil memengaruhi E0", () => {
    const a = simulate({ ...cases.begadang.input, targetSleepHours: 8 });
    const b = simulate({ ...cases.begadang.input, targetSleepHours: 7 });
    expect(a.E0).toBe(70);
    expect(b.E0).toBe(80);
  });

  it("dua tugas di jam yang sama dijumlahkan; tugas tanpa jam mulai h = 1", () => {
    const placed = placeTasks([
      { h: 2, load: "heavy" }, { h: 2, load: "light" }, { h: null, load: "medium" },
      { h: null, load: "light" }, { h: 30, load: "heavy" },
    ], 16);
    expect(placed).toEqual([[2, "heavy"], [2, "light"], [1, "medium"], [3, "light"], [4, "heavy"]]);
  });

  it("pemulihan di jam yang sama dijumlahkan dan dibatasi R_harian_max (20) per hari", () => {
    const r = simulate(cases.jam_bentrok_dan_tanpa_jam.input);
    const total = r.rows.filter((x) => x.phase === "awake")
      .reduce((s, x) => s + Math.max(0, x.boost - Math.min(4, 0.02 * x.caffeineMg, 0.6 * x.drain)), 0);
    expect(total).toBeCloseTo(DEFAULT_CONSTANTS.R_harian_max, 9);
  });

  it("layar pecahan: total pengurasan layar = w x I x S", () => {
    const inp = cases.begadang.input;
    const r = simulate(inp);
    const total = r.rows.reduce((s, x) => s + (x.factors?.layar ?? 0), 0);
    expect(total).toBeCloseTo(DEFAULT_CONSTANTS.w_layar * 1.5 * inp.screenHours, 9);
  });

  it("applyWhatIf menghasilkan kurva What-If Tabel 8 tanpa mengubah input asli", () => {
    const orig = cases.begadang.input;
    const snapshot = JSON.stringify(orig);
    const w = applyWhatIf(orig, { lastCaffeineTime: 13, napMinutes: 20, screenOffTime: 22 });
    expect(JSON.stringify(orig)).toBe(snapshot);
    const r = simulate(w);
    const exp = cases.whatif_begadang.expected;
    expect(r.energyAtBed).toBeCloseTo(exp.energyAtBed as number, 9);
    expect(r.sleepReadiness).toBeCloseTo(exp.sleepReadiness as number, 9);
  });

  it("applyWhatIf null menghapus kopi terakhir", () => {
    const w = applyWhatIf(cases.begadang.input, { lastCaffeineTime: null });
    expect(w.caffeine).toEqual([{ time: 8, mg: 150 }]);
  });

  it("zoneOf memakai batas 70 / 40 / 25", () => {
    expect(zoneOf(70)).toBe("Puncak");
    expect(zoneOf(69.9)).toBe("Stabil");
    expect(zoneOf(40)).toBe("Stabil");
    expect(zoneOf(25)).toBe("Rendah");
    expect(zoneOf(24.9)).toBe("Kritis");
  });

  it("cukup cepat untuk slider (rata-rata di bawah 1 ms per simulasi)", () => {
    const t0 = performance.now();
    for (let i = 0; i < 1000; i++) simulate(cases.padat.input);
    expect((performance.now() - t0) / 1000).toBeLessThan(1);
  });
});
