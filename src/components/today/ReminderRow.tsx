"use client";

import * as Popover from "@radix-ui/react-popover";
import * as Switch from "@radix-ui/react-switch";
import { Bell, ChevronDown } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { Button } from "@/components/ui/Button";
import { Sheet } from "@/components/ui/Sheet";
import { TimeInput } from "@/components/ui/TimeInput";
import { ValueToken } from "@/components/ui/ValueToken";
import {
  type Chronotype,
  DEFAULT_CONSTANTS,
  type EngineConstants,
  type EngineResult,
} from "@/lib/engine/engine";
import { currentClockWib, formatHour } from "@/lib/format";
import type { ReminderTargets } from "@/lib/liveEnergy";
import { EASE_OUT } from "@/lib/motion";
import {
  buildBreakfastMessage,
  buildDinnerMessage,
  buildLunchMessage,
  buildNapReminder,
  buildScheduledReminders,
  findPeakEnergyWindow,
  type ReminderTaskInput,
  type ScheduledReminderEvent,
} from "@/lib/reminderMessages";
import {
  ALL_REMINDER_IDS,
  type ReminderKindId,
  useReminderStore,
} from "@/lib/stores/reminderStore";
import { useStatusStore } from "@/lib/stores/statusStore";
import { useWorkModeStore } from "@/lib/stores/workModeStore";

export interface ReminderRowProps {
  targets: ReminderTargets;
  result: EngineResult;
  tasks: ReminderTaskInput[];
  wakeHour: number;
  bedTime: number;
  chronotype: Chronotype;
  K?: EngineConstants;
}

const LUNCH_SNOOZE_MS = 15 * 60 * 1000;
const WORKMODE_BREAK_DEDUP_MS = 5 * 60 * 1000;
const subscribeNoop = () => () => {};
/** Pastikan hanya satu instance ReminderRow yang menjalankan timer walau desktop & mobile sama-sama terpasang. */
let activeSchedulerOwner: symbol | null = null;

/**
 * Baris "Ingatkan aku" (FR-36, P1 — FRONTEND 8.1):
 * 6 sakelar pengingat lokal (Batas kopi, Sebelum Kehabisan, Lepas layar, Makan siang,
 * Mulai tugas berat, Saran tidur siang) dalam satu store bersama /settings.
 * Toast in-app selalu tampil; Notification sistem dikirim bila izin diberikan.
 * Bekerja lokal selama tab terbuka tanpa server push.
 */
