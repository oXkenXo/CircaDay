/**
 * Mesin Baterai Energi 24 Jam — PRD v2.1 bagian 4.
 *
 * Port identik dari tools/engine_reference.py. Jangan ubah rumus di sini tanpa
 * mengubah file Python lalu generate ulang fixture:
 *   python3 tools/engine_reference.py --fixture > src/lib/engine/engine.fixture.json
 *
 * Semua fungsi murni (tanpa efek samping) sehingga aman dipanggil tiap slider bergeser.
 */

export type Load = "light" | "medium" | "heavy";
export type ScreenIntensity = "rendah" | "sedang" | "tinggi";
export type Chronotype = "morning" | "normal" | "night";
export type CaffeineSensitivity = "rendah" | "normal" | "tinggi";
export type MentalState = "baik" | "biasa" | "tertekan";
export type NoiseCategory = "Tenang" | "Sedang" | "Bising";
export type Zone = "Puncak" | "Stabil" | "Rendah" | "Kritis";

/** Semua waktu berupa jam dinding 0–23.99 (boleh pecahan, mis. 23.5 = 23.30). */
export interface EngineInput {
  wakeHour: number;
  bedTime: number;
  sleepHours: number;
  targetSleepHours: number;
  chronotype: Chronotype;
  caffeineSensitivity: CaffeineSensitivity;
  mentalState: MentalState;
  screenHours: number;
  screenIntensity: ScreenIntensity;
  screenOffTime: number;
  caffeine: { time: number; mg: number }[];
  /** hour = jam dinding bulat, atau null jika belum dijadwalkan (ditempatkan otomatis). */
  tasks: { hour: number | null; load: Load }[];
  recovery: { time: number; boost: number }[];
  noise: { time: number; category: NoiseCategory } | null;
  fatigue: { time: number; score: number } | null;
}

export interface EngineConstants {
  k_tidur: number; E0_min: number;
  B_dasar: number; P_sirk: number; P_larut: number;
  dip_start: number; dip_len: number; late_start: number; late_len: number;
  w_layar: number; I_layar: Record<ScreenIntensity, number>;
  w_tugas: Record<Load, number>;
  P_bising: Record<NoiseCategory, number>; dur_bising: number;
  w_lelah: number; dur_lelah: number;
  H: number; s_k: Record<CaffeineSensitivity, number>;
  w_kafein: number; cap_kafein: number; rasio_kafein: number;
  R_nap: number; R_nap_max: number; R_harian_max: number;
  R_tidur: number; q_min_kafein: number; q_max_turun: number;
  w_kt: number; P_layar_30: number; P_layar_0: number;
  m_mental: Record<MentalState, number>;
  shift: Record<Chronotype, number>;
  zona_puncak: number; zona_stabil: number; zona_rendah: number;
  kafein_aman_tidur: number; kafein_acuan_cutoff: number;
  caffeine_min_lead_h: number;
}

/** Nilai bawaan (PRD Tabel 7). Admin dapat menimpa lewat app_config (FR-38). */
export const DEFAULT_CONSTANTS: EngineConstants = {
  k_tidur: 10, E0_min: 25,
  B_dasar: 2.5, P_sirk: 1.5, P_larut: 1.5,
  dip_start: 13, dip_len: 3, late_start: 22, late_len: 6,
  w_layar: 1.0, I_layar: { rendah: 0.5, sedang: 1.0, tinggi: 1.5 },
  w_tugas: { light: 1.5, medium: 3.0, heavy: 5.0 },
  P_bising: { Tenang: 0, Sedang: 0.5, Bising: 1.5 }, dur_bising: 3,
  w_lelah: 0.02, dur_lelah: 4,
  H: 5, s_k: { rendah: 0.8, normal: 1.0, tinggi: 1.4 },
  w_kafein: 0.02, cap_kafein: 4, rasio_kafein: 0.6,
  R_nap: 0.4, R_nap_max: 12, R_harian_max: 20,
  R_tidur: 12.5, q_min_kafein: 300, q_max_turun: 0.6,
  w_kt: 0.3, P_layar_30: 10, P_layar_0: 20,
  m_mental: { baik: 1.0, biasa: 1.05, tertekan: 1.2 },
  shift: { morning: -1, normal: 0, night: 2 },
  zona_puncak: 70, zona_stabil: 40, zona_rendah: 25,
  kafein_aman_tidur: 50, kafein_acuan_cutoff: 100,
  caffeine_min_lead_h: 8,
};

