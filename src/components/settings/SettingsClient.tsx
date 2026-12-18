"use client";

import {
  AnimatePresence,
  motion,
  useReducedMotion,
} from "motion/react";
import * as Popover from "@radix-ui/react-popover";
import * as Switch from "@radix-ui/react-switch";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import { BitDivider } from "@/components/ambient/BitDivider";
import { AccountPanel } from "@/components/settings/AccountPanel";
import { Button } from "@/components/ui/Button";
import { Panel } from "@/components/ui/Panel";
import { RollingNumber } from "@/components/ui/RollingNumber";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { Sheet } from "@/components/ui/Sheet";
import { Slider } from "@/components/ui/Slider";
import { Stage } from "@/components/ui/Stage";
import { TimeInput } from "@/components/ui/TimeInput";
import { ValueToken } from "@/components/ui/ValueToken";
import { DEFAULT_SCENARIOS } from "@/lib/cms/fallback";
import { EASE_OUT } from "@/lib/motion";
import {
  type CaffeineSensitivity,
  type Chronotype,
  simulate,
} from "@/lib/engine/engine";
import { formatHour, formatNumberId } from "@/lib/format";
import { useLiveAmbientZone } from "@/lib/hooks/useLiveAmbientZone";
import { useDayStore } from "@/lib/stores/dayStore";
import {
  applyThemeToDocument,
  type ThemePreference,
  useProfileStore,
} from "@/lib/stores/profileStore";
import { useStatusStore } from "@/lib/stores/statusStore";
import { useReminderStore } from "@/lib/stores/reminderStore";
import { useTaskStore } from "@/lib/stores/taskStore";
import { useTourStore } from "@/lib/stores/tourStore";
import { createClient } from "@/lib/supabase/client";

const subscribeNoop = () => () => {};

const CHRONOTYPE_LABEL: Record<Chronotype, string> = {
  morning: "pagi",
  normal: "tengah",
  night: "malam",
};

const SENSITIVITY_LABEL: Record<CaffeineSensitivity, string> = {
  rendah: "rendah",
  normal: "normal",
  tinggi: "tinggi",
};

const JUMP_ITEMS = [
  { id: "profil-tubuh", label: "Profil tubuh" },
  { id: "ai-privasi", label: "AI dan privasi" },
  { id: "tampilan", label: "Tampilan" },
  { id: "akun", label: "Akun" },
  { id: "hapus-data", label: "Hapus data" },
] as const;

type OpenProfileToken = "chrono" | "sens" | "sleep" | null;

/**
 * Halaman `/settings` (FRONTEND.md 8.6 & DESIGN.md 12):
 * - Daftar loncat sticky 3/12 kiri (garis kiri 2px ink pada tautan aktif)
 * - Bintang: Kalimat profil interaktif (`ValueToken`, simpan otomatis) + pratinjau panggung live
 * - Transisi tema Siang ↔ Malam memakai GPU Radial Clip-Path View Transition (`applyThemeToDocument`).
 */