export function ReminderRow({
  targets,
  result,
  tasks,
  wakeHour,
  bedTime,
  chronotype,
  K = DEFAULT_CONSTANTS,
}: ReminderRowProps) {
  const reminders = useReminderStore((s) => s.reminders);
  const breakfastHour = useReminderStore((s) => s.breakfastHour);
  const lunchHour = useReminderStore((s) => s.lunchHour);
  const dinnerHour = useReminderStore((s) => s.dinnerHour);
  const setReminder = useReminderStore((s) => s.setReminder);
  const setBreakfastHour = useReminderStore((s) => s.setBreakfastHour);
  const setLunchHour = useReminderStore((s) => s.setLunchHour);
  const setDinnerHour = useReminderStore((s) => s.setDinnerHour);
  const showToast = useStatusStore((s) => s.showToast);
  const markBreakNotified = useStatusStore((s) => s.markBreakNotified);
  const workModeRunning = useWorkModeStore((s) => s.running);

  const supported = useSyncExternalStore(
    subscribeNoop,
    () => typeof window !== "undefined" && "Notification" in window,
    () => false,
  );
  const [permission, setPermission] = useState<
    NotificationPermission | "unsupported"
  >("unsupported");
  useEffect(() => {
    if (typeof window !== "undefined" && "Notification" in window) {
      const id = setTimeout(() => setPermission(Notification.permission), 0);
      return () => clearTimeout(id);
    }
  }, [supported]);

  const reduced = useReducedMotion();
  const [listOpen, setListOpen] = useState(false);
  const [openMealPicker, setOpenMealPicker] = useState<
    "breakfast" | "lunch" | "dinner" | null
  >(null);
  const [explainOpen, setExplainOpen] = useState(false);
  const [pendingKind, setPendingKind] = useState<ReminderKindId | null>(null);

  const timersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(
    new Map(),
  );
  const snoozeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fireEventRef = useRef<(ev: ScheduledReminderEvent) => void>(() => {});
  const workModeRunningRef = useRef(workModeRunning);
  const ownerIdRef = useRef<symbol | null>(null);
  useEffect(() => {
    workModeRunningRef.current = workModeRunning;
  }, [workModeRunning]);

  useEffect(() => {
    const myId = Symbol("reminder-scheduler");
    ownerIdRef.current = myId;
    if (activeSchedulerOwner === null) {
      activeSchedulerOwner = myId;
    }
    return () => {
      if (activeSchedulerOwner === myId) {
        activeSchedulerOwner = null;
      }
    };
  }, []);

  const scrollToSchedule = useCallback(() => {
    const el = document.getElementById("lakukan-ini");
    if (el) {
      el.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    }
  }, [reduced]);

  const fireEvent = useCallback(
    (ev: ScheduledReminderEvent) => {
      const isBreakLike = ev.kind === "critical" || ev.kind === "nap";
      const nowMs = Date.now();
      const recentBreak =
        nowMs - useStatusStore.getState().lastBreakNotifyAt <
        WORKMODE_BREAK_DEDUP_MS;
      const skipDuplicateSystemNotif =
        isBreakLike && workModeRunningRef.current && recentBreak;

      if (isBreakLike && !skipDuplicateSystemNotif) {
        markBreakNotified(nowMs);
      }

      if (!skipDuplicateSystemNotif) {
        try {
          if (
            typeof window !== "undefined" &&
            "Notification" in window &&
            Notification.permission === "granted"
          ) {
            const n = new Notification("CircaDay", {
              body: ev.message,
              tag: ev.tag,
            });
            n.onclick = () => {
              window.focus();
              scrollToSchedule();
            };
          }
        } catch {
          // Izin bisa dicabut kapan saja — toast in-app tetap tampil
        }
      }

      if (ev.kind === "breakfast" || ev.kind === "lunch" || ev.kind === "dinner") {
        const mealKind = ev.kind;
        const mealLabel =
          mealKind === "breakfast"
            ? "sarapan"
            : mealKind === "lunch"
              ? "makan siang"
              : "makan malam";
        const snoozeMeal = () => {
          if (snoozeTimerRef.current) clearTimeout(snoozeTimerRef.current);
          snoozeTimerRef.current = setTimeout(() => {
            const nowClock = currentClockWib();
            const snoozedMsg =
              mealKind === "breakfast"
                ? buildBreakfastMessage(result)
                : mealKind === "lunch"
                  ? buildLunchMessage({
                      result,
                      lunchHour: nowClock,
                      tasks,
                      chronotype,
                      K,
                    })
                  : buildDinnerMessage(nowClock, bedTime);
            fireEventRef.current({
              key: `${mealKind}-snooze`,
              kind: mealKind,
              triggerClock: nowClock,
              delayMs: 0,
              message: snoozedMsg,
              tag: `circaday-${mealKind}`,
            });
          }, LUNCH_SNOOZE_MS);
          showToast(`Pengingat ${mealLabel} ditunda 15 menit.`);
        };

        showToast(
          ev.message,
          { label: "Tunda 15 menit", onClick: snoozeMeal },
          { label: "Lihat jadwal", onClick: scrollToSchedule },
        );
      } else {
        showToast(ev.message, {
          label: "Lihat jadwal",
          onClick: scrollToSchedule,
        });
      }
    },
    [
      K,
      bedTime,
      chronotype,
      markBreakNotified,
      result,
      scrollToSchedule,
      showToast,
      tasks,
    ],
  );

  useEffect(() => {
    fireEventRef.current = fireEvent;
  }, [fireEvent]);

  // Jadwal ulang otomatis saat log/tugas/pengaturan berubah atau tab kembali terlihat
  useEffect(() => {
    const timers = timersRef.current;

    const clearAllScheduled = () => {
      for (const timer of timers.values()) {
        clearTimeout(timer);
      }
      timers.clear();
    };

    const scheduleAll = () => {
      clearAllScheduled();
      if (
        activeSchedulerOwner !== null &&
        ownerIdRef.current !== null &&
        activeSchedulerOwner !== ownerIdRef.current
      ) {
        return;
      }
      const events = buildScheduledReminders({
        reminders,
        result,
        targets,
        tasks,
        breakfastHour,
        lunchHour,
        dinnerHour,
        nowClock: currentClockWib(),
        wakeHour,
        bedTime,
        chronotype,
        K,
      });

      for (const ev of events) {
        if (ev.delayMs > 24 * 60 * 60 * 1000) continue;
        const timer = setTimeout(() => {
          timers.delete(ev.key);
          fireEvent(ev);
        }, Math.max(1000, ev.delayMs));
        timers.set(ev.key, timer);
      }
    };

    scheduleAll();

    const onVisible = () => {
      if (document.visibilityState === "visible") {
        scheduleAll();
      } else {
        clearAllScheduled();
      }
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      clearAllScheduled();
    };
  }, [
    reminders,
    result,
    targets,
    tasks,
    breakfastHour,
    lunchHour,
    dinnerHour,
    wakeHour,
    bedTime,
    chronotype,
    K,
    fireEvent,
  ]);

  // Bersihkan snooze timer saat unmount
  useEffect(() => {
    return () => {
      if (snoozeTimerRef.current) {
        clearTimeout(snoozeTimerRef.current);
        snoozeTimerRef.current = null;
      }
    };
  }, []);

  const activeCount = useMemo(
    () => ALL_REMINDER_IDS.filter((id) => reminders[id]).length,
    [reminders],
  );

  const napInfo = useMemo(() => buildNapReminder(result), [result]);
  const peakWindow = useMemo(() => findPeakEnergyWindow(result), [result]);
  const heavyScheduledCount = useMemo(
    () =>
      tasks.filter(
        (t) =>
          t.mental_load === "heavy" &&
          !t.is_completed &&
          !t.is_deferred &&
          t.scheduled_hour !== null,
      ).length,
    [tasks],
  );

  const handleToggle = (id: ReminderKindId, next: boolean) => {
    if (!next) {
      setReminder(id, false);
      if (id === "lunch" && snoozeTimerRef.current) {
        clearTimeout(snoozeTimerRef.current);
        snoozeTimerRef.current = null;
      }
      return;
    }

    if (supported && Notification.permission === "default") {
      setPendingKind(id);
      setExplainOpen(true);
      return;
    }

    setReminder(id, true);
  };

  const grant = async () => {
    if (!pendingKind) return;
    const targetKind = pendingKind;
    try {
      const perm = await Notification.requestPermission();
      setPermission(perm);
      setReminder(targetKind, true);
      if (perm !== "granted") {
        showToast(
          "Izin notifikasi sistem ditolak. Pengingat tetap muncul di dalam aplikasi.",
        );
      }
    } catch {
      setReminder(targetKind, true);
    }
    setExplainOpen(false);
    setPendingKind(null);
  };

  const enableInAppOnly = () => {
    if (pendingKind) {
      setReminder(pendingKind, true);
    }
    setExplainOpen(false);
    setPendingKind(null);
  };

  const rows: {
    id: ReminderKindId;
    title: string;
    detail: string;
    mealPicker?: {
      slot: "breakfast" | "lunch" | "dinner";
      hour: number;
      setHour: (h: number) => void;
      inputId: string;
      inputLabel: string;
      hint: string;
    };
  }[] = [
    {
      id: "coffee",
      title: "Batas kopi",
      detail:
        targets.caffeineCutoff !== null
          ? formatHour(targets.caffeineCutoff)
          : "belum ada kopi",
    },
    {
      id: "critical",
      title: "Sebelum Kehabisan",
      detail:
        targets.criticalHour !== null
          ? `30 mnt sebelum ${formatHour(targets.criticalHour)}`
          : "aman hari ini",
    },
    {
      id: "screenOff",
      title: "Lepas layar",
      detail: formatHour(targets.screenOffTime),
    },
    {
      id: "breakfast",
      title: "Sarapan",
      detail: peakWindow
        ? `jam puncak ${formatHour(peakWindow.start)}–${formatHour(peakWindow.end)}`
        : "berdasar jam puncak energi",
      mealPicker: {
        slot: "breakfast",
        hour: breakfastHour,
        setHour: setBreakfastHour,
        inputId: "rem-breakfast-time",
        inputLabel: "Jam sarapan",
        hint: "Menyebut rentang jam puncak energimu untuk menyiapkan tugas berat.",
      },
    },
    {
      id: "lunch",
      title: "Makan siang",
      detail: "berdasar energi & jam turun",
      mealPicker: {
        slot: "lunch",
        hour: lunchHour,
        setHour: setLunchHour,
        inputId: "rem-lunch-time",
        inputLabel: "Jam makan siang",
        hint: "Menyesuaikan energi di jam ini, jam turun siang, dan jadwal tugas beratmu.",
      },
    },
    {
      id: "dinner",
      title: "Makan malam",
      detail:
        ((bedTime - dinnerHour) % 24 + 24) % 24 < 3
          ? `kurang dari 3 jam sebelum tidur ${formatHour(bedTime)}`
          : `±3 jam sebelum tidur ${formatHour(bedTime)}`,
      mealPicker: {
        slot: "dinner",
        hour: dinnerHour,
        setHour: setDinnerHour,
        inputId: "rem-dinner-time",
        inputLabel: "Jam makan malam",
        hint: "Memberi saran porsi ringan jika kurang dari 3 jam sebelum jam tidurmu.",
      },
    },
    {
      id: "taskStart",
      title: "Mulai tugas berat",
      detail:
        heavyScheduledCount > 0
          ? `10 mnt sebelum ${heavyScheduledCount} tugas`
          : "10 mnt sebelum jadwal",
    },
    {
      id: "nap",
      title: "Saran tidur siang",
      detail: napInfo
        ? `${formatHour(napInfo.triggerClock)} (sebelum turun ${formatHour(napInfo.lowHour)})`
        : "tidak perlu hari ini",
    },
  ];

  const denied = supported && permission === "denied";

  return (
    <div
      className="pt-5 border-t border-border flex flex-col gap-3"
      data-reminder-row="true"
    >
      <button
        type="button"
        aria-expanded={listOpen}
        onClick={() => setListOpen((v) => !v)}
        className="btn-press flex items-center justify-between gap-3 text-left cursor-pointer w-full min-h-11"
      >
        <span className="flex items-center gap-3 min-w-0">
          <Bell
            size={22}
            strokeWidth={1.75}
            absoluteStrokeWidth
            className="text-ink shrink-0"
            aria-hidden="true"
          />
          <span className="min-w-0">
            <span className="block text-[16px] font-medium text-ink">
              Ingatkan aku
            </span>
            <span className="block text-[14px] text-ink-2 tabular">
              {activeCount} dari {ALL_REMINDER_IDS.length} aktif
            </span>
          </span>
        </span>
        <ChevronDown
          size={16}
          strokeWidth={1.75}
          absoluteStrokeWidth
          className={`text-ink-2 shrink-0 transition-transform duration-200 ${listOpen ? "rotate-180" : ""}`}
          aria-hidden="true"
        />
      </button>

      <AnimatePresence initial={false}>
        {listOpen ? (
          <motion.div
            key="reminder-list"
            initial={reduced ? false : { opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={reduced ? undefined : { opacity: 0, height: 0 }}
            transition={
              reduced ? { duration: 0.01 } : { duration: 0.22, ease: EASE_OUT }
            }
            className="overflow-hidden"
          >
            <div className="divide-y divide-border border-t border-border">
              {rows.map((row) => (
                <div
                  key={row.id}
                  className="py-3 min-h-[52px] flex items-center justify-between gap-3"
                >
                  <div className="min-w-0 flex flex-col gap-0.5">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[15px] text-ink">
                      <span className="font-medium">{row.title}</span>
                      {row.mealPicker ? (
                        <Popover.Root
                          open={openMealPicker === row.mealPicker.slot}
                          onOpenChange={(o) =>
                            setOpenMealPicker(o ? row.mealPicker!.slot : null)
                          }
                        >
                          <Popover.Trigger asChild>
                            <ValueToken
                              selected={openMealPicker === row.mealPicker.slot}
                              className="hit text-[14px] tabular"
                              aria-label={`Ubah ${row.mealPicker.inputLabel.toLowerCase()} (${formatHour(row.mealPicker.hour)})`}
                            >
                              {formatHour(row.mealPicker.hour)}
                            </ValueToken>
                          </Popover.Trigger>
                          <Popover.Portal>
                            <Popover.Content
                              align="start"
                              sideOffset={8}
                              className="z-50 w-[min(280px,calc(100vw-32px))] rounded-[4px] bg-surface border border-border shadow-float p-4 flex flex-col gap-3"
                            >
                              <TimeInput
                                id={row.mealPicker.inputId}
                                label={row.mealPicker.inputLabel}
                                value={row.mealPicker.hour}
                                onChange={(h) => row.mealPicker!.setHour(h)}
                              />
                              <p className="text-[14px] text-ink-2 leading-[1.45]">
                                {row.mealPicker.hint}
                              </p>
                            </Popover.Content>
                          </Popover.Portal>
                        </Popover.Root>
                      ) : null}
                    </div>
                    <span className="text-[14px] text-ink-2 tabular leading-snug">
                      {row.detail}
                      {denied && reminders[row.id]
                        ? " · hanya di aplikasi"
                        : ""}
                    </span>
                  </div>

                  <Switch.Root
                    checked={reminders[row.id]}
                    onCheckedChange={(v) => handleToggle(row.id, v)}
                    aria-label={`Ingatkan: ${row.title}`}
                    className="hit w-12 h-7 rounded-full border border-ink-2/35 bg-band data-[state=checked]:bg-ink data-[state=checked]:border-ink shrink-0 relative cursor-pointer transition-colors"
                  >
                    <Switch.Thumb className="block w-5 h-5 rounded-full bg-ink-2 data-[state=checked]:bg-on-ink border border-transparent translate-x-1 data-[state=checked]:translate-x-6 transition-transform" />
                  </Switch.Root>
                </div>
              ))}
            </div>
            <p className="pt-3 border-t border-border text-[14px] text-ink-2">
              Bekerja selama tab CircaDay terbuka.
            </p>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Sheet penjelasan sebelum meminta izin notifikasi sistem (FRONTEND 8.1) */}
      <Sheet
        open={explainOpen}
        onOpenChange={setExplainOpen}
        title="Izinkan notifikasi?"
        description="CircaDay mengirim pengingat langsung dari browser ini tanpa server push."
      >
        <p className="text-[15px] text-ink-2 leading-[1.6]">
          Bekerja selama tab CircaDay terbuka, sesuai jam yang dihitung dari
          baterai dan jadwalmu. Kamu tetap bisa memakainya di dalam aplikasi
          walau notifikasi sistem dimatikan.
        </p>
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <Button variant="secondary" onClick={enableInAppOnly}>
            Di aplikasi saja
          </Button>
          <Button variant="primary" onClick={() => void grant()}>
            Izinkan notifikasi
          </Button>
        </div>
      </Sheet>
    </div>
  );
}
