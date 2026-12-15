"use client";

import * as Switch from "@radix-ui/react-switch";
import { Bell } from "lucide-react";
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

  const anyOn = useMemo(
    () => Object.values(reminders).some(Boolean),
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
      className="pt-5 border-t border-border flex flex-col gap-2.5"
      data-reminder-row="true"
    >
      <div className="flex items-start gap-3 min-w-0">
        <Bell
          size={22}
          strokeWidth={1.75}
          absoluteStrokeWidth
          className="text-ink shrink-0 mt-0.5"
          aria-hidden="true"
        />
        <div className="min-w-0">
          <h3 className="text-[17px] font-semibold tracking-[-0.01em] text-ink">
            Ingatkan aku
          </h3>
          <p className="text-[14px] text-ink-2">
            Notifikasi dari browser ini saja, saat tab CircaDay terbuka.
          </p>
        </div>
      </div>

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
                className="w-12 h-7 rounded-full border border-border bg-bg data-[state=checked]:bg-ink shrink-0 relative cursor-pointer transition-colors"
              >
                <Switch.Thumb className="block w-5 h-5 rounded-full bg-surface border border-border translate-x-1 data-[state=checked]:translate-x-6 transition-transform" />
              </Switch.Root>
            </div>
          );
        })}
      </div>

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

      {anyOn ? null : null}
    </div>
  );
}
