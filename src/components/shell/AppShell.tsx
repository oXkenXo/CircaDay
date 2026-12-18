"use client";

import * as Popover from "@radix-ui/react-popover";
import {
  Battery,
  CalendarClock,
  Settings,
  UserRound,
  Wind,
} from "lucide-react";
import { useReducedMotion } from "motion/react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  type ReactNode,
  useEffect,
  useRef,
  useState,
  ViewTransition,
} from "react";
import { Character } from "@/components/battery/Character";
import { DebugPanel } from "@/components/sensors/DebugPanel";
import { Button } from "@/components/ui/Button";
import { Sheet } from "@/components/ui/Sheet";
import { ThemeToggleButton } from "@/components/ui/ThemeToggleButton";
import { ToastHost } from "@/components/ui/Toast";
import { normalizeActivityRoute, trackActivity } from "@/lib/activityLog";
import { generateDemoSeed } from "@/lib/demo/seed";
import { activeDayIsoWib } from "@/lib/format";
import { useDisablePageViewTransition } from "@/lib/hooks/useDisablePageViewTransition";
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

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const reduced = useReducedMotion();
  const disablePageVt = useDisablePageViewTransition();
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
  const activeNavIndex = NAV_ITEMS.findIndex((item) =>
    pathname.startsWith(item.href),
  );

  const desktopNavRef = useRef<HTMLElement | null>(null);
  const desktopTabRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const desktopIndicatorRef = useRef<HTMLSpanElement | null>(null);
  const desktopIndicatorReadyRef = useRef(false);
  const activeNavIndexRef = useRef(activeNavIndex);
  const reducedRef = useRef(reduced);

  useEffect(() => {
    activeNavIndexRef.current = activeNavIndex;
    reducedRef.current = reduced;
  }, [activeNavIndex, reduced]);

  // Efek 1: Meluncurkan indikator garis bawah setiap kali tab aktif berubah (hanya sumbu X lokal)
  useEffect(() => {
    const indicator = desktopIndicatorRef.current;
    if (!indicator) {
      desktopIndicatorReadyRef.current = false;
      return;
    }

    if (activeNavIndex < 0) {
      indicator.style.transition = reduced ? "none" : "opacity 160ms var(--ease-out)";
      indicator.style.opacity = "0";
      desktopIndicatorReadyRef.current = false;
      return;
    }

    const target = desktopTabRefs.current[activeNavIndex];
    if (!target || target.offsetWidth === 0) {
      indicator.style.opacity = "0";
      return;
    }

    const wasReady = desktopIndicatorReadyRef.current;
    indicator.style.transition =
      !wasReady || reduced
        ? "none"
        : "transform 280ms var(--ease-out), width 280ms var(--ease-out), opacity 160ms var(--ease-out)";
    indicator.style.transform = `translate3d(${target.offsetLeft}px, 0, 0)`;
    indicator.style.width = `${target.offsetWidth}px`;
    indicator.style.opacity = "1";

    if (!wasReady) {
      void indicator.offsetWidth;
      desktopIndicatorReadyRef.current = true;
    }
  }, [activeNavIndex, reduced, isLandingPage, isAuthPage]);

  // Efek 2: Sinkronkan posisi hanya saat lebar <nav> berubah (resize) atau font selesai dimuat — tidak pernah menimpa animasi klik tab
  useEffect(() => {
    if (isLandingPage || isAuthPage) return;
    const navEl = desktopNavRef.current;
    if (!navEl) return;

    const snapQuietly = () => {
      const indicator = desktopIndicatorRef.current;
      const idx = activeNavIndexRef.current;
      const target = idx >= 0 ? desktopTabRefs.current[idx] : null;
      if (!indicator || !target || target.offsetWidth === 0) return;
      indicator.style.transition = "none";
      indicator.style.transform = `translate3d(${target.offsetLeft}px, 0, 0)`;
      indicator.style.width = `${target.offsetWidth}px`;
      indicator.style.opacity = "1";
      void indicator.offsetWidth;
      desktopIndicatorReadyRef.current = true;
    };

    let cancelled = false;
    if (typeof document !== "undefined" && document.fonts?.status !== "loaded" && document.fonts?.ready) {
      void document.fonts.ready.then(() => {
        if (!cancelled) snapQuietly();
      });
    }

    if (typeof ResizeObserver === "undefined") {
      return () => {
        cancelled = true;
      };
    }

    let lastNavWidth = navEl.offsetWidth;
    const ro = new ResizeObserver(() => {
      const nextWidth = navEl.offsetWidth;
      if (nextWidth === lastNavWidth) return;
      lastNavWidth = nextWidth;
      snapQuietly();
    });
    ro.observe(navEl);
    return () => {
      cancelled = true;
      ro.disconnect();
    };
  }, [isLandingPage, isAuthPage]);

  const lastTrackedPathRef = useRef<string | null>(null);
  useEffect(() => {
    if (!pathname || pathname === lastTrackedPathRef.current) return;
    lastTrackedPathRef.current = pathname;
    trackActivity({
      event: "nav.page_view",
      route: normalizeActivityRoute(pathname),
    });
  }, [pathname]);

  useEffect(() => {
    void fetchPublicCms();
  }, [fetchPublicCms]);

  // Pantau scroll untuk border top bar & atur offset header/bottom bar (P0-2)
  useEffect(() => {
    const syncOffsets = () => {
      const isDesktop =
        typeof window !== "undefined" && window.innerWidth >= 768;
      const showBottomNav = !isDesktop && !isLandingPage && !isAuthPage;
      document.documentElement.style.setProperty(
        "--app-header-offset",
        isDesktop ? "64px" : "56px",
      );
      document.documentElement.style.setProperty(
        "--bottom-nav-offset",
        showBottomNav ? "64px" : "0px",
      );
    };

    const onScroll = () => {
      setScrolled(window.scrollY > 4);
    };

    syncOffsets();
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", syncOffsets, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", syncOffsets);
      document.documentElement.style.setProperty("--bottom-nav-offset", "0px");
    };
  }, [isLandingPage, isAuthPage]);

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
    const seed = generateDemoSeed(
      activeDayIsoWib(useDayStore.getState().logs),
    );
    replaceAllLogs(seed.logs, true);
    replaceAllTasks(seed.tasks);
    setDemoMode(true);
    setDemoConfirmOpen(false);
    trackActivity({
      event: "action.demo_seed",
      route: normalizeActivityRoute(pathname),
      method: "demo",
    });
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
    trackActivity({
      event: "auth.logout",
      route: normalizeActivityRoute(pathname),
    });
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
  const transitionTypesForNav = (targetIdx: number): string[] | undefined => {
    if (disablePageVt) return undefined;
    if (activeNavIndex < 0 || targetIdx === activeNavIndex) return undefined;
    return targetIdx > activeNavIndex ? ["maju"] : ["mundur"];
  };

  const headerContent = (
    <header
      data-vt-chrome="1"
      className={`sticky top-0 z-40 bg-bg ${
        scrolled
          ? "border-b border-border"
          : "border-b border-border md:border-transparent"
      }`}
    >
      {/* Header tunggal: Desktop 64px (logo + 4 tab + tema + akun), Mobile 56px (logo + tema + akun saja — P0-2) */}
      <div className="mx-auto max-w-[1200px] h-14 md:h-16 px-4 md:px-6 lg:px-8 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 md:gap-8 min-w-0">
          <Link
            href="/hari-ini"
            aria-label="Ke halaman Hari ini CircaDay"
            className="inline-flex items-center gap-2.5 text-ink no-underline min-h-11 -ml-1 px-1 md:ml-0 md:px-0 shrink-0"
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

          {/* Desktop >=768px: 4 tab utama dengan indikator meluncur lokal (tahan scroll reset & ViewTransition) */}
          <nav
            ref={desktopNavRef}
            aria-label="Navigasi utama"
            className="relative hidden md:flex items-center gap-6"
          >
            {NAV_ITEMS.map((item, idx) => {
              const active = pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  ref={(el) => {
                    desktopTabRefs.current[idx] = el;
                  }}
                  href={item.href}
                  transitionTypes={transitionTypesForNav(idx)}
                  aria-current={active ? "page" : undefined}
                  data-text={item.label}
                  className={`tab-stable relative h-16 px-1 text-[15px] no-underline transition-colors ${
                    active
                      ? "text-ink font-medium"
                      : "text-ink-2 font-normal hover:text-ink"
                  }`}
                >
                  <span>{item.label}</span>
                </Link>
              );
            })}
            <span
              ref={desktopIndicatorRef}
              aria-hidden="true"
              data-nav-indicator="desktop"
              style={{ opacity: 0 }}
              className="pointer-events-none absolute bottom-0 left-0 h-[2px] bg-ink will-change-transform"
            />
          </nav>
        </div>

        <div className="flex items-center gap-2.5 md:gap-4 shrink-0">
          <ThemeToggleButton />

          <Popover.Root open={accountOpen} onOpenChange={setAccountOpen}>
            <Popover.Trigger asChild>
              <button
                type="button"
                aria-label="Menu akun"
                title="Menu akun"
                className="btn-press inline-flex items-center justify-center w-11 h-11 rounded-full border border-border bg-surface text-ink hover:border-ink-2 transition-colors cursor-pointer"
              >
                <UserRound
                  className="w-5 h-5"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              </button>
            </Popover.Trigger>
            <Popover.Portal>
              <Popover.Content
                align="end"
                sideOffset={8}
                style={{
                  transformOrigin:
                    "var(--radix-popover-content-transform-origin)",
                }}
                className="z-50 w-64 rounded-[4px] bg-surface border border-border shadow-float p-3 flex flex-col gap-1"
              >
                <div className="px-2 py-2 border-b border-border">
                  {shownAccountName ? (
                    <p className="text-[15px] font-medium text-ink truncate">
                      {shownAccountName}
                    </p>
                  ) : null}
                  <p className="text-[14px] text-ink-2 truncate">
                    {user
                      ? user.email
                      : "Tanpa akun (data di perangkat ini)"}
                  </p>
                </div>

                {user &&
                (user.role === "admin" || user.role === "demo_admin") ? (
                  <Link
                    href="/admin"
                    onClick={() => setAccountOpen(false)}
                    className="px-2 py-2.5 rounded-[4px] text-[15px] text-ink hover:bg-bg no-underline"
                  >
                    Panel admin
                  </Link>
                ) : null}

                <Link
                  href="/settings#akun"
                  onClick={() => setAccountOpen(false)}
                  className="px-2 py-2.5 rounded-[4px] text-[15px] text-ink hover:bg-bg no-underline"
                >
                  Pengaturan akun
                </Link>

                <Link
                  href="/privacy"
                  onClick={() => setAccountOpen(false)}
                  className="px-2 py-2.5 rounded-[4px] text-[15px] text-ink hover:bg-bg no-underline"
                >
                  Privasi dan disclaimer
                </Link>

                {user ? (
                  <button
                    type="button"
                    onClick={requestSignOut}
                    className="text-left px-2 py-2.5 rounded-[4px] text-[15px] text-accent-text hover:bg-bg cursor-pointer"
                  >
                    Keluar
                  </button>
                ) : (
                  <Link
                    href="/auth"
                    onClick={() => setAccountOpen(false)}
                    className="px-2 py-2.5 rounded-[4px] text-[15px] font-medium text-ink hover:bg-bg no-underline"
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
  );

  return (
    <div className="min-h-[100svh] flex flex-col bg-bg text-ink">
      <a
        href="#isi"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 bg-ink text-on-ink px-4 py-2 rounded-full text-[15px] font-medium"
      >
        Lewati ke isi
      </a>

      {disablePageVt ? (
        headerContent
      ) : (
        <ViewTransition name="header" share="morph" default="none">
          {headerContent}
        </ViewTransition>
      )}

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
        className={`flex-1 ${
          isAdminPage ? "pb-24 md:pb-12" : "pb-12"
        }`}
      >
        {children}
      </main>

      {/* Footer status sistem (FR-41) + disclaimer medis (FR-43) + Tentang CircaDay */}
      {!isAdminPage ? (
        <footer className="border-t border-border bg-bg pb-[calc(88px+env(safe-area-inset-bottom))] md:pb-[calc(28px+env(safe-area-inset-bottom))] pt-6">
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
              <Link href="/cara-kerja" className="text-ink-2 hover:text-ink link-clean">
                Cara kerja
              </Link>
              <Link
                href="/"
                className="text-ink-2 hover:text-ink link-clean"
              >
                Tentang CircaDay
              </Link>
            </p>
          </div>
        </footer>
      ) : null}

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
          <Button
            variant="secondary"
            onClick={() => setSignOutConfirmOpen(false)}
          >
            Batal
          </Button>
          <Button variant="primary" onClick={() => void performSignOut()}>
            Keluar
          </Button>
        </div>
      </Sheet>

      {/* Bar navigasi bawah tetap untuk HP (< 768px, P0-2): 4 item ikon + label, >= 56px + safe-area, target >= 48px */}
      <nav
        aria-label="Navigasi halaman"
        className="md:hidden fixed inset-x-0 bottom-0 z-40 border-t border-border bg-bg pb-[env(safe-area-inset-bottom)]"
      >
        <div className="relative grid grid-cols-4 h-16">
          <span
            aria-hidden="true"
            data-nav-indicator="mobile"
            style={{
              transform: `translate3d(${Math.max(0, activeNavIndex) * 100}%, 0, 0)`,
            }}
            className={`pointer-events-none absolute top-0 left-0 w-1/4 h-[2.5px] px-3 will-change-transform ${
              activeNavIndex >= 0 ? "opacity-100" : "opacity-0"
            } ${
              reduced
                ? ""
                : "transition-[transform,opacity] duration-[240ms] ease-[var(--ease-out)]"
            }`}
          >
            <span className="block w-full h-full rounded-b-full bg-ink" />
          </span>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`relative flex flex-col items-center justify-center gap-1 min-h-[48px] px-1 no-underline transition-colors ${
                  active
                    ? "text-ink font-medium"
                    : "text-ink-2 font-normal hover:text-ink"
                }`}
              >
                <Icon
                  size={20}
                  strokeWidth={active ? 2 : 1.75}
                  absoluteStrokeWidth
                  aria-hidden="true"
                />
                <span className="text-[12px] min-[375px]:text-[13px] leading-none whitespace-nowrap">
                  {item.label}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>

      <ToastHost />
      <DebugPanel />
    </div>
  );
}
