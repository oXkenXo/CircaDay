"use client";

import * as Switch from "@radix-ui/react-switch";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { AccountPanel } from "@/components/settings/AccountPanel";
import { Button } from "@/components/ui/Button";
import { Panel } from "@/components/ui/Panel";
import { Sheet } from "@/components/ui/Sheet";
import { Slider } from "@/components/ui/Slider";
import type { CaffeineSensitivity, Chronotype } from "@/lib/engine/engine";
import { formatNumberId } from "@/lib/format";
import { useDayStore } from "@/lib/stores/dayStore";
import {
  type ThemePreference,
  useProfileStore,
} from "@/lib/stores/profileStore";
import { useStatusStore } from "@/lib/stores/statusStore";
import { useTaskStore } from "@/lib/stores/taskStore";
import { createClient } from "@/lib/supabase/client";

const subscribeNoop = () => () => {};

export function SettingsClient() {
  const router = useRouter();
  const profile = useProfileStore();
  const resetAllLogs = useDayStore((s) => s.resetAllLogs);
  const resetAllTasks = useTaskStore((s) => s.resetAllTasks);
  const user = useStatusStore((s) => s.user);
  const setUser = useStatusStore((s) => s.setUser);
  const setDemoMode = useStatusStore((s) => s.setDemoMode);
  const showToast = useStatusStore((s) => s.showToast);

  const [chronotype, setChronotype] = useState<Chronotype>(profile.chronotype);
  const [sensitivity, setSensitivity] = useState<CaffeineSensitivity>(
    profile.caffeineSensitivity,
  );
  const [targetSleep, setTargetSleep] = useState(profile.targetSleepHours);
  const supportsNotification = useSyncExternalStore(
    subscribeNoop,
    () => typeof window !== "undefined" && "Notification" in window,
    () => false,
  );
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [confirmWord, setConfirmWord] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    profile.updateProfile({
      chronotype,
      caffeineSensitivity: sensitivity,
      targetSleepHours: targetSleep,
    });
    showToast("Profil tubuh tersimpan.");
  };

  const handleDeleteAll = async (e: React.FormEvent) => {
    e.preventDefault();
    setDeleteError(null);

    if (user) {
      if (confirmWord !== "HAPUS") {
        setDeleteError("Ketik HAPUS dengan huruf besar untuk mengonfirmasi.");
        return;
      }
      setDeleting(true);
      try {
        const res = await fetch("/api/user/data", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ confirm: "HAPUS" }),
        });
        if (!res.ok) {
          const json = (await res.json().catch(() => null)) as {
            error?: { message?: string };
          } | null;
          setDeleteError(
            json?.error?.message ?? "Gagal menghapus akun. Coba lagi nanti.",
          );
          setDeleting(false);
          return;
        }
        try {
          const supabase = createClient();
          await supabase.auth.signOut();
        } catch {
          // Abaikan
        }
        setUser(null);
      } catch {
        setDeleteError("Sedang offline. Coba lagi saat tersambung.");
        setDeleting(false);
        return;
      }
    }

    resetAllLogs();
    resetAllTasks();
    profile.resetProfile();
    setDemoMode(false);
    try {
      window.sessionStorage.clear();
    } catch {
      // Abaikan
    }
    setDeleting(false);
    setDeleteOpen(false);
    setConfirmWord("");
    showToast("Semua data sudah dihapus.");
    router.push("/hari-ini");
  };

  return (
    <div className="mx-auto max-w-[640px] px-4 md:px-6 pt-8 lg:pt-12 flex flex-col gap-6">
      <h1 className="text-page-title text-ink">Pengaturan</h1>

      {/* 1. Profil tubuh (FR-09) */}
      <Panel id="profil-tubuh" title="Profil tubuh">
        <form onSubmit={handleSaveProfile} className="flex flex-col gap-5">
          <fieldset className="flex flex-col gap-2">
            <legend className="text-[15px] font-medium text-ink">
              Tipe ritme harian
            </legend>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { value: "morning", label: "Pagi" },
                  { value: "normal", label: "Tengah" },
                  { value: "night", label: "Malam" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={chronotype === opt.value}
                  data-text={opt.label}
                  onClick={() => setChronotype(opt.value)}
                  className={`tab-stable h-12 rounded-[10px] border text-[15px] cursor-pointer btn-press ${
                    chronotype === opt.value
                      ? "bg-ink text-on-ink border-ink font-medium"
                      : "bg-surface text-ink border-border"
                  }`}
                >
                  <span>{opt.label}</span>
                </button>
              ))}
            </div>
            <p className="text-[14px] text-ink-2">
              Menggeser jam penurunan energi siang dan malam sesuai kebiasaan tubuhmu.
            </p>
          </fieldset>

          <fieldset className="flex flex-col gap-2">
            <legend className="text-[15px] font-medium text-ink">
              Sensitivitas kafein
            </legend>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { value: "rendah", label: "Rendah" },
                  { value: "normal", label: "Normal" },
                  { value: "tinggi", label: "Tinggi" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={sensitivity === opt.value}
                  data-text={opt.label}
                  onClick={() => setSensitivity(opt.value)}
                  className={`tab-stable h-12 rounded-[10px] border text-[15px] cursor-pointer btn-press ${
                    sensitivity === opt.value
                      ? "bg-ink text-on-ink border-ink font-medium"
                      : "bg-surface text-ink border-border"
                  }`}
                >
                  <span>{opt.label}</span>
                </button>
              ))}
            </div>
          </fieldset>

          <Slider
            id="set-target-sleep"
            label="Target tidur harian"
            valueText={`${formatNumberId(targetSleep)} jam`}
            value={targetSleep}
            min={5}
            max={10}
            step={0.5}
            minLabel="5 jam"
            maxLabel="10 jam"
            onChange={setTargetSleep}
          />

          <div>
            <Button type="submit" variant="primary">
              Simpan profil
            </Button>
          </div>
        </form>
      </Panel>

      {/* 2. AI & Privasi (FR-08) */}
      <Panel id="ai-privasi" title="AI dan privasi">
        <div className="flex items-start justify-between gap-4">
          <div className="flex flex-col gap-1">
            <label
              htmlFor="sw-journal-ai"
              className="text-[15px] font-medium text-ink cursor-pointer"
            >
              Sertakan catatan harian saat meminta saran{" "}
              <abbr className="acronym">AI</abbr>
            </label>
            <p className="text-[14px] text-ink-2">
              Bawaan nonaktif. Jika dinyalakan, teks catatan harianmu ikut dikirim saat meminta saran harian dan tidak pernah disimpan di log server.
            </p>
          </div>

          <Switch.Root
            id="sw-journal-ai"
            checked={profile.includeJournalInAi}
            onCheckedChange={(checked) => {
              profile.updateProfile({ includeJournalInAi: checked });
              showToast(
                checked
                  ? "Catatan harian akan disertakan saat meminta saran."
                  : "Catatan harian tetap di perangkatmu saja.",
              );
            }}
            className="w-12 h-7 rounded-full border border-border bg-bg data-[state=checked]:bg-ink shrink-0 relative cursor-pointer transition-colors"
          >
            <Switch.Thumb className="block w-5 h-5 rounded-full bg-surface border border-border translate-x-1 data-[state=checked]:translate-x-6 transition-transform" />
          </Switch.Root>
        </div>

        <p className="text-[14px] text-ink-2 mt-4">
          <Link href="/privacy" className="text-ink link-clean">
            Baca penjelasan lengkap aliran data di halaman Privasi
          </Link>
        </p>
      </Panel>

      {/* 3. Tampilan / Tema malam (FR-35) */}
      <Panel id="tampilan" title="Tampilan">
        <fieldset className="flex flex-col gap-2">
          <legend className="text-[15px] font-medium text-ink">Tema warna</legend>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {(
              [
                { value: "light", label: "Siang" },
                { value: "dark", label: "Malam" },
                { value: "auto", label: "Otomatis setelah HP off" },
              ] as { value: ThemePreference; label: string }[]
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                aria-pressed={profile.theme === opt.value}
                onClick={() => profile.updateProfile({ theme: opt.value })}
                className={`min-h-12 px-3 rounded-[10px] border text-[14px] cursor-pointer btn-press ${
                  profile.theme === opt.value
                    ? "bg-ink text-on-ink border-ink font-medium"
                    : "bg-surface text-ink border-border"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </fieldset>
      </Panel>

      {/* 4. Pengingat (FR-36) */}
      {supportsNotification ? (
        <Panel id="pengingat" title="Pengingat">
          <div className="flex items-start justify-between gap-4">
            <div className="flex flex-col gap-1">
              <label
                htmlFor="sw-reminders"
                className="text-[15px] font-medium text-ink cursor-pointer"
              >
                Ingatkan batas kopi dan jam HP off
              </label>
              <p className="text-[14px] text-ink-2">
                Notifikasi lokal dari browser saat mendekati batas kopi atau HP off.
              </p>
            </div>
            <Switch.Root
              id="sw-reminders"
              checked={profile.remindersEnabled}
              onCheckedChange={async (checked) => {
                if (checked && Notification.permission === "default") {
                  const perm = await Notification.requestPermission();
                  if (perm !== "granted") {
                    showToast("Izin notifikasi belum diaktifkan di browser.");
                    return;
                  }
                }
                profile.updateProfile({ remindersEnabled: checked });
              }}
              className="w-12 h-7 rounded-full border border-border bg-bg data-[state=checked]:bg-ink shrink-0 relative cursor-pointer transition-colors"
            >
              <Switch.Thumb className="block w-5 h-5 rounded-full bg-surface border border-border translate-x-1 data-[state=checked]:translate-x-6 transition-transform" />
            </Switch.Root>
          </div>
        </Panel>
      ) : null}

      {/* 5. Akun & Edit Akun (FRONTEND.md 8.6.1) */}
      <AccountPanel />

      {/* 6. Hapus data (FR-42) — terpisah 64px di paling bawah */}
      <div className="mt-10">
        <Panel id="hapus-data" title="Hapus semua data">
          <p className="text-[15px] text-ink-2 mb-4">
            {user
              ? "Menghapus seluruh riwayat, daftar tugas, profil, dan akunmu secara permanen dari server maupun perangkat ini."
              : "Menghapus seluruh riwayat check-in, kafein, tugas, dan pengaturan dari browser ini."}
          </p>
          <Button variant="danger" onClick={() => setDeleteOpen(true)}>
            Hapus semua data
          </Button>
        </Panel>
      </div>

      {/* Dialog konfirmasi hapus data */}
      <Sheet
        open={deleteOpen}
        onOpenChange={(open) => {
          setDeleteOpen(open);
          if (!open) {
            setConfirmWord("");
            setDeleteError(null);
          }
        }}
        title="Hapus semua data permanen?"
        description="Tindakan ini tidak dapat dibatalkan."
      >
        <form onSubmit={handleDeleteAll} className="flex flex-col gap-4">
          {user ? (
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="confirm-hapus"
                className="text-[15px] font-medium text-ink"
              >
                Ketik HAPUS untuk mengonfirmasi
              </label>
              <input
                id="confirm-hapus"
                type="text"
                value={confirmWord}
                onChange={(e) => {
                  setConfirmWord(e.target.value);
                  setDeleteError(null);
                }}
                placeholder="HAPUS"
                className="h-12 rounded-[10px] border border-border bg-surface px-3 text-[15px] text-ink"
              />
            </div>
          ) : (
            <p className="text-[15px] text-ink-2">
              Semua data lokal di browser ini akan dikosongkan.
            </p>
          )}

          {deleteError ? (
            <p className="text-[14px] text-accent-text" role="alert">
              {deleteError}
            </p>
          ) : null}

          <div className="flex items-center justify-between gap-6 pt-2">
            <Button variant="secondary" onClick={() => setDeleteOpen(false)}>
              Batal
            </Button>
            <Button
              type="submit"
              variant="danger"
              loading={deleting}
              loadingText="Menghapus…"
            >
              Hapus permanen
            </Button>
          </div>
        </form>
      </Sheet>
    </div>
  );
}
