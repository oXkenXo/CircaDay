import {
  DEFAULT_CAFFEINE_PRESETS,
  type CmsCaffeinePreset,
} from "@/lib/cms/fallback";
import {
  type CaffeineSensitivity,
  type Chronotype,
  clamp,
  DEFAULT_CONSTANTS,
  type EngineConstants,
  type Load,
  rel,
} from "@/lib/engine/engine";
import { formatHour, formatMg } from "@/lib/format";

export interface CaffeineRecommendedSlot {
  time: number;
  mg: number;
  drinkName: string;
  label: string;
  reason: string;
}

export interface CaffeinePlanResult {
  dailyMaxMg: number;
  consumedMg: number;
  remainingMg: number;
  slots: CaffeineRecommendedSlot[];
  status: "available" | "enough" | "over_sleep_limit";
  summary: string;
}

export interface RecommendCaffeinePlanInput {
  wakeHour: number;
  bedTime: number;
  chronotype: Chronotype;
  caffeineSensitivity: CaffeineSensitivity;
  caffeineCutoff: number;
  caffeineAtBed: number;
  halfLifeEff: number;
  entries: { time: number; mg: number; name?: string }[];
  tasks?: {
    mental_load: Load;
    scheduled_hour: number | null;
    is_deferred?: boolean;
    is_completed?: boolean;
  }[];
  presets?: CmsCaffeinePreset[];
  constants?: EngineConstants;
}

const DAILY_CAP_BY_SENSITIVITY: Record<CaffeineSensitivity, number> = {
  tinggi: 120,
  normal: 200,
  rendah: 250,
};

const CHRONO_SHIFT: Record<Chronotype, number> = {
  morning: -1,
  normal: 0,
  night: 2,
};

const mod = (a: number, n: number) => ((a % n) + n) % n;
const snapQuarterHour = (h: number) => Math.round(h * 4) / 4;

function shortDrinkName(name: string): string {
  return name.replace(/\s*\([^)]*\)\s*/g, " ").trim() || "Minuman";
}

function decayToBed(relHour: number, awakeHours: number, halfLifeEff: number): number {
  const d = awakeHours - relHour;
  if (d < 0) return 0;
  const a = d < 1 ? 0.5 : 1.0;
  return a * Math.pow(0.5, d / Math.max(0.5, halfLifeEff));
}

function pickPresetForCeiling(
  presets: CmsCaffeinePreset[],
  ceilingMg: number,
  minMg = 28,
): { name: string; mg: number } | null {
  const active = presets.filter((p) => p.is_active !== false && p.caffeine_mg > 0);
  const pool = active.length > 0 ? active : DEFAULT_CAFFEINE_PRESETS;
  const candidates = pool
    .filter((p) => p.caffeine_mg >= minMg && p.caffeine_mg <= ceilingMg)
    .sort((a, b) => b.caffeine_mg - a.caffeine_mg);

  if (candidates.length > 0) {
    return { name: candidates[0].name, mg: candidates[0].caffeine_mg };
  }
  return null;
}

/**
 * Menyusun rekomendasi takaran kafein harian & jam minum non-medis
 * berbasis sensitivitas kafein, waktu paruh efektif, tugas berat, dan batas tidur 50 mg.
 */
