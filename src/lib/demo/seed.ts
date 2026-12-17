import { DEFAULT_SCENARIOS } from "@/lib/cms/fallback";
import { simulate } from "@/lib/engine/engine";
import { shiftIsoDate } from "@/lib/format";
import type { DailyLogRecord } from "@/lib/schemas/dailyLog";
import type { TaskRecord } from "@/lib/schemas/task";
import { DEFAULT_PROFILE, toEngineInput } from "@/lib/adapters/toEngineInput";

/** PRNG deterministik mulberry32 (FRONTEND.md 13). */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function deterministicUuid(index: number): string {
  const hex = index.toString(16).padStart(12, "0");
  return `20261214-0000-4000-8000-${hex}`;
}

export interface DemoSeedData {
  logs: Record<string, DailyLogRecord>;
  tasks: TaskRecord[];
}

const DEMO_TASK_TITLES: Record<"heavy" | "medium" | "light", string[]> = {
  heavy: [
    "Susun laporan akhir proyek",
    "Tinjau arsitektur modul inti",
    "Kerjakan analisis data praktikum",
    "Persiapkan materi presentasi tim",
  ],
  medium: [
    "Rapat koordinasi harian",
    "Perbarui dokumentasi progres",
    "Tinjau masukan desain halaman",
    "Rapikan catatan riset mingguan",
  ],
  light: [
    "Balas pesan koordinasi tim",
    "Rapikan daftar prioritas besok",
    "Cek jadwal kegiatan pekan ini",
    "Arsipkan berkas kerja selesai",
  ],
};

/**
 * Membangkitkan 7 hari data contoh secara deterministik (FR-32).
 * Hari terakhir (`baseDate`) selalu memakai skenario “Begadang & Ngopi Sore”
 * agar demo juri langsung memperlihatkan zona Kehabisan.
 */
