import {
  DEFAULT_CONSTANTS,
  type EngineConstants,
  rel,
} from "@/lib/engine/engine";
import { formatHour } from "@/lib/format";

export interface RecoveryEntryLike {
  time: number;
  boost: number;
  protocol_id?: string;
  verified?: boolean;
  kind?: "session" | "nap" | "walk";
  minutes?: number;
}

export interface RecoveryProtocolLike {
  id: string;
  energy_boost: number;
  sensor_type?: "camera" | "camera_pose" | "mic" | "timer";
}

export type RecoveryBonusReasonCode =
  | "penuh"
  | "di_luar_jam_bangun"
  | "terlalu_dekat"
  | "kuota_habis"
  | "jeda_singkat"
  | "protokol_sama"
  | "tanpa_verifikasi"
  | "kuota_terbatas";

export interface ComputeRecoveryBonusInput {
  entries: RecoveryEntryLike[];
  protocol: RecoveryProtocolLike;
  nowClock: number;
  wakeHour: number;
  bedTime: number;
  manual: boolean;
  K?: Pick<EngineConstants, "R_harian_max">;
}

export interface RecoveryBonusResult {
  /** Bonus efektif yang ditambahkan (bilangan bulat >= 0). */
  boost: number;
  /** Alasan terstruktur/deskriptif ("di_luar_jam_bangun", "terlalu_dekat", atau menyebut "tanpa verifikasi"). */
  reason: string;
  /** Kode alasan utama untuk percabangan UI. */
  reasonCode: RecoveryBonusReasonCode;
  /** Jarak menit sejak sesi terakhir hari ini (null jika belum ada sesi sebelumnya). */
  minutesSinceLast: number | null;
  /** Jam desimal kapan bonus berikutnya mulai tersedia (jeda 20 menit), null bila tidak relevan. */
  nextBonusClock: number | null;
  /** Jam desimal kapan bonus penuh (jeda 60 menit) mulai tersedia, null bila tidak relevan. */
  nextFullBonusClock: number | null;
  /** Sisa kuota harian sebelum sesi ini. */
  remainingCap: number;
}

export const COOLDOWN_MIN_MINUTES = 20;
export const COOLDOWN_FULL_MINUTES = 60;

function wrapClock24(clock: number): number {
  return ((clock % 24) + 24) % 24;
}

/**
 * Menghitung bonus pemulihan efektif secara murni agar bonus tidak bisa dicurangi
 * dan tetap realistis dibanding tidur siang 20 menit (+8%).
 *
 * Aturan:
 * 1. Di luar jam bangun (sebelum wakeHour atau setelah/pada bedTime): boost 0, reason "di_luar_jam_bangun".
 * 2. Sisa kuota harian = max(0, R_harian_max - terpakai). Jika 0: boost 0, reason "kuota_habis".
 * 3. Jarak dari sesi terakhir:
 *    - < 20 menit -> boost 0, reason "terlalu_dekat"
 *    - 20..59 menit -> x0.5 (plus x0.5 tambahan jika protokol sama berturut-turut)
 *    - >= 60 menit -> x1.0
 * 4. Mode manual (tanpa sensor terverifikasi) -> x0.5 dibulatkan, reason menyebut "tanpa verifikasi".
 * 5. Hasil dibulatkan ke bilangan bulat >= 0 dan dijepit sisa kuota harian.
 */
