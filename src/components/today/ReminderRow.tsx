"use client";

import * as Switch from "@radix-ui/react-switch";
import { Bell, ChevronDown } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { EASE_OUT } from "@/lib/motion";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Sheet } from "@/components/ui/Sheet";
import { Button } from "@/components/ui/Button";
import { useReminderStore, type ReminderKindId } from "@/lib/stores/reminderStore";
import { useStatusStore } from "@/lib/stores/statusStore";
import {
  REMINDER_KINDS,
  reminderDelayMs,
  type ReminderTargets,
} from "@/lib/liveEnergy";

/**
 * Baris "Ingatkan aku" (FR-36, P1 — FRONTEND 8.1):
 * 3 sakelar di zona LAKUKAN INI, satu store dengan /settings.
 * Sheet penjelasan dulu → Notification.requestPermission() → jadwal setTimeout lokal
 * dihitung ulang tiap hasil mesin berubah; hanya saat tab terbuka (jujur disebut di sheet).
 * Izin ditolak / API tidak ada → tanpa error, sakelar kembali mati.
 */
export function ReminderRow({ targets }: { targets: ReminderTargets }) {
  const reminders = useReminderStore((s) => s.reminders);
  const setReminder = useReminderStore((s) => s.setReminder);
  const showToast = useStatusStore((s) => s.showToast);

  const subscribeNoop = () => () => {};
  // Aman hidrasi: server & render pertama = false, setelah hidrasi = dukungan nyata
  const supported = useSyncExternalStore(
    subscribeNoop,
    () => typeof window !== "undefined" && "Notification" in window,
    () => false,
  );
  const [permission, setPermission] = useState<NotificationPermission | "unsupported">(
    "unsupported",
  );
  useEffect(() => {
    if (typeof window !== "undefined" && "Notification" in window) {
      const id = setTimeout(() => setPermission(Notification.permission), 0);
      return () => clearTimeout(id);
    }
  }, [supported]);
  const reduced = useReducedMotion();
  const [listOpen, setListOpen] = useState(false);
  const [explainOpen, setExplainOpen] = useState(false);
  const [pendingKind, setPendingKind] = useState<ReminderKindId | null>(null);
  const timersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  // Kirim notifikasi & jadwalkan ulang
  const fire = (id: ReminderKindId) => {
    const messages: Record<ReminderKindId, string> = {
      coffee: "Batas kopi terakhir tiba. Kopi lagi berarti tidurmu yang dibayar.",
      critical: "Energi di garis Kehabisan 30 menit lagi. Jeda singkat dulu, yuk.",
      screenOff: "Waktunya lepas layar sesuai target tidurmu.",
    };
    try {
      if ("Notification" in window && Notification.permission === "granted") {
        new Notification("CircaDay", { body: messages[id] });
      }
    } catch {
      // Tanpa error — izin bisa dicabut kapan saja
    }
    showToast(messages[id]);
    schedule(id);
  };

  const schedule = (id: ReminderKindId) => {
    if (timersRef.current[id]) clearTimeout(timersRef.current[id]);
    if (!reminders[id]) return;
    const delay = reminderDelayMs(id, targets, currentClockNow());
    if (delay === null || delay > 24 * 60 * 60 * 1000) return;
    timersRef.current[id] = setTimeout(() => fire(id), Math.max(1000, delay));
  };

  const currentClockNow = () => {
    const wib = new Date(Date.now() + 7 * 60 * 60 * 1000);
    return wib.getUTCHours() + wib.getUTCMinutes() / 60;
  };

  // Jadwal dihitung ulang tiap targets berubah / tab kembali
  useEffect(() => {
    const timers = timersRef.current;
    (Object.keys(timers) as ReminderKindId[]).forEach((id) => {
      if (timers[id]) clearTimeout(timers[id]);
    });
    if (!supported) return;
    (["coffee", "critical", "screenOff"] as ReminderKindId[]).forEach((id) => {
      if (reminders[id] && Notification.permission === "granted") schedule(id);
    });
    const onVisible = () => {
      if (document.visibilityState === "visible") {
        (["coffee", "critical", "screenOff"] as ReminderKindId[]).forEach((id) => {
          if (reminders[id] && Notification.permission === "granted") schedule(id);
        });
      } else {
        (Object.keys(timers) as ReminderKindId[]).forEach((id) => {
          if (timers[id]) clearTimeout(timers[id]);
        });
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      (Object.keys(timers) as ReminderKindId[]).forEach((id) => {
        if (timers[id]) clearTimeout(timers[id]);
      });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- schedule stabil (dibaca dari ref state)
  }, [targets, reminders, supported]);

  const activeCount = useMemo(
    () => Object.values(reminders).filter(Boolean).length,
    [reminders],
  );

  const handleToggle = (id: ReminderKindId, next: boolean) => {
    if (!next) {
      setReminder(id, false);
      if (timersRef.current[id]) clearTimeout(timersRef.current[id]);
      return;
    }
    if (!supported) return; // baris seharusnya disembunyikan, tapi aman
    if (Notification.permission === "granted") {
      setReminder(id, true);
      schedule(id);
    } else {
      setPendingKind(id);
      setExplainOpen(true);
    }
  };

  const grant = async () => {
    if (!pendingKind) return;
    try {
      const perm = await Notification.requestPermission();
      if (perm === "granted") {
        setPermission(perm);
        setReminder(pendingKind, true);
        schedule(pendingKind);
      } else {
        setPermission(perm);
        setReminder(pendingKind, false);
        showToast("Izin ditolak di browser.");
      }
    } catch {
      setReminder(pendingKind, false);
    }
    setExplainOpen(false);
    setPendingKind(null);
  };

  if (!supported) return null;

  return (
    <div
      className="pt-5 border-t border-border flex flex-col gap-3"
      data-reminder-row="true"
    >
      <button
        type="button"
        aria-expanded={listOpen}
        onClick={() => setListOpen((v) => !v)}
        className="btn-press flex items-center justify-between gap-3 text-left cursor-pointer w-full"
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
            <span className="block text-[16px] font-medium text-ink">Pengingat</span>
            <span className="block text-[14px] text-ink-2 tabular">
              {activeCount} dari {REMINDER_KINDS.length} aktif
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
            transition={reduced ? { duration: 0.01 } : { duration: 0.22, ease: EASE_OUT }}
            className="overflow-hidden"
          >
      <div className="divide-y divide-border border-t border-border">
        {REMINDER_KINDS.map((kind) => {
          const jam = kind.label(targets);
          const denied = permission === "denied";
          return (
            <div
              key={kind.id}
              className="py-3 flex items-center justify-between gap-3"
            >
              <span className="text-[15px] text-ink min-w-0">
                {jam}
                {denied && reminders[kind.id] ? (
                  <span className="text-[14px] text-ink-2">
                    {" "}
                    · Izin ditolak di browser.
                  </span>
                ) : null}
              </span>
              <Switch.Root
                checked={reminders[kind.id]}
                onCheckedChange={(v) => handleToggle(kind.id, v)}
                aria-label={`Ingatkan: ${jam}`}
                className="w-12 h-7 rounded-full border border-ink-2/35 bg-band data-[state=checked]:bg-ink data-[state=checked]:border-ink shrink-0 relative cursor-pointer transition-colors"
              >
                <Switch.Thumb className="block w-5 h-5 rounded-full bg-ink-2 data-[state=checked]:bg-on-ink border border-transparent translate-x-1 data-[state=checked]:translate-x-6 transition-transform" />
              </Switch.Root>
            </div>
          );
        })}
      </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Sheet penjelasan sebelum meminta izin (wajib FRONTEND 8.1) */}
      <Sheet
        open={explainOpen}
        onOpenChange={setExplainOpen}
        title="Izinkan notifikasi?"
        description="CircaDay akan mengirim notifikasi dari browser ini saja. Tidak ada server push."
      >
        <p className="text-[15px] text-ink-2 leading-[1.6]">
          Notifikasi hanya muncul saat tab CircaDay terbuka, sesuai jam yang
          dihitung dari bateraimu. Kamu bisa mematikannya kapan saja di sini.
        </p>
        <div className="flex items-center justify-between gap-6 pt-2">
          <Button
            variant="secondary"
            onClick={() => {
              setExplainOpen(false);
              setPendingKind(null);
            }}
          >
            Nanti saja
          </Button>
          <Button variant="primary" onClick={() => void grant()}>
            Izinkan notifikasi
          </Button>
        </div>
      </Sheet>

    </div>
  );
}
