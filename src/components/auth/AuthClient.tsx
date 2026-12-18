"use client";

import {
  ArrowLeft,
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { BitConstellation } from "@/components/ambient/BitConstellation";
import {
  Character,
  type CharacterExpression,
} from "@/components/battery/Character";
import { ScrollWordReveal } from "@/components/motion/ScrollWordReveal";
import { Button } from "@/components/ui/Button";
import { Panel } from "@/components/ui/Panel";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { Stage } from "@/components/ui/Stage";
import { trackActivity } from "@/lib/activityLog";
import type { Zone } from "@/lib/engine/engine";
import { shiftIsoDate, todayIsoWib } from "@/lib/format";
import { EASE_OUT, SPRING_SNAP } from "@/lib/motion";
import { useDayStore } from "@/lib/stores/dayStore";
import { useProfileStore } from "@/lib/stores/profileStore";
import { useStatusStore } from "@/lib/stores/statusStore";
import { useTaskStore } from "@/lib/stores/taskStore";
import { useTourStore } from "@/lib/stores/tourStore";
import { createClient } from "@/lib/supabase/client";

type FocusedField = "name" | "email" | "password" | null;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Halaman `/auth` ringkas & ekspresif (FR-02, FR-04, FR-45, FRONTEND.md 8.8):
 * - Minim teks: fokus pada satu tokoh Betra besar (tanpa remount SVG agar morf mulut/mata & ombak 600-bit mulus)
 *   yang berganti ekspresi di setiap perpindahan kolom (Nama → Kaget/menganga, Email → Berpikir lalu Kaget saat '@',
 *   Sandi → Malu tutup mata, Tampilkan sandi / hover Juri → Kaget menganga, Lengkap → Lega).
 */
export function AuthClient() {
  const router = useRouter();
  const reduced = useReducedMotion();
  const [tab, setTab] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [focusedField, setFocusedField] = useState<FocusedField>(null);
  const [judgeHover, setJudgeHover] = useState(false);
  const [poked, setPoked] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [shakeSeq, setShakeSeq] = useState(0);
  const errorRef = useRef<HTMLParagraphElement | null>(null);
  const pokeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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

  const emailTrim = email.trim();
  const emailValid = EMAIL_RE.test(emailTrim);
  const emailHasAt = emailTrim.includes("@");
  const pwMinMet =
    tab === "register" ? password.length >= 8 : password.length >= 1;

  // Skor kekuatan kata sandi untuk mode Daftar (0..4 bar)
  const passwordChecks = useMemo(() => {
    const hasMin8 = password.length >= 8;
    const hasLetters = /[a-zA-Z]/.test(password);
    const hasDigits = /\d/.test(password);
    const hasMixedOrLong =
      password.length >= 12 ||
      (/[a-z]/.test(password) && /[A-Z]/.test(password)) ||
      /[^a-zA-Z0-9]/.test(password);

    let score = 0;
    if (password.length >= 4) score += 1;
    if (hasMin8) score += 1;
    if (hasLetters && hasDigits) score += 1;
    if (hasMin8 && hasMixedOrLong) score += 1;

    const label =
      password.length === 0
        ? "Min. 8 karakter"
        : !hasMin8
          ? `${8 - password.length} lagi`
          : score >= 3
            ? "Kuat"
            : "Cukup";

    return { hasMin8, score, label };
  }, [password]);

  // Daya baterai naik tiap kolom disentuh/diisi supaya cairan 600-bit bergelombang hidup
  const chargePct = useMemo(() => {
    let pct = 34;
    if (emailValid) pct += 32;
    else if (emailHasAt) pct += 24;
    else if (emailTrim.length > 0) pct += 14;

    if (pwMinMet) pct += 26;
    else if (password.length > 0) pct += 14;

    if (tab === "register" && fullName.trim().length > 0) {
      pct += 8;
    }

    if (focusedField === "name") pct = Math.max(pct, 48);
    if (focusedField === "email") pct = Math.max(pct, 56);
    if (focusedField === "password") pct = Math.max(pct, 68);
    if (emailValid && pwMinMet) pct = 100;
    if (poked) pct = Math.min(100, pct + 10);

    return Math.min(100, pct);
  }, [
    emailValid,
    emailHasAt,
    emailTrim.length,
    pwMinMet,
    password.length,
    tab,
    fullName,
    focusedField,
    poked,
  ]);

  const litCells = Math.max(3, Math.round((chargePct / 100) * 12));

  // Ekspresi berbeda untuk setiap perpindahan kolom & aksi (mulut menganga = "Kaget")
  const stageMood = useMemo((): {
    expression: CharacterExpression;
    zone: Zone;
    tag: string;
  } => {
    if (errorMsg) {
      return {
        expression: "Habis",
        zone: "Kritis",
        tag: "Cek lagi isianmu",
      };
    }
    if (submitting || demoLoading) {
      return {
        expression: "Berpikir",
        zone: "Stabil",
        tag: demoLoading ? "Membuka akses juri…" : "Menyambungkan…",
      };
    }
    if (poked || judgeHover) {
      return {
        expression: "Kaget",
        zone: "Puncak",
        tag: judgeHover ? "Mode juri siap" : "Eh, kaget",
      };
    }
    if (focusedField === "name") {
      return {
        expression: fullName.trim().length >= 2 ? "Lega" : "Kaget",
        zone: "Puncak",
        tag:
          fullName.trim().length >= 2
            ? `Halo, ${fullName.trim()}`
            : "Kenalan dulu",
      };
    }
    if (focusedField === "email") {
      if (emailValid) {
        return {
          expression: "Lega",
          zone: "Puncak",
          tag: "Email siap",
        };
      }
      if (emailHasAt) {
        return {
          expression: "Kaget",
          zone: "Puncak",
          tag: "Lanjut domainnya…",
        };
      }
      return {
        expression: "Berpikir",
        zone: "Stabil",
        tag: "Menyimak email…",
      };
    }
    if (focusedField === "password") {
      if (showPassword) {
        return {
          expression: "Kaget",
          zone: "Stabil",
          tag: "Mengintip sandi",
        };
      }
      return {
        expression: "Malu",
        zone: "Puncak",
        tag: "Menutup mata",
      };
    }
    if (emailValid && pwMinMet) {
      return {
        expression: "Lega",
        zone: "Puncak",
        tag: tab === "login" ? "Siap masuk" : "Siap buat akun",
      };
    }
    return {
      expression: "Segar",
      zone: "Puncak",
      tag: "Opsional · tanpa akun tetap jalan",
    };
  }, [
    errorMsg,
    submitting,
    demoLoading,
    poked,
    judgeHover,
    focusedField,
    fullName,
    emailValid,
    emailHasAt,
    showPassword,
    pwMinMet,
    tab,
  ]);

  const handlePokeCharacter = () => {
    if (pokeTimerRef.current) clearTimeout(pokeTimerRef.current);
    setPoked(true);
    pokeTimerRef.current = setTimeout(() => setPoked(false), 900);
  };

  const focusError = (msg: string) => {
    setErrorMsg(msg);
    setShakeSeq((n) => n + 1);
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

    if (!emailTrim || !password) {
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
          email: emailTrim,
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
          email: data.user.email ?? emailTrim,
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
          email: emailTrim,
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
          email: data.user.email ?? emailTrim,
          fullName: cleanName,
          role: "user",
        });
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
      className="min-h-[calc(100svh-64px)] bg-bg flex items-center py-6 sm:py-8 lg:py-12"
    >
      <div className="mx-auto w-full max-w-[1040px] px-4 md:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-7 items-stretch">
          {/* KIRI / ATAS (5 kolom): Panggung bersih — Betra besar sebagai bintang tunggal */}
          <div className="lg:col-span-5 flex">
            <Stage
              ariaLabel="Panggung tokoh baterai interaktif"
              offsetBlock
              className="w-full h-full !p-5 sm:!p-7 flex flex-col justify-between gap-5"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-3 top-4 h-36 opacity-70 overflow-hidden z-0"
              >
                <BitConstellation zone="segar" seed={19} count={14} />
              </div>

              {/* Gelombang horizon tipis di dasar panggung */}
              <svg
                aria-hidden="true"
                viewBox="0 0 600 90"
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-x-0 bottom-0 w-full h-14 lg:h-20 opacity-35 z-0"
              >
                <path
                  d="M0,52 C130,22 250,74 390,42 C480,22 545,54 600,36 L600,90 L0,90 Z"
                  fill="var(--stage-lelah)"
                />
                <path
                  d="M0,68 C160,44 310,82 455,58 C530,45 570,64 600,56 L600,90 L0,90 Z"
                  fill="var(--stage-cukup)"
                />
              </svg>

              {/* Kepala sangat ringkas: hanya tautan kembali + judul 2-3 kata */}
              <div className="relative z-10 flex flex-col gap-2">
                <Link
                  href="/hari-ini"
                  className="group inline-flex items-center gap-1.5 self-start min-h-9 text-[14px] font-medium text-on-stage-2 hover:text-on-stage no-underline transition-colors"
                >
                  <ArrowLeft
                    size={15}
                    strokeWidth={1.75}
                    absoluteStrokeWidth
                    aria-hidden="true"
                    className="transition-transform duration-200 group-hover:-translate-x-0.5"
                  />
                  <span className="link-clean">Simulator</span>
                </Link>

                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={tab}
                    initial={reduced ? false : { opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduced ? undefined : { opacity: 0, y: -6 }}
                    transition={
                      reduced
                        ? { duration: 0.01 }
                        : { duration: 0.18, ease: EASE_OUT }
                    }
                  >
                    <ScrollWordReveal
                      as="h1"
                      immediate
                      primary={tab === "login" ? "Masuk" : "Buat akun"}
                      secondary="CircaDay"
                      className="text-page-title text-on-stage"
                      secondaryClassName="font-normal text-on-stage-2"
                    />
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* Bintang utama: 1 Tokoh Betra TANPA key remount (morf mulut/mata & air 1D tetap hidup) */}
              <div className="relative z-10 flex flex-row lg:flex-col items-center justify-center gap-4 py-1 lg:py-4">
                <button
                  type="button"
                  onClick={handlePokeCharacter}
                  aria-label="Sapa tokoh baterai Betra"
                  data-auth-character={stageMood.expression}
                  className="cursor-pointer focus:outline-none rounded-[8px]"
                >
                  <Character
                    zone={stageMood.zone}
                    fill={chargePct}
                    size={168}
                    expression={stageMood.expression}
                    followCursor={focusedField !== "password"}
                    breathing
                    blinking
                    onStage
                    className="h-[104px] sm:h-[132px] lg:h-[168px] w-auto"
                  />
                </button>

                {/* Meter 12 sel + 1 tag pendek 2-3 kata */}
                <div className="flex-1 lg:flex-initial w-full max-w-[220px] flex flex-col lg:items-center gap-2">
                  <div className="w-full flex items-center gap-2">
                    <div
                      aria-hidden="true"
                      className="flex-1 h-3 rounded-[4px] bg-stage-well border border-stage-line p-[2px] grid grid-cols-12 gap-[2px]"
                    >
                      {Array.from({ length: 12 }, (_, idx) => {
                        const active = idx < litCells;
                        const cellCls = errorMsg
                          ? "bg-accent"
                          : chargePct >= 90
                            ? "bg-stage-segar"
                            : "bg-stage-cukup";
                        return (
                          <motion.span
                            key={idx}
                            initial={false}
                            animate={{
                              opacity: active ? 1 : 0.2,
                              scaleY: active ? 1 : 0.75,
                            }}
                            transition={
                              reduced ? { duration: 0.01 } : SPRING_SNAP
                            }
                            className={`rounded-[2px] origin-bottom ${
                              active ? cellCls : "bg-stage-line"
                            }`}
                          />
                        );
                      })}
                    </div>
                    <span className="font-display font-bold text-[14px] text-on-stage tabular w-10 text-right">
                      {chargePct}%
                    </span>
                  </div>

                  <AnimatePresence mode="wait" initial={false}>
                    <motion.span
                      key={stageMood.tag}
                      initial={reduced ? false : { opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={reduced ? undefined : { opacity: 0, y: -4 }}
                      transition={
                        reduced
                          ? { duration: 0.01 }
                          : { duration: 0.14, ease: EASE_OUT }
                      }
                      className="text-[14px] text-on-stage-2"
                    >
                      {stageMood.tag}
                    </motion.span>
                  </AnimatePresence>
                </div>
              </div>

              {/* Ruang tenang di bawah pada desktop */}
              <div className="hidden lg:block h-2" aria-hidden="true" />
            </Stage>
          </div>

          {/* KANAN / BAWAH (7 kolom): Form bersih tanpa kalimat berlebih */}
          <div className="lg:col-span-7 flex">
            <Panel
              hoverable={false}
              className="w-full flex flex-col justify-center !p-5 sm:!p-8 lg:!p-9"
            >
              <motion.div
                key={shakeSeq}
                initial={false}
                animate={
                  shakeSeq > 0 && !reduced
                    ? { x: [0, -6, 6, -4, 4, 0] }
                    : { x: 0 }
                }
                transition={{ duration: 0.32, ease: EASE_OUT }}
                className="flex flex-col gap-5"
              >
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
                            : { duration: 0.22, ease: EASE_OUT }
                        }
                        className="overflow-hidden"
                      >
                        <div className="flex flex-col gap-1.5 pb-1">
                          <label
                            htmlFor="auth-name"
                            className="text-[15px] font-medium text-ink"
                          >
                            Nama panggilan
                          </label>
                          <div className="relative">
                            <UserRound
                              size={18}
                              strokeWidth={1.75}
                              absoluteStrokeWidth
                              aria-hidden="true"
                              className={`pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 transition-colors ${
                                focusedField === "name"
                                  ? "text-ink"
                                  : "text-ink-2"
                              }`}
                            />
                            <input
                              id="auth-name"
                              type="text"
                              autoComplete="nickname"
                              maxLength={24}
                              value={fullName}
                              onFocus={() => setFocusedField("name")}
                              onBlur={() =>
                                setFocusedField((f) =>
                                  f === "name" ? null : f,
                                )
                              }
                              onChange={(e) => setFullName(e.target.value)}
                              placeholder="Opsional"
                              className="h-12 w-full rounded-[4px] border border-border bg-surface pl-10 pr-3.5 text-[16px] sm:text-[15px] text-ink transition-colors hover:border-ink-2 focus:border-ink focus:outline-none"
                            />
                            <motion.span
                              aria-hidden="true"
                              initial={false}
                              animate={{
                                scaleX: focusedField === "name" ? 1 : 0,
                              }}
                              transition={
                                reduced ? { duration: 0.01 } : SPRING_SNAP
                              }
                              className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-ink origin-left rounded-b-[4px]"
                            />
                          </div>
                        </div>
                      </motion.div>
                    ) : null}
                  </AnimatePresence>

                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <label
                        htmlFor="auth-email"
                        className="text-[15px] font-medium text-ink"
                      >
                        Email
                      </label>
                      <AnimatePresence initial={false}>
                        {emailValid ? (
                          <motion.span
                            key="email-ok"
                            initial={
                              reduced ? false : { opacity: 0, scale: 0.85 }
                            }
                            animate={{ opacity: 1, scale: 1 }}
                            exit={reduced ? undefined : { opacity: 0 }}
                            transition={
                              reduced ? { duration: 0.01 } : SPRING_SNAP
                            }
                            className="inline-flex items-center gap-1 text-[14px] text-positive-text font-medium"
                          >
                            <Check
                              size={14}
                              strokeWidth={2}
                              aria-hidden="true"
                            />
                            <span>Valid</span>
                          </motion.span>
                        ) : null}
                      </AnimatePresence>
                    </div>
                    <div className="relative">
                      <Mail
                        size={18}
                        strokeWidth={1.75}
                        absoluteStrokeWidth
                        aria-hidden="true"
                        className={`pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 transition-colors ${
                          focusedField === "email" ? "text-ink" : "text-ink-2"
                        }`}
                      />
                      <input
                        id="auth-email"
                        type="email"
                        required
                        autoComplete="email"
                        value={email}
                        onFocus={() => setFocusedField("email")}
                        onBlur={() =>
                          setFocusedField((f) => (f === "email" ? null : f))
                        }
                        onChange={(e) => {
                          setEmail(e.target.value);
                          if (errorMsg) setErrorMsg(null);
                        }}
                        placeholder="nama@contoh.com"
                        className="h-12 w-full rounded-[4px] border border-border bg-surface pl-10 pr-3.5 text-[16px] sm:text-[15px] text-ink transition-colors hover:border-ink-2 focus:border-ink focus:outline-none"
                      />
                      <motion.span
                        aria-hidden="true"
                        initial={false}
                        animate={{ scaleX: focusedField === "email" ? 1 : 0 }}
                        transition={reduced ? { duration: 0.01 } : SPRING_SNAP}
                        className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-ink origin-left rounded-b-[4px]"
                      />
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="auth-password"
                      className="text-[15px] font-medium text-ink"
                    >
                      Kata sandi
                    </label>
                    <div className="relative">
                      <Lock
                        size={18}
                        strokeWidth={1.75}
                        absoluteStrokeWidth
                        aria-hidden="true"
                        className={`pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 transition-colors ${
                          focusedField === "password"
                            ? "text-ink"
                            : "text-ink-2"
                        }`}
                      />
                      <input
                        id="auth-password"
                        type={showPassword ? "text" : "password"}
                        required
                        autoComplete={
                          tab === "login" ? "current-password" : "new-password"
                        }
                        value={password}
                        onFocus={() => setFocusedField("password")}
                        onBlur={() =>
                          setFocusedField((f) => (f === "password" ? null : f))
                        }
                        onChange={(e) => {
                          setPassword(e.target.value);
                          if (errorMsg) setErrorMsg(null);
                        }}
                        placeholder={
                          tab === "register"
                            ? "Min. 8 karakter"
                            : "••••••••"
                        }
                        className="h-12 w-full rounded-[4px] border border-border bg-surface pl-10 pr-12 text-[16px] sm:text-[15px] text-ink transition-colors hover:border-ink-2 focus:border-ink focus:outline-none"
                      />
                      <button
                        type="button"
                        aria-label={
                          showPassword
                            ? "Sembunyikan sandi"
                            : "Tampilkan sandi"
                        }
                        aria-pressed={showPassword}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => setShowPassword((v) => !v)}
                        className="btn-press absolute right-1.5 top-1/2 -translate-y-1/2 w-10 h-10 inline-flex items-center justify-center rounded-[4px] text-ink-2 hover:text-ink cursor-pointer"
                      >
                        <AnimatePresence mode="wait" initial={false}>
                          <motion.span
                            key={showPassword ? "hide" : "show"}
                            initial={
                              reduced ? false : { opacity: 0, scale: 0.8 }
                            }
                            animate={{ opacity: 1, scale: 1 }}
                            exit={
                              reduced ? undefined : { opacity: 0, scale: 0.8 }
                            }
                            transition={{ duration: 0.12 }}
                            className="inline-flex"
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
                          </motion.span>
                        </AnimatePresence>
                      </button>
                      <motion.span
                        aria-hidden="true"
                        initial={false}
                        animate={{
                          scaleX: focusedField === "password" ? 1 : 0,
                        }}
                        transition={reduced ? { duration: 0.01 } : SPRING_SNAP}
                        className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-ink origin-left rounded-b-[4px]"
                      />
                    </div>

                    {/* Bar kekuatan sandi ringkas saat Daftar */}
                    <AnimatePresence initial={false}>
                      {tab === "register" ? (
                        <motion.div
                          key="pw-meter"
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
                          className="overflow-hidden"
                        >
                          <div className="pt-1.5 flex items-center gap-3">
                            <div
                              aria-hidden="true"
                              className="flex-1 grid grid-cols-4 gap-1.5"
                            >
                              {[0, 1, 2, 3].map((idx) => {
                                const active = idx < passwordChecks.score;
                                const barColor = !passwordChecks.hasMin8
                                  ? "bg-cell-lelah"
                                  : passwordChecks.score >= 3
                                    ? "bg-cell-segar"
                                    : "bg-cell-cukup";
                                return (
                                  <span
                                    key={idx}
                                    className="h-1.5 rounded-full bg-band overflow-hidden"
                                  >
                                    <motion.span
                                      initial={false}
                                      animate={{ scaleX: active ? 1 : 0 }}
                                      transition={
                                        reduced
                                          ? { duration: 0.01 }
                                          : SPRING_SNAP
                                      }
                                      className={`block h-full w-full origin-left rounded-full ${barColor}`}
                                    />
                                  </span>
                                );
                              })}
                            </div>
                            <span className="text-[14px] text-ink-2 tabular shrink-0">
                              {passwordChecks.label}
                            </span>
                          </div>
                        </motion.div>
                      ) : null}
                    </AnimatePresence>
                  </div>

                  <AnimatePresence initial={false}>
                    {errorMsg ? (
                      <motion.p
                        key="auth-error"
                        ref={errorRef}
                        tabIndex={-1}
                        role="alert"
                        initial={reduced ? false : { opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={reduced ? undefined : { opacity: 0, height: 0 }}
                        transition={
                          reduced
                            ? { duration: 0.01 }
                            : { duration: 0.2, ease: EASE_OUT }
                        }
                        className="overflow-hidden rounded-[4px] bg-accent/10 border border-accent/30 px-3.5 py-2.5 text-[14px] text-accent-text"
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
                    className="w-full mt-1 !h-12 text-[15px]"
                  >
                    <span>{tab === "login" ? "Masuk" : "Buat akun"}</span>
                    <ArrowRight
                      size={16}
                      strokeWidth={1.75}
                      absoluteStrokeWidth
                      aria-hidden="true"
                    />
                  </Button>
                </form>

                <div className="flex items-center gap-3">
                  <span className="flex-1 h-px bg-border" />
                  <span className="text-[14px] text-ink-2">atau</span>
                  <span className="flex-1 h-px bg-border" />
                </div>

                {/* Tombol ringkas 1-klik Masuk sebagai juri */}
                <div
                  onMouseEnter={() => setJudgeHover(true)}
                  onMouseLeave={() => setJudgeHover(false)}
                  className="flex flex-col items-center gap-1.5"
                >
                  <Button
                    variant="secondary"
                    loading={demoLoading}
                    loadingText="Membuka…"
                    onClick={handleJudgeLogin}
                    className="w-full !h-11 text-[15px]"
                  >
                    <ShieldCheck
                      size={17}
                      strokeWidth={1.75}
                      absoluteStrokeWidth
                      aria-hidden="true"
                    />
                    <span>Masuk sebagai juri</span>
                  </Button>
                  <span className="text-[14px] text-ink-2">
                    Pratinjau admin · hanya-lihat
                  </span>
                </div>
              </motion.div>
            </Panel>
          </div>
        </div>
      </div>
    </main>
  );
}
