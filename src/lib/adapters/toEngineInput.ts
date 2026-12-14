import type {
  CaffeineSensitivity,
  Chronotype,
  EngineInput,
  EngineResult,
  HourFactors,
} from "@/lib/engine/engine";
import { formatHour } from "@/lib/format";
import type { DailyLogRecord } from "@/lib/schemas/dailyLog";
import type { TaskRecord } from "@/lib/schemas/task";

export interface UserBioProfile {
  chronotype: Chronotype;
  caffeineSensitivity: CaffeineSensitivity;
  targetSleepHours: number;
}

export const DEFAULT_PROFILE: UserBioProfile = {
  chronotype: "normal",
  caffeineSensitivity: "normal",
  targetSleepHours: 8,
};

/**
 * Fungsi murni mengubah DailyLogRecord + TaskRecord[] + UserBioProfile
 * menjadi EngineInput (camelCase) untuk simulate() di src/lib/engine/engine.ts.
 */
export function toEngineInput(
  log: DailyLogRecord,
  tasks: TaskRecord[],
  profile: UserBioProfile = DEFAULT_PROFILE,
): EngineInput {
  const activeTasks = tasks.filter(
    (t) => t.log_date === log.log_date && !t.is_deferred,
  );

  return {
    wakeHour: log.wake_hour,
    bedTime: log.target_bedtime,
    sleepHours: log.sleep_hours,
    targetSleepHours: profile.targetSleepHours,
    chronotype: profile.chronotype,
    caffeineSensitivity: profile.caffeineSensitivity,
    mentalState: log.mental_state,
    screenHours: log.screen_hours,
    screenIntensity: log.screen_intensity,
    screenOffTime: log.screen_off_time,
    caffeine: log.caffeine_entries.map((c) => ({ time: c.time, mg: c.mg })),
    tasks: activeTasks.map((t) => ({
      hour: t.scheduled_hour ?? null,
      load: t.mental_load,
    })),
    recovery: log.recovery_entries.map((r) => ({ time: r.time, boost: r.boost })),
    noise:
      log.noise_category && log.noise_time !== null && log.noise_time !== undefined
        ? { time: log.noise_time, category: log.noise_category }
        : null,
    fatigue:
      log.fatigue_score !== null &&
      log.fatigue_score !== undefined &&
      log.fatigue_time !== null &&
      log.fatigue_time !== undefined
        ? { time: log.fatigue_time, score: log.fatigue_score }
        : null,
  };
}

/** Menjumlahkan kontribusi tiap faktor pengurasan sepanjang fase terjaga. */
export function sumFactorTotals(result: EngineResult): HourFactors {
  return result.rows.reduce<HourFactors>(
    (acc, row) => {
      if (row.factors) {
        acc.dasar += row.factors.dasar;
        acc.layar += row.factors.layar;
        acc.tugas += row.factors.tugas;
        acc.bising += row.factors.bising;
        acc.lelah += row.factors.lelah;
      }
      return acc;
    },
    { dasar: 0, layar: 0, tugas: 0, bising: 0, lelah: 0 },
  );
}

/**
 * Menyusun kalimat sebab utama (baris kedua headline di pita hero)
 * berdasarkan dua faktor penguras terbesar hari ini.
 */
export function buildPrimaryCauseSentence(
  log: DailyLogRecord,
  result: EngineResult,
  profile: UserBioProfile,
): string {
  const totals = sumFactorTotals(result);
  const sleepDeficit = Math.max(0, profile.targetSleepHours - log.sleep_hours);
  const latestCaf = log.caffeine_entries.reduce<{ time: number; mg: number } | null>(
    (latest, cur) => (!latest || cur.time > latest.time ? cur : latest),
    null,
  );

  const candidates: { phrase: string; score: number }[] = [
    {
      phrase: `tidur kurang ${Number(sleepDeficit.toFixed(1)).toString().replace(".", ",")} jam`,
      score: sleepDeficit * 10,
    },
    {
      phrase:
        result.screenPenalty > 0
          ? `layar sampai jam ${formatHour(log.screen_off_time)}`
          : `layar ${Number(log.screen_hours.toFixed(1)).toString().replace(".", ",")} jam`,
      score: totals.layar + (result.screenPenalty > 0 ? 6 : 0),
    },
    {
      phrase: "beban tugas berat",
      score: totals.tugas,
    },
    {
      phrase: latestCaf
        ? `kopi jam ${formatHour(latestCaf.time)}`
        : "kafein sore",
      score: result.caffeineAtBed > 50 ? (result.caffeineAtBed - 50) * 0.35 : 0,
    },
    {
      phrase: "ruangan bising",
      score: totals.bising * 2,
    },
    {
      phrase: "tingkat lelah yang tinggi",
      score: totals.lelah * 2,
    },
  ];

  const top = candidates
    .filter((c) => c.score >= 3)
    .sort((a, b) => b.score - a.score)
    .slice(0, 2);

  if (top.length === 0) {
    return "Ritme tidur, layar, dan jedamu hari ini cukup seimbang.";
  }

  const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
  if (top.length === 1) {
    return `${capitalize(top[0].phrase)} paling banyak menguras energimu hari ini.`;
  }
  return `${capitalize(top[0].phrase)} dan ${top[1].phrase} paling banyak menguras energimu.`;
}
