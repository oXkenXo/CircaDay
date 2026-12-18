"use client";

import { useMemo } from "react";
import {
  toEngineInput,
  type UserBioProfile,
} from "@/lib/adapters/toEngineInput";
import {
  DEFAULT_CONSTANTS,
  type EngineConstants,
  type EngineInput,
  type EngineResult,
  simulate,
  withConstants,
  type Zone,
  zoneOf,
} from "@/lib/engine/engine";
import { useActiveDayIsoWib } from "@/lib/hooks/useClientClock";
import type { DailyLogRecord } from "@/lib/schemas/dailyLog";
import type { TaskRecord } from "@/lib/schemas/task";
import { useCmsStore } from "@/lib/stores/cmsStore";
import { createDefaultDailyLog, useDayStore } from "@/lib/stores/dayStore";
import { useProfileStore } from "@/lib/stores/profileStore";
import { useTaskStore } from "@/lib/stores/taskStore";

export interface TodaySimulationInput {
  today: string;
  logs: Record<string, DailyLogRecord>;
  tasks: TaskRecord[];
  profile: UserBioProfile;
  engineConstants?: Partial<EngineConstants> | null;
  overrideLog?: Partial<DailyLogRecord> | null;
}

export interface TodaySimulationOutput {
  today: string;
  storedLog: DailyLogRecord | undefined;
  hasStoredLog: boolean;
  baseLog: DailyLogRecord;
  effectiveLog: DailyLogRecord;
  todayTasks: TaskRecord[];
  profile: UserBioProfile;
  K: EngineConstants;
  engineInput: EngineInput;
  result: EngineResult;
  zoneAtBed: Zone;
}

/**
 * Selektor murni tunggal untuk simulasi baterai energi hari ini.
 * Dipakai bersama oleh `/hari-ini`, `/recovery`, dan diuji konsistensinya
 * terhadap `/history` agar `energyAtBed` dan seluruh kurva selalu identik
 * untuk log, tugas, profil, dan konstanta `app_config` yang sama.
 */
export function selectTodaySimulation({
  today,
  logs,
  tasks,
  profile,
  engineConstants,
  overrideLog,
}: TodaySimulationInput): TodaySimulationOutput {
  const storedLog = logs[today];
  const hasStoredLog = Boolean(storedLog);
  const baseLog = storedLog ?? createDefaultDailyLog(today);
  const effectiveLog = overrideLog ? { ...baseLog, ...overrideLog } : baseLog;
  const todayTasks = tasks.filter((t) => t.log_date === today);
  const K = withConstants(engineConstants ?? DEFAULT_CONSTANTS);
  const engineInput = toEngineInput(effectiveLog, todayTasks, profile);
  const result = simulate(engineInput, K);
  const zoneAtBed = zoneOf(result.energyAtBed, K);

  return {
    today,
    storedLog,
    hasStoredLog,
    baseLog,
    effectiveLog,
    todayTasks,
    profile,
    K,
    engineInput,
    result,
    zoneAtBed,
  };
}

/**
 * Hook bersama untuk `/hari-ini` dan `/recovery`: menjamin sumber data
 * (`today` WIB, log hari ini, tugas hari ini, profil biologis, konstanta `app_config`)
 * dan hasil `simulate()` selalu sama di semua halaman.
 */
export function useTodaySimulation(
  overrideLog?: Partial<DailyLogRecord> | null,
): TodaySimulationOutput & { hydrated: boolean } {
  const today = useActiveDayIsoWib();
  const hydrated = useDayStore((s) => s.hydrated);
  const logs = useDayStore((s) => s.logs);
  const tasks = useTaskStore((s) => s.tasks);
  const chronotype = useProfileStore((s) => s.chronotype);
  const caffeineSensitivity = useProfileStore((s) => s.caffeineSensitivity);
  const targetSleepHours = useProfileStore((s) => s.targetSleepHours);
  const engineConstants = useCmsStore((s) => s.cms.engineConstants);

  const profile = useMemo<UserBioProfile>(
    () => ({ chronotype, caffeineSensitivity, targetSleepHours }),
    [chronotype, caffeineSensitivity, targetSleepHours],
  );

  const sim = useMemo(
    () =>
      selectTodaySimulation({
        today,
        logs,
        tasks,
        profile,
        engineConstants,
        overrideLog,
      }),
    [today, logs, tasks, profile, engineConstants, overrideLog],
  );

  return { ...sim, hydrated };
}
