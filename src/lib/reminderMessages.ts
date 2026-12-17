import {
  type Chronotype,
  DEFAULT_CONSTANTS,
  type EngineConstants,
  type EngineResult,
  rel,
} from "@/lib/engine/engine";
import { formatHour } from "@/lib/format";
import { energyAtClock, type ReminderTargets } from "@/lib/liveEnergy";
import type { ReminderKindId } from "@/lib/stores/reminderStore";

export interface ReminderTaskInput {
  id: string;
  title: string;
  mental_load: "light" | "medium" | "heavy";
  scheduled_hour: number | null;
  is_completed: boolean;
  is_deferred: boolean;
}

export interface ScheduledReminderEvent {
  /** Kunci unik timer (mis. "lunch", "nap", "taskStart:<id>") */
  key: string;
  kind: ReminderKindId;
  /** Jam pemicu desimal 0..23.99 */
  triggerClock: number;
  /** Jeda menuju pemicu dalam ms (> 0) */
  delayMs: number;
  /** Pesan notifikasi & toast */
  message: string;
  /** Tag deduplikasi OS Notification */
  tag: string;
}

export interface DipWindow {
  start: number;
  end: number;
}

function wrapClock(clock: number): number {
  return ((clock % 24) + 24) % 24;
}

/**
 * Membaca jendela penurunan sirkadian siang langsung dari baris `result.rows`
 * (kenaikan `factors.dasar` di jam siang) tanpa menghitung ulang rumus engine.
 * Jika tidak terlihat di baris (mis. bangun sore atau P_sirk = 0), fallback ke
 * `dip_start + shift[chronotype]` dari konstanta K.
 */
export function findAfternoonDipWindow(
  result: EngineResult,
  chronotype: Chronotype = "normal",
  K: Pick<EngineConstants, "dip_start" | "dip_len" | "shift"> = DEFAULT_CONSTANTS,
): DipWindow {
  const awakeWithFactors = result.rows.filter(
    (r) => r.phase === "awake" && r.factors !== null,
  );

  // Cari nilai dasar minimum di luar jam malam (06.00..21.00) untuk mendeteksi lonjakan P_sirk siang
  const daytimeRows = awakeWithFactors.filter(
    (r) => r.clock >= 6 && r.clock < 21,
  );
  if (daytimeRows.length > 0) {
    const minDasar = Math.min(
      ...daytimeRows.map((r) => r.factors?.dasar ?? Infinity),
    );
    const dipRows = daytimeRows.filter(
      (r) =>
        r.clock >= 10 &&
        r.clock <= 19 &&
        (r.factors?.dasar ?? 0) > minDasar + 0.2,
    );
    if (dipRows.length > 0) {
      const start = dipRows[0].clock;
      const end = wrapClock(dipRows[dipRows.length - 1].clock + 1);
      return { start, end };
    }
  }

  const start = wrapClock(K.dip_start + (K.shift[chronotype] ?? 0));
  const end = wrapClock(start + K.dip_len);
  return { start, end };
}

function isHourInRange(hour: number, start: number, end: number): boolean {
  const span = ((end - start) % 24 + 24) % 24;
  const offset = ((hour - start) % 24 + 24) % 24;
  return offset < span;
}

/**
 * Mencari rentang jam puncak pertama (zona Puncak) dari baris hasil `simulate()`.
 * Jika tidak ada jam yang mencapai Puncak (mis. kurang tidur berat), kembalikan null.
 */
export function findPeakEnergyWindow(
  result: EngineResult,
): { start: number; end: number } | null {
  const awakeRows = result.rows.filter((r) => r.phase === "awake");
  let startIdx = -1;
  let endIdx = -1;
  for (let i = 0; i < awakeRows.length; i++) {
    if (awakeRows[i].zone === "Puncak") {
      if (startIdx === -1) startIdx = i;
      endIdx = i;
    } else if (startIdx !== -1) {
      break;
    }
  }
  if (startIdx === -1 || endIdx === -1) return null;
  return {
    start: awakeRows[startIdx].clock,
    end: wrapClock(awakeRows[endIdx].clock + 1),
  };
}

/**
 * Pesan pengingat sarapan berbasis rentang energi puncak dari hasil `simulate()`.
 */
export function buildBreakfastMessage(result: EngineResult): string {
  const peak = findPeakEnergyWindow(result);
  if (peak) {
    return `Sarapan dulu. Jam puncakmu ${formatHour(peak.start)}–${formatHour(peak.end)}, siapkan tugas berat.`;
  }
  const awakeRows = result.rows.filter((r) => r.phase === "awake");
  if (awakeRows.length > 0) {
    const best = awakeRows.reduce((a, b) => (b.energy > a.energy ? b : a));
    const end = wrapClock(best.clock + 2);
    return `Sarapan dulu. Energi tertinggimu sekitar ${formatHour(best.clock)}–${formatHour(end)}, siapkan tugas penting di jam itu.`;
  }
  return "Sarapan dulu untuk memulai harimu dengan stabil.";
}