export function recommendCaffeinePlan(
  input: RecommendCaffeinePlanInput,
): CaffeinePlanResult {
  const K = input.constants ?? DEFAULT_CONSTANTS;
  const dailyMaxMg = DAILY_CAP_BY_SENSITIVITY[input.caffeineSensitivity];
  const consumedMg = Math.round(
    input.entries.reduce((sum, e) => sum + Math.max(0, e.mg), 0),
  );
  const remainingMg = Math.max(0, dailyMaxMg - consumedMg);

  if (input.caffeineAtBed > K.kafein_aman_tidur) {
    return {
      dailyMaxMg,
      consumedMg,
      remainingMg,
      slots: [],
      status: "over_sleep_limit",
      summary: `Sisa kafein saat tidur masih ${formatMg(input.caffeineAtBed)} (melebihi ${formatMg(K.kafein_aman_tidur)}). Sebaiknya cukupkan kopi hari ini atau majukan jam minum terakhir.`,
    };
  }

  if (remainingMg < 28) {
    return {
      dailyMaxMg,
      consumedMg,
      remainingMg,
      slots: [],
      status: "enough",
      summary: `Asupan hari ini sudah mencapai kisaran aman ${formatMg(dailyMaxMg)}. Jaga energi dengan jeda minum air atau pemulihan ringan.`,
    };
  }

  const awakeHours = rel(input.bedTime, input.wakeHour) || 24;
  const rawCutoffRel = rel(input.caffeineCutoff, input.wakeHour);
  const cutoffRel =
    input.caffeineCutoff === input.bedTime || rawCutoffRel === 0
      ? awakeHours
      : Math.min(awakeHours, rawCutoffRel);

  const entryRels = input.entries.map((e) => rel(e.time, input.wakeHour));
  const hasNearbyEntry = (candRel: number) =>
    entryRels.some((er) => Math.abs(er - candRel) <= 1.5);

  const presets =
    input.presets && input.presets.length > 0
      ? input.presets
      : DEFAULT_CAFFEINE_PRESETS;

  const activeHeavyRel = (input.tasks ?? [])
    .filter(
      (t) =>
        t.mental_load === "heavy" &&
        !t.is_deferred &&
        !t.is_completed &&
        t.scheduled_hour !== null,
    )
    .map((t) => rel(t.scheduled_hour as number, input.wakeHour))
    .filter((h) => h >= 1.5 && h <= 6 && h < awakeHours)
    .sort((a, b) => a - b);

  let slot1Rel: number;
  let slot1Reason: string;
  if (activeHeavyRel.length > 0) {
    slot1Rel = snapQuarterHour(clamp(activeHeavyRel[0] - 1, 0.75, 3.0));
    slot1Reason = "1 jam sebelum tugas berat";
  } else {
    slot1Rel = snapQuarterHour(Math.min(1.5, Math.max(0.75, awakeHours * 0.25)));
    slot1Reason = "1,5 jam setelah bangun";
  }

  const candidateSpecs: {
    relHour: number;
    targetMg: number;
    reason: string;
  }[] = [
    {
      relHour: slot1Rel,
      targetMg: input.caffeineSensitivity === "rendah" ? 110 : 100,
      reason: slot1Reason,
    },
  ];

  if (input.caffeineSensitivity !== "tinggi") {
    const dipStartWall = mod(K.dip_start + CHRONO_SHIFT[input.chronotype], 24);
    const slot2Wall = mod(dipStartWall - 0.5, 24);
    const slot2Rel = snapQuarterHour(rel(slot2Wall, input.wakeHour));
    if (
      slot2Rel >= slot1Rel + 3 &&
      slot2Rel <= cutoffRel &&
      slot2Rel <= awakeHours - 1
    ) {
      candidateSpecs.push({
        relHour: slot2Rel,
        targetMg: 65,
        reason: "sebelum penurunan energi siang",
      });
    }
  }

  const slots: CaffeineRecommendedSlot[] = [];
  let runningRemaining = remainingMg;
  let runningBedResidue = input.caffeineAtBed;

  for (const spec of candidateSpecs) {
    if (spec.relHour > cutoffRel || spec.relHour >= awakeHours - 0.5) continue;
    if (hasNearbyEntry(spec.relHour)) continue;

    const decay = decayToBed(spec.relHour, awakeHours, input.halfLifeEff);
    const bedHeadroom = Math.max(0, K.kafein_aman_tidur - runningBedResidue);
    const maxSleepSafeMg = decay > 0 ? Math.floor(bedHeadroom / decay) : runningRemaining;
    const ceiling = Math.min(spec.targetMg, runningRemaining, maxSleepSafeMg);

    const chosen = pickPresetForCeiling(presets, ceiling);
    if (!chosen) continue;

    const wallTime = mod(input.wakeHour + spec.relHour, 24);
    const shortName = shortDrinkName(chosen.name);
    slots.push({
      time: wallTime,
      mg: chosen.mg,
      drinkName: chosen.name,
      label: `${shortName} (${formatMg(chosen.mg)}) · ${formatHour(wallTime)}`,
      reason: spec.reason,
    });

    runningRemaining -= chosen.mg;
    runningBedResidue += chosen.mg * decay;
  }

  if (slots.length === 0) {
    return {
      dailyMaxMg,
      consumedMg,
      remainingMg,
      slots: [],
      status: "enough",
      summary: `Sisa kisaran harian ${formatMg(remainingMg)} tidak perlu ditambah lagi karena sudah melewati atau mendekati batas kopi ${formatHour(input.caffeineCutoff)}.`,
    };
  }

  const totalRecommended = slots.reduce((s, x) => s + x.mg, 0);
  const slotDesc = slots
    .map((s) => `${formatHour(s.time)} (${formatMg(s.mg)}, ${s.reason})`)
    .join(" dan ");

  return {
    dailyMaxMg,
    consumedMg,
    remainingMg,
    slots,
    status: "available",
    summary: `Saran hari ini: sekitar ${formatMg(totalRecommended)} pada pukul ${slotDesc} agar energi stabil sebelum batas kopi ${formatHour(input.caffeineCutoff)}.`,
  };
}
