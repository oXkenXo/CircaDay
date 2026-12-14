"use client";

import { Eye, EyeOff } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import {
  Character,
  type CharacterExpression,
} from "@/components/battery/Character";
import { zoneOf } from "@/lib/engine/engine";
import { Button } from "@/components/ui/Button";
import { LandscapeBackdrop } from "@/components/ui/LandscapeBackdrop";
import { Panel } from "@/components/ui/Panel";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { EASE_OUT } from "@/lib/motion";
import { useDayStore } from "@/lib/stores/dayStore";
import { useProfileStore } from "@/lib/stores/profileStore";
import { useStatusStore } from "@/lib/stores/statusStore";
import { useTaskStore } from "@/lib/stores/taskStore";
import { createClient } from "@/lib/supabase/client";

/**
 * Halaman `/auth` (FR-02, FR-04, DESIGN.md 12):
 * - Split 6/6 di desktop: kiri lanskap bukit + Character 160px bereaksi (Malu saat kata sandi difokus, mengintip saat Tampilkan aktif); kanan panel Masuk/Daftar + Masuk sebagai juri.
 */
export function AuthClient() {
  const router = useRouter();
  const reduced = useReducedMotion();
  const [tab, setTab] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);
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
    if (logList.length === 0 && tasks.length === 0) return;

    try {
      setSyncStatus("syncing");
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
      const merged = (await res.json()) as {
        logs?: Record<string, unknown>[];
        tasks?: Record<string, unknown>[];
      };
      if (Array.isArray(merged.logs) && merged.logs.length > 0) {
        const nextMap = { ...logs };
        for (const item of merged.logs) {
          const logDate = String(item.log_date ?? "");
          if (logDate) {
            nextMap[logDate] = item as unknown as (typeof logs)[string];
          }
        }
        replaceAllLogs(nextMap, true);
      }
      if (Array.isArray(merged.tasks) && merged.tasks.length > 0) {
        replaceAllTasks(merged.tasks as unknown as typeof tasks);
      }
      markSyncedNow();
      showToast("Data di perangkat ini sudah disimpan ke akunmu.");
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
        await syncLocalGuestData();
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

  // Momen khas DESIGN 12: Malu (mata tertutup) saat kata sandi difokus; membuka mata saat Tampilkan aktif
  const charExpr: CharacterExpression = errorMsg
    ? "Kaget"
    : passwordFocused && !showPassword
      ? "Malu"
      : showPassword
        ? "Cukup"
        : "Segar";

  const charZone = zoneOf(errorMsg ? 18 : 82);
  const charFill = errorMsg ? 18 : 82;

  const charHint =
    passwordFocused && !showPassword
      ? "Menutup mata selagi kamu mengetik kata sandi."
      : showPassword
        ? "Kata sandi sedang ditampilkan."
        : "Simpan riwayat 30 hari dan buka bateraimu di perangkat lain.";

  return (
    <main
      id="isi"
      className="min-h-[calc(100svh-64px)] bg-bg flex items-center py-8 lg:py-12"
    >
      <div className="mx-auto w-full max-w-[1080px] px-4 md:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
          {/* Kiri 6 kolom: Panel lanskap bukit + Tokoh 160px reaktif */}
          <div className="lg:col-span-6 relative overflow-hidden rounded-[24px] bg-band border border-border p-7 sm:p-10 flex flex-col justify-between min-h-[260px] lg:min-h-[540px]">
            <div className="relative z-10 flex flex-col gap-3 max-w-[38ch]">
              <span className="mono-slashed text-[14px] text-ink-2">
                Akun opsional
              </span>
              <h1 className="text-page-title text-ink">
                Masuk ke{" "}
                <span className="font-normal text-ink-2">CircaDay</span>
              </h1>
              <p className="text-[16px] text-ink-2 leading-[1.6]">{charHint}</p>
            </div>

            {/* Tokoh 160px desktop / 96px mobile berdiri di atas bukit */}
            <div className="relative z-10 flex items-end justify-center pt-6 pb-8 lg:pb-12">
              <div className="hidden sm:block">
                <Character
                  zone={charZone}
                  fill={charFill}
                  size={160}
                  expression={charExpr}
                  followCursor={!passwordFocused}
                  breathing
                />
              </div>
              <div className="sm:hidden">
                <Character
                  zone={charZone}
                  fill={charFill}
                  size={96}
                  expression={charExpr}
                  breathing
                />
              </div>
            </div>

            <LandscapeBackdrop position="absolute" />
          </div>

          {/* Kanan 6 kolom: Form Masuk / Daftar + Masuk sebagai juri */}
          <div className="lg:col-span-6 flex flex-col justify-center">
            <Panel motif="grid-corner" className="w-full flex-1 flex flex-col justify-between">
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
                            className="h-12 rounded-[12px] border border-border bg-surface px-3.5 text-[15px] text-ink"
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
                      className="h-12 rounded-[12px] border border-border bg-surface px-3.5 text-[15px] text-ink"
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
                        onFocus={() => setPasswordFocused(true)}
                        onBlur={() => setPasswordFocused(false)}
                        onChange={(e) => setPassword(e.target.value)}
                        className="h-12 w-full rounded-[12px] border border-border bg-surface pl-3.5 pr-12 text-[15px] text-ink"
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
                        className="absolute right-1.5 top-1/2 -translate-y-1/2 w-10 h-10 inline-flex items-center justify-center rounded-[8px] text-ink-2 hover:text-ink cursor-pointer"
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

                  {errorMsg ? (
                    <p
                      ref={errorRef}
                      tabIndex={-1}
                      role="alert"
                      className="text-[14px] text-accent-text"
                    >
                      {errorMsg}
                    </p>
                  ) : null}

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
                  className="text-ink font-medium link-clean"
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