export function computeRecoveryBonus({
  entries,
  protocol,
  nowClock,
  wakeHour,
  bedTime,
  manual,
  K = DEFAULT_CONSTANTS,
}: ComputeRecoveryBonusInput): RecoveryBonusResult {
  const dailyMax = Math.max(0, K.R_harian_max);
  const used = entries.reduce((sum, e) => sum + Math.max(0, e.boost), 0);
  const remainingCap = Math.max(0, Math.round(dailyMax - used));

  const awakeHours = rel(bedTime, wakeHour) || 24;
  const relNow = rel(nowClock, wakeHour);

  // 1. Di luar jam bangun (termasuk wrap lewat tengah malam, mis. bangun 07.00 tidur 00.00)
  if (relNow >= awakeHours - 1e-9) {
    return {
      boost: 0,
      reason: "di_luar_jam_bangun",
      reasonCode: "di_luar_jam_bangun",
      minutesSinceLast: null,
      nextBonusClock: wrapClock24(wakeHour),
      nextFullBonusClock: wrapClock24(wakeHour),
      remainingCap,
    };
  }

  // Cari sesi pemulihan 30 detik terakhir yang benar-benar memberi bonus (boost > 0):
  // - nap & walk tidak memicu cooldown 20/60 menit,
  // - sesi relaksasi 0% tidak memperpanjang cooldown lagi.
  let lastEntry: RecoveryEntryLike | null = null;
  let lastRel = -Infinity;
  for (const entry of entries) {
    if (entry.kind && entry.kind !== "session") continue;
    if (entry.boost <= 0) continue;
    const entryRel = rel(entry.time, wakeHour);
    // Toleransi selisih jam kecil (<= 2 menit) saat baru saja selesai sesi
    if (entryRel <= relNow + 2 / 60 && entryRel >= lastRel) {
      lastRel = entryRel;
      lastEntry = entry;
    }
  }

  const minutesSinceLast =
    lastEntry !== null ? Math.max(0, (relNow - lastRel) * 60) : null;
  const nextBonusClock =
    lastEntry !== null
      ? wrapClock24(lastEntry.time + COOLDOWN_MIN_MINUTES / 60)
      : null;
  const nextFullBonusClock =
    lastEntry !== null
      ? wrapClock24(lastEntry.time + COOLDOWN_FULL_MINUTES / 60)
      : null;

  // 2. Kuota harian sudah penuh
  if (remainingCap <= 0) {
    return {
      boost: 0,
      reason: "kuota_habis",
      reasonCode: "kuota_habis",
      minutesSinceLast:
        minutesSinceLast !== null ? Math.floor(minutesSinceLast) : null,
      nextBonusClock: null,
      nextFullBonusClock: null,
      remainingCap: 0,
    };
  }

  // 3. Jarak terlalu dekat (< 20 menit)
  if (minutesSinceLast !== null && minutesSinceLast < COOLDOWN_MIN_MINUTES) {
    return {
      boost: 0,
      reason: "terlalu_dekat",
      reasonCode: "terlalu_dekat",
      minutesSinceLast: Math.floor(minutesSinceLast),
      nextBonusClock,
      nextFullBonusClock,
      remainingCap,
    };
  }

  // 4. Hitung pengali jeda + pengulangan protokol + mode manual
  let raw = Math.max(0, protocol.energy_boost);
  const factors: string[] = [];
  let reasonCode: RecoveryBonusReasonCode = "penuh";

  if (minutesSinceLast !== null && minutesSinceLast < COOLDOWN_FULL_MINUTES) {
    raw *= 0.5;
    factors.push("jeda singkat");
    reasonCode = "jeda_singkat";

    if (
      lastEntry?.protocol_id &&
      protocol.id &&
      lastEntry.protocol_id === protocol.id
    ) {
      raw *= 0.5;
      factors.push("protokol sama berturut-turut");
      reasonCode = "protokol_sama";
    }
  }

  if (manual) {
    raw *= 0.5;
    factors.push("tanpa verifikasi");
    if (reasonCode === "penuh") {
      reasonCode = "tanpa_verifikasi";
    }
  }

  const rounded = Math.max(0, Math.round(raw));
  const boost = Math.min(rounded, remainingCap);

  if (factors.length === 0) {
    const capped = boost < rounded;
    return {
      boost,
      reason: capped ? "kuota_terbatas" : "penuh",
      reasonCode: capped ? "kuota_terbatas" : "penuh",
      minutesSinceLast:
        minutesSinceLast !== null ? Math.floor(minutesSinceLast) : null,
      nextBonusClock: null,
      nextFullBonusClock: null,
      remainingCap,
    };
  }

  return {
    boost,
    reason: factors.join(" · "),
    reasonCode,
    minutesSinceLast:
      minutesSinceLast !== null ? Math.floor(minutesSinceLast) : null,
    nextBonusClock:
      minutesSinceLast !== null && minutesSinceLast < COOLDOWN_FULL_MINUTES
        ? nextBonusClock
        : null,
    nextFullBonusClock:
      minutesSinceLast !== null && minutesSinceLast < COOLDOWN_FULL_MINUTES
        ? nextFullBonusClock
        : null,
    remainingCap,
  };
}

