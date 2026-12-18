"use client";

import { useTourStore } from "@/lib/stores/tourStore";
import { Eye, EyeOff } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { AccentVector } from "@/components/ui/AccentVector";
import { Button } from "@/components/ui/Button";
import { LandscapeBackdrop } from "@/components/ui/LandscapeBackdrop";
import { Panel } from "@/components/ui/Panel";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { EASE_OUT } from "@/lib/motion";
import { shiftIsoDate, todayIsoWib } from "@/lib/format";
import { trackActivity } from "@/lib/activityLog";
import { useDayStore } from "@/lib/stores/dayStore";
import { useProfileStore } from "@/lib/stores/profileStore";
import { useStatusStore } from "@/lib/stores/statusStore";
import { useTaskStore } from "@/lib/stores/taskStore";
import { createClient } from "@/lib/supabase/client";

/**
 * Halaman `/auth` (FR-02, FR-04, G2: bersih tanpa tokoh):
 * - Split 5/7 di desktop: kiri keterangan akun opsional & jaminan privasi; kanan panel Masuk/Daftar + Masuk sebagai juri.
 */
export function AuthClient() {
  const router = useRouter();
  const reduced = useReducedMotion();
  const [tab, setTab] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const errorRef = useRef<HTMLParagraphElement | null>(null);

  const logs = useDayStore((s) => s.logs);
  const replaceAllLogs = useDayStore((s) => s.replaceAllLogs);
  const tasks = useTaskStore((s) => s.tasks);
  const replaceAllTasks = useTaskStore((s) => s.replaceAllTasks);
  const localDisplayName = useProfileStore((s) => s.displayName);
  const updateProfile = useProfileStore((s) => s.updateProfile);
  const setUser = useStatusStore((s) => s.setUser);
  const setSyncStatus = useStatusStore((s) => s.setSyncStatus);
  const markSyncedNow = useStatusStore((s) => s.markSyncedNow);
  const showToast = useStatusStore((s) => s.showToast);

  const focusError = (msg: string) => {
    setErrorMsg(msg);
    requestAnimationFrame(() => errorRef.current?.focus());
  };

  const syncLocalGuestData = async () => {
    const logList = Object.values(logs);
    const hasLocal = logList.length > 0 || tasks.length > 0;

    try {
      setSyncStatus("syncing");
      if (hasLocal) {
        const res = await fetch("/api/logs/daily", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            logs: logList.slice(-31),
            tasks: tasks.slice(-200),
          }),
        });
        if (!res.ok) {
          setSyncStatus("error");
          return;
        }
      }

      // Tarik juga riwayat 30 hari terakhir dari cloud agar akun lama di perangkat baru langsung terisi
      const today = todayIsoWib();
      const from = shiftIsoDate(today, -30);
      const pullRes = await fetch(
        `/api/logs/daily?from=${encodeURIComponent(from)}&to=${encodeURIComponent(today)}`,
      );
      if (pullRes.ok) {
        const pulled = (await pullRes.json()) as {
          logs?: Record<string, unknown>[];
          tasks?: Record<string, unknown>[];
        };
        if (Array.isArray(pulled.logs) && pulled.logs.length > 0) {
          const nextMap = { ...logs };
          for (const item of pulled.logs) {
            const logDate = String(item.log_date ?? "");
            if (logDate) {
              nextMap[logDate] = item as unknown as (typeof logs)[string];
            }
          }
          replaceAllLogs(nextMap, true);
        }
        if (Array.isArray(pulled.tasks) && pulled.tasks.length > 0) {
          replaceAllTasks(pulled.tasks as unknown as typeof tasks);
        }
      }
      markSyncedNow();
      if (hasLocal) {
        showToast("Data di perangkat ini sudah disimpan ke akunmu.");
      }
    } catch {
      setSyncStatus("error");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!email.trim() || !password) {
      focusError("Email dan kata sandi wajib diisi.");
      return;
    }
    if (tab === "register" && password.length < 8) {
      focusError("Kata sandi minimal 8 karakter.");
      return;
    }

    setSubmitting(true);
    try {
      const supabase = createClient();
      if (tab === "login") {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error || !data.user) {
          trackActivity({
            event: "auth.login_failed",
            route: "/auth",
            status: "DENIED",
            method: "password",
          });
          focusError("Email atau kata sandi salah.");
          setSubmitting(false);
          return;
        }
        const { data: profile } = await supabase
          .from("profiles")
          .select("role, full_name")
          .eq("id", data.user.id)
          .maybeSingle();
        const role =
          profile?.role === "admin" || profile?.role === "demo_admin"
            ? profile.role
            : "user";
        let resolvedName =
          typeof profile?.full_name === "string"
            ? profile.full_name.trim()
            : "";

        if (!resolvedName && localDisplayName.trim()) {
          resolvedName = localDisplayName.trim();
          await supabase
            .from("profiles")
            .update({ full_name: resolvedName })
            .eq("id", data.user.id);
        } else if (resolvedName) {
          updateProfile({ displayName: resolvedName });
        }

        setUser({
          id: data.user.id,
          email: data.user.email ?? email.trim(),
          fullName: resolvedName,
          role,
        });
        await syncLocalGuestData();
        trackActivity({
          event: "auth.login",
          route: "/auth",
          status: "OK",
          method: "password",
        });
        if (resolvedName) {
          showToast(`Kamu masuk sebagai ${resolvedName}.`);
        }
        router.push(
          role === "admin" || role === "demo_admin" ? "/admin" : "/hari-ini",
        );
      } else {
        const cleanName = fullName.trim() || localDisplayName.trim();
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { full_name: cleanName },
          },
        });
        if (error || !data.user) {
          focusError(
            "Pendaftaran gagal. Pastikan email valid dan belum terdaftar.",
          );
          setSubmitting(false);
          return;
        }
        if (cleanName) updateProfile({ displayName: cleanName });
        setUser({
          id: data.user.id,
          email: data.user.email ?? email.trim(),
          fullName: cleanName,
          role: "user",
        });
        // Akun baru selalu mulai kosong: data tamu/contoh di browser ini tidak ikut terbawa.
        useDayStore.getState().resetAllLogs();
        useTaskStore.getState().resetAllTasks();
        useStatusStore.getState().setDemoMode(false);
        useTourStore.getState().markNewUser();
        trackActivity({
          event: "auth.register",
          route: "/auth",
          status: "OK",
          method: "password",
        });
        showToast(
          cleanName
            ? `Kamu masuk sebagai ${cleanName}.`
            : "Akun berhasil dibuat.",
        );
        router.push("/hari-ini");
      }
    } catch {
      focusError("Sedang offline atau koneksi ke layanan akun belum diatur.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleJudgeLogin = async () => {
    setErrorMsg(null);
    setDemoLoading(true);
    try {
      const res = await fetch("/api/auth/demo", { method: "POST" });
      const json = (await res.json().catch(() => null)) as {
        ok?: boolean;
        redirectTo?: string;
        error?: { message?: string };
      } | null;

      if (!res.ok || !json?.ok) {
        focusError(
          json?.error?.message ?? "Akun juri belum tersedia. Coba lagi nanti.",
        );
        setDemoLoading(false);
        return;
      }

      setUser({
        id: "demo-judge",
        email: "Akun juri",
        fullName: "Juri CircaDay",
        role: "demo_admin",
      });
      showToast("Kamu masuk sebagai juri (hanya melihat).");
      router.push(json.redirectTo ?? "/admin");
    } catch {
      focusError("Sedang offline. Coba lagi saat tersambung.");
      setDemoLoading(false);
    }
  };

  return (
    <main
      id="isi"
      className="min-h-[calc(100svh-64px)] bg-bg flex items-center py-8 lg:py-12"
    >
      <div className="mx-auto w-full max-w-[1200px] px-4 md:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
          {/* Kiri 5 kolom: Keterangan akun opsional & jaminan privasi (tanpa tokoh sesuai G2); di mobile di bawah form agar form langsung terlihat */}
          <div className="lg:col-span-5 order-2 lg:order-1 relative overflow-hidden rounded-[4px] bg-band border border-border p-6 sm:p-10 flex flex-col justify-between gap-6 sm:gap-8 min-h-[240px] lg:min-h-[520px]">
            <div className="relative z-10 flex flex-col gap-4 max-w-[40ch]">
              <Link
                href="/hari-ini"
                className="inline-flex items-center self-start min-h-11 text-[15px] font-medium text-ink-2 hover:text-ink link-clean"
              >
                Kembali ke simulator
              </Link>
              <h1 className="text-page-title text-ink">
                Masuk ke{" "}
                <span className="font-normal text-ink-2">CircaDay</span>
              </h1>
              <p className="text-[16px] text-ink-2 leading-[1.6]">
                Semua fitur utama tetap bisa dipakai tanpa akun. Masuk hanya
                jika kamu ingin menyinkronkan catatan harian lintas perangkat.
              </p>
            </div>

            <ul className="relative z-10 flex flex-col gap-3 text-[15px] text-ink leading-[1.55] pb-28 sm:pb-36 lg:pb-40">
              <li>
                Catatan tamu di perangkat ini langsung digabung saat kamu masuk.
              </li>
              <li>
                Video kamera dan suara mikrofon tetap hanya di browser, tidak
                pernah diunggah.
              </li>
              <li>
                Hapus seluruh data akun kapan saja dari halaman Pengaturan.
              </li>
            </ul>

            {/* Vektor berjangkar (DESIGN 4.9 revisi 15 Des): sel baterai berserakan di puncak bukit lanskap, bebas dari teks */}
            <div className="pointer-events-none absolute right-5 bottom-[64px] hidden sm:block w-[210px] opacity-80 z-[1]">
              <AccentVector variant="sel-terurai" />
            </div>

            <LandscapeBackdrop position="absolute" />
          </div>

          {/* Kanan 7 kolom: Form Masuk / Daftar + Masuk sebagai juri */}
          <div className="lg:col-span-7 order-1 lg:order-2 flex flex-col justify-center">
            <Panel className="w-full flex-1 flex flex-col justify-between">
              <div className="flex flex-col gap-5">
                <div className="self-start">
                  <SegmentedControl<"login" | "register">
                    ariaLabel="Pilih masuk atau daftar"
                    value={tab}
                    onChange={(v) => {
                      setTab(v);
                      setErrorMsg(null);
                    }}
                    options={[
                      { value: "login", label: "Masuk" },
                      { value: "register", label: "Daftar" },
                    ]}
                  />
                </div>

                <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                  <AnimatePresence initial={false}>
                    {tab === "register" ? (
                      <motion.div
                        key="reg-name"
                        initial={reduced ? false : { opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={reduced ? undefined : { opacity: 0, height: 0 }}
                        transition={
                          reduced
                            ? { duration: 0.01 }
                            : { duration: 0.2, ease: EASE_OUT }
                        }
                        className="overflow-hidden"
                      >
                        <div className="flex flex-col gap-1.5 pb-1">
                          <label
                            htmlFor="auth-name"
                            className="text-[15px] font-medium text-ink"
                          >
                            Nama panggilan (opsional)
                          </label>
                          <input
                            id="auth-name"
                            type="text"
                            autoComplete="nickname"
                            maxLength={24}
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                            className="h-12 rounded-[4px] border border-border bg-surface px-3.5 text-[16px] sm:text-[15px] text-ink"
                          />
                        </div>
                      </motion.div>
                    ) : null}
                  </AnimatePresence>

                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="auth-email"
                      className="text-[15px] font-medium text-ink"
                    >
                      Email
                    </label>
                    <input
                      id="auth-email"
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="nama@contoh.com"
                      className="h-12 rounded-[4px] border border-border bg-surface px-3.5 text-[16px] sm:text-[15px] text-ink"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="auth-password"
                      className="text-[15px] font-medium text-ink"
                    >
                      Kata sandi
                    </label>
                    <div className="relative">
                      <input
                        id="auth-password"
                        type={showPassword ? "text" : "password"}
                        required
                        autoComplete={
                          tab === "login" ? "current-password" : "new-password"
                        }
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="h-12 w-full rounded-[4px] border border-border bg-surface pl-3.5 pr-12 text-[16px] sm:text-[15px] text-ink"
                      />
                      <button
                        type="button"
                        aria-label={
                          showPassword
                            ? "Sembunyikan sandi"
                            : "Tampilkan sandi"
                        }
                        aria-pressed={showPassword}
                        onClick={() => setShowPassword((v) => !v)}
                        className="absolute right-1.5 top-1/2 -translate-y-1/2 w-10 h-10 inline-flex items-center justify-center rounded-[4px] text-ink-2 hover:text-ink cursor-pointer"
                      >
                        {showPassword ? (
                          <EyeOff
                            size={18}
                            strokeWidth={1.75}
                            absoluteStrokeWidth
                            aria-hidden="true"
                          />
                        ) : (
                          <Eye
                            size={18}
                            strokeWidth={1.75}
                            absoluteStrokeWidth
                            aria-hidden="true"
                          />
                        )}
                      </button>
                    </div>
                  </div>

                  <AnimatePresence initial={false}>
                    {errorMsg ? (
                      <motion.p
                        key="auth-error"
                        ref={errorRef}
                        tabIndex={-1}
                        role="alert"
                        initial={
                          reduced ? false : { opacity: 0, height: 0 }
                        }
                        animate={{ opacity: 1, height: "auto" }}
                        exit={
                          reduced ? undefined : { opacity: 0, height: 0 }
                        }
                        transition={
                          reduced
                            ? { duration: 0.01 }
                            : { duration: 0.2, ease: EASE_OUT }
                        }
                        className="overflow-hidden text-[14px] text-accent-text"
                      >
                        {errorMsg}
                      </motion.p>
                    ) : null}
                  </AnimatePresence>

                  <Button
                    type="submit"
                    variant="primary"
                    loading={submitting}
                    loadingText={tab === "login" ? "Masuk…" : "Membuat akun…"}
                    className="w-full mt-1"
                  >
                    {tab === "login" ? "Masuk" : "Buat akun"}
                  </Button>
                </form>

                <div className="flex items-center gap-3 my-1">
                  <span className="flex-1 h-px bg-border" />
                  <span className="text-[14px] text-ink-2">atau</span>
                  <span className="flex-1 h-px bg-border" />
                </div>

                <div className="flex flex-col gap-2">
                  <Button
                    variant="secondary"
                    loading={demoLoading}
                    loadingText="Membuka panel admin…"
                    onClick={handleJudgeLogin}
                    className="w-full"
                  >
                    Masuk sebagai juri
                  </Button>
                  <p className="text-[14px] text-ink-2 text-center">
                    Akun khusus penilai. Bisa melihat panel admin, tidak bisa
                    mengubah.
                  </p>
                </div>
              </div>

              <div className="pt-5 mt-5 border-t border-border flex flex-wrap items-center justify-between gap-2 text-[14px] text-ink-2">
                <span>Semua fitur bisa dipakai tanpa akun.</span>
                <Link
                  href="/hari-ini"
                  className="inline-flex items-center min-h-11 text-ink font-medium link-clean"
                >
                  Kembali ke hari ini
                </Link>
              </div>
            </Panel>
          </div>
        </div>
      </div>
    </main>
  );
}
