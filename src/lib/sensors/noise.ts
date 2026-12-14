import type { NoiseCategory } from "@/lib/engine/engine";

/**
 * Menghitung dBFS dari sampel PCM float32 [-1, 1] (README 5.2).
 * Selalu bernilai negatif atau 0.
 */
export function computeDbfs(samples: Float32Array): number {
  if (samples.length === 0) return -100;
  let sumSq = 0;
  for (let i = 0; i < samples.length; i++) {
    sumSq += samples[i] * samples[i];
  }
  const rms = Math.sqrt(sumSq / samples.length);
  if (rms <= 1e-6) return -100;
  return Math.max(-100, Math.min(0, 20 * Math.log10(rms)));
}

export function medianNumber(values: number[]): number {
  if (values.length === 0) return -100;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1
    ? sorted[mid]
    : (sorted[mid - 1] + sorted[mid]) / 2;
}

/**
 * Klasifikasi kategori kebisingan ruangan dari median dBFS (README 5.2):
 * Tenang < -50 dBFS, Sedang -50 s/d -35 dBFS, Bising > -35 dBFS.
 */
export function classifyNoiseDbfs(dbfs: number): NoiseCategory {
  if (dbfs < -50) return "Tenang";
  if (dbfs <= -35) return "Sedang";
  return "Bising";
}

export function noiseImpactSentence(category: NoiseCategory): string {
  switch (category) {
    case "Tenang":
      return "Ruangan cukup tenang dan tidak menambah pengurasan energi.";
    case "Sedang":
      return "Bising sedang sedikit menambah lelah selama 3 jam ke depan.";
    case "Bising":
      return "Ruangan cukup bising dan mempercepat lelah selama 3 jam ke depan.";
  }
}