export function generateDemoSeed(baseDate: string): DemoSeedData {
  const rand = mulberry32(20261214);
  const logs: Record<string, DailyLogRecord> = {};
  const tasks: TaskRecord[] = [];
  let taskCounter = 1;

  // 6 hari sebelumnya: variasi realistis (ideal, padat, agak begadang)
  const dayProfiles: {
    wake: number;
    sleep: number;
    screen: number;
    intensity: "rendah" | "sedang" | "tinggi";
    bed: number;
    off: number;
    mental: "baik" | "biasa" | "tertekan";
    caffeine: { time: number; mg: number; name: string }[];
    recovery: { time: number; boost: number }[];
    noise: { time: number; category: "Tenang" | "Sedang" | "Bising" } | null;
    fatigue: { time: number; score: number } | null;
    journal: string;
    loads: ("heavy" | "medium" | "light")[];
  }[] = [
    {
      wake: 6.5, sleep: 7.5, screen: 6.5, intensity: "sedang", bed: 22.5, off: 21.5,
      mental: "baik",
      caffeine: [{ time: 9, mg: 95, name: "Kopi hitam (1 cangkir)" }],
      recovery: [{ time: 14, boost: 12 }],
      noise: { time: 10, category: "Tenang" },
      fatigue: { time: 11, score: 26 },
      journal: "Pagi cukup segar, pekerjaan utama selesai sebelum makan siang.",
      loads: ["heavy", "medium", "light"],
    },
    {
      wake: 7, sleep: 6, screen: 9, intensity: "tinggi", bed: 23.5, off: 23,
      mental: "biasa",
      caffeine: [
        { time: 8.5, mg: 150, name: "Es kopi susu (gelas sedang)" },
        { time: 15.5, mg: 95, name: "Kopi hitam (1 cangkir)" },
      ],
      recovery: [],
      noise: { time: 13, category: "Sedang" },
      fatigue: { time: 14, score: 54 },
      journal: "Rapat sore agak panjang, terasa mulai mengantuk jam 4.",
      loads: ["heavy", "heavy", "medium", "light"],
    },
    {
      wake: 6, sleep: 8, screen: 6, intensity: "sedang", bed: 22, off: 21,
      mental: "baik",
      caffeine: [{ time: 9, mg: 95, name: "Kopi hitam (1 cangkir)" }],
      recovery: [{ time: 15, boost: 12 }],
      noise: { time: 11, category: "Tenang" },
      fatigue: null,
      journal: "Lepas layar lebih awal membantu tidur jauh lebih nyenyak.",
      loads: ["heavy", "medium", "light"],
    },
    {
      wake: 6.5, sleep: 6.5, screen: 10, intensity: "tinggi", bed: 23, off: 22.75,
      mental: "tertekan",
      caffeine: [
        { time: 7.5, mg: 95, name: "Kopi hitam (1 cangkir)" },
        { time: 14.5, mg: 80, name: "Minuman energi (250 ml)" },
      ],
      recovery: [{ time: 13, boost: 10 }],
      noise: { time: 10, category: "Bising" },
      fatigue: { time: 15, score: 61 },
      journal: "Banyak revisi mendadak, jeda peregangan leher cukup membantu.",
      loads: ["heavy", "heavy", "medium", "medium", "light"],
    },
    {
      wake: 7, sleep: 7, screen: 7.5, intensity: "sedang", bed: 23, off: 22,
      mental: "biasa",
      caffeine: [{ time: 10, mg: 63, name: "Espresso (1 shot)" }],
      recovery: [{ time: 15, boost: 10 }],
      noise: { time: 14, category: "Sedang" },
      fatigue: { time: 16, score: 42 },
      journal: "Hari kerja stabil, sore sempat jalan sebentar.",
      loads: ["heavy", "medium", "light"],
    },
    {
      wake: 7.5, sleep: 5.5, screen: 9.5, intensity: "tinggi", bed: 23.5, off: 23.25,
      mental: "tertekan",
      caffeine: [
        { time: 8, mg: 150, name: "Es kopi susu (gelas sedang)" },
        { time: 16, mg: 95, name: "Kopi hitam (1 cangkir)" },
      ],
      recovery: [],
      noise: { time: 13, category: "Bising" },
      fatigue: { time: 15, score: 66 },
      journal: "Begadang menyelesaikan tugas kelompok, kepala mulai terasa berat.",
      loads: ["heavy", "heavy", "medium", "light"],
    },
  ];

  const fixedTimestamp = `${baseDate}T08:00:00.000Z`;

  for (let offset = -6; offset <= -1; offset++) {
    const date = shiftIsoDate(baseDate, offset);
    const p = dayProfiles[offset + 6];
    // Pakai PRNG agar tetap deterministik bila ada variasi kecil di jam tugas
    const baseStartHour = Math.floor(p.wake) + 1 + Math.floor(rand() * 2);

    const dayTasks: TaskRecord[] = p.loads.map((load, idx) => {
      const titles = DEMO_TASK_TITLES[load];
      const title = titles[(taskCounter + idx) % titles.length];
      const rec: TaskRecord = {
        id: deterministicUuid(taskCounter++),
        log_date: date,
        title,
        mental_load: load,
        scheduled_hour: (baseStartHour + idx * 2) % 24,
        is_completed: idx < p.loads.length - 1,
        is_deferred: false,
        updated_at: fixedTimestamp,
      };
      return rec;
    });

    const draftLog: DailyLogRecord = {
      id: deterministicUuid(1000 + offset + 6),
      log_date: date,
      wake_hour: p.wake,
      sleep_hours: p.sleep,
      screen_hours: p.screen,
      screen_intensity: p.intensity,
      target_bedtime: p.bed,
      screen_off_time: p.off,
      mental_state: p.mental,
      caffeine_entries: p.caffeine,
      recovery_entries: p.recovery.map((r) => ({
        ...r,
        verified: true,
        kind: "session" as const,
      })),
      fatigue_score: p.fatigue?.score ?? null,
      fatigue_time: p.fatigue?.time ?? null,
      noise_category: p.noise?.category ?? null,
      noise_time: p.noise?.time ?? null,
      recovery_count: p.recovery.length,
      avg_energy: null,
      sleep_readiness: null,
      journal_text: p.journal,
      ai_insight: null,
      updated_at: fixedTimestamp,
    };

    const sim = simulate(toEngineInput(draftLog, dayTasks, DEFAULT_PROFILE));
    draftLog.avg_energy = Math.round(sim.avgEnergy);
    draftLog.sleep_readiness = Math.round(sim.sleepReadiness);

    logs[date] = draftLog;
    tasks.push(...dayTasks);
  }

  // Hari terakhir (hari ini) = persis skenario “Begadang & Ngopi Sore”
  const begadang = DEFAULT_SCENARIOS[0].payload;
  const todayTasks: TaskRecord[] = [
    { id: deterministicUuid(taskCounter++), log_date: baseDate, title: "Susun laporan akhir proyek", mental_load: "heavy", scheduled_hour: 9, is_completed: false, is_deferred: false, updated_at: fixedTimestamp },
    { id: deterministicUuid(taskCounter++), log_date: baseDate, title: "Rapat koordinasi tim", mental_load: "medium", scheduled_hour: 10, is_completed: true, is_deferred: false, updated_at: fixedTimestamp },
    { id: deterministicUuid(taskCounter++), log_date: baseDate, title: "Balas pesan dan email", mental_load: "light", scheduled_hour: 11, is_completed: true, is_deferred: false, updated_at: fixedTimestamp },
    { id: deterministicUuid(taskCounter++), log_date: baseDate, title: "Analisis data praktikum", mental_load: "heavy", scheduled_hour: 13, is_completed: false, is_deferred: false, updated_at: fixedTimestamp },
    { id: deterministicUuid(taskCounter++), log_date: baseDate, title: "Perbarui catatan progres", mental_load: "medium", scheduled_hour: 15, is_completed: false, is_deferred: false, updated_at: fixedTimestamp },
    { id: deterministicUuid(taskCounter++), log_date: baseDate, title: "Rapikan prioritas besok", mental_load: "light", scheduled_hour: 19, is_completed: false, is_deferred: false, updated_at: fixedTimestamp },
  ];

  const todayLog: DailyLogRecord = {
    id: deterministicUuid(1006),
    log_date: baseDate,
    wake_hour: begadang.wakeHour,
    sleep_hours: begadang.sleepHours,
    screen_hours: begadang.screenHours,
    screen_intensity: begadang.screenIntensity,
    target_bedtime: begadang.bedTime,
    screen_off_time: begadang.screenOffTime,
    mental_state: begadang.mentalState,
    caffeine_entries: [
      { time: 8, mg: 150, name: "Es kopi susu (gelas sedang)" },
      { time: 16, mg: 150, name: "Es kopi susu (gelas sedang)" },
    ],
    recovery_entries: [],
    fatigue_score: begadang.fatigue?.score ?? 64,
    fatigue_time: begadang.fatigue?.time ?? 8,
    noise_category: begadang.noise?.category ?? "Bising",
    noise_time: begadang.noise?.time ?? 13,
    recovery_count: 0,
    avg_energy: null,
    sleep_readiness: null,
    journal_text: "Begadang semalam dan minum kopi sore agar tetap fokus.",
    ai_insight: null,
    updated_at: fixedTimestamp,
  };

  const todaySim = simulate(toEngineInput(todayLog, todayTasks, DEFAULT_PROFILE));
  todayLog.avg_energy = Math.round(todaySim.avgEnergy);
  todayLog.sleep_readiness = Math.round(todaySim.sleepReadiness);

  logs[baseDate] = todayLog;
  tasks.push(...todayTasks);

  return { logs, tasks };
}
