"use client";

import * as Popover from "@radix-ui/react-popover";
import {
  Battery,
  CalendarClock,
  Settings,
  UserRound,
  Wind,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { type ReactNode, useEffect, useState, ViewTransition } from "react";
import { Character } from "@/components/battery/Character";
import { DebugPanel } from "@/components/sensors/DebugPanel";
import { Button } from "@/components/ui/Button";
import { Sheet } from "@/components/ui/Sheet";
import { ThemeToggleButton } from "@/components/ui/ThemeToggleButton";
import { ToastHost } from "@/components/ui/Toast";
import { generateDemoSeed } from "@/lib/demo/seed";
import { todayIsoWib } from "@/lib/format";
import { useCmsStore } from "@/lib/stores/cmsStore";
import { useDayStore } from "@/lib/stores/dayStore";
import { useProfileStore } from "@/lib/stores/profileStore";
import { useStatusStore } from "@/lib/stores/statusStore";
import { useTaskStore } from "@/lib/stores/taskStore";
import { useUiStore } from "@/lib/stores/uiStore";
import { createClient } from "@/lib/supabase/client";

const NAV_ITEMS = [
  { href: "/hari-ini", label: "Hari ini", icon: Battery },
  { href: "/recovery", label: "Pemulihan", icon: Wind },
  { href: "/history", label: "Riwayat", icon: CalendarClock },
  { href: "/settings", label: "Pengaturan", icon: Settings },
] as const;

export function markLandingSeenCookie() {
  if (typeof document === "undefined") return;
  document.cookie = "cd_seen=1; max-age=31536000; path=/; SameSite=Lax";
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [scrolled, setScrolled] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [signOutConfirmOpen, setSignOutConfirmOpen] = useState(false);

  const fetchPublicCms = useCmsStore((s) => s.fetchPublicCms);
  const aiSource = useStatusStore((s) => s.aiSource);
  const syncStatus = useStatusStore((s) => s.syncStatus);
  const isDemoMode = useStatusStore((s) => s.isDemoMode);
  const user = useStatusStore((s) => s.user);
  const setUser = useStatusStore((s) => s.setUser);
  const setDemoMode = useStatusStore((s) => s.setDemoMode);
  const showToast = useStatusStore((s) => s.showToast);

  const demoConfirmOpen = useUiStore((s) => s.demoConfirmOpen);
  const setDemoConfirmOpen = useUiStore((s) => s.setDemoConfirmOpen);

  const replaceAllLogs = useDayStore((s) => s.replaceAllLogs);
  const resetAllLogs = useDayStore((s) => s.resetAllLogs);
  const replaceAllTasks = useTaskStore((s) => s.replaceAllTasks);
  const resetAllTasks = useTaskStore((s) => s.resetAllTasks);
  const displayName = useProfileStore((s) => s.displayName);
  const updateProfile = useProfileStore((s) => s.updateProfile);
  const resetProfile = useProfileStore((s) => s.resetProfile);

  const isLandingPage = pathname === "/";
  const isAuthPage = pathname === "/auth";
  const isAdminPage = pathname.startsWith("/admin");

  useEffect(() => {
    void fetchPublicCms();
  }, [fetchPublicCms]);

  useEffect(() => {
    if (pathname === "/hari-ini") {
      markLandingSeenCookie();
    }
  }, [pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadSession() {
      if (
        !process.env.NEXT_PUBLIC_SUPABASE_URL ||
        !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
      ) {
        return;
      }
      try {
        const supabase = createClient();
        const {
          data: { user: authUser },
        } = await supabase.auth.getUser();
        if (cancelled) return;
        if (!authUser) {
          setUser(null);
          return;
        }
        const { data: profile } = await supabase
          .from("profiles")
          .select("role, full_name")
          .eq("id", authUser.id)
          .maybeSingle();
        if (cancelled) return;
        const role =
          profile?.role === "admin" || profile?.role === "demo_admin"
            ? profile.role
            : "user";
        const fullName =
          typeof profile?.full_name === "string" ? profile.full_name.trim() : "";
        setUser({
          id: authUser.id,
          email: authUser.email ?? "",
          fullName,
          role,
        });
        if (fullName) updateProfile({ displayName: fullName });
      } catch {
        // Tetap mode tamu
      }
    }
    void loadSession();
    return () => {
      cancelled = true;
    };
  }, [setUser, updateProfile]);

  const handleActivateDemo = () => {
    const seed = generateDemoSeed(todayIsoWib());
    replaceAllLogs(seed.logs, true);
    replaceAllTasks(seed.tasks);
    setDemoMode(true);
    setDemoConfirmOpen(false);
    showToast("7 hari data contoh sudah diisi.");
    if (pathname !== "/hari-ini") router.push("/hari-ini");
  };

  const handleResetDemo = () => {
    resetAllLogs();
    resetAllTasks();
    resetProfile();
    setDemoMode(false);
    showToast("Semua data contoh sudah dihapus.");
  };

  const performSignOut = async () => {
    setAccountOpen(false);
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
      // Hapus data akun tersinkron dari perangkat bersama (FRONTEND.md 8.6.1 D)
      resetAllLogs();
      resetAllTasks();
    }
    showToast("Kamu sudah keluar.");
    router.push("/hari-ini");
  };

  const requestSignOut = () => {
    setAccountOpen(false);
    if (syncStatus === "pending") {
      setSignOutConfirmOpen(true);
    } else {
      void performSignOut();
    }
  };

  // Landing (/) dan /auth memiliki tata letak sendiri tanpa chrome AppShell (FRONTEND.md 7)
  if (isLandingPage || isAuthPage) {
    return (
      <>
        <a
          href="#isi"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 bg-ink text-on-ink px-4 py-2 rounded-full text-[15px] font-medium"
        >
          Lewati ke isi
        </a>
        <div id="isi" className="min-h-[100svh] flex flex-col">
          {children}
        </div>
        <ToastHost />
      </>
    );
  }

  const shownAccountName = user?.fullName || displayName;
  const activeNavIndex = NAV_ITEMS.findIndex((item) =>
    pathname.startsWith(item.href),
  );
  const transitionTypesForNav = (targetIdx: number): string[] | undefined => {
    if (activeNavIndex < 0 || targetIdx === activeNavIndex) return undefined;
    return targetIdx > activeNavIndex ? ["maju"] : ["mundur"];
  };

  return (
    <div className="min-h-[100svh] flex flex-col bg-bg text-ink">
      <a
        href="#isi"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 bg-ink text-on-ink px-4 py-2 rounded-full text-[15px] font-medium"
      >
        Lewati ke isi
      </a>

      {/* Top Bar — 56px mobile, 64px desktop sticky (FRONTEND.md 7, G7 anchored header) */}
      <header
        data-vt-chrome="1"
        style={{ viewTransitionName: "site-header" }}
        className={`sticky top-0 z-40 h-14 md:h-16 bg-bg transition-colors duration-[var(--dur-fast)] ${
          scrolled ? "border-b border-border" : "border-b border-transparent"
        }`}
      >
        <div className="mx-auto max-w-[1200px] h-full px-4 md:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-8">
            <Link
              href="/?tentang=1"
              className="inline-flex items-center gap-2.5 text-ink no-underline"
            >
              <Character
                zone="Puncak"
                fill={78}
                size={24}
                blinking={false}
                reactiveLiquid={false}
              />
              <span className="text-wordmark">CircaDay</span>
            </Link>

            <nav aria-label="Navigasi utama" className="hidden md:flex items-center gap-6">
              {NAV_ITEMS.map((item, idx) => {
                const active = pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    transitionTypes={transitionTypesForNav(idx)}
                    aria-current={active ? "page" : undefined}
                    data-text={item.label}
                    className={`tab-stable relative h-16 px-1 text-[15px] no-underline ${
                      active
                        ? "text-ink font-medium"
                        : "text-ink-2 font-normal hover:text-ink"
                    }`}
                  >
                    <span>{item.label}</span>
                    {active ? (
                      <ViewTransition
                        name="nav-aktif"
                        share="nav-tab-bar"
                        default="none"
                      >
                        <span
                          aria-hidden="true"
                          className="absolute inset-x-0 bottom-0 h-[2px] bg-ink"
                        />
                      </ViewTransition>
                    ) : null}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setDemoConfirmOpen(true)}
              className="hidden md:inline-flex items-center min-h-11 px-1 text-[15px] font-medium text-ink btn-text-clean cursor-pointer"
            >
              Mode demo
            </button>

            <ThemeToggleButton />
            <Popover.Root open={accountOpen} onOpenChange={setAccountOpen}>
              <Popover.Trigger asChild>
                <button
                  type="button"
                  aria-label="Menu akun"
                  className="hit inline-flex items-center justify-center w-9 h-9 rounded-full border border-border bg-surface text-ink cursor-pointer"
                >
                  <UserRound className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
                </button>
              </Popover.Trigger>
              <Popover.Portal>
                <Popover.Content
                  align="end"
                  sideOffset={8}
                  style={{
                    transformOrigin: "var(--radix-popover-content-transform-origin)",
                  }}
                  className="z-50 w-64 rounded-[12px] bg-surface border border-border shadow-float p-3 flex flex-col gap-1"
                >
                  <div className="px-2 py-2 border-b border-border">
                    {shownAccountName ? (
                      <p className="text-[15px] font-medium text-ink truncate">
                        {shownAccountName}
                      </p>
                    ) : null}
                    <p className="text-[14px] text-ink-2 truncate">
                      {user ? user.email : "Tanpa akun (data di perangkat ini)"}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setAccountOpen(false);
                      setDemoConfirmOpen(true);
                    }}
                    className="md:hidden text-left px-2 py-2.5 rounded-[8px] text-[15px] text-ink hover:bg-bg cursor-pointer"
                  >
                    Mode demo
                  </button>

                  {user && (user.role === "admin" || user.role === "demo_admin") ? (
                    <Link
                      href="/admin"
                      onClick={() => setAccountOpen(false)}
                      className="px-2 py-2.5 rounded-[8px] text-[15px] text-ink hover:bg-bg no-underline"
                    >
                      Panel admin
                    </Link>
                  ) : null}

                  <Link
                    href="/settings#akun"
                    onClick={() => setAccountOpen(false)}
                    className="px-2 py-2.5 rounded-[8px] text-[15px] text-ink hover:bg-bg no-underline"
                  >
                    Pengaturan akun
                  </Link>

                  <Link
                    href="/privacy"
                    onClick={() => setAccountOpen(false)}
                    className="px-2 py-2.5 rounded-[8px] text-[15px] text-ink hover:bg-bg no-underline"
                  >
                    Privasi dan disclaimer
                  </Link>

                  {user ? (
                    <button
                      type="button"
                      onClick={requestSignOut}
                      className="text-left px-2 py-2.5 rounded-[8px] text-[15px] text-accent-text hover:bg-bg cursor-pointer"
                    >
                      Keluar
                    </button>
                  ) : (
                    <Link
                      href="/auth"
                      onClick={() => setAccountOpen(false)}
                      className="px-2 py-2.5 rounded-[8px] text-[15px] font-medium text-ink hover:bg-bg no-underline"
                    >
                      Masuk atau daftar
                    </Link>
                  )}
                </Popover.Content>
              </Popover.Portal>
            </Popover.Root>
          </div>
        </div>
      </header>

      {/* Pita Mode Demo aktif (FRONTEND.md 8.1 & 13) */}
      {isDemoMode ? (
        <div className="bg-surface border-b border-border">
          <div className="mx-auto max-w-[1200px] px-4 md:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-[14px] text-ink">
              Sedang memakai data contoh 7 hari.
            </p>
            <button
              type="button"
              onClick={handleResetDemo}
              className="text-[14px] font-medium text-accent-text link-clean cursor-pointer"
            >
              Hapus data contoh
            </button>
          </div>
        </div>
      ) : null}

      <main
        id="isi"
        className="flex-1 pb-[calc(84px+env(safe-area-inset-bottom))] md:pb-12"
      >
        {children}
      </main>

      {/* Footer status sistem (FR-41) + disclaimer medis (FR-43) + Tentang CircaDay */}
      {!isAdminPage ? (
        <footer className="border-t border-border bg-bg pb-[calc(80px+env(safe-area-inset-bottom))] md:pb-8 pt-6">
          <div className="mx-auto max-w-[1200px] px-4 md:px-6 lg:px-8 flex flex-col gap-1.5 text-[14px] text-ink-2">
            <p>
              Sensor: di perangkat · Saran:{" "}
              {aiSource === "ai" ? (
                <>
                  <abbr className="acronym">AI</abbr> aktif
                </>
              ) : (
                "saran lokal"
              )}{" "}
              · Data:{" "}
              {syncStatus === "synced"
                ? "tersinkron"
                : syncStatus === "syncing"
                  ? "menyinkronkan…"
                  : "tersimpan lokal"}
            </p>
            <p className="flex flex-wrap gap-x-4 gap-y-1">
              <span>
                Bukan alat medis.{" "}
                <Link href="/privacy" className="text-ink link-clean">
                  Baca halaman Privasi
                </Link>
                .
              </span>
              <Link href="/?tentang=1" className="text-ink-2 hover:text-ink link-clean">
                Tentang CircaDay
              </Link>
            </p>
          </div>
        </footer>
      ) : null}

      {/* Bottom Nav mobile (< 768px) — 4 item, tinggi 64px + safe area (G7 anchored) */}
      <nav
        aria-label="Navigasi bawah"
        data-vt-chrome="1"
        style={{ viewTransitionName: "site-bottom-nav" }}
        className="md:hidden fixed inset-x-0 bottom-0 z-40 bg-surface border-t border-border pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-4 h-16">
          {NAV_ITEMS.map((item, idx) => {
            const Icon = item.icon;
            const active = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                transitionTypes={transitionTypesForNav(idx)}
                aria-current={active ? "page" : undefined}
                className={`relative flex flex-col items-center justify-center gap-1 text-[14px] no-underline ${
                  active ? "text-ink font-medium" : "text-ink-2 font-normal"
                }`}
              >
                {active ? (
                  <ViewTransition
                    name="nav-aktif-mobile"
                    share="nav-tab-bar"
                    default="none"
                  >
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-3 top-0 h-[2px] bg-ink"
                    />
                  </ViewTransition>
                ) : null}
                <Icon className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Dialog konfirmasi Mode Demo (FR-32) */}
      <Sheet
        open={demoConfirmOpen}
        onOpenChange={setDemoConfirmOpen}
        title="Isi 7 hari data contoh?"
        description="Data yang tersimpan di perangkat ini akan diganti dengan 7 hari riwayat contoh yang konsisten."
      >
        <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
          <Button variant="secondary" onClick={() => setDemoConfirmOpen(false)}>
            Batal
          </Button>
          <Button variant="primary" onClick={handleActivateDemo}>
            Isi data contoh
          </Button>
        </div>
      </Sheet>

      {/* Dialog peringatan keluar saat ada data belum tersinkron (FRONTEND.md 8.6.1 D) */}
      <Sheet
        open={signOutConfirmOpen}
        onOpenChange={setSignOutConfirmOpen}
        title="Keluar dari akun?"
        description="Ada data yang belum tersimpan ke akun. Kalau keluar sekarang, data itu tetap ada di perangkat ini sebagai data tanpa akun."
      >
        <div className="flex flex-wrap items-center justify-between gap-6 pt-2">
          <Button variant="secondary" onClick={() => setSignOutConfirmOpen(false)}>
            Batal
          </Button>
          <Button variant="primary" onClick={() => void performSignOut()}>
            Keluar
          </Button>
        </div>
      </Sheet>

      <ToastHost />
      <DebugPanel />
    </div>
  );
}
