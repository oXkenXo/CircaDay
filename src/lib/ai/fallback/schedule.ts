import type { AiScheduleInput, AiScheduleOutput } from "@/lib/ai/schemas";
import { isAwakeWallHour } from "@/lib/ai/validate";
import {
  clamp,
  DEFAULT_CONSTANTS,
  type EngineConstants,
  type Load,
  rel,
  simulate,
} from "@/lib/engine/engine";

const LOAD_PRIORITY: Record<Load, number> = {
  heavy: 0,
  medium: 1,
  light: 2,
};

function formatClock(hour: number): string {
  const hh = ((Math.floor(hour) % 24) + 24) % 24;
  return `${String(hh).padStart(2, "0")}.00`;
}

function getAwakeSlots(wakeHour: number, bedHour: number): { h: number; clock: number }[] {
  const awakeHours = rel(bedHour, wakeHour) || 24;
  const aInt = Math.ceil(awakeHours);
  const seen = new Set<number>();
  const slots: { h: number; clock: number }[] = [];

  for (let h = 0; h < aInt; h++) {
    const clock = Math.floor((((wakeHour + h) % 24) + 24) % 24);
    if (!seen.has(clock) && isAwakeWallHour(clock, wakeHour, bedHour)) {
      seen.add(clock);
      slots.push({ h, clock });
    }
  }
  return slots;
}

function approximateCurveWithTasks(
  baseCurve: number[],
  placed: { h: number; load: Load }[],
  aInt: number,
  K: EngineConstants,
): number[] {
  const extraDrain = new Array<number>(24).fill(0);
  for (const t of placed) {
    if (t.h >= 0 && t.h < 24) extraDrain[t.h] += K.w_tugas[t.load];
  }
  const curve = [...baseCurve];
  let cumulative = 0;
  for (let h = 0; h < aInt; h++) {
    cumulative += extraDrain[h];
    if (h + 1 < curve.length) {
      curve[h + 1] = clamp(baseCurve[h + 1] - cumulative, 0, 100);
    }
  }
  return curve;
}

function firstCriticalIndexBefore(
  curve: number[],
  limitH: number,
  criticalThreshold: number,
): number {
  for (let h = 0; h <= limitH && h < curve.length; h++) {
    if (curve[h] < criticalThreshold) return h;
  }
  return -1;
}

/**
 * Fallback lokal Auto-Scheduler (PRD 8.3 & BACKEND.md 9).
 * Fungsi murni & deterministik. Jika `engineInput` disertakan, kurva dihitung ulang
 * lewat `simulate()` dari engine.ts; jika tidak, diestimasi dari `energyProfile.curve`.
 */