export interface HourFactors { dasar: number; layar: number; tugas: number; bising: number; lelah: number }

export interface HourRow {
  h: number;
  clock: number;
  energy: number;
  drain: number;
  boost: number;
  caffeineMg: number;
  phase: "awake" | "sleep";
  zone: Zone;
  /** Kontribusi tiap faktor untuk tooltip FR-24 (kosong pada fase tidur). */
  factors: HourFactors | null;
}

export interface EngineResult {
  /** 25 titik: energi di awal tiap jam h = 0..23 plus titik akhir. */
  E: number[];
  rows: HourRow[];
  E0: number;
  awakeHours: number;
  energyAtBed: number;
  caffeineAtBed: number;
  sleepReadiness: number;
  screenPenalty: number;
  /** Jam dinding terakhir minum kopi acuan (100 mg) agar sisa saat tidur <= 50 mg. */
  caffeineCutoff: number;
  avgEnergy: number;
  halfLifeEff: number;
}

// ---------------------------------------------------------------- helpers

export const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));

/** Modulo selalu positif, sama dengan operator % Python. */
const mod = (a: number, n: number) => ((a % n) + n) % n;

/** Jam dinding -> jam relatif sejak bangun, rentang [0, 24). */
export const rel = (clock: number, wake: number) => mod(clock - wake, 24);

const inWindow = (c: number, start: number, length: number) => mod(c - start, 24) < length;

export function caffeineAt(h: number, entries: [number, number][], halfLife: number): number {
  let c = 0;
  for (const [hi, mg] of entries) {
    const d = h - hi;
    if (d < 0) continue;
    const a = d < 1 ? 0.5 : 1.0;
    c += mg * a * Math.pow(0.5, d / halfLife);
  }
  return c;
}

/**
 * Rumus (8) PRD + jeda aman minimum `caffeine_min_lead_h` (8 jam, Drake dkk. 2013):
 * cutoff = min(hasil waktu paruh, bedTime - 8 jam) untuk dosis > kafein_aman_tidur.
 */
export function caffeineCutoff(bedTime: number, halfLifeEff: number, mg: number,
                               K: EngineConstants = DEFAULT_CONSTANTS): number {
  if (mg <= K.kafein_aman_tidur) return mod(bedTime, 24);
  const halfLifeLead = halfLifeEff * Math.max(0, Math.log2(mg / K.kafein_aman_tidur));
  const lead = Math.max(halfLifeLead, K.caffeine_min_lead_h);
  return mod(bedTime - lead, 24);
}

export function zoneOf(e: number, K: EngineConstants = DEFAULT_CONSTANTS): Zone {
  if (e >= K.zona_puncak) return "Puncak";
  if (e >= K.zona_stabil) return "Stabil";
  if (e >= K.zona_rendah) return "Rendah";
  return "Kritis";
}

/**
 * Tugas berjam tetap memakai jamnya (beberapa tugas di jam yang sama dijumlahkan).
 * Tugas tanpa jam atau di luar fase terjaga ditempatkan berurutan mulai h = 1 pada
 * jam yang belum berisi tugas; jika jam habis, mulai lagi dari h = 1.
 */