export function SettingsClient() {
  const router = useRouter();
  const reduced = useReducedMotion();
  const profile = useProfileStore();
  const ambientZone = useLiveAmbientZone("segar");
  const resetAllLogs = useDayStore((s) => s.resetAllLogs);
  const resetAllTasks = useTaskStore((s) => s.resetAllTasks);
  const user = useStatusStore((s) => s.user);
  const setUser = useStatusStore((s) => s.setUser);
  const setDemoMode = useStatusStore((s) => s.setDemoMode);
  const showToast = useStatusStore((s) => s.showToast);
  const reminders = useReminderStore((s) => s.reminders);
  const breakfastHour = useReminderStore((s) => s.breakfastHour);
  const lunchHour = useReminderStore((s) => s.lunchHour);
  const dinnerHour = useReminderStore((s) => s.dinnerHour);
  const setReminder = useReminderStore((s) => s.setReminder);
  const setBreakfastHour = useReminderStore((s) => s.setBreakfastHour);
  const setLunchHour = useReminderStore((s) => s.setLunchHour);
  const setDinnerHour = useReminderStore((s) => s.setDinnerHour);

  const [activeNav, setActiveNav] = useState<string>("profil-tubuh");
  const [openTok, setOpenTok] = useState<OpenProfileToken>(null);
  const supportsNotification = useSyncExternalStore(
    subscribeNoop,
    () => typeof window !== "undefined" && "Notification" in window,
    () => false,
  );
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [confirmWord, setConfirmWord] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Pratinjau hari contoh yang dihitung ulang otomatis saat profil berubah (FRONTEND 8.6 & DESIGN 12)
  const previewSim = useMemo(() => {
    const sample = DEFAULT_SCENARIOS[1]?.payload ?? DEFAULT_SCENARIOS[0].payload;
    return simulate({
      ...sample,
      chronotype: profile.chronotype,
      caffeineSensitivity: profile.caffeineSensitivity,
      targetSleepHours: profile.targetSleepHours,
    });
  }, [
    profile.chronotype,
    profile.caffeineSensitivity,
    profile.targetSleepHours,
  ]);

  // Catatan "profil sudah berubah" muncul setelah pengguna mengubah nilai pertama kali
  const [hasPreviewChanged, setHasPreviewChanged] = useState(false);
  const changedNow =
    profile.chronotype !== "normal" ||
    profile.caffeineSensitivity !== "normal" ||
    profile.targetSleepHours !== 8;
  const changedKey = changedNow ? "yes" : "no";
  const [seenChangeKey, setSeenChangeKey] = useState(changedKey);
  if (changedKey !== seenChangeKey) {
    setSeenChangeKey(changedKey);
    if (!hasPreviewChanged) setHasPreviewChanged(true);
  }

  const handleThemeChange = (
    next: ThemePreference,
    e?: React.MouseEvent<HTMLElement>,
  ) => {
    const origin = e ? { x: e.clientX, y: e.clientY } : undefined;
    const rawOff =
      typeof window !== "undefined"
        ? Number(window.localStorage.getItem("circaday:v1:screenOff") ?? "22")
        : 22;
    applyThemeToDocument(next, Number.isFinite(rawOff) ? rawOff : 22, {
      origin,
      onCommit: () => {
        flushSync(() => {
          useProfileStore.setState({ theme: next });
        });
      },
    });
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
    useTourStore.getState().reset();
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
    <div className="mx-auto w-full max-w-[1200px] px-4 md:px-6 lg:px-8 pt-6 lg:pt-10 pb-20">
      <div className="mb-8 flex flex-col gap-2">
        <h1 className="text-page-title text-ink">
          Pengaturan{" "}
          <span className="font-normal text-ink-2">profil &amp; privasi</span>
        </h1>
        <p className="text-[16px] text-ink-2 max-w-[56ch]">
          Semua perubahan profil dan tampilan tersimpan otomatis di perangkatmu.
          Ubah profil di bawah untuk langsung melihat dampaknya pada pratinjau
          baterai.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Kiri 8/12: seluruh form pengaturan */}
        <div className="lg:col-span-8 flex flex-col gap-8 min-w-0">
          {/* Mobile: daftar lompat horizontal */}
          <nav
            aria-label="Navigasi bagian pengaturan"
            className="lg:hidden -mx-4 px-4 overflow-x-auto scroll-quiet"
          >
            <div className="inline-flex items-center gap-1 border-b border-border min-w-full">
              {JUMP_ITEMS.map((item) => (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={() => setActiveNav(item.id)}
                  className={`px-3 py-2.5 text-[14px] whitespace-nowrap no-underline border-b-2 transition-colors ${
                    activeNav === item.id
                      ? "border-ink text-ink font-medium"
                      : "border-transparent text-ink-2 hover:text-ink"
                  }`}
                >
                  {item.label}
                </a>
              ))}
            </div>
          </nav>

          {/* 1. BINTANG: Kalimat profil interaktif (live di pratinjau kanan) */}
          <section id="profil-tubuh" aria-labelledby="h-profil" className="scroll-mt-24">
            <Panel
              ambient="idle"
              ambientZone={ambientZone}
              ambientSeed="settings-profile"
              className="flex flex-col gap-5"
            >
              <h2 id="h-profil" className="text-section-title text-ink">
                Profil tubuh{" "}
                <span className="font-normal text-ink-2">ketuk untuk ubah</span>
              </h2>

                  {/* Kalimat profil interaktif (FRONTEND 8.6 & DESIGN 12) */}
                  <p className="text-[18px] sm:text-[20px] leading-[1.85] text-ink">
                    Aku tipe{" "}
                    <span className="whitespace-nowrap">
                      <Popover.Root
                        open={openTok === "chrono"}
                        onOpenChange={(o) => setOpenTok(o ? "chrono" : null)}
                      >
                        <Popover.Trigger asChild>
                          <ValueToken selected={openTok === "chrono"}>
                            {CHRONOTYPE_LABEL[profile.chronotype]}
                          </ValueToken>
                        </Popover.Trigger>
                        <Popover.Portal>
                          <Popover.Content
                            align="start"
                            sideOffset={8}
                            collisionPadding={12}
                            className="z-50 w-[300px] max-w-[calc(100vw-24px)] rounded-[4px] bg-surface border border-border shadow-float p-4 flex flex-col gap-3"
                          >
                            <span className="text-[14px] font-medium text-ink">
                              Tipe ritme harian
                            </span>
                            <SegmentedControl<Chronotype>
                              ariaLabel="Tipe ritme harian"
                              value={profile.chronotype}
                              onChange={(v) => {
                                profile.updateProfile({ chronotype: v });
                              }}
                              options={[
                                { value: "morning", label: "Pagi" },
                                { value: "normal", label: "Tengah" },
                                { value: "night", label: "Malam" },
                              ]}
                            />
                            <p className="text-[14px] text-ink-2">
                              Menggeser jam penurunan energi siang dan malam.
                            </p>
                          </Popover.Content>
                        </Popover.Portal>
                      </Popover.Root>
                      ,
                    </span>{" "}
                    sensitivitas kafeinku{" "}
                    <span className="whitespace-nowrap">
                      <Popover.Root
                        open={openTok === "sens"}
                        onOpenChange={(o) => setOpenTok(o ? "sens" : null)}
                      >
                        <Popover.Trigger asChild>
                          <ValueToken selected={openTok === "sens"}>
                            {SENSITIVITY_LABEL[profile.caffeineSensitivity]}
                          </ValueToken>
                        </Popover.Trigger>
                        <Popover.Portal>
                          <Popover.Content
                            align="start"
                            sideOffset={8}
                            collisionPadding={12}
                            className="z-50 w-[300px] max-w-[calc(100vw-24px)] rounded-[4px] bg-surface border border-border shadow-float p-4 flex flex-col gap-3"
                          >
                            <span className="text-[14px] font-medium text-ink">
                              Sensitivitas kafein
                            </span>
                            <SegmentedControl<CaffeineSensitivity>
                              ariaLabel="Sensitivitas kafein"
                              value={profile.caffeineSensitivity}
                              onChange={(v) => {
                                profile.updateProfile({
                                  caffeineSensitivity: v,
                                });
                              }}
                              options={[
                                { value: "rendah", label: "Rendah" },
                                { value: "normal", label: "Normal" },
                                { value: "tinggi", label: "Tinggi" },
                              ]}
                            />
                            <p className="text-[14px] text-ink-2">
                              Memengaruhi waktu paruh kafein &amp; batas kopi
                              soremu.
                            </p>
                          </Popover.Content>
                        </Popover.Portal>
                      </Popover.Root>
                      ,
                    </span>{" "}
                    dan aku butuh tidur{" "}
                    <span className="whitespace-nowrap">
                      <Popover.Root
                        open={openTok === "sleep"}
                        onOpenChange={(o) => setOpenTok(o ? "sleep" : null)}
                      >
                        <Popover.Trigger asChild>
                          <ValueToken selected={openTok === "sleep"}>
                            {formatNumberId(
                              profile.targetSleepHours,
                              profile.targetSleepHours % 1 === 0 ? 0 : 1,
                            )}{" "}
                            jam
                          </ValueToken>
                        </Popover.Trigger>
                        <Popover.Portal>
                          <Popover.Content
                            align="start"
                            sideOffset={8}
                            collisionPadding={12}
                            className="z-50 w-[300px] max-w-[calc(100vw-24px)] rounded-[4px] bg-surface border border-border shadow-float p-4 flex flex-col gap-3"
                          >
                            <Slider
                              id="set-target-sleep"
                              label="Target tidur harian"
                              valueText={`${formatNumberId(profile.targetSleepHours)} jam`}
                              value={profile.targetSleepHours}
                              min={5}
                              max={10}
                              step={0.5}
                              minLabel="5 jam"
                              maxLabel="10 jam"
                              onChange={(v) =>
                                profile.updateProfile({ targetSleepHours: v })
                              }
                            />
                          </Popover.Content>
                        </Popover.Portal>
                      </Popover.Root>
                      .
                    </span>
                  </p>

                <p className="text-[14px] text-ink-2 pt-3 border-t border-border">
                  Tersimpan otomatis. Ubah salah satu nilai untuk melihat
                  pergeseran kurva pada pratinjau baterai.
                </p>
            </Panel>
          </section>

          <BitDivider zone={ambientZone} variant="ruler" className="!px-0 my-1" />

          {/* 2. AI & Privasi + 3. Tampilan */}
          <div className="flex flex-col gap-6">
            <Panel
              id="ai-privasi"
              ambient="idle"
              ambientZone={ambientZone}
              ambientSeed="settings-ai-privacy"
              className="scroll-mt-24"
            >
              <div className="flex flex-col gap-4">
                <h2 className="text-section-title text-ink">
                  AI dan <span className="font-normal text-ink-2">privasi</span>
                </h2>

                <div className="flex items-start justify-between gap-4">
                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor="sw-journal-ai"
                      className="text-[15px] font-medium text-ink cursor-pointer"
                    >
                      Sertakan catatan harian saat meminta saran AI
                    </label>
                    <p className="text-[14px] text-ink-2 leading-[1.55]">
                      Bawaan nonaktif. Jika dinyalakan, teks catatan harianmu
                      ikut dikirim saat meminta saran harian dan tidak pernah
                      disimpan di log server.
                    </p>
                  </div>

                  <Switch.Root
                    id="sw-journal-ai"
                    aria-label="Sertakan catatan harian saat meminta saran AI"
                    checked={profile.includeJournalInAi}
                    onCheckedChange={(checked) => {
                      profile.updateProfile({ includeJournalInAi: checked });
                      showToast(
                        checked
                          ? "Catatan harian akan disertakan saat meminta saran."
                          : "Catatan harian tetap di perangkatmu saja.",
                      );
                    }}
                    className="hit w-12 h-7 rounded-full border border-ink-2/35 bg-band data-[state=checked]:bg-ink data-[state=checked]:border-ink shrink-0 relative cursor-pointer transition-colors"
                  >
                    <Switch.Thumb className="block w-5 h-5 rounded-full bg-ink-2 data-[state=checked]:bg-on-ink border border-transparent translate-x-1 data-[state=checked]:translate-x-6 transition-transform" />
                  </Switch.Root>
                </div>

                <p className="text-[14px] text-ink-2 pt-2 border-t border-border">
                  <Link href="/privacy" className="text-ink link-clean">
                    Baca penjelasan lengkap aliran data di halaman Privasi
                  </Link>
                </p>
              </div>
            </Panel>

            {/* 3. Tampilan / Tema malam (FR-35 + GPU Radial View Transition) */}
            <Panel
              id="tampilan"
              ambient="idle"
              ambientZone={ambientZone}
              ambientSeed="settings-theme"
              className="scroll-mt-24"
            >
              <div className="flex flex-col gap-4">
                <h2 className="text-section-title text-ink">
                  Tampilan <span className="font-normal text-ink-2">tema</span>
                </h2>

                <fieldset className="flex flex-col gap-2">
                  <legend className="text-[15px] font-medium text-ink">
                    Tema warna
                  </legend>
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
                        onClick={(e) => handleThemeChange(opt.value, e)}
                        className={`min-h-12 px-3 rounded-[4px] border text-[14px] cursor-pointer btn-press transition-colors ${
                          profile.theme === opt.value
                            ? "bg-ink text-on-ink border-ink font-medium"
                            : "bg-surface text-ink border-border hover:border-ink-2"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </fieldset>
              </div>
            </Panel>

            {/* 4. Pengingat (FR-36, P1) — tiga sakelar, satu store dengan baris "Ingatkan aku" di /hari-ini */}
            {supportsNotification ? (
              <Panel
                id="pengingat"
                ambient="idle"
                ambientZone={ambientZone}
                ambientSeed="settings-reminders"
                className="scroll-mt-24"
              >
                <div className="flex flex-col gap-4">
                  <h2 className="text-section-title text-ink">Pengingat</h2>
                  <p className="text-[14px] text-ink-2">
                    Notifikasi dari browser ini saja, saat tab CircaDay terbuka.
                    Jamnya mengikuti hasil mesin hari ini.
                  </p>
                  <div className="divide-y divide-border border-t border-border">
                    {(
                      [
                        { id: "coffee", label: "Batas kopi" },
                        { id: "critical", label: "Sebelum Kehabisan" },
                        { id: "screenOff", label: "Lepas layar" },
                        { id: "breakfast", label: "Sarapan" },
                        { id: "lunch", label: "Makan siang" },
                        { id: "dinner", label: "Makan malam" },
                        { id: "taskStart", label: "Mulai tugas berat" },
                        { id: "nap", label: "Saran tidur siang" },
                      ] as const
                    ).map((item) => (
                      <div
                        key={item.id}
                        className="py-3 min-h-[52px] flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0 flex flex-col gap-1">
                          <span className="text-[15px] text-ink">{item.label}</span>
                          {item.id === "breakfast" ? (
                            <div className="max-w-[160px] pt-1">
                              <TimeInput
                                id="set-rem-breakfast-time"
                                label="Jam sarapan"
                                value={breakfastHour}
                                onChange={(h) => setBreakfastHour(h)}
                              />
                            </div>
                          ) : item.id === "lunch" ? (
                            <div className="max-w-[160px] pt-1">
                              <TimeInput
                                id="set-rem-lunch-time"
                                label="Jam makan siang"
                                value={lunchHour}
                                onChange={(h) => setLunchHour(h)}
                              />
                            </div>
                          ) : item.id === "dinner" ? (
                            <div className="max-w-[160px] pt-1">
                              <TimeInput
                                id="set-rem-dinner-time"
                                label="Jam makan malam"
                                value={dinnerHour}
                                onChange={(h) => setDinnerHour(h)}
                              />
                            </div>
                          ) : null}
                        </div>
                        <Switch.Root
                          id={`sw-rem-${item.id}`}
                          checked={reminders[item.id]}
                          aria-label={`Ingatkan: ${item.label}`}
                          onCheckedChange={async (checked) => {
                            if (checked && Notification.permission === "default") {
                              const perm = await Notification.requestPermission();
                              if (perm !== "granted") {
                                showToast(
                                  "Izin notifikasi sistem ditolak. Pengingat tetap aktif di aplikasi.",
                                );
                              }
                            }
                            setReminder(item.id, checked);
                          }}
                          className="hit w-12 h-7 rounded-full border border-ink-2/35 bg-band data-[state=checked]:bg-ink data-[state=checked]:border-ink shrink-0 relative cursor-pointer transition-colors"
                        >
                          <Switch.Thumb className="block w-5 h-5 rounded-full bg-ink-2 data-[state=checked]:bg-on-ink border border-transparent translate-x-1 data-[state=checked]:translate-x-6 transition-transform" />
                        </Switch.Root>
                      </div>
                    ))}
                  </div>
                  <p className="text-[14px] text-ink-2 pt-2 border-t border-border">
                    Bekerja selama tab CircaDay terbuka. Atur cepat juga dari zona Lakukan ini di halaman Hari ini.
                  </p>
                </div>
              </Panel>
            ) : null}

            {/* Tur Betra: bisa diulang kapan saja */}
            <div className="flex items-center justify-between gap-4 py-1">
              <div className="min-w-0">
                <p className="text-[16px] font-medium text-ink">Tur Betra</p>
                <p className="text-[14px] text-ink-2">Kenalan lagi dengan fitur utama (±30 detik).</p>
              </div>
              <Button
                variant="secondary"
                onClick={() => {
                  useTourStore.getState().finish();
                  router.push("/hari-ini");
                  setTimeout(() => useTourStore.getState().start(), 900);
                }}
                className="shrink-0"
              >
                Ulangi tur
              </Button>
            </div>

            {/* 5. Akun & Edit Akun (FRONTEND.md 8.6.1) */}
            <div className="scroll-mt-24">
              <AccountPanel />
            </div>

            <BitDivider zone={ambientZone} variant="horizon" className="!px-0 my-1" />

            {/* 6. Hapus data (FR-42) — terpisah di paling bawah */}
            <div className="mt-4 scroll-mt-24">
              <Panel id="hapus-data" title="Hapus semua data">
                <p className="text-[15px] text-ink-2 mb-4 leading-[1.6]">
                  {user
                    ? "Menghapus seluruh riwayat, daftar tugas, profil, dan akunmu secara permanen dari server maupun perangkat ini."
                    : "Menghapus seluruh riwayat check-in, kafein, tugas, dan pengaturan dari browser ini."}
                </p>
                <Button
                  variant="danger"
                  onClick={() => setDeleteOpen(true)}
                  className="!rounded-[4px]"
                >
                  Hapus semua data
                </Button>
              </Panel>
            </div>
          </div>
        </div>

        {/* Kanan 4/12: pratinjau panggung live sticky */}
        <aside className="lg:col-span-4 lg:sticky lg:top-24">
          <Stage
            ariaLabel="Pratinjau baterai untuk profil tubuhmu"
            className="flex flex-col justify-between gap-5 !p-5 sm:!p-6"
          >
            <div className="flex flex-col gap-1">
              <span className="text-[14px] text-on-stage-2">
                Pratinjau hari yang sama
              </span>
              <div className="flex items-baseline gap-2.5 tabular">
                <span className="font-display font-bold text-[44px] leading-none text-on-stage">
                  <RollingNumber
                    value={String(Math.round(previewSim.energyAtBed))}
                    unit="%"
                  />
                </span>
                <span className="text-[15px] text-on-stage-2">saat tidur</span>
              </div>
            </div>

            <div
              role="img"
              aria-label={`Pratinjau 24 jam, energi saat tidur ${Math.round(previewSim.energyAtBed)}%`}
              className="flex items-center gap-1"
            >
              <div className="flex-1 h-14 rounded-[4px] bg-stage-well border border-stage-line p-1.5 flex gap-[2px]">
                {previewSim.rows.map((r) => {
                  const cls =
                    r.phase === "sleep"
                      ? "cell-sleep-hatch"
                      : r.zone === "Puncak"
                        ? "bg-stage-segar cell-sheen"
                        : r.zone === "Stabil"
                          ? "bg-stage-cukup cell-sheen"
                          : r.zone === "Rendah"
                            ? "bg-stage-lelah cell-sheen"
                            : "bg-accent cell-sheen";
                  return (
                    <span
                      key={r.h}
                      className={`relative overflow-hidden flex-1 h-full rounded-[2px] transition-colors duration-200 ${cls}`}
                    />
                  );
                })}
              </div>
              <span
                aria-hidden="true"
                className="w-1.5 h-6 rounded-r-[2px] bg-on-stage-2/80 shrink-0"
              />
            </div>

            <dl className="grid grid-cols-2 gap-x-3 gap-y-4 pt-3 border-t border-stage-line text-[14px] tabular">
              <div>
                <dt className="text-on-stage-2">Batas kopi</dt>
                <dd className="text-[16px] font-medium text-on-stage">
                  {formatHour(previewSim.caffeineCutoff)}
                </dd>
              </div>
              <div>
                <dt className="text-on-stage-2">Siap tidur nyenyak</dt>
                <dd className="text-[16px] font-medium text-on-stage">
                  <RollingNumber
                    value={String(Math.round(previewSim.sleepReadiness))}
                  />
                  <span className="text-[14px] text-on-stage-2 font-normal">/100</span>
                </dd>
              </div>
              <div>
                <dt className="text-on-stage-2">Rata-rata energi</dt>
                <dd className="text-[16px] font-medium text-on-stage">
                  <RollingNumber
                    value={String(Math.round(previewSim.avgEnergy))}
                    unit="%"
                  />
                </dd>
              </div>
              <div>
                <dt className="text-on-stage-2">Paruh waktu kafein</dt>
                <dd className="text-[16px] font-medium text-on-stage">
                  {formatNumberId(previewSim.halfLifeEff, 1)} jam
                </dd>
              </div>
            </dl>

            <div className="rounded-[4px] bg-stage-well border border-stage-line px-3.5 py-2.5 text-[14px] text-on-stage-2 leading-[1.5]">
              Profil aktif:{" "}
              <span className="text-on-stage font-medium">
                tipe {CHRONOTYPE_LABEL[profile.chronotype]} · kafein{" "}
                {SENSITIVITY_LABEL[profile.caffeineSensitivity]} · target{" "}
                {formatNumberId(profile.targetSleepHours, 1)} jam
              </span>
            </div>

            <AnimatePresence initial={false}>
              {hasPreviewChanged ? (
                <motion.p
                  key="preview-note"
                  initial={reduced ? false : { opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={reduced ? undefined : { opacity: 0, height: 0 }}
                  transition={
                    reduced ? { duration: 0.01 } : { duration: 0.24, ease: EASE_OUT }
                  }
                  className="overflow-hidden text-[14px] text-on-stage-2 leading-[1.5] border-t border-stage-line pt-3"
                >
                  Perubahan profil sudah ikut dihitung di halaman Hari ini —
                  pratinjau ini memakai hari contoh dengan profil barumu.
                </motion.p>
              ) : null}
            </AnimatePresence>
          </Stage>
        </aside>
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
                className="h-12 rounded-[4px] border border-border bg-surface px-3.5 text-[16px] sm:text-[15px] text-ink"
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