/**
 * Pesan pengingat makan malam berdasarkan jarak ke jam tidur (`bedTime`).
 * Jika jarak < 3 jam -> sarankan makan ringan; >= 3 jam -> makan sekarang agar selesai ±3 jam sebelum tidur.
 */
export function buildDinnerMessage(dinnerHour: number, bedTime: number): string {
  const hoursToBed = ((bedTime - dinnerHour) % 24 + 24) % 24;
  if (hoursToBed < 3) {
    return `Makan malam ringan saja, tidurmu jam ${formatHour(bedTime)}.`;
  }
  return "Makan malam sekarang supaya selesai ±3 jam sebelum tidur.";
}

/**
 * Pesan pengingat makan siang berbasis hasil `simulate()` + jendela penurunan siang + tugas berat.
 */
export function buildLunchMessage(params: {
  result: EngineResult;
  lunchHour: number;
  tasks: ReminderTaskInput[];
  chronotype?: Chronotype;
  K?: Pick<EngineConstants, "dip_start" | "dip_len" | "shift">;
}): string {
  const { result, lunchHour, tasks, chronotype = "normal", K = DEFAULT_CONSTANTS } = params;
  const energyPct = Math.round(energyAtClock(result, lunchHour));
  const dip = findAfternoonDipWindow(result, chronotype, K);

  const heavyScheduled = tasks
    .filter(
      (t) =>
        t.mental_load === "heavy" &&
        !t.is_completed &&
        !t.is_deferred &&
        t.scheduled_hour !== null,
    )
    .sort((a, b) => (a.scheduled_hour ?? 0) - (b.scheduled_hour ?? 0));

  const heavyInDip = heavyScheduled.find(
    (t) =>
      t.scheduled_hour !== null &&
      isHourInRange(t.scheduled_hour, dip.start, dip.end),
  );

  if (heavyInDip && heavyInDip.scheduled_hour !== null) {
    return `Makan siang dulu. Energimu ${energyPct}%. '${heavyInDip.title}' jam ${formatHour(heavyInDip.scheduled_hour)} jatuh di jam turun, geser ke pagi?`;
  }

  const beforeDip = wrapClock(dip.start - 0.5);
  return `Makan siang dulu. Energimu ${energyPct}%. Setelah makan energi turun mulai ${formatHour(dip.start)} — taruh tugas berat sebelum ${formatHour(beforeDip)}.`;
}

/**
 * Pesan pengingat 10 menit sebelum tugas berat terjadwal.
 */
export function buildTaskStartMessage(
  result: EngineResult,
  task: Pick<ReminderTaskInput, "title" | "scheduled_hour">,
): string | null {
  if (task.scheduled_hour === null) return null;
  const energyPct = Math.round(energyAtClock(result, task.scheduled_hour));
  const assessment =
    energyPct >= 70
      ? "pas untuk tugas berat."
      : energyPct >= 40
        ? "cukup stabil untuk mulai."
        : "energi mulai rendah — pertimbangkan geser atau jeda dulu.";
  return `'${task.title}' mulai ${formatHour(task.scheduled_hour)}. Energimu ${energyPct}%, ${assessment}`;
}

/**
 * Mencari jam pertama zona Rendah/Kritis sebelum 16.00 (fase terjaga) untuk pengingat tidur siang.
 * Mengembalikan null bila tidak ada zona Rendah/Kritis sebelum 16.00.
 */
export function findPre16LowEnergyRow(result: EngineResult): {
  clock: number;
  zone: "Rendah" | "Kritis";
} | null {
  for (const row of result.rows) {
    if (row.phase !== "awake") continue;
    if (row.clock >= 16) continue;
    if (row.zone === "Rendah" || row.zone === "Kritis") {
      return { clock: row.clock, zone: row.zone };
    }
  }
  return null;
}

/**
 * Pesan pengingat saran tidur siang (30 menit sebelum zona Rendah/Kritis sebelum 16.00).
 */
export function buildNapReminder(result: EngineResult): {
  triggerClock: number;
  lowHour: number;
  message: string;
} | null {
  const low = findPre16LowEnergyRow(result);
  if (!low) return null;
  const triggerClock = wrapClock(low.clock - 0.5);
  const zoneWord = low.zone === "Kritis" ? "Kehabisan" : "Rendah";
  return {
    triggerClock,
    lowHour: low.clock,
    message: `Energimu ${zoneWord} jam ${formatHour(low.clock)}. Tidur siang 20 menit sebelum itu?`,
  };
}

/**
 * Menghitung jeda ms untuk pemicu pada hari yang sama tanpa melingkar ke besok.
 * Mengembalikan null jika jam pemicu sudah lewat pada hari ini.
 */