export function placeTasks(tasks: { h: number | null; load: Load }[], A: number): [number, Load][] {
  const aInt = Math.ceil(A);
  const fixed: [number, Load][] = [];
  const floating: Load[] = [];
  for (const t of tasks) {
    if (t.h !== null && t.h >= 0 && t.h < aInt) fixed.push([t.h, t.load]);
    else floating.push(t.load);
  }
  const used = new Set(fixed.map(([h]) => h));
  let free: number[] = [];
  for (let h = 1; h < aInt; h++) if (!used.has(h)) free.push(h);
  if (free.length === 0) {
    free = [];
    for (let h = 1; h < Math.max(2, aInt); h++) free.push(h);
  }
  const placed = [...fixed];
  floating.forEach((load, i) => placed.push([free[i % free.length], load]));
  return placed;
}

// ---------------------------------------------------------------- simulate

export function simulate(inp: EngineInput, K: EngineConstants = DEFAULT_CONSTANTS): EngineResult {
  const W = inp.wakeHour;
  const A = rel(inp.bedTime, W) || 24;
  const aInt = Math.ceil(A);
  const H_ef = K.H * K.s_k[inp.caffeineSensitivity];
  const s = K.shift[inp.chronotype];
  const m = K.m_mental[inp.mentalState];
  const E0 = clamp(100 - K.k_tidur * Math.max(0, inp.targetSleepHours - inp.sleepHours), K.E0_min, 100);

  const caf: [number, number][] = inp.caffeine.map((c) => [rel(c.time, W), c.mg]);

  // Layar: jika dilepas setelah target tidur, layar dipotong di A dan penalti maksimal.
  const scr = rel(inp.screenOffTime, W) || 24;
  const A_layar = Math.min(scr, A);
  const offMin = Math.max(0, A - scr) * 60;
  const bLayar = A_layar > 0
    ? (K.w_layar * K.I_layar[inp.screenIntensity] * inp.screenHours) / A_layar
    : 0;

  const taskW = new Array<number>(24).fill(0);
  const placed = placeTasks(
    inp.tasks.map((t) => ({ h: t.hour === null ? null : Math.floor(rel(t.hour, W)), load: t.load })), A);
  for (const [h, load] of placed) taskW[h] += K.w_tugas[load];

  const recH = new Array<number>(24).fill(0);
  for (const r of inp.recovery) recH[Math.floor(rel(r.time, W))] += r.boost;

  const E: number[] = [E0];
  const rows: HourRow[] = [];
  let usedRec = 0;

  for (let h = 0; h < 24; h++) {
    const c = mod(W + h, 24);
    const C = caffeineAt(h, caf, H_ef);
    let next: number;
    if (h < aInt) {
      const frac = Math.min(1, A - h);
      let base = K.B_dasar;
      if (inWindow(c, K.dip_start + s, K.dip_len)) base += K.P_sirk;
      if (inWindow(c, K.late_start + s, K.late_len)) base += K.P_larut;

      let bising = 0;
      if (inp.noise) {
        const hn = Math.floor(rel(inp.noise.time, W));
        if (hn <= h && h < hn + K.dur_bising) bising = K.P_bising[inp.noise.category];
      }
      let lelah = 0;
      if (inp.fatigue) {
        const hf = Math.floor(rel(inp.fatigue.time, W));
        if (hf <= h && h < hf + K.dur_lelah) lelah = K.w_lelah * inp.fatigue.score;
      }
      const f: HourFactors = {
        dasar: m * base * frac,
        layar: bLayar * clamp(A_layar - h, 0, 1),
        tugas: taskW[h] * frac,
        bising: bising * frac,
        lelah: lelah * frac,
      };
      const d = f.dasar + f.layar + f.tugas + f.bising + f.lelah;
      const bk = Math.min(K.cap_kafein, K.w_kafein * C, K.rasio_kafein * d);
      const r = Math.min(recH[h], K.R_harian_max - usedRec);
      usedRec += r;
      next = clamp(E[E.length - 1] - d + bk + r, 0, 100);
      rows.push({ h, clock: c, energy: E[E.length - 1], drain: d, boost: bk + r, caffeineMg: C,
                  phase: "awake", zone: zoneOf(E[E.length - 1], K), factors: f });
    } else {
      const q = 1 - Math.min(K.q_max_turun, C / K.q_min_kafein);
      next = clamp(E[E.length - 1] + K.R_tidur * q, 0, 100);
      rows.push({ h, clock: c, energy: E[E.length - 1], drain: 0, boost: K.R_tidur * q, caffeineMg: C,
                  phase: "sleep", zone: zoneOf(E[E.length - 1], K), factors: null });
    }
    E.push(next);
  }

  const C_bed = caffeineAt(A, caf, H_ef);
  const P_l = offMin >= 60 ? 0 : offMin >= 30 ? K.P_layar_30 : K.P_layar_0;
  const S_t = clamp(100 - K.w_kt * C_bed - P_l, 0, 100);
  const awakeE = E.slice(0, aInt + 1);

  return {
    E, rows, E0,
    awakeHours: A,
    energyAtBed: E[aInt],
    caffeineAtBed: C_bed,
    sleepReadiness: S_t,
    screenPenalty: P_l,
    caffeineCutoff: caffeineCutoff(inp.bedTime, H_ef, K.kafein_acuan_cutoff, K),
    avgEnergy: awakeE.reduce((a, b) => a + b, 0) / awakeE.length,
    halfLifeEff: H_ef,
  };
}

