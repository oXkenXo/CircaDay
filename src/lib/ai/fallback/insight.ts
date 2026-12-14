import type { AiInsightInput, AiInsightOutput } from "@/lib/ai/schemas";

export interface EnergyTipTemplate {
  zone: "Puncak" | "Stabil" | "Rendah" | "Kritis" | "Semua";
  factor: "kurang_tidur" | "layar" | "tugas" | "kafein" | "bising" | "lelah" | "umum";
  template: string;
  action: "recovery" | "caffeine_cutoff" | "screen_off" | "reschedule" | "nap" | null;
  is_active?: boolean;
}

/** Salinan lokal seed cms_energy_tips (supabase/schema.sql) untuk fallback luring. */
export const DEFAULT_ENERGY_TIPS: EnergyTipTemplate[] = [
  {
    zone: "Semua",
    factor: "kurang_tidur",
    template:
      "Tidurmu {sleep} jam, {deficit} jam di bawah target. Taruh tugas berat sebelum {firstDip} selagi energi masih tinggi.",
    action: "reschedule",
  },
  {
    zone: "Semua",
    factor: "layar",
    template:
      "Layar menyumbang {screenShare}% pengurasan hari ini. Coba lepas layar pukul {suggestedOff} agar skor tidur naik ke {newScore}.",
    action: "screen_off",
  },
  {
    zone: "Semua",
    factor: "tugas",
    template:
      "Ada {heavyCount} tugas berat hari ini. Pindahkan satu ke besok agar energi tidak masuk zona Kritis.",
    action: "reschedule",
  },
  {
    zone: "Semua",
    factor: "kafein",
    template:
      "Sisa kafein saat tidur diperkirakan {caffeineBed} mg. Batas minum kopi hari ini pukul {cutoff}.",
    action: "caffeine_cutoff",
  },
  {
    zone: "Semua",
    factor: "bising",
    template:
      "Ruanganmu tergolong {noise}. Pindah ke tempat lebih tenang atau nyalakan brown noise saat fokus.",
    action: "recovery",
  },
  {
    zone: "Semua",
    factor: "lelah",
    template:
      "Indeks Kelelahan {fatigue}. Ambil sesi pemulihan 30 detik sebelum lanjut bekerja.",
    action: "recovery",
  },
  {
    zone: "Kritis",
    factor: "umum",
    template:
      "Energimu di zona Kritis. Power nap 20 menit atau sesi pemulihan dapat menambah hingga {napBoost}%.",
    action: "nap",
  },
  {
    zone: "Puncak",
    factor: "umum",
    template:
      "Kamu sedang di zona Puncak sampai sekitar pukul {peakEnd}. Kerjakan tugas paling berat sekarang.",
    action: "reschedule",
  },
];

type FactorKey = EnergyTipTemplate["factor"];

function formatDecimalClock(clock: number): string {
  const norm = ((clock % 24) + 24) % 24;
  const h = Math.floor(norm);
  const m = Math.round((norm - h) * 60) % 60;
  return `${String(h).padStart(2, "0")}.${String(m).padStart(2, "0")}`;
}