export function sameDayDelayMs(
  triggerClock: number,
  nowClock: number,
  wakeHour: number,
  bedTime: number,
): number | null {
  if (!Number.isFinite(triggerClock) || !Number.isFinite(nowClock)) return null;

  const t = wrapClock(triggerClock);
  const now = wrapClock(nowClock);
  const crossesMidnight = bedTime <= wakeHour;

  let diffHours: number;
  if (!crossesMidnight && now < wakeHour && t >= wakeHour) {
    // Dibuka pagi sebelum jam bangun pada hari normal
    diffHours = t - now;
  } else {
    const relTrigger = rel(t, wakeHour);
    const relNow = rel(now, wakeHour);
    diffHours = relTrigger - relNow;
  }

  // Sudah lewat (atau tepat sekarang <= 0) -> jangan jadwalkan!
  if (diffHours <= 0) return null;
  return Math.max(1000, Math.round(diffHours * 60 * 60 * 1000));
}

/**
 * Menyusun seluruh jadwal pengingat aktif yang masih di masa depan hari ini (tidak menjadwalkan jam yang sudah lewat).
 */
export function buildScheduledReminders(params: {
  reminders: Record<ReminderKindId, boolean>;
  result: EngineResult;
  targets: ReminderTargets;
  tasks: ReminderTaskInput[];
  breakfastHour?: number;
  lunchHour: number;
  dinnerHour?: number;
  nowClock: number;
  wakeHour: number;
  bedTime: number;
  chronotype?: Chronotype;
  K?: Pick<EngineConstants, "dip_start" | "dip_len" | "shift">;
}): ScheduledReminderEvent[] {
  const {
    reminders,
    result,
    targets,
    tasks,
    breakfastHour = 7,
    lunchHour,
    dinnerHour = 19,
    nowClock,
    wakeHour,
    bedTime,
    chronotype = "normal",
    K = DEFAULT_CONSTANTS,
  } = params;

  const events: ScheduledReminderEvent[] = [];

  const pushIfUpcoming = (
    key: string,
    kind: ReminderKindId,
    triggerClock: number | null,
    message: string,
    tag: string,
  ) => {
    if (triggerClock === null || Number.isNaN(triggerClock)) return;
    const delayMs = sameDayDelayMs(triggerClock, nowClock, wakeHour, bedTime);
    if (delayMs === null) return;
    events.push({
      key,
      kind,
      triggerClock: wrapClock(triggerClock),
      delayMs,
      message,
      tag,
    });
  };

  if (reminders.coffee && targets.caffeineCutoff !== null) {
    pushIfUpcoming(
      "coffee",
      "coffee",
      targets.caffeineCutoff,
      "Batas kopi terakhir tiba. Kopi lagi berarti tidurmu yang dibayar.",
      "circaday-coffee",
    );
  }

  if (reminders.critical && targets.criticalHour !== null) {
    pushIfUpcoming(
      "critical",
      "critical",
      wrapClock(targets.criticalHour - 0.5),
      "Energi di garis Kehabisan 30 menit lagi. Jeda singkat dulu, yuk.",
      "circaday-break",
    );
  }

  if (reminders.screenOff) {
    pushIfUpcoming(
      "screenOff",
      "screenOff",
      targets.screenOffTime,
      "Waktunya lepas layar sesuai target tidurmu.",
      "circaday-screenoff",
    );
  }

  if (reminders.breakfast) {
    pushIfUpcoming(
      "breakfast",
      "breakfast",
      breakfastHour,
      buildBreakfastMessage(result),
      "circaday-breakfast",
    );
  }

  if (reminders.lunch) {
    pushIfUpcoming(
      "lunch",
      "lunch",
      lunchHour,
      buildLunchMessage({ result, lunchHour, tasks, chronotype, K }),
      "circaday-lunch",
    );
  }

  if (reminders.dinner) {
    pushIfUpcoming(
      "dinner",
      "dinner",
      dinnerHour,
      buildDinnerMessage(dinnerHour, bedTime),
      "circaday-dinner",
    );
  }

  if (reminders.taskStart) {
    for (const task of tasks) {
      if (
        task.mental_load !== "heavy" ||
        task.is_completed ||
        task.is_deferred ||
        task.scheduled_hour === null
      ) {
        continue;
      }
      const msg = buildTaskStartMessage(result, task);
      if (!msg) continue;
      const triggerClock = wrapClock(task.scheduled_hour - 10 / 60);
      pushIfUpcoming(
        `taskStart:${task.id}`,
        "taskStart",
        triggerClock,
        msg,
        `circaday-task-${task.id}`,
      );
    }
  }

  if (reminders.nap) {
    const nap = buildNapReminder(result);
    if (nap) {
      pushIfUpcoming(
        "nap",
        "nap",
        nap.triggerClock,
        nap.message,
        "circaday-break",
      );
    }
  }

  return events.sort((a, b) => a.delayMs - b.delayMs);
}
