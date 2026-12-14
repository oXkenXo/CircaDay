import type {
  AiWeeklyPatternInput,
  AiWeeklyPatternOutput,
} from "@/lib/ai/schemas";

type WeeklyFactor = {
  key: string;
  label: string;
  impact: number;
  description: string;
  experimentTitle: string;
  experimentDescription: string;
};

function mean(nums: number[]): number {
  if (nums.length === 0) return 0;
  return nums.reduce((a, b) => a + b, 0) / nums.length;
}

function clampText(text: string, maxLen: number): string {
  const clean = text.replace(/<\/?[a-z][^>]*>/gi, "").trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen - 1).trimEnd()}.`;
}

/**
 * Fallback lokal Pola Mingguan 7 Hari (PRD 8.3 & BACKEND.md 9).
 * Membagi 7 hari terhadap median avgEnergy, memilih 3 faktor dengan selisih
 * rata-rata ternormalisasi terbesar, dan menyusun 1 eksperimen dari faktor teratas.
 */
export function fallbackWeeklyPattern(
  input: AiWeeklyPatternInput,
): AiWeeklyPatternOutput {
  const sorted = [...input.days].sort((a, b) => a.avgEnergy - b.avgEnergy);
  const median = sorted[Math.floor(sorted.length / 2)].avgEnergy;

  let lowDays = input.days.filter((d) => d.avgEnergy < median);
  let highDays = input.days.filter((d) => d.avgEnergy >= median);

  // Kasus tepi: semua 7 hari punya avgEnergy identik.
  if (lowDays.length === 0 || highDays.length === 0) {
    lowDays = sorted.slice(0, 3);
    highDays = sorted.slice(3);
  }

  const sleepLow = mean(lowDays.map((d) => d.sleepHours));
  const sleepHigh = mean(highDays.map((d) => d.sleepHours));
  const sleepDiff = sleepHigh - sleepLow;

  const screenLow = mean(lowDays.map((d) => d.screenHours));
  const screenHigh = mean(highDays.map((d) => d.screenHours));
  const screenDiff = screenLow - screenHigh;

  const lateCafLow = mean(lowDays.map((d) => (d.lateCaffeine ? 1 : 0)));
  const lateCafHigh = mean(highDays.map((d) => (d.lateCaffeine ? 1 : 0)));
  const cafMgDiff =
    mean(lowDays.map((d) => d.caffeineMg)) - mean(highDays.map((d) => d.caffeineMg));

  const heavyLow = mean(lowDays.map((d) => d.heavyTaskCount));
  const heavyHigh = mean(highDays.map((d) => d.heavyTaskCount));
  const heavyDiff = heavyLow - heavyHigh;

  const recLow = mean(lowDays.map((d) => d.recoveryCount));
  const recHigh = mean(highDays.map((d) => d.recoveryCount));
  const recDiff = recHigh - recLow;

  const noisyLow = mean(
    lowDays.map((d) => (d.noiseCategory === "Bising" ? 1 : d.noiseCategory === "Sedang" ? 0.5 : 0)),
  );
  const noisyHigh = mean(
    highDays.map((d) => (d.noiseCategory === "Bising" ? 1 : d.noiseCategory === "Sedang" ? 0.5 : 0)),
  );
  const noisyDiff = noisyLow - noisyHigh;

  const factors: WeeklyFactor[] = [
    {
      key: "sleep",
      label: "Durasi tidur",
      impact: Math.max(0, sleepDiff) / 2,
      description:
        sleepDiff > 0.1
          ? `Di hari berenergi rendah rata-rata tidur ${sleepLow.toFixed(1)} jam dibanding ${sleepHigh.toFixed(1)} jam di hari lebih bugar.`
          : `Rata-rata tidur minggu ini ${mean(input.days.map((d) => d.sleepHours)).toFixed(1)} jam; konsistensi tidur menjaga energi pagi.`,
      experimentTitle: "Tambah 45 menit tidur selama 3 malam",
      experimentDescription:
        "Majukan jam tidur 45 menit di 3 malam ke depan lalu bandingkan energi pagi dan skor kesiapan tidurmu.",
    },
    {
      key: "screen",
      label: "Paparan layar",
      impact: Math.max(0, screenDiff) / 4,
      description:
        screenDiff > 0.2
          ? `Hari berenergi rendah mencatat layar ${screenLow.toFixed(1)} jam/hari, lebih tinggi dari ${screenHigh.toFixed(1)} jam di hari bugar.`
          : `Rata-rata layar ${mean(input.days.map((d) => d.screenHours)).toFixed(1)} jam/hari; jeda layar sore membantu menjaga fokus.`,
      experimentTitle: "Lepas layar 60 menit sebelum tidur",
      experimentDescription:
        "Hentikan paparan layar 1 jam sebelum target tidur selama 3 hari berturut-turut untuk menaikkan skor tidur.",
    },
    {
      key: "caffeine",
      label: "Kafein sore",
      impact: Math.max(0, lateCafLow - lateCafHigh) + Math.max(0, cafMgDiff) / 200,
      description:
        lateCafLow > lateCafHigh
          ? `Kopi melewati batas sore muncul di ${Math.round(lateCafLow * 100)}% hari berenergi rendah.`
          : `Rata-rata kafein ${Math.round(mean(input.days.map((d) => d.caffeineMg)))} mg/hari; jaga kopi terakhir sebelum batas sore.`,
      experimentTitle: "Majukan batas kopi terakhir ke 14.00",
      experimentDescription:
        "Hindari minuman berkafein setelah pukul 14.00 selama 3 hari dan amati perubahan energi keesokan paginya.",
    },
    {
      key: "tasks",
      label: "Beban tugas berat",
      impact: Math.max(0, heavyDiff) / 2,
      description:
        heavyDiff > 0.1
          ? `Hari berenergi rendah menumpuk rata-rata ${heavyLow.toFixed(1)} tugas berat dibanding ${heavyHigh.toFixed(1)} di hari stabil.`
          : `Rata-rata ${mean(input.days.map((d) => d.heavyTaskCount)).toFixed(1)} tugas berat/hari; sebar tugas berat ke jam Puncak.`,
      experimentTitle: "Batasi maksimal 2 tugas berat per hari",
      experimentDescription:
        "Kerjakan maksimal 2 tugas berat di jam energi Puncak dan geser sisanya ke hari berikutnya selama 3 hari.",
    },
    {
      key: "recovery",
      label: "Sesi pemulihan",
      impact: Math.max(0, recDiff) / 2,
      description:
        recDiff > 0.1
          ? `Hari lebih bugar memiliki rata-rata ${recHigh.toFixed(1)} sesi pemulihan dibanding ${recLow.toFixed(1)} di hari lelah.`
          : `Menambahkan jeda pemulihan 30 detik di siang hari membantu menahan penurunan energi sore.`,
      experimentTitle: "Tambahkan 2 sesi pemulihan 30 detik",
      experimentDescription:
        "Jadwalkan satu sesi pemulihan sekitar pukul 13.00 dan satu lagi pukul 16.00 selama 3 hari kerja.",
    },
    {
      key: "noise",
      label: "Kebisingan ruang",
      impact: Math.max(0, noisyDiff),
      description:
        noisyDiff > 0.1
          ? "Lingkungan lebih bising lebih sering muncul pada hari dengan energi rata-rata rendah."
          : "Menjaga ketenangan ruang kerja membantu mengurangi pengurasan fokus saat jam padat.",
      experimentTitle: "Gunakan mode tenang saat blok fokus",
      experimentDescription:
        "Pindah ke ruang lebih tenang atau gunakan brown noise selama 2 blok kerja utama selama 3 hari.",
    },
  ];

  // Urutkan berdasarkan dampak terbesar (stabil & deterministik).
  const ranked = factors
    .map((item, idx) => ({ item, idx }))
    .sort((a, b) => (b.item.impact !== a.item.impact ? b.item.impact - a.item.impact : a.idx - b.idx))
    .map((x) => x.item);

  const top3 = ranked.slice(0, 3);
  const top1 = top3[0];

  return {
    patterns: top3.map((f) => ({
      factor: clampText(f.label, 40),
      description: clampText(f.description, 160),
    })),
    experiment: {
      title: clampText(top1.experimentTitle, 60),
      description: clampText(top1.experimentDescription, 200),
    },
  };
}