// ---------------------------------------------------------------- What-If (FR-22)

export interface WhatIf {
  /** undefined = tidak diubah, null = hapus kopi terakhir, angka = pindahkan ke jam ini. */
  lastCaffeineTime?: number | null;
  napMinutes?: number;
  screenOffTime?: number;
}

/**
 * Menghasilkan salinan input untuk kurva pembanding (PRD 4.10). Data asli tidak diubah.
 * Nap ditempatkan di jam pertama berzona Rendah/Kritis sebelum 16.00 pada kurva asli,
 * atau pukul 13.00 jika tidak ada.
 */
export function applyWhatIf(inp: EngineInput, w: WhatIf, K: EngineConstants = DEFAULT_CONSTANTS): EngineInput {
  const out: EngineInput = {
    ...inp,
    caffeine: inp.caffeine.map((c) => ({ ...c })),
    tasks: inp.tasks.map((t) => ({ ...t })),
    recovery: inp.recovery.map((r) => ({ ...r })),
  };
  const W = inp.wakeHour;

  if (w.lastCaffeineTime !== undefined && out.caffeine.length > 0) {
    let last = 0;
    out.caffeine.forEach((c, i) => { if (rel(c.time, W) >= rel(out.caffeine[last].time, W)) last = i; });
    if (w.lastCaffeineTime === null) out.caffeine.splice(last, 1);
    else out.caffeine[last].time = w.lastCaffeineTime;
  }

  if (w.screenOffTime !== undefined) {
    const A = rel(inp.bedTime, W) || 24;
    const oldA = Math.min(rel(inp.screenOffTime, W) || 24, A);
    const newA = Math.min(rel(w.screenOffTime, W) || 24, A);
    out.screenHours = oldA > 0 ? (inp.screenHours * newA) / oldA : inp.screenHours;
    out.screenOffTime = w.screenOffTime;
  }

  if (w.napMinutes && w.napMinutes > 0) {
    const base = simulate(inp, K);
    let napClock = 13;
    for (const row of base.rows) {
      if (row.phase !== "awake" || W + row.h >= 16) break;
      if (row.zone === "Rendah" || row.zone === "Kritis") { napClock = row.clock; break; }
    }
    out.recovery.push({ time: napClock, boost: Math.min(K.R_nap_max, K.R_nap * w.napMinutes) });
  }
  return out;
}

/** Menggabungkan konstanta dari app_config dengan nilai bawaan. */
export function withConstants(overrides: Partial<EngineConstants> | null | undefined): EngineConstants {
  return { ...DEFAULT_CONSTANTS, ...(overrides ?? {}) };
}
