"use client";

import { Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Character } from "@/components/battery/Character";
import { Button } from "@/components/ui/Button";
import { LandscapeBackdrop } from "@/components/ui/LandscapeBackdrop";
import { Panel } from "@/components/ui/Panel";
import { useDayStore } from "@/lib/stores/dayStore";
import { useProfileStore } from "@/lib/stores/profileStore";
import { useStatusStore } from "@/lib/stores/statusStore";
import { useTaskStore } from "@/lib/stores/taskStore";
import { createClient } from "@/lib/supabase/client";

export function AuthClient() {
  const router = useRouter();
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
          typeof profile?.full_name === "string" ? profile.full_name.trim() : "";

        // Unggah nama lokal jika full_name server kosong (FRONTEND.md 8.6.1)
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
          focusError("Pendaftaran gagal. Pastikan email valid dan belum terdaftar.");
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
          cleanName ? `Kamu masuk sebagai ${cleanName}.` : "Akun berhasil dibuat.",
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
    <div className="relative min-h-[100svh] bg-bg flex flex-col items-center justify-center px-4 py-10">
      <LandscapeBackdrop />

      <div className="relative z-10 w-full max-w-[400px] flex flex-col items-center gap-6">
        <div className="flex flex-col items-center gap-3 text-center">
          <Character zone="Puncak" fill={78} size={96} />
          <h1 className="text-page-title text-ink">CircaDay</h1>
        </div>

        <Panel className="w-full">
          <div className="grid grid-cols-2 gap-1.5 bg-bg p-1 rounded-[10px] mb-5">
            {(
              [
                { id: "login", label: "Masuk" },
                { id: "register", label: "Daftar" },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={tab === item.id}
                data-text={item.label}
                onClick={() => {
                  setTab(item.id);
                  setErrorMsg(null);
                }}
                className={`tab-stable h-10 rounded-[8px] text-[15px] cursor-pointer ${
                  tab === item.id
                    ? "bg-surface text-ink font-medium border border-border"
                    : "text-ink-2"
                }`}
              >
                <span>{item.label}</span>
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {tab === "register" ? (
              <div className="flex flex-col gap-1.5">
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
                  className="h-12 rounded-[10px] border border-border bg-surface px-3 text-[15px] text-ink"
                />
              </div>
            ) : null}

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
                className="h-12 rounded-[10px] border border-border bg-surface px-3 text-[15px] text-ink"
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
                  autoComplete={tab === "login" ? "current-password" : "new-password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-12 w-full rounded-[10px] border border-border bg-surface pl-3 pr-12 text-[15px] text-ink"
                />
                <button
                  type="button"
                  aria-label={showPassword ? "Sembunyikan sandi" : "Tampilkan sandi"}
                  aria-pressed={showPassword}
                  onClick={() => setShowPassword((v) => !v)}
                  className="hit absolute right-3 top-1/2 -translate-y-1/2 text-ink-2 hover:text-ink cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
                  ) : (
                    <Eye className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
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
              className="w-full"
            >
              {tab === "login" ? "Masuk" : "Buat akun"}
            </Button>
          </form>

          <div className="flex items-center gap-3 my-5">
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
              Akun khusus penilai. Bisa melihat panel admin, tidak bisa mengubah.
            </p>
          </div>
        </Panel>

        <div className="text-center text-[14px] text-ink-2 flex flex-col gap-1">
          <p>Tidak wajib. Semua fitur bisa dipakai tanpa akun.</p>
          <p>
            <Link href="/hari-ini" className="text-ink font-medium link-clean">
              Kembali ke hari ini
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