/**
 * Teks pratinjau jujur di kartu protokol sebelum sesi dimulai.
 */
export function formatRecoveryPreview(result: RecoveryBonusResult): string {
  switch (result.reasonCode) {
    case "di_luar_jam_bangun":
      return "0% · di luar jam bangun";
    case "kuota_habis":
      return "0% · batas harian penuh";
    case "terlalu_dekat":
      if (result.nextBonusClock !== null && result.minutesSinceLast !== null) {
        return `0% · sesi terakhir ${result.minutesSinceLast} menit lalu · coba lagi ${formatHour(result.nextBonusClock)}`;
      }
      return "0% · jeda minimal 20 menit antar sesi";
    case "protokol_sama":
    case "jeda_singkat": {
      const parts = [`+${result.boost}%`];
      if (result.minutesSinceLast !== null) {
        parts.push(`sesi terakhir ${result.minutesSinceLast} menit lalu`);
      }
      if (result.nextFullBonusClock !== null) {
        parts.push(`coba lagi ${formatHour(result.nextFullBonusClock)} untuk bonus penuh`);
      }
      return parts.join(" · ");
    }
    case "tanpa_verifikasi":
      return `+${result.boost}% sekarang · tanpa sensor`;
    case "kuota_terbatas":
      return `+${result.boost}% sekarang (sisa kuota)`;
    case "penuh":
    default:
      return `+${result.boost}% sekarang`;
  }
}

/**
 * Pesan toast & ringkasan selesai yang jujur berdasarkan reason hasil computeRecoveryBonus.
 * Tidak pernah mengklaim "+X% ditambahkan" jika boost === 0.
 */
export function formatRecoveryCompletion(
  result: RecoveryBonusResult,
  protocolTitle: string,
  dailyMax: number,
): { toast: string; detail: string } {
  if (result.boost > 0) {
    const isManual = result.reason.includes("tanpa verifikasi");
    const toast = isManual
      ? `+${result.boost}% ditambahkan (tanpa verifikasi).`
      : `+${result.boost}% ditambahkan.`;

    if (isManual && result.nextFullBonusClock !== null) {
      return {
        toast,
        detail: `Protokol “${protocolTitle}” selesai tanpa sensor (bonus dikurangi). Coba lagi setelah ${formatHour(result.nextFullBonusClock)} dengan sensor untuk bonus penuh.`,
      };
    }
    if (isManual) {
      return {
        toast,
        detail: `Protokol “${protocolTitle}” selesai tanpa sensor (bonus setengah) dan tercatat di baterai hari ini.`,
      };
    }
    if (result.nextFullBonusClock !== null) {
      return {
        toast,
        detail: `Protokol “${protocolTitle}” tercatat dengan bonus sebagian. Coba lagi setelah ${formatHour(result.nextFullBonusClock)} untuk bonus penuh.`,
      };
    }
    return {
      toast,
      detail: `Protokol “${protocolTitle}” sudah tercatat di baterai hari ini.`,
    };
  }

  switch (result.reasonCode) {
    case "di_luar_jam_bangun": {
      const msg = "Sesi selesai. Bonus hanya berlaku di jam bangun.";
      return { toast: msg, detail: msg };
    }
    case "terlalu_dekat": {
      const msg =
        result.nextBonusClock !== null
          ? `Sesi selesai. Jeda berikutnya setelah ${formatHour(result.nextBonusClock)} untuk bonus.`
          : "Sesi selesai. Tunggu minimal 20 menit dari sesi terakhir untuk bonus.";
      return { toast: msg, detail: msg };
    }
    case "kuota_habis": {
      const msg = `Sesi selesai. Bonus harian sudah mencapai batas ${dailyMax}%.`;
      return {
        toast: msg,
        detail: `Bonus energi hari ini sudah mencapai batas maksimal ${dailyMax}%, tapi jeda tetap baik untuk tubuhmu.`,
      };
    }
    default: {
      const msg = "Sesi selesai tanpa tambahan bonus energi.";
      return { toast: msg, detail: msg };
    }
  }
}
