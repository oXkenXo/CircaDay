"use client";

import { Check, Eye, EyeOff, Pencil, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Panel } from "@/components/ui/Panel";
import { Sheet } from "@/components/ui/Sheet";
import {
  createPasswordChangeSchema,
  displayNameSchema,
} from "@/lib/schemas/account";
import { useDayStore } from "@/lib/stores/dayStore";
import { useProfileStore } from "@/lib/stores/profileStore";
import { useStatusStore } from "@/lib/stores/statusStore";
import { useTaskStore } from "@/lib/stores/taskStore";
import { createClient } from "@/lib/supabase/client";

/**
 * Panel “Akun” & edit akun lengkap sesuai FRONTEND.md 8.6.1:
 * - Belum masuk (edit nama lokal + tautan masuk)
 * - Sudah masuk user/admin (edit nama sebaris optimistis, ubah sandi di sheet, sync, keluar)
 * - Akun juri demo_admin (TIDAK merender form nama/sandi sama sekali)
 */
export function AccountPanel() {
  const router = useRouter();
  const displayName = useProfileStore((s) => s.displayName);
  const updateProfile = useProfileStore((s) => s.updateProfile);

  const logs = useDayStore((s) => s.logs);
  const resetAllLogs = useDayStore((s) => s.resetAllLogs);
  const tasks = useTaskStore((s) => s.tasks);
  const resetAllTasks = useTaskStore((s) => s.resetAllTasks);

  const user = useStatusStore((s) => s.user);
  const syncStatus = useStatusStore((s) => s.syncStatus);
  const lastSyncedAt = useStatusStore((s) => s.lastSyncedAt);
  const setUser = useStatusStore((s) => s.setUser);
  const updateUserName = useStatusStore((s) => s.updateUserName);
  const setSyncStatus = useStatusStore((s) => s.setSyncStatus);
  const markSyncedNow = useStatusStore((s) => s.markSyncedNow);
  const showToast = useStatusStore((s) => s.showToast);

  // Edit nama panggilan sebaris
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState("");
  const [nameError, setNameError] = useState<string | null>(null);
  const [savingName, setSavingName] = useState(false);
  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const editNameBtnRef = useRef<HTMLButtonElement | null>(null);

  // Sheet ubah kata sandi
  const [pwOpen, setPwOpen] = useState(false);
  const [currentPw, setCurrentPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [signOutOthers, setSignOutOthers] = useState(false);
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [pwErrors, setPwErrors] = useState<Record<string, string>>({});
  const [pwFormError, setPwFormError] = useState<string | null>(null);
  const [pwSessionExpired, setPwSessionExpired] = useState(false);
  const [savingPw, setSavingPw] = useState(false);
  const [wrongCurrentCount, setWrongCurrentCount] = useState(0);
  const [pwLockSec, setPwLockSec] = useState(0);
  const pwTriggerRef = useRef<HTMLButtonElement | null>(null);
  const currentPwRef = useRef<HTMLInputElement | null>(null);
  const newPwRef = useRef<HTMLInputElement | null>(null);
  const confirmPwRef = useRef<HTMLInputElement | null>(null);

  // Sync & sign out
  const [syncing, setSyncing] = useState(false);
  const [signOutConfirmOpen, setSignOutConfirmOpen] = useState(false);

  useEffect(() => {
    if (pwLockSec <= 0) return;
    const id = setInterval(() => setPwLockSec((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, [pwLockSec]);

  const currentName = (user ? user.fullName : displayName) || "";

  const startEditName = () => {
    setNameDraft(currentName);
    setNameError(null);
    setEditingName(true);
    requestAnimationFrame(() => {
      nameInputRef.current?.focus();
      nameInputRef.current?.select();
    });
  };

  const cancelEditName = () => {
    setEditingName(false);
    setNameError(null);
    requestAnimationFrame(() => editNameBtnRef.current?.focus());
  };

  const saveDisplayName = async (nextRaw: string, allowEmpty = false) => {
    let cleaned = "";
    if (!allowEmpty) {
      const parsed = displayNameSchema.safeParse(nextRaw);
      if (!parsed.success) {
        setNameError(parsed.error.issues[0]?.message ?? "Nama tidak valid.");
        return;
      }
      cleaned = parsed.data;
    }

    const prevName = currentName;
    // Simpan optimistis (FRONTEND.md 8.6.1 B.4)
    updateProfile({ displayName: cleaned });
    if (user) updateUserName(cleaned);
    setEditingName(false);
    setNameError(null);

    if (!user) {
      showToast(cleaned ? "Nama panggilan tersimpan." : "Nama panggilan dihapus.");
      return;
    }

    setSavingName(true);
    try {
      const supabase = createClient();
      // Hanya kirim full_name — jangan pernah kirim email/role (FRONTEND.md 8.6.1)
      const { error } = await supabase
        .from("profiles")
        .update({ full_name: cleaned })
        .eq("id", user.id);

      if (error) throw error;
      showToast(cleaned ? "Nama panggilan tersimpan." : "Nama panggilan dihapus.");
    } catch {
      // Rollback saat gagal
      updateProfile({ displayName: prevName });
      updateUserName(prevName);
      showToast("Nama belum tersimpan. Coba lagi.", {
        label: "Coba lagi",
        onClick: () => void saveDisplayName(nextRaw, allowEmpty),
      });
    } finally {
      setSavingName(false);
    }
  };

  const handleNameSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void saveDisplayName(nameDraft, false);
  };

  const resetPwSheet = () => {
    setCurrentPw("");
    setNewPw("");
    setConfirmPw("");
    setSignOutOthers(false);
    setShowCurrentPw(false);
    setShowNewPw(false);
    setShowConfirmPw(false);
    setPwErrors({});
    setPwFormError(null);
    setPwSessionExpired(false);
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || pwLockSec > 0) return;

    setPwErrors({});
    setPwFormError(null);
    setPwSessionExpired(false);

    const schema = createPasswordChangeSchema(user.email);
    const parsed = schema.safeParse({
      currentPassword: currentPw,
      newPassword: newPw,
      confirmPassword: confirmPw,
      signOutOthers,
    });

    if (!parsed.success) {
      const fieldErrs: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "form");
        if (!fieldErrs[key]) fieldErrs[key] = issue.message;
      }
      setPwErrors(fieldErrs);
      if (fieldErrs.currentPassword) currentPwRef.current?.focus();
      else if (fieldErrs.newPassword) newPwRef.current?.focus();
      else if (fieldErrs.confirmPassword) confirmPwRef.current?.focus();
      return;
    }

    setSavingPw(true);
    try {
      const supabase = createClient();

      // 3. Verifikasi kata sandi sekarang
      const { error: verifyErr } = await supabase.auth.signInWithPassword({
        email: user.email,
        password: parsed.data.currentPassword,
      });

      if (verifyErr) {
        if (verifyErr.status === 429 || verifyErr.code === "over_request_rate_limit") {
          setPwFormError("Terlalu banyak percobaan. Coba lagi dalam 1 menit.");
          setPwLockSec(60);
        } else {
          const nextWrong = wrongCurrentCount + 1;
          setWrongCurrentCount(nextWrong);
          setPwErrors({ currentPassword: "Kata sandi sekarang salah." });
          if (nextWrong >= 5) {
            setPwLockSec(60);
            setWrongCurrentCount(0);
          }
          currentPwRef.current?.focus();
        }
        setSavingPw(false);
        return;
      }

      setWrongCurrentCount(0);

      // 4. Perbarui kata sandi
      const { error: updateErr } = await supabase.auth.updateUser({
        password: parsed.data.newPassword,
      });

      if (updateErr) {
        const code = updateErr.code ?? "";
        if (code === "weak_password") {
          setPwErrors({
            newPassword: "Kata sandi ini terlalu mudah ditebak. Coba yang lain.",
          });
          newPwRef.current?.focus();
        } else if (code === "same_password") {
          setPwErrors({
            newPassword: "Kata sandi baru harus berbeda dari yang sekarang.",
          });
          newPwRef.current?.focus();
        } else if (updateErr.status === 429 || code === "over_request_rate_limit") {
          setPwFormError("Terlalu banyak percobaan. Coba lagi dalam 1 menit.");
          setPwLockSec(60);
        } else if (updateErr.status === 401) {
          setPwSessionExpired(true);
          setPwFormError("Sesi berakhir. Masuk lagi untuk mengganti kata sandi.");
        } else {
          setPwFormError("Kata sandi belum bisa diganti. Coba lagi.");
        }
        setSavingPw(false);
        return;
      }

      // 5. Keluarkan perangkat lain bila dicentang
      if (parsed.data.signOutOthers) {
        await supabase.auth.signOut({ scope: "others" });
      }

      // 6. Sukses
      resetPwSheet();
      setPwOpen(false);
      requestAnimationFrame(() => pwTriggerRef.current?.focus());
      showToast(
        parsed.data.signOutOthers
          ? "Kata sandi sudah diganti. Perangkat lain sudah dikeluarkan."
          : "Kata sandi sudah diganti.",
      );
    } catch {
      setPwFormError("Sedang offline. Kata sandi belum diganti.");
    } finally {
      setSavingPw(false);
    }
  };

  const handleManualSync = async () => {
    if (!user) return;
    setSyncing(true);
    setSyncStatus("syncing");
    try {
      const res = await fetch("/api/logs/daily", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          logs: Object.values(logs).slice(-31),
          tasks: tasks.slice(-200),
        }),
      });
      if (!res.ok) throw new Error("SYNC_FAIL");
      markSyncedNow();
      showToast("Data di perangkat ini sudah tersinkron ke akunmu.");
    } catch {
      setSyncStatus("error");
      showToast("Gagal menyimpan ke akun. Data aman di perangkat ini.", {
        label: "Coba lagi",
        onClick: () => void handleManualSync(),
      });
    } finally {
      setSyncing(false);
    }
  };

  const performSignOut = async () => {
    setSignOutConfirmOpen(false);
    const wasSynced = syncStatus === "synced";
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
    } catch {
      // Abaikan jika offline
    }
    setUser(null);
    if (wasSynced) {
      resetAllLogs();
      resetAllTasks();
    }
    showToast("Kamu sudah keluar.");
    router.push("/hari-ini");
  };

  const handleClickSignOut = () => {
    if (syncStatus === "pending") {
      setSignOutConfirmOpen(true);
    } else {
      void performSignOut();
    }
  };

  // Syarat kata sandi langsung saat mengetik
  const pwLenOk = newPw.length >= 8;
  const pwLetterOk = /[A-Za-z]/.test(newPw);
  const pwDigitOk = /\d/.test(newPw);

  const syncedTimeLabel = lastSyncedAt
    ? new Date(lastSyncedAt).toLocaleTimeString("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
      })
    : null;

  // === TAMPILAN AKUN JURI (demo_admin): TANPA INPUT NAMA/SANDI DI DOM (8.6.1 E) ===
  if (user?.role === "demo_admin") {
    return (
      <Panel id="akun" title="Akun">
        <div className="divide-y divide-border">
          <div className="py-3 flex flex-col gap-1">
            <div className="flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-4">
              <span className="text-[15px] text-ink-2 sm:w-[180px] shrink-0">
                Akun juri
              </span>
              <span className="text-[17px] text-ink">{user.email}</span>
            </div>
            <p className="text-[14px] text-ink-2 sm:pl-[196px]">
              Akun ini dipakai bersama oleh semua juri, jadi nama dan kata sandinya tidak bisa diubah.
            </p>
          </div>

          <div
            role="group"
            aria-labelledby="lbl-peran-juri"
            className="py-3 flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-4"
          >
            <span id="lbl-peran-juri" className="text-[15px] text-ink-2 sm:w-[180px] shrink-0">
              Peran
            </span>
            <span className="text-[17px] text-ink">
              Juri (hanya melihat panel admin)
            </span>
          </div>

          <div className="pt-4 flex justify-end">
            <Button variant="secondary" onClick={handleClickSignOut}>
              Keluar
            </Button>
          </div>
        </div>
      </Panel>
    );
  }

  // Baris nama panggilan (dipakai baik tamu maupun user/admin)
  const nameRow = (
    <div
      role="group"
      aria-labelledby="lbl-nama-panggilan"
      className="py-3.5 flex flex-col gap-2"
    >
      {editingName ? (
        <form onSubmit={handleNameSubmit} className="flex flex-col gap-2.5">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
            <label
              id="lbl-nama-panggilan"
              htmlFor="input-display-name"
              className="text-[15px] text-ink-2 sm:w-[180px] shrink-0"
            >
              Nama panggilan
            </label>
            <input
              ref={nameInputRef}
              id="input-display-name"
              type="text"
              autoComplete="nickname"
              maxLength={24}
              enterKeyHint="done"
              value={nameDraft}
              onChange={(e) => {
                setNameDraft(e.target.value);
                if (nameError) {
                  const p = displayNameSchema.safeParse(e.target.value);
                  setNameError(p.success ? null : (p.error.issues[0]?.message ?? null));
                }
              }}
              onBlur={() => {
                if (nameDraft.trim().length > 0) {
                  const p = displayNameSchema.safeParse(nameDraft);
                  if (!p.success) setNameError(p.error.issues[0]?.message ?? null);
                }
              }}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  e.preventDefault();
                  cancelEditName();
                }
              }}
              className="h-12 flex-1 rounded-[4px] border border-border bg-surface px-3 text-[15px] text-ink"
            />
          </div>

          <div className="sm:pl-[192px] flex flex-col gap-2">
            <div className="flex items-baseline justify-between gap-2 text-[14px] text-ink-2">
              <span>Dipakai di sapaan halaman Hari ini. Maks 24 karakter.</span>
              <span className="tabular shrink-0">{nameDraft.length}/24</span>
            </div>

            {nameError ? (
              <p className="text-[14px] text-accent-text" role="alert">
                {nameError}
              </p>
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              {currentName ? (
                <button
                  type="button"
                  onClick={() => void saveDisplayName("", true)}
                  className="text-[14px] text-accent-text link-clean cursor-pointer"
                >
                  Hapus nama
                </button>
              ) : (
                <span />
              )}

              <div className="flex items-center gap-3">
                <Button variant="secondary" onClick={cancelEditName}>
                  Batal
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  loading={savingName}
                  loadingText="Menyimpan…"
                >
                  Simpan nama
                </Button>
              </div>
            </div>
          </div>
        </form>
      ) : (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-4 min-w-0">
            <span
              id="lbl-nama-panggilan"
              className="text-[15px] text-ink-2 sm:w-[180px] shrink-0"
            >
              Nama panggilan
            </span>
            <span
              className={`text-[17px] truncate ${
                currentName ? "text-ink" : "text-ink-2"
              }`}
            >
              {currentName || "Belum diisi"}
            </span>
          </div>
          <Button
            ref={editNameBtnRef}
            variant="secondary"
            onClick={startEditName}
            className="self-start sm:self-auto !h-11 !px-4 text-[14px]"
          >
            <Pencil
              size={14}
              strokeWidth={1.75}
              absoluteStrokeWidth
              aria-hidden="true"
            />
            <span>{currentName ? "Ubah" : "Isi"}</span>
          </Button>
        </div>
      )}
    </div>
  );

  // === TAMPILAN BELUM MASUK (TAMU) ===
  if (!user) {
    return (
      <Panel id="akun" title="Akun">
        <div className="divide-y divide-border">
          <p className="pb-3.5 text-[15px] text-ink-2">
            Tanpa akun. Datamu tersimpan di perangkat ini saja.
          </p>

          {nameRow}

          <div className="pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-[15px] text-ink-2">
              Masuk supaya datamu tersimpan di akun dan bisa dibuka di perangkat lain.
            </p>
            <Link
              href="/auth"
              className="btn-press btn-trim inline-flex items-center justify-center h-12 px-5 rounded-full bg-surface border border-border text-ink font-medium text-[15px] no-underline shrink-0"
            >
              Masuk atau daftar
            </Link>
          </div>
        </div>
      </Panel>
    );
  }

  // === TAMPILAN SUDAH MASUK (USER / ADMIN) ===
  return (
    <Panel id="akun" title="Akun">
      <div className="divide-y divide-border">
        {nameRow}

        <div
          role="group"
          aria-labelledby="lbl-email"
          className="py-3.5 flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-4"
        >
          <span id="lbl-email" className="text-[15px] text-ink-2 sm:w-[180px] shrink-0">
            Email
          </span>
          <div className="flex flex-col gap-0.5 min-w-0">
            <span className="text-[17px] text-ink truncate">{user.email}</span>
            <span className="text-[14px] text-ink-2">Email tidak bisa diganti.</span>
          </div>
        </div>

        <div
          role="group"
          aria-labelledby="lbl-sandi"
          className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
        >
          <div className="flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-4">
            <span id="lbl-sandi" className="text-[15px] text-ink-2 sm:w-[180px] shrink-0">
              Kata sandi
            </span>
            <span
              className="text-[17px] text-ink tracking-[0.12em]"
              aria-label="Tersimpan"
            >
              ••••••••
            </span>
          </div>
          <Button
            ref={pwTriggerRef}
            variant="text"
            onClick={() => {
              resetPwSheet();
              setPwOpen(true);
            }}
            className="self-start sm:self-auto"
          >
            Ubah
          </Button>
        </div>

        {user.role === "admin" ? (
          <div
            role="group"
            aria-labelledby="lbl-peran"
            className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
          >
            <div className="flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-4">
              <span id="lbl-peran" className="text-[15px] text-ink-2 sm:w-[180px] shrink-0">
                Peran
              </span>
              <span className="text-[17px] text-ink">Admin</span>
            </div>
            <Link
              href="/admin"
              className="inline-flex items-center min-h-11 px-1 text-[15px] font-medium text-ink link-clean"
            >
              Buka panel admin
            </Link>
          </div>
        ) : null}

        <div
          role="group"
          aria-labelledby="lbl-sync"
          className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
        >
          <div className="flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-4">
            <span id="lbl-sync" className="text-[15px] text-ink-2 sm:w-[180px] shrink-0">
              Data
            </span>
            <span aria-live="polite" className="text-[15px] text-ink tabular">
              {syncStatus === "syncing"
                ? "Menyinkronkan…"
                : syncedTimeLabel
                  ? `Tersinkron ${syncedTimeLabel}`
                  : "Tersinkron"}
            </span>
          </div>
          <Button
            variant="text"
            loading={syncing}
            loadingText="Menyinkronkan…"
            onClick={() => void handleManualSync()}
            className="self-start sm:self-auto"
          >
            Sinkronkan
          </Button>
        </div>

        <div className="pt-4 flex justify-end">
          <Button variant="secondary" onClick={handleClickSignOut}>
            Keluar
          </Button>
        </div>
      </div>

      {/* Sheet Ubah Kata Sandi (FRONTEND.md 8.6.1 C) */}
      <Sheet
        open={pwOpen}
        onOpenChange={(open) => {
          setPwOpen(open);
          if (!open) resetPwSheet();
        }}
        title="Ubah kata sandi"
        maxWidthClass="sm:max-w-[480px]"
      >
        <form onSubmit={handlePasswordSubmit} className="flex flex-col gap-4">
          {/* Input username tersembunyi untuk pengelola kata sandi browser */}
          <input
            type="email"
            name="username"
            autoComplete="username"
            value={user.email}
            readOnly
            tabIndex={-1}
            className="sr-only"
            aria-hidden="true"
          />

          <div className="flex flex-col gap-1.5">
            <label htmlFor="pw-current" className="text-[15px] font-medium text-ink">
              Kata sandi sekarang
            </label>
            <div className="relative">
              <input
                ref={currentPwRef}
                id="pw-current"
                type={showCurrentPw ? "text" : "password"}
                autoComplete="current-password"
                readOnly={savingPw}
                value={currentPw}
                onChange={(e) => setCurrentPw(e.target.value)}
                aria-describedby={pwErrors.currentPassword ? "err-pw-cur" : undefined}
                className="h-12 w-full rounded-[4px] border border-border bg-surface pl-3 pr-12 text-[16px] sm:text-[15px] text-ink"
              />
              <button
                type="button"
                aria-label={showCurrentPw ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                aria-pressed={showCurrentPw}
                onClick={() => setShowCurrentPw((v) => !v)}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 w-10 h-10 inline-flex items-center justify-center rounded-[4px] text-ink-2 hover:text-ink cursor-pointer"
              >
                {showCurrentPw ? (
                  <EyeOff className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
                ) : (
                  <Eye className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
                )}
              </button>
            </div>
            {pwErrors.currentPassword ? (
              <p id="err-pw-cur" className="text-[14px] text-accent-text" role="alert">
                {pwErrors.currentPassword}
              </p>
            ) : null}
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="pw-new" className="text-[15px] font-medium text-ink">
              Kata sandi baru
            </label>
            <div className="relative">
              <input
                ref={newPwRef}
                id="pw-new"
                type={showNewPw ? "text" : "password"}
                autoComplete="new-password"
                readOnly={savingPw}
                value={newPw}
                onChange={(e) => setNewPw(e.target.value)}
                aria-describedby={pwErrors.newPassword ? "err-pw-new" : "pw-rules"}
                className="h-12 w-full rounded-[4px] border border-border bg-surface pl-3 pr-12 text-[16px] sm:text-[15px] text-ink"
              />
              <button
                type="button"
                aria-label={showNewPw ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                aria-pressed={showNewPw}
                onClick={() => setShowNewPw((v) => !v)}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 w-10 h-10 inline-flex items-center justify-center rounded-[4px] text-ink-2 hover:text-ink cursor-pointer"
              >
                {showNewPw ? (
                  <EyeOff className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
                ) : (
                  <Eye className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
                )}
              </button>
            </div>
            <div id="pw-rules" aria-live="polite" className="flex flex-wrap gap-x-4 gap-y-1 text-[14px] text-ink-2 pt-0.5">
              <span className="inline-flex items-center gap-1">
                {pwLenOk ? (
                  <Check className="w-4 h-4 text-ink" strokeWidth={2} aria-hidden="true" />
                ) : (
                  <X className="w-4 h-4 text-ink-2" strokeWidth={2} aria-hidden="true" />
                )}
                <span className={pwLenOk ? "text-ink" : ""}>8 karakter atau lebih</span>
              </span>
              <span className="inline-flex items-center gap-1">
                {pwLetterOk ? (
                  <Check className="w-4 h-4 text-ink" strokeWidth={2} aria-hidden="true" />
                ) : (
                  <X className="w-4 h-4 text-ink-2" strokeWidth={2} aria-hidden="true" />
                )}
                <span className={pwLetterOk ? "text-ink" : ""}>Ada huruf</span>
              </span>
              <span className="inline-flex items-center gap-1">
                {pwDigitOk ? (
                  <Check className="w-4 h-4 text-ink" strokeWidth={2} aria-hidden="true" />
                ) : (
                  <X className="w-4 h-4 text-ink-2" strokeWidth={2} aria-hidden="true" />
                )}
                <span className={pwDigitOk ? "text-ink" : ""}>Ada angka</span>
              </span>
            </div>
            {pwErrors.newPassword ? (
              <p id="err-pw-new" className="text-[14px] text-accent-text" role="alert">
                {pwErrors.newPassword}
              </p>
            ) : null}
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="pw-confirm" className="text-[15px] font-medium text-ink">
              Ulangi kata sandi baru
            </label>
            <div className="relative">
              <input
                ref={confirmPwRef}
                id="pw-confirm"
                type={showConfirmPw ? "text" : "password"}
                autoComplete="new-password"
                readOnly={savingPw}
                value={confirmPw}
                onChange={(e) => setConfirmPw(e.target.value)}
                aria-describedby={pwErrors.confirmPassword ? "err-pw-conf" : undefined}
                className="h-12 w-full rounded-[4px] border border-border bg-surface pl-3 pr-12 text-[16px] sm:text-[15px] text-ink"
              />
              <button
                type="button"
                aria-label={showConfirmPw ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                aria-pressed={showConfirmPw}
                onClick={() => setShowConfirmPw((v) => !v)}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 w-10 h-10 inline-flex items-center justify-center rounded-[4px] text-ink-2 hover:text-ink cursor-pointer"
              >
                {showConfirmPw ? (
                  <EyeOff className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
                ) : (
                  <Eye className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
                )}
              </button>
            </div>
            {pwErrors.confirmPassword ? (
              <p id="err-pw-conf" className="text-[14px] text-accent-text" role="alert">
                {pwErrors.confirmPassword}
              </p>
            ) : null}
          </div>

          <label className="flex items-center gap-3 text-[15px] text-ink cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={signOutOthers}
              onChange={(e) => setSignOutOthers(e.target.checked)}
              className="w-[22px] h-[22px] rounded-[3px] accent-ink"
            />
            <span>Keluarkan akun ini dari perangkat lain</span>
          </label>

          {pwFormError ? (
            <div className="flex flex-wrap items-center gap-3">
              <p className="text-[14px] text-accent-text" role="alert">
                {pwFormError}
              </p>
              {pwSessionExpired ? (
                <Link href="/auth" className="text-[14px] font-medium text-ink link-clean">
                  Masuk lagi
                </Link>
              ) : null}
            </div>
          ) : null}

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-border">
            <Button
              variant="secondary"
              onClick={() => {
                setPwOpen(false);
                resetPwSheet();
              }}
            >
              Batal
            </Button>
            <Button
              type="submit"
              variant="primary"
              disabled={pwLockSec > 0}
              loading={savingPw}
              loadingText="Menyimpan…"
              className="min-w-[170px]"
            >
              {pwLockSec > 0 ? `Coba lagi (${pwLockSec}d)` : "Simpan kata sandi"}
            </Button>
          </div>
        </form>
      </Sheet>

      {/* Dialog keluar bila ada data pending */}
      <Sheet
        open={signOutConfirmOpen}
        onOpenChange={setSignOutConfirmOpen}
        title="Keluar dari akun?"
        description="Ada data yang belum tersimpan ke akun. Kalau keluar sekarang, data itu tetap ada di perangkat ini sebagai data tanpa akun."
      >
        <div className="flex items-center justify-between gap-6 pt-2">
          <Button variant="secondary" onClick={() => setSignOutConfirmOpen(false)}>
            Batal
          </Button>
          <Button variant="primary" onClick={() => void performSignOut()}>
            Keluar
          </Button>
        </div>
      </Sheet>
    </Panel>
  );
}