export function fallbackSchedule(
  input: AiScheduleInput,
  K: EngineConstants = DEFAULT_CONSTANTS,
): AiScheduleOutput {
  const { wakeHour, bedHour, criticalHours } = input.energyProfile;
  const awakeHours = rel(bedHour, wakeHour) || 24;
  const aInt = Math.ceil(awakeHours);
  const criticalSet = new Set(criticalHours);
  const slots = getAwakeSlots(wakeHour, bedHour);

  const engineBase = input.engineInput
    ? { ...input.engineInput, tasks: [] as { hour: number | null; load: Load }[] }
    : null;

  const baseCurve = engineBase
    ? simulate(engineBase, K).E
    : input.energyProfile.curve;

  const screenOffLimitH = engineBase
    ? Math.min(Math.floor(rel(engineBase.screenOffTime, wakeHour) || awakeHours), aInt)
    : Math.max(0, aInt - 1);

  const baseCriticalIdx = firstCriticalIndexBefore(
    baseCurve,
    screenOffLimitH,
    K.zona_rendah,
  );

  // Urutkan tugas: heavy -> medium -> light (stabil sesuai urutan input).
  const orderedTasks = input.tasks
    .map((task, index) => ({ task, index }))
    .sort((a, b) => {
      const diff = LOAD_PRIORITY[a.task.load] - LOAD_PRIORITY[b.task.load];
      return diff !== 0 ? diff : a.index - b.index;
    });

  const scheduled: { id: string; hour: number; h: number; load: Load; reason: string }[] = [];
  const deferred: { id: string; reason: string }[] = [];
  const usedHours = new Set<number>();

  const evalCurve = (
    items: { hour: number; h: number; load: Load }[],
  ): number[] => {
    if (engineBase) {
      return simulate(
        {
          ...engineBase,
          tasks: items.map((x) => ({ hour: x.hour, load: x.load })),
        },
        K,
      ).E;
    }
    return approximateCurveWithTasks(baseCurve, items, aInt, K);
  };

  let currentCurve = baseCurve;

  for (const { task } of orderedTasks) {
    // Urutkan jam terjaga kosong dari energi tertinggi (tie-break jam lebih awal).
    const candidates = slots
      .filter((slot) => !usedHours.has(slot.clock))
      .map((slot) => ({
        ...slot,
        energy: currentCurve[slot.h] ?? 0,
        hoursBeforeBed: awakeHours - rel(slot.clock, wakeHour),
      }))
      .sort((a, b) => (b.energy !== a.energy ? b.energy - a.energy : a.h - b.h));

    const eligible = candidates.filter((slot) => {
      if (task.load === "heavy") {
        if (criticalSet.has(slot.clock)) return false;
        if (slot.hoursBeforeBed <= 2) return false;
        if (slot.energy < K.zona_stabil) return false;
      } else if (task.load === "medium") {
        if (slot.energy < K.zona_rendah) return false;
      }
      return true;
    });

    const chosen = eligible[0];
    if (!chosen) {
      deferred.push({
        id: task.id,
        reason:
          task.load === "heavy"
            ? "Tidak ada slot Puncak/Stabil yang aman sebelum 2 jam menjelang tidur."
            : "Sisa energi dan slot jam terjaga hari ini sudah penuh.",
      });
      continue;
    }

    const trialItems = [
      ...scheduled.map((s) => ({ hour: s.hour, h: s.h, load: s.load })),
      { hour: chosen.clock, h: chosen.h, load: task.load },
    ];
    const nextCurve = evalCurve(trialItems);
    const nextCriticalIdx = firstCriticalIndexBefore(
      nextCurve,
      screenOffLimitH,
      K.zona_rendah,
    );

    const triggersNewCritical =
      nextCriticalIdx !== -1 &&
      (baseCriticalIdx === -1 || nextCriticalIdx < baseCriticalIdx);

    if (triggersNewCritical) {
      deferred.push({
        id: task.id,
        reason: "Menempatkan tugas ini mendorong energi ke zona Kritis sebelum lepas layar.",
      });
      continue;
    }

    usedHours.add(chosen.clock);
    currentCurve = nextCurve;

    const zoneLabel =
      chosen.energy >= K.zona_puncak
        ? "zona Puncak"
        : chosen.energy >= K.zona_stabil
          ? "zona Stabil"
          : "sisa jam terjaga";

    scheduled.push({
      id: task.id,
      hour: chosen.clock,
      h: chosen.h,
      load: task.load,
      reason: `Ditempatkan pukul ${formatClock(chosen.clock)} saat energi di ${zoneLabel}.`,
    });
  }

  // Urutkan tampilan jadwal sesuai kronologi fase terjaga.
  scheduled.sort((a, b) => a.h - b.h);

  const note =
    deferred.length > 0
      ? `${deferred.length} tugas digeser ke besok agar energi tetap aman dari zona Kritis.`
      : "Semua tugas terjadwal sesuai kapasitas energi hari ini.";

  return {
    scheduledTasks: scheduled.map(({ id, hour, reason }) => ({ id, hour, reason })),
    deferredTasks: deferred,
    note,
  };
}