function clampText(text: string, maxLen: number): string {
  const clean = text.replace(/<\/?[a-z][^>]*>/gi, "").trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen - 1).trimEnd()}.`;
}

function pickDominantFactor(input: AiInsightInput): FactorKey {
  const m = input.metrics;
  const deficit = Math.max(0, m.targetSleepHours - m.sleepHours);

  const scores: [FactorKey, number][] = [
    ["kurang_tidur", deficit * 10],
    ["layar", m.factorTotals.layar],
    ["tugas", m.factorTotals.tugas],
    ["kafein", m.caffeineAtBed > 50 ? (m.caffeineAtBed - 50) * 0.3 : 0],
    ["bising", m.factorTotals.bising],
    ["lelah", m.factorTotals.lelah],
  ];

  scores.sort((a, b) => b[1] - a[1]);
  return scores[0][1] > 0 ? scores[0][0] : "umum";
}

const HEADLINE_BY_FACTOR: Record<FactorKey, string> = {
  kurang_tidur: "Defisit tidur menguras energi awal",
  layar: "Paparan layar jadi penguras utama",
  tugas: "Beban tugas berat perlu diatur ulang",
  kafein: "Sisa kafein berpotensi ganggu tidur",
  bising: "Kebisingan mempercepat kelelahan",
  lelah: "Tanda kelelahan fisik mulai tinggi",
  umum: "Pantau ritme energi harianmu",
};

const DEFAULT_ACTION_BY_FACTOR: Record<
  FactorKey,
  AiInsightOutput["suggestedAction"]
> = {
  kurang_tidur: "reschedule",
  layar: "screen_off",
  tugas: "reschedule",
  kafein: "caffeine_cutoff",
  bising: "recovery",
  lelah: "recovery",
  umum: "recovery",
};

/**
 * Fallback lokal Sintesis Multimodal (PRD 8.3 & BACKEND.md 9).
 * Fungsi murni & deterministik; tidak pernah menyisakan placeholder mentah `{x}`.
 */
export function fallbackInsight(
  input: AiInsightInput,
  tips: EnergyTipTemplate[] = DEFAULT_ENERGY_TIPS,
): AiInsightOutput {
  const activeTips = (tips.length > 0 ? tips : DEFAULT_ENERGY_TIPS).filter(
    (t) => t.is_active !== false,
  );
  const factor = pickDominantFactor(input);

  const chosenTip =
    activeTips.find((t) => t.zone === input.zone && t.factor === factor) ??
    activeTips.find((t) => t.zone === "Semua" && t.factor === factor) ??
    activeTips.find((t) => t.zone === input.zone && t.factor === "umum") ??
    activeTips.find((t) => t.zone === "Semua" && t.factor === "umum");

  const m = input.metrics;
  const totalDrain =
    m.factorTotals.dasar +
    m.factorTotals.layar +
    m.factorTotals.tugas +
    m.factorTotals.bising +
    m.factorTotals.lelah;
  const screenShare =
    totalDrain > 0 ? Math.round((m.factorTotals.layar / totalDrain) * 100) : 0;
  const deficit = Math.max(0, Number((m.targetSleepHours - m.sleepHours).toFixed(1)));
  const newScore = Math.min(100, Math.round(m.sleepReadiness + 15));

  const replacements: Record<string, string> = {
    sleep: String(Number(m.sleepHours.toFixed(1))),
    deficit: String(deficit),
    firstDip: "13.00",
    screenShare: String(screenShare),
    suggestedOff: "22.00",
    newScore: String(newScore),
    heavyCount: String(m.heavyTaskCount),
    caffeineBed: String(Math.round(m.caffeineAtBed)),
    cutoff: formatDecimalClock(m.caffeineCutoff),
    noise: m.noiseCategory ?? "cukup bising",
    fatigue: String(Math.round(m.fatigueScore ?? 50)),
    napBoost: "8",
    peakEnd: "12.00",
  };

  let recommendation =
    chosenTip?.template ??
    `Energi rata-ratamu hari ini ${Math.round(m.avgEnergy)}% di zona ${input.zone}. Ambil jeda singkat dan jaga batas minum kopi pukul ${formatDecimalClock(m.caffeineCutoff)}.`;

  for (const [key, val] of Object.entries(replacements)) {
    recommendation = recommendation.replaceAll(`{${key}}`, val);
  }

  // Pastikan tidak ada placeholder mentah {x} yang lolos ke respons (BACKEND.md 9).
  if (/\{[^}]+\}/.test(recommendation)) {
    recommendation = `Energi rata-ratamu hari ini ${Math.round(m.avgEnergy)}% di zona ${input.zone}. Atur ulang prioritas tugas berat dan ambil sesi pemulihan singkat untuk menjaga ritme.`;
  }

  const headline =
    input.zone === "Kritis"
      ? "Energi di zona Kritis, butuh jeda"
      : input.zone === "Puncak" && factor === "umum"
        ? "Momentum Puncak untuk fokus utama"
        : HEADLINE_BY_FACTOR[factor];

  const suggestedAction =
    chosenTip?.action ??
    (input.zone === "Kritis" ? "nap" : DEFAULT_ACTION_BY_FACTOR[factor]);

  return {
    headline: clampText(headline, 60),
    recommendation: clampText(recommendation, 240),
    suggestedAction,
  };
}
