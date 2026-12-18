"use client";

import * as Switch from "@radix-ui/react-switch";
import {
  Activity,
  Check,
  ChevronDown,
  FileText,
  Plus,
  RotateCcw,
  ShieldAlert,
  SlidersHorizontal,
  Users,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { MiniBattery } from "@/components/battery/Battery24";
import { Button } from "@/components/ui/Button";
import { Panel } from "@/components/ui/Panel";
import { RollingNumber } from "@/components/ui/RollingNumber";
import { Sheet } from "@/components/ui/Sheet";
import { DEFAULT_SCENARIOS } from "@/lib/cms/fallback";
import {
  DEFAULT_CONSTANTS,
  type EngineConstants,
  simulate,
  withConstants,
} from "@/lib/engine/engine";
import { EASE_OUT, SPRING_SNAP } from "@/lib/motion";
import { engineConstantsSchema } from "@/lib/schemas/cms";
import { useStatusStore } from "@/lib/stores/statusStore";

type MainTab = "cms" | "constants" | "logs" | "users" | "activity";
type CmsSubTab =
  | "recovery-protocols"
  | "caffeine-presets"
  | "scenarios"
  | "energy-tips";

interface LogRow {
  id: string;
  category: string;
  level: string;
  action: string;
  actor_id?: string | null;
  ip_hash?: string | null;
  latency_ms: number | null;
  status: string | null;
  metadata: Record<string, unknown> | null;
  created_at: string;
}

interface ActivityLogRow extends LogRow {
  actor: {
    email: string | null;
    full_name: string | null;
    role: string;
  } | null;
}

interface ActivitySummary {
  judgeLogins: number;
  failedLogins: number;
  events24h: number;
}

interface AdminUserRow {
  id: string;
  email: string | null;
  full_name: string | null;
  role: "user" | "demo_admin" | "admin";
  created_at: string;
}

interface DailyStatRow {
  log_date: string;
  users: number;
  avg_energy: number | null;
  avg_sleep: number | null;
  avg_screen: number | null;
  avg_sleep_readiness: number | null;
}

const NAV_TABS: {
  id: MainTab;
  label: string;
  icon: typeof FileText;
}[] = [
  { id: "cms", label: "Konten", icon: FileText },
  { id: "constants", label: "Konstanta", icon: SlidersHorizontal },
  { id: "logs", label: "Log AI", icon: Activity },
  { id: "users", label: "Pengguna", icon: Users },
];

const CONSTANT_FIELDS: {
  key: keyof Pick<
    EngineConstants,
    | "k_tidur"
    | "B_dasar"
    | "P_sirk"
    | "w_layar"
    | "H"
    | "cap_kafein"
    | "R_harian_max"
    | "R_tidur"
    | "zona_puncak"
    | "zona_stabil"
    | "zona_rendah"
  >;
  label: string;
  range: string;
  step: number;
}[] = [
  { key: "k_tidur", label: "Penalti kurang tidur per jam (k_tidur)", range: "0–50", step: 0.5 },
  { key: "B_dasar", label: "Pengurasan dasar per jam (B_dasar)", range: "0–20", step: 0.1 },
  { key: "P_sirk", label: "Penalti penurunan siang (P_sirk)", range: "0–20", step: 0.1 },
  { key: "w_layar", label: "Bobot paparan layar (w_layar)", range: "0–10", step: 0.1 },
  { key: "H", label: "Waktu paruh kafein (H, jam)", range: "1–12", step: 0.5 },
  { key: "cap_kafein", label: "Batas dorongan kafein per jam", range: "0–20", step: 0.5 },
  { key: "R_harian_max", label: "Batas bonus pemulihan harian", range: "0–100", step: 1 },
  { key: "R_tidur", label: "Pengisian per jam tidur (R_tidur)", range: "0–50", step: 0.5 },
  { key: "zona_puncak", label: "Batas bawah zona Segar", range: "0–100", step: 1 },
  { key: "zona_stabil", label: "Batas bawah zona Cukup", range: "0–100", step: 1 },
  { key: "zona_rendah", label: "Batas bawah zona Mulai lelah", range: "0–100", step: 1 },
];

/**
 * Panel Admin `/admin` (FR-37, FR-38, FR-39, FR-40, FRONTEND.md 8.9 & DESIGN.md 12):
 * Rel vertikal 3 kolom + ruang kerja 9 kolom, tanpa panggung gelap, semua select `appearance-none` + `ChevronDown` right-3.5.
 */
export function AdminClient() {
  const reduced = useReducedMotion();
  const user = useStatusStore((s) => s.user);
  const showToast = useStatusStore((s) => s.showToast);

  const [tab, setTab] = useState<MainTab>("cms");
  const [cmsSub, setCmsSub] = useState<CmsSubTab>("recovery-protocols");

  // CMS state
  const [cmsItems, setCmsItems] = useState<Record<string, unknown>[]>([]);
  const [cmsLoading, setCmsLoading] = useState(false);
  const [cmsError, setCmsError] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newMg, setNewMg] = useState(95);
  const [newTipZone, setNewTipZone] = useState("Semua");
  const [newTipFactor, setNewTipFactor] = useState("umum");
  const [newTipTemplate, setNewTipTemplate] = useState("");
  const [savingAdd, setSavingAdd] = useState(false);

  // Constants state
  const [constants, setConstants] = useState<EngineConstants>({
    ...DEFAULT_CONSTANTS,
  });
  const [constSaving, setConstSaving] = useState(false);
  const [constError, setConstError] = useState<string | null>(null);

  // Logs state
  const [logs, setLogs] = useState<LogRow[]>([]);
  const [logsTotal, setLogsTotal] = useState(0);
  const [logsLoading, setLogsLoading] = useState(false);
  const [logStatus, setLogStatus] = useState("");
  const [logCategory, setLogCategory] = useState("ai");
  const [logSearch, setLogSearch] = useState("");
  const [logPage, setLogPage] = useState(1);

  // Users state
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [dailyStats, setDailyStats] = useState<DailyStatRow[]>([]);
  const [usersLoading, setUsersLoading] = useState(false);

  // Activity logs state (KHUSUS developer role === "admin")
  const [activityLogs, setActivityLogs] = useState<ActivityLogRow[]>([]);
  const [activityTotal, setActivityTotal] = useState(0);
  const [activitySummary, setActivitySummary] = useState<ActivitySummary>({
    judgeLogins: 0,
    failedLogins: 0,
    events24h: 0,
  });
  const [activityLoading, setActivityLoading] = useState(false);
  const [activityGroup, setActivityGroup] = useState<
    "all" | "auth" | "action" | "error"
  >("all");
  const [activityStatus, setActivityStatus] = useState("");
  const [activitySearch, setActivitySearch] = useState("");
  const [activityPage, setActivityPage] = useState(1);

  const isDemoAdmin = user?.role === "demo_admin";
  const isFullAdmin = user?.role === "admin";
  const visibleTabs = useMemo(
    () =>
      isFullAdmin
        ? [
            ...NAV_TABS,
            {
              id: "activity" as const,
              label: "Aktivitas",
              icon: ShieldAlert,
            },
          ]
        : NAV_TABS,
    [isFullAdmin],
  );

  const handleApiWriteFeedback = useCallback(
    async (res: Response, successMsg: string): Promise<boolean> => {
      if (res.ok) {
        showToast(successMsg);
        return true;
      }
      const json = (await res.json().catch(() => null)) as {
        error?: { code?: string; message?: string };
      } | null;
      if (res.status === 403 && json?.error?.code === "READ_ONLY") {
        showToast("Akun juri hanya bisa melihat. Perubahan tidak disimpan.");
      } else {
        showToast(
          json?.error?.message ?? "Gagal menyimpan perubahan. Coba lagi.",
        );
      }
      return false;
    },
    [showToast],
  );

  const loadCms = useCallback(async (resource: CmsSubTab) => {
    setCmsLoading(true);
    setCmsError(null);
    try {
      const res = await fetch(`/api/admin/cms/${resource}?includeInactive=1`);
      if (!res.ok) throw new Error("CMS_ERR");
      const json = (await res.json()) as { items?: Record<string, unknown>[] };
      setCmsItems(json.items ?? []);
    } catch {
      setCmsError("Data konten belum bisa dimuat. Coba lagi.");
    } finally {
      setCmsLoading(false);
    }
  }, []);

  const loadConstants = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/cms/app-config");
      if (!res.ok) return;
      const json = (await res.json()) as {
        items?: { key: string; value: unknown }[];
      };
      const row = json.items?.find((x) => x.key === "engine_constants");
      if (row && row.value && typeof row.value === "object") {
        setConstants(withConstants(row.value as Partial<EngineConstants>));
      }
    } catch {
      // Pakai DEFAULT_CONSTANTS
    }
  }, []);

  const loadLogs = useCallback(async () => {
    setLogsLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(logPage),
        pageSize: "25",
      });
      if (logCategory) params.set("category", logCategory);
      if (logStatus) params.set("status", logStatus);
      if (logSearch.trim()) params.set("search", logSearch.trim());

      const res = await fetch(`/api/admin/logs?${params.toString()}`);
      if (!res.ok) throw new Error("LOGS_ERR");
      const json = (await res.json()) as { items?: LogRow[]; total?: number };
      setLogs(json.items ?? []);
      setLogsTotal(json.total ?? 0);
    } catch {
      setLogs([]);
    } finally {
      setLogsLoading(false);
    }
  }, [logPage, logCategory, logStatus, logSearch]);

  const loadUsers = useCallback(async () => {
    setUsersLoading(true);
    try {
      const res = await fetch("/api/admin/users?days=7");
      if (!res.ok) throw new Error("USERS_ERR");
      const json = (await res.json()) as {
        users?: AdminUserRow[];
        dailyStats?: DailyStatRow[];
      };
      setUsers(json.users ?? []);
      setDailyStats(json.dailyStats ?? []);
    } catch {
      setUsers([]);
    } finally {
      setUsersLoading(false);
    }
  }, []);

  const loadActivity = useCallback(async () => {
    if (!isFullAdmin) return;
    setActivityLoading(true);
    try {
      const params = new URLSearchParams({
        group: activityGroup,
        page: String(activityPage),
        pageSize: "30",
      });
      if (activityStatus) params.set("status", activityStatus);
      if (activitySearch.trim()) params.set("search", activitySearch.trim());

      const res = await fetch(`/api/admin/activity?${params.toString()}`);
      if (!res.ok) throw new Error("ACTIVITY_ERR");
      const json = (await res.json()) as {
        items?: ActivityLogRow[];
        total?: number;
        summary?: ActivitySummary;
      };
      setActivityLogs(json.items ?? []);
      setActivityTotal(json.total ?? 0);
      if (json.summary) setActivitySummary(json.summary);
    } catch {
      setActivityLogs([]);
    } finally {
      setActivityLoading(false);
    }
  }, [isFullAdmin, activityGroup, activityStatus, activitySearch, activityPage]);

  useEffect(() => {
    let active = true;
    const run = async () => {
      await Promise.resolve();
      if (!active) return;
      if (tab === "cms") await loadCms(cmsSub);
      else if (tab === "constants") await loadConstants();
      else if (tab === "logs") await loadLogs();
      else if (tab === "users") await loadUsers();
      else if (tab === "activity" && isFullAdmin) await loadActivity();
    };
    void run();
    return () => {
      active = false;
    };
  }, [
    tab,
    cmsSub,
    isFullAdmin,
    loadCms,
    loadConstants,
    loadLogs,
    loadUsers,
    loadActivity,
  ]);

  // Toggle is_active (NON-OPTIMISTIS agar juri melihat penolakan 403)
  const handleToggleActive = async (id: string, nextActive: boolean) => {
    try {
      const res = await fetch(`/api/admin/cms/${cmsSub}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, is_active: nextActive }),
      });
      const ok = await handleApiWriteFeedback(
        res,
        nextActive ? "Item diaktifkan." : "Item dinonaktifkan.",
      );
      if (ok) void loadCms(cmsSub);
    } catch {
      showToast("Sedang offline. Coba lagi saat tersambung.");
    }
  };

  const handleCreateCms = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingAdd(true);
    try {
      let body: Record<string, unknown> = {};
      if (cmsSub === "caffeine-presets") {
        body = {
          name: newName.trim(),
          caffeine_mg: Number(newMg),
          icon_name: "coffee",
        };
      } else if (cmsSub === "energy-tips") {
        body = {
          zone: newTipZone,
          factor: newTipFactor,
          template: newTipTemplate.trim(),
          action: "recovery",
        };
      } else if (cmsSub === "recovery-protocols") {
        body = {
          title: newName.trim(),
          category: "neck",
          sensor_type: "timer",
          duration_sec: 30,
          energy_boost: 5,
          steps: [
            {
              text: "Regangkan bahu perlahan",
              check: { type: "timer" },
              hold_sec: 10,
            },
          ],
        };
      } else {
        body = {
          slug: newName
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-|-$/g, ""),
          name: newName.trim(),
          description: "Skenario tambahan",
          payload: DEFAULT_SCENARIOS[2].payload,
        };
      }

      const res = await fetch(`/api/admin/cms/${cmsSub}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const ok = await handleApiWriteFeedback(res, "Item baru tersimpan.");
      if (ok) {
        setAddOpen(false);
        setNewName("");
        setNewTipTemplate("");
        void loadCms(cmsSub);
      }
    } catch {
      showToast("Sedang offline. Coba lagi saat tersambung.");
    } finally {
      setSavingAdd(false);
    }
  };

  const handleSaveConstants = async (e: React.FormEvent) => {
    e.preventDefault();
    setConstError(null);
    const parsed = engineConstantsSchema.safeParse(constants);
    if (!parsed.success) {
      setConstError(
        parsed.error.issues[0]?.message ?? "Rentang konstanta tidak valid.",
      );
      return;
    }

    setConstSaving(true);
    try {
      const res = await fetch("/api/admin/cms/app-config", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: "engine_constants", value: parsed.data }),
      });
      await handleApiWriteFeedback(res, "Konstanta mesin tersimpan.");
    } catch {
      showToast("Sedang offline. Coba lagi saat tersambung.");
    } finally {
      setConstSaving(false);
    }
  };

  const handleRoleChange = async (id: string, role: AdminUserRow["role"]) => {
    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, role }),
      });
      const ok = await handleApiWriteFeedback(res, "Peran pengguna diperbarui.");
      if (ok) void loadUsers();
    } catch {
      showToast("Sedang offline. Coba lagi saat tersambung.");
    }
  };

  const previewSim = useMemo(
    () => simulate(DEFAULT_SCENARIOS[0].payload, constants),
    [constants],
  );

  // Ringkasan telemetri Log AI (FRONTEND 8.9 & DESIGN 12)
  const logSummary = useMemo(() => {
    let success = 0;
    let fallback = 0;
    let latencySum = 0;
    let latencyCount = 0;
    for (const r of logs) {
      if (r.status === "SUCCESS" || r.status === "OK") success += 1;
      if (r.status === "FALLBACK_LOCAL") fallback += 1;
      if (typeof r.latency_ms === "number") {
        latencySum += r.latency_ms;
        latencyCount += 1;
      }
    }
    const avgLatency =
      latencyCount > 0 ? Math.round(latencySum / latencyCount) : 0;
    return { success, fallback, avgLatency };
  }, [logs]);

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 md:px-6 lg:px-8 pt-6 lg:pt-10 pb-20 flex flex-col gap-6">
      {/* Kepala halaman & pita Mode Juri */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h1 className="text-page-title text-ink">
            Panel <span className="font-normal text-ink-2">admin</span>
          </h1>
          <span className="text-[14px] text-ink-2">
            {isDemoAdmin ? "Akun juri · hanya lihat" : "Admin"}
          </span>
        </div>

        {isDemoAdmin ? (
          <div
            role="status"
            className="rounded-[4px] bg-band border border-border px-4 py-3 text-[15px] text-ink"
          >
            Mode juri: kamu bisa melihat semua, perubahan tidak disimpan.
          </div>
        ) : null}
      </div>

      {/* Mobile & Tablet: strip tab horizontal dapat di-scroll */}
      <div
        role="tablist"
        aria-label="Bagian panel admin"
        className="lg:hidden -mx-4 px-4 overflow-x-auto scroll-quiet"
      >
        <div className="inline-flex items-center gap-1.5 border-b border-border pb-2 min-w-full">
          {visibleTabs.map((item) => {
            const active = tab === item.id;
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(item.id)}
                className={`h-10 px-3.5 rounded-full text-[14px] inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? "bg-ink text-on-ink font-medium"
                    : "bg-surface text-ink border border-border"
                }`}
              >
                <Icon
                  size={15}
                  strokeWidth={1.75}
                  absoluteStrokeWidth
                  aria-hidden="true"
                />
                <span data-text={item.label} className="tab-stable">
                  <span>{item.label}</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Desktop: Rel vertikal 3 kolom + Ruang kerja 9 kolom (DESIGN 12 & FRONTEND 8.9) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        <aside className="hidden lg:block lg:col-span-3 sticky top-24">
          <div
            role="tablist"
            aria-orientation="vertical"
            aria-label="Bagian panel admin desktop"
            className="flex flex-col gap-1 rounded-[4px] bg-surface border border-border p-2"
          >
            {visibleTabs.map((item) => {
              const active = tab === item.id;
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setTab(item.id)}
                  className={`relative h-11 px-3.5 rounded-[4px] text-[15px] flex items-center gap-2.5 cursor-pointer transition-colors ${
                    active
                      ? "text-ink font-medium"
                      : "text-ink-2 hover:text-ink"
                  }`}
                >
                  {active ? (
                    <motion.span
                      layoutId={reduced ? undefined : "admin-rail-active"}
                      transition={reduced ? { duration: 0.01 } : SPRING_SNAP}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-[4px] bg-band border border-border"
                    />
                  ) : null}
                  <span className="relative z-10 inline-flex items-center gap-2.5">
                    <Icon
                      size={16}
                      strokeWidth={1.75}
                      absoluteStrokeWidth
                      aria-hidden="true"
                    />
                    <span>{item.label}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </aside>

        <div className="lg:col-span-9 min-w-0">
          <AnimatePresence mode="wait" initial={false}>
            {/* TAB 1: KONTEN CMS (FR-37) */}
            {tab === "cms" ? (
              <motion.div
                key="tab-cms"
                initial={reduced ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={reduced ? undefined : { opacity: 0 }}
                transition={
                  reduced
                    ? { duration: 0.01 }
                    : { duration: 0.16, ease: EASE_OUT }
                }
              >
                <Panel>
                  <div className="flex flex-col gap-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <h2 className="text-section-title text-ink">
                        Konten{" "}
                        <span className="font-normal text-ink-2">
                          aplikasi
                        </span>
                      </h2>
                      <Button variant="primary" onClick={() => setAddOpen(true)}>
                        <Plus
                          size={16}
                          strokeWidth={1.75}
                          absoluteStrokeWidth
                          aria-hidden="true"
                        />
                        <span>Tambah</span>
                      </Button>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {(
                        [
                          {
                            id: "recovery-protocols",
                            label: "Protokol pemulihan",
                          },
                          { id: "caffeine-presets", label: "Katalog kafein" },
                          { id: "scenarios", label: "Skenario" },
                          { id: "energy-tips", label: "Kartu saran" },
                        ] as const
                      ).map((sub) => {
                        const active = cmsSub === sub.id;
                        return (
                          <button
                            key={sub.id}
                            type="button"
                            aria-pressed={active}
                            onClick={() => setCmsSub(sub.id)}
                            className={`relative inline-flex items-center justify-center h-10 px-3.5 rounded-[4px] text-[14px] cursor-pointer border transition-colors whitespace-nowrap ${
                              active
                                ? "text-ink border-transparent font-medium"
                                : "bg-surface text-ink-2 border-border hover:border-ink-2"
                            }`}
                          >
                            {active ? (
                              <motion.span
                                layoutId={
                                  reduced ? undefined : "admin-cms-sub-active"
                                }
                                transition={
                                  reduced
                                    ? { duration: 0.01 }
                                    : SPRING_SNAP
                                }
                                aria-hidden="true"
                                className="absolute -inset-px rounded-[4px] bg-band border-2 border-ink pointer-events-none"
                              />
                            ) : null}
                            <span
                              data-text={sub.label}
                              className="tab-stable relative z-10"
                            >
                              <span>{sub.label}</span>
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {cmsError ? (
                      <div className="flex items-center gap-3 py-4">
                        <p className="text-[15px] text-accent-text">
                          {cmsError}
                        </p>
                        <Button
                          variant="text"
                          onClick={() => void loadCms(cmsSub)}
                        >
                          Coba lagi
                        </Button>
                      </div>
                    ) : cmsLoading ? (
                      <div className="flex flex-col gap-3 py-4" aria-busy="true">
                        <div className="h-10 w-full rounded-[4px] bg-band" />
                        <div className="h-10 w-full rounded-[4px] bg-band" />
                        <div className="h-10 w-full rounded-[4px] bg-band" />
                      </div>
                    ) : (
                      <div className="overflow-x-auto scroll-quiet">
                        <table className="w-full text-left border-collapse text-[14px]">
                          <thead>
                            <tr className="border-b border-border text-ink-2">
                              <th className="sticky left-0 bg-surface z-10 py-2.5 pr-4 font-medium">
                                Nama / judul
                              </th>
                              <th className="py-2.5 px-4 font-medium">Detail</th>
                              <th className="py-2.5 pl-4 font-medium text-right">
                                Aktif
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-border">
                            {cmsItems.map((item) => {
                              const id = String(item.id ?? "");
                              const title = String(
                                item.title ??
                                  item.name ??
                                  `${item.zone} · ${item.factor}`,
                              );
                              const detail =
                                cmsSub === "caffeine-presets"
                                  ? `${item.caffeine_mg} mg`
                                  : cmsSub === "recovery-protocols"
                                    ? `${item.sensor_type} · ${item.duration_sec}d · +${item.energy_boost}%`
                                    : cmsSub === "energy-tips"
                                      ? String(item.template ?? "")
                                      : String(
                                          item.description ?? item.slug ?? "",
                                        );
                              const active = Boolean(item.is_active);

                              return (
                                <tr key={id} className="h-12">
                                  <td className="sticky left-0 bg-surface z-10 py-2.5 pr-4 font-medium text-ink whitespace-nowrap">
                                    {title}
                                  </td>
                                  <td className="py-2.5 px-4 text-ink-2 max-w-[360px] truncate tabular">
                                    {detail}
                                  </td>
                                  <td className="py-2.5 pl-4 text-right">
                                    <Switch.Root
                                      checked={active}
                                      aria-label={`Aktifkan ${title}`}
                                      onCheckedChange={(v) =>
                                        void handleToggleActive(id, v)
                                      }
                                      className="w-11 h-6 rounded-full border border-ink-2/35 bg-band data-[state=checked]:bg-ink data-[state=checked]:border-ink relative cursor-pointer inline-flex items-center transition-colors"
                                    >
                                      <Switch.Thumb className="block w-4 h-4 rounded-full bg-ink-2 data-[state=checked]:bg-on-ink border border-transparent translate-x-1 data-[state=checked]:translate-x-5 transition-transform" />
                                    </Switch.Root>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </Panel>
              </motion.div>
            ) : null}

            {/* TAB 2: KONSTANTA MESIN (FR-38) */}
            {tab === "constants" ? (
              <motion.div
                key="tab-constants"
                initial={reduced ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={reduced ? undefined : { opacity: 0 }}
                transition={
                  reduced
                    ? { duration: 0.01 }
                    : { duration: 0.16, ease: EASE_OUT }
                }
              >
                <Panel>
                  <div className="flex flex-col gap-5">
                    <h2 className="text-section-title text-ink">
                      Konstanta{" "}
                      <span className="font-normal text-ink-2">
                        mesin energi
                      </span>
                    </h2>

                    <div className="rounded-[4px] bg-bg border border-border p-4 flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <p className="text-[15px] font-medium text-ink">
                          Pratinjau skenario “Begadang &amp; Ngopi Sore”
                        </p>
                        <p className="text-[14px] text-ink-2 tabular">
                          Energi saat tidur{" "}
                          <strong className="font-medium text-ink">
                            <RollingNumber
                              value={previewSim.energyAtBed
                                .toFixed(1)
                                .replace(".", ",")}
                              unit="%"
                            />
                          </strong>{" "}
                          · Kesiapan tidur{" "}
                          <strong className="font-medium text-ink">
                            {Math.round(previewSim.sleepReadiness)}
                          </strong>
                        </p>
                      </div>
                      <MiniBattery result={previewSim} />
                    </div>

                    <form
                      onSubmit={handleSaveConstants}
                      className="flex flex-col gap-4"
                    >
                      <div className="overflow-x-auto scroll-quiet">
                        <table className="w-full text-left border-collapse text-[14px]">
                          <thead>
                            <tr className="border-b border-border text-ink-2">
                              <th className="sticky left-0 bg-surface z-10 py-2 pr-4 font-medium">
                                Konstanta
                              </th>
                              <th className="py-2 px-4 font-medium">Rentang</th>
                              <th className="py-2 pl-4 font-medium text-right">
                                Nilai
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-border tabular">
                            {CONSTANT_FIELDS.map((f) => (
                              <tr key={f.key}>
                                <td className="sticky left-0 bg-surface z-10 py-2.5 pr-4 text-ink">
                                  <label htmlFor={`const-${f.key}`}>
                                    {f.label}
                                  </label>
                                </td>
                                <td className="py-2.5 px-4 text-ink-2 whitespace-nowrap">
                                  {f.range}
                                </td>
                                <td className="py-2.5 pl-4 text-right">
                                  <input
                                    id={`const-${f.key}`}
                                    type="number"
                                    step={f.step}
                                    value={constants[f.key]}
                                    onChange={(e) => {
                                      const val = Number(e.target.value);
                                      if (!Number.isNaN(val)) {
                                        setConstants((prev) => ({
                                          ...prev,
                                          [f.key]: val,
                                        }));
                                      }
                                    }}
                                    className="h-10 w-24 rounded-[4px] border border-border bg-surface px-2.5 text-right text-[15px] text-ink tabular"
                                  />
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>

                      {constError ? (
                        <p className="text-[14px] text-accent-text" role="alert">
                          {constError}
                        </p>
                      ) : null}

                      <div className="flex flex-wrap items-center gap-3 pt-2">
                        <Button
                          type="submit"
                          variant="primary"
                          loading={constSaving}
                          loadingText="Menyimpan…"
                        >
                          Simpan konstanta
                        </Button>
                        <Button
                          variant="text"
                          onClick={() => setConstants({ ...DEFAULT_CONSTANTS })}
                        >
                          Kembalikan bawaan
                        </Button>
                      </div>
                    </form>
                  </div>
                </Panel>
              </motion.div>
            ) : null}

            {/* TAB 3: LOG AI & TELEMETRI (FR-39) */}
            {tab === "logs" ? (
              <motion.div
                key="tab-logs"
                initial={reduced ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={reduced ? undefined : { opacity: 0 }}
                transition={
                  reduced
                    ? { duration: 0.01 }
                    : { duration: 0.16, ease: EASE_OUT }
                }
              >
                <Panel>
                  <div className="flex flex-col gap-5">
                    <h2 className="text-section-title text-ink">
                      Log telemetri{" "}
                      <span className="font-normal text-ink-2">
                        AI &amp; sistem
                      </span>
                    </h2>

                    {/* Baris ringkasan angka Gabarito 22px bergulir (FRONTEND 8.9 & DESIGN 12) */}
                    <div
                      aria-label="Ringkasan log halaman ini"
                      className="rounded-[4px] bg-bg border border-border px-4 py-3 flex flex-wrap items-baseline gap-x-6 gap-y-2 tabular"
                    >
                      <span className="inline-flex items-baseline gap-2">
                        <span className="text-[14px] text-ink-2">SUCCESS</span>
                        <strong className="font-display font-bold text-[22px] leading-none text-ink">
                          <RollingNumber value={String(logSummary.success)} />
                        </strong>
                      </span>
                      <span className="inline-flex items-baseline gap-2">
                        <span className="text-[14px] text-ink-2">
                          FALLBACK_LOCAL
                        </span>
                        <strong className="font-display font-bold text-[22px] leading-none text-ink">
                          <RollingNumber value={String(logSummary.fallback)} />
                        </strong>
                      </span>
                      <span className="inline-flex items-baseline gap-2">
                        <span className="text-[14px] text-ink-2">
                          Rata-rata
                        </span>
                        <strong className="font-display font-bold text-[22px] leading-none text-ink">
                          <RollingNumber
                            value={logSummary.avgLatency.toLocaleString(
                              "id-ID",
                            )}
                            unit="ms"
                          />
                        </strong>
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {!isDemoAdmin ? (
                        <div className="flex flex-col gap-1">
                          <label
                            htmlFor="log-cat"
                            className="text-[14px] font-medium text-ink"
                          >
                            Kategori
                          </label>
                          <div className="relative">
                            <select
                              id="log-cat"
                              value={logCategory}
                              onChange={(e) => {
                                setLogCategory(e.target.value);
                                setLogPage(1);
                              }}
                              className="appearance-none h-11 w-full rounded-[4px] border border-border bg-surface pl-3.5 pr-10 text-[14px] text-ink cursor-pointer"
                            >
                              <option value="">Semua</option>
                              <option value="ai">AI</option>
                              <option value="audit">Audit</option>
                              <option value="error">Error</option>
                            </select>
                            <ChevronDown
                              size={16}
                              strokeWidth={1.75}
                              absoluteStrokeWidth
                              aria-hidden="true"
                              className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-2"
                            />
                          </div>
                        </div>
                      ) : null}

                      <div className="flex flex-col gap-1">
                        <label
                          htmlFor="log-status"
                          className="text-[14px] font-medium text-ink"
                        >
                          Status
                        </label>
                        <div className="relative">
                          <select
                            id="log-status"
                            value={logStatus}
                            onChange={(e) => {
                              setLogStatus(e.target.value);
                              setLogPage(1);
                            }}
                            className="appearance-none h-11 w-full rounded-[4px] border border-border bg-surface pl-3.5 pr-10 text-[14px] text-ink cursor-pointer"
                          >
                            <option value="">Semua</option>
                            <option value="SUCCESS">SUCCESS</option>
                            <option value="FALLBACK_LOCAL">
                              FALLBACK_LOCAL
                            </option>
                            <option value="RATE_LIMITED">RATE_LIMITED</option>
                            <option value="OK">OK</option>
                            <option value="DENIED">DENIED</option>
                          </select>
                          <ChevronDown
                            size={16}
                            strokeWidth={1.75}
                            absoluteStrokeWidth
                            aria-hidden="true"
                            className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-2"
                          />
                        </div>
                      </div>

                      <div className="flex flex-col gap-1">
                        <label
                          htmlFor="log-search"
                          className="text-[14px] font-medium text-ink"
                        >
                          Cari fitur
                        </label>
                        <input
                          id="log-search"
                          type="text"
                          value={logSearch}
                          onChange={(e) => {
                            setLogSearch(e.target.value);
                            setLogPage(1);
                          }}
                          placeholder="Contoh: ai.schedule"
                          className="h-11 rounded-[4px] border border-border bg-surface px-3.5 text-[14px] text-ink"
                        />
                      </div>
                    </div>

                    {logsLoading ? (
                      <div className="flex flex-col gap-3 py-4" aria-busy="true">
                        <div className="h-10 w-full rounded-[4px] bg-band" />
                        <div className="h-10 w-full rounded-[4px] bg-band" />
                      </div>
                    ) : logs.length === 0 ? (
                      <p className="text-[15px] text-ink-2 py-4">
                        Belum ada log yang cocok dengan filter ini.
                      </p>
                    ) : (
                      <div className="overflow-x-auto scroll-quiet">
                        <table className="w-full text-left border-collapse text-[14px]">
                          <thead>
                            <tr className="border-b border-border text-ink-2">
                              <th className="sticky left-0 bg-surface z-10 py-2.5 pr-4 font-medium">
                                Waktu
                              </th>
                              <th className="py-2.5 px-4 font-medium">Fitur</th>
                              <th className="py-2.5 px-4 font-medium text-right">
                                Latensi
                              </th>
                              <th className="py-2.5 px-4 font-medium">
                                Status
                              </th>
                              <th className="py-2.5 pl-4 font-medium">
                                Alasan
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-border">
                            {logs.map((row) => {
                              const reason =
                                row.metadata &&
                                typeof row.metadata.reason === "string"
                                  ? row.metadata.reason
                                  : "—";
                              const isSuccess =
                                row.status === "SUCCESS" || row.status === "OK";
                              return (
                                <tr key={row.id} className="h-12">
                                  <td className="sticky left-0 bg-surface z-10 py-2 pr-4 text-ink-2 whitespace-nowrap mono-slashed">
                                    {new Date(row.created_at).toLocaleString(
                                      "id-ID",
                                      {
                                        day: "2-digit",
                                        month: "short",
                                        hour: "2-digit",
                                        minute: "2-digit",
                                      },
                                    )}
                                  </td>
                                  <td className="py-2 px-4 text-ink mono-slashed whitespace-nowrap">
                                    {row.action}
                                  </td>
                                  <td className="py-2 px-4 text-right text-ink mono-slashed whitespace-nowrap">
                                    {row.latency_ms !== null
                                      ? `${row.latency_ms} ms`
                                      : "—"}
                                  </td>
                                  <td className="py-2 px-4 whitespace-nowrap">
                                    <span className="inline-flex items-center gap-1.5 text-ink">
                                      {isSuccess ? (
                                        <Check
                                          size={15}
                                          strokeWidth={1.75}
                                          absoluteStrokeWidth
                                          aria-hidden="true"
                                        />
                                      ) : (
                                        <RotateCcw
                                          size={15}
                                          strokeWidth={1.75}
                                          absoluteStrokeWidth
                                          aria-hidden="true"
                                        />
                                      )}
                                      <span className="mono-slashed">
                                        {row.status ?? "—"}
                                      </span>
                                    </span>
                                  </td>
                                  <td className="py-2 pl-4 text-ink-2 mono-slashed whitespace-nowrap">
                                    {reason}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}

                    <div className="flex items-center justify-between pt-3 border-t border-border text-[14px] text-ink-2 tabular">
                      <span>Total {logsTotal} baris</span>
                      <div className="flex items-center gap-3">
                        <Button
                          variant="secondary"
                          disabled={logPage <= 1}
                          onClick={() => setLogPage((p) => Math.max(1, p - 1))}
                        >
                          Sebelumnya
                        </Button>
                        <Button
                          variant="secondary"
                          disabled={logPage * 25 >= logsTotal}
                          onClick={() => setLogPage((p) => p + 1)}
                        >
                          Berikutnya
                        </Button>
                      </div>
                    </div>
                  </div>
                </Panel>
              </motion.div>
            ) : null}

            {/* TAB 4: PENGGUNA & STATISTIK ANONIM (FR-40) */}
            {tab === "users" ? (
              <motion.div
                key="tab-users"
                initial={reduced ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={reduced ? undefined : { opacity: 0 }}
                transition={
                  reduced
                    ? { duration: 0.01 }
                    : { duration: 0.16, ease: EASE_OUT }
                }
                className="flex flex-col gap-6"
              >
                {dailyStats.length > 0 ? (
                  <Panel>
                    <div className="flex flex-col gap-4">
                      <h2 className="text-section-title text-ink">
                        Statistik harian{" "}
                        <span className="font-normal text-ink-2">
                          anonim 7 hari
                        </span>
                      </h2>
                      <div className="overflow-x-auto scroll-quiet">
                        <table className="w-full text-left border-collapse text-[14px] tabular">
                          <thead>
                            <tr className="border-b border-border text-ink-2">
                              <th className="sticky left-0 bg-surface z-10 py-2 pr-4 font-medium">
                                Tanggal
                              </th>
                              <th className="py-2 px-4 font-medium text-right">
                                Pengguna
                              </th>
                              <th className="py-2 px-4 font-medium text-right">
                                Rata energi
                              </th>
                              <th className="py-2 px-4 font-medium text-right">
                                Rata tidur
                              </th>
                              <th className="py-2 pl-4 font-medium text-right">
                                Kesiapan tidur
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-border">
                            {dailyStats.map((s) => (
                              <tr key={s.log_date} className="h-11">
                                <td className="sticky left-0 bg-surface z-10 py-2 pr-4 text-ink whitespace-nowrap">
                                  {s.log_date}
                                </td>
                                <td className="py-2 px-4 text-right text-ink">
                                  {s.users}
                                </td>
                                <td className="py-2 px-4 text-right text-ink">
                                  {s.avg_energy ?? "—"}
                                </td>
                                <td className="py-2 px-4 text-right text-ink">
                                  {s.avg_sleep ?? "—"}
                                </td>
                                <td className="py-2 pl-4 text-right text-ink">
                                  {s.avg_sleep_readiness ?? "—"}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </Panel>
                ) : null}

                <Panel>
                  <div className="flex flex-col gap-4">
                    <h2 className="text-section-title text-ink">
                      Daftar{" "}
                      <span className="font-normal text-ink-2">akun</span>
                    </h2>

                    {usersLoading ? (
                      <div className="h-24 rounded-[4px] bg-band" aria-busy="true" />
                    ) : users.length === 0 ? (
                      <p className="text-[15px] text-ink-2">
                        Belum ada akun terdaftar.
                      </p>
                    ) : (
                      <div className="overflow-x-auto scroll-quiet">
                        <table className="w-full text-left border-collapse text-[14px]">
                          <thead>
                            <tr className="border-b border-border text-ink-2">
                              <th className="sticky left-0 bg-surface z-10 py-2.5 pr-4 font-medium">
                                Email
                              </th>
                              <th className="py-2.5 px-4 font-medium">Nama</th>
                              <th className="py-2.5 pl-4 font-medium text-right">
                                Peran
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-border">
                            {users.map((u) => (
                              <tr key={u.id} className="h-12">
                                <td className="sticky left-0 bg-surface z-10 py-2 pr-4 text-ink whitespace-nowrap">
                                  {u.email ?? "—"}
                                </td>
                                <td className="py-2 px-4 text-ink-2 whitespace-nowrap">
                                  {u.full_name || "—"}
                                </td>
                                <td className="py-2 pl-4 text-right">
                                  <div className="relative inline-block">
                                    <select
                                      aria-label={`Ubah peran ${u.email ?? u.id}`}
                                      value={u.role}
                                      onChange={(e) =>
                                        void handleRoleChange(
                                          u.id,
                                          e.target.value as AdminUserRow["role"],
                                        )
                                      }
                                      className="appearance-none h-10 rounded-[4px] border border-border bg-surface pl-3.5 pr-10 text-[14px] text-ink cursor-pointer"
                                    >
                                      <option value="user">user</option>
                                      <option value="demo_admin">
                                        demo_admin
                                      </option>
                                      <option value="admin">admin</option>
                                    </select>
                                    <ChevronDown
                                      size={16}
                                      strokeWidth={1.75}
                                      absoluteStrokeWidth
                                      aria-hidden="true"
                                      className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-2"
                                    />
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </Panel>
              </motion.div>
            ) : null}

            {/* TAB 5: LOG AKTIVITAS & LOGIN — KHUSUS DEVELOPER (role === "admin") */}
            {tab === "activity" && isFullAdmin ? (
              <motion.div
                key="tab-activity"
                initial={reduced ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={reduced ? undefined : { opacity: 0 }}
                transition={
                  reduced
                    ? { duration: 0.01 }
                    : { duration: 0.16, ease: EASE_OUT }
                }
              >
                <Panel>
                  <div className="flex flex-col gap-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h2 className="text-section-title text-ink">
                          Log aktivitas{" "}
                          <span className="font-normal text-ink-2">
                            khusus developer
                          </span>
                        </h2>
                        <p className="text-[14px] text-ink-2 mt-1">
                          Mencatat login, navigasi, aksi utama pengguna &amp; juri, serta error sensor (tanpa teks bebas). Akun juri tidak dapat melihat halaman ini.
                        </p>
                      </div>
                      <Button
                        variant="secondary"
                        onClick={() => void loadActivity()}
                        disabled={activityLoading}
                      >
                        <RotateCcw
                          size={15}
                          strokeWidth={1.75}
                          absoluteStrokeWidth
                          aria-hidden="true"
                        />
                        <span>Muat ulang</span>
                      </Button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="rounded-[4px] border border-border bg-band px-4 py-3 flex flex-col gap-0.5">
                        <span className="text-[14px] text-ink-2">
                          Login juri tercatat
                        </span>
                        <span className="font-display font-bold text-[28px] leading-tight text-ink tabular">
                          <RollingNumber value={String(activitySummary.judgeLogins)} />
                        </span>
                      </div>
                      <div className="rounded-[4px] border border-border bg-band px-4 py-3 flex flex-col gap-0.5">
                        <span className="text-[14px] text-ink-2">
                          Login gagal / ditolak
                        </span>
                        <span className="font-display font-bold text-[28px] leading-tight text-accent-text tabular">
                          <RollingNumber value={String(activitySummary.failedLogins)} />
                        </span>
                      </div>
                      <div className="rounded-[4px] border border-border bg-band px-4 py-3 flex flex-col gap-0.5">
                        <span className="text-[14px] text-ink-2">
                          Aktivitas 24 jam terakhir
                        </span>
                        <span className="font-display font-bold text-[28px] leading-tight text-ink tabular">
                          <RollingNumber value={String(activitySummary.events24h)} />
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="flex flex-col gap-1">
                        <label
                          htmlFor="act-group"
                          className="text-[14px] font-medium text-ink"
                        >
                          Kelompok
                        </label>
                        <div className="relative">
                          <select
                            id="act-group"
                            value={activityGroup}
                            onChange={(e) => {
                              setActivityGroup(
                                e.target.value as "all" | "auth" | "action" | "error",
                              );
                              setActivityPage(1);
                            }}
                            className="appearance-none h-11 w-full rounded-[4px] border border-border bg-surface pl-3.5 pr-10 text-[14px] text-ink cursor-pointer"
                          >
                            <option value="all">Semua (audit &amp; error)</option>
                            <option value="auth">Login &amp; auth</option>
                            <option value="action">Aksi &amp; navigasi</option>
                            <option value="error">Error &amp; sensor</option>
                          </select>
                          <ChevronDown
                            size={16}
                            strokeWidth={1.75}
                            absoluteStrokeWidth
                            aria-hidden="true"
                            className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-2"
                          />
                        </div>
                      </div>

                      <div className="flex flex-col gap-1">
                        <label
                          htmlFor="act-status"
                          className="text-[14px] font-medium text-ink"
                        >
                          Status
                        </label>
                        <div className="relative">
                          <select
                            id="act-status"
                            value={activityStatus}
                            onChange={(e) => {
                              setActivityStatus(e.target.value);
                              setActivityPage(1);
                            }}
                            className="appearance-none h-11 w-full rounded-[4px] border border-border bg-surface pl-3.5 pr-10 text-[14px] text-ink cursor-pointer"
                          >
                            <option value="">Semua</option>
                            <option value="OK">OK</option>
                            <option value="DENIED">DENIED</option>
                            <option value="ERROR">ERROR</option>
                          </select>
                          <ChevronDown
                            size={16}
                            strokeWidth={1.75}
                            absoluteStrokeWidth
                            aria-hidden="true"
                            className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-2"
                          />
                        </div>
                      </div>

                      <div className="flex flex-col gap-1">
                        <label
                          htmlFor="act-search"
                          className="text-[14px] font-medium text-ink"
                        >
                          Cari aksi
                        </label>
                        <input
                          id="act-search"
                          type="text"
                          value={activitySearch}
                          onChange={(e) => {
                            setActivitySearch(e.target.value);
                            setActivityPage(1);
                          }}
                          placeholder="Contoh: auth.demo_login"
                          className="h-11 rounded-[4px] border border-border bg-surface px-3.5 text-[14px] text-ink"
                        />
                      </div>
                    </div>

                    {activityLoading ? (
                      <div className="flex flex-col gap-3 py-4" aria-busy="true">
                        <div className="h-10 w-full rounded-[4px] bg-band" />
                        <div className="h-10 w-full rounded-[4px] bg-band" />
                      </div>
                    ) : activityLogs.length === 0 ? (
                      <p className="text-[15px] text-ink-2 py-4">
                        Belum ada catatan aktivitas yang cocok dengan filter ini.
                      </p>
                    ) : (
                      <div className="overflow-x-auto scroll-quiet">
                        <table className="w-full text-left border-collapse text-[14px]">
                          <thead>
                            <tr className="border-b border-border text-ink-2">
                              <th className="sticky left-0 bg-surface z-10 py-2.5 pr-4 font-medium">
                                Waktu (WIB)
                              </th>
                              <th className="py-2.5 px-4 font-medium">Aktor</th>
                              <th className="py-2.5 px-4 font-medium">Aksi</th>
                              <th className="py-2.5 px-4 font-medium">
                                Rute &amp; detail
                              </th>
                              <th className="py-2.5 px-4 font-medium">Status</th>
                              <th className="py-2.5 pl-4 font-medium text-right">
                                IP hash
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-border">
                            {activityLogs.map((row) => {
                              const meta = row.metadata ?? {};
                              const metaRole =
                                typeof meta.role === "string" ? meta.role : null;
                              const route =
                                typeof meta.route === "string" ? meta.route : null;
                              const method =
                                typeof meta.method === "string"
                                  ? meta.method
                                  : null;
                              const code =
                                typeof meta.code === "string"
                                  ? meta.code
                                  : typeof meta.reason === "string"
                                    ? meta.reason
                                    : null;
                              const detailParts = [route, method, code].filter(
                                Boolean,
                              );
                              const actorLabel = row.actor?.email
                                ? `${row.actor.email} (${row.actor.role})`
                                : metaRole
                                  ? `Tamu (${metaRole})`
                                  : "Tamu";
                              const isDenied =
                                row.status === "DENIED" || row.status === "ERROR";

                              return (
                                <tr key={row.id} className="h-12">
                                  <td className="sticky left-0 bg-surface z-10 py-2 pr-4 text-ink-2 whitespace-nowrap mono-slashed">
                                    {new Date(row.created_at).toLocaleString(
                                      "id-ID",
                                      {
                                        timeZone: "Asia/Jakarta",
                                        day: "2-digit",
                                        month: "short",
                                        hour: "2-digit",
                                        minute: "2-digit",
                                        second: "2-digit",
                                      },
                                    )}
                                  </td>
                                  <td className="py-2 px-4 text-ink whitespace-nowrap">
                                    {actorLabel}
                                  </td>
                                  <td className="py-2 px-4 text-ink mono-slashed whitespace-nowrap">
                                    {row.action}
                                  </td>
                                  <td className="py-2 px-4 text-ink-2 mono-slashed whitespace-nowrap">
                                    {detailParts.length > 0
                                      ? detailParts.join(" · ")
                                      : "—"}
                                  </td>
                                  <td className="py-2 px-4 whitespace-nowrap">
                                    <span
                                      className={`mono-slashed font-medium ${
                                        isDenied ? "text-accent-text" : "text-ink"
                                      }`}
                                    >
                                      {row.status ?? "OK"}
                                    </span>
                                  </td>
                                  <td className="py-2 pl-4 text-right text-ink-2 mono-slashed whitespace-nowrap">
                                    {row.ip_hash ? row.ip_hash.slice(0, 8) : "—"}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}

                    <div className="flex items-center justify-between pt-3 border-t border-border text-[14px] text-ink-2 tabular">
                      <span>Total {activityTotal} catatan</span>
                      <div className="flex items-center gap-3">
                        <Button
                          variant="secondary"
                          disabled={activityPage <= 1}
                          onClick={() =>
                            setActivityPage((p) => Math.max(1, p - 1))
                          }
                        >
                          Sebelumnya
                        </Button>
                        <Button
                          variant="secondary"
                          disabled={activityPage * 30 >= activityTotal}
                          onClick={() => setActivityPage((p) => p + 1)}
                        >
                          Berikutnya
                        </Button>
                      </div>
                    </div>
                  </div>
                </Panel>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>
      </div>

      {/* Sheet Tambah Item CMS */}
      <Sheet
        open={addOpen}
        onOpenChange={setAddOpen}
        title="Tambah konten baru"
      >
        <form onSubmit={handleCreateCms} className="flex flex-col gap-4">
          {cmsSub === "energy-tips" ? (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="tip-zone"
                    className="text-[14px] font-medium text-ink"
                  >
                    Zona
                  </label>
                  <div className="relative">
                    <select
                      id="tip-zone"
                      value={newTipZone}
                      onChange={(e) => setNewTipZone(e.target.value)}
                      className="appearance-none h-11 w-full rounded-[4px] border border-border bg-surface pl-3.5 pr-10 text-[14px] text-ink cursor-pointer"
                    >
                      <option value="Semua">Semua</option>
                      <option value="Puncak">Puncak</option>
                      <option value="Stabil">Stabil</option>
                      <option value="Rendah">Rendah</option>
                      <option value="Kritis">Kritis</option>
                    </select>
                    <ChevronDown
                      size={16}
                      strokeWidth={1.75}
                      absoluteStrokeWidth
                      aria-hidden="true"
                      className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-2"
                    />
                  </div>
                </div>
                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="tip-factor"
                    className="text-[14px] font-medium text-ink"
                  >
                    Faktor
                  </label>
                  <div className="relative">
                    <select
                      id="tip-factor"
                      value={newTipFactor}
                      onChange={(e) => setNewTipFactor(e.target.value)}
                      className="appearance-none h-11 w-full rounded-[4px] border border-border bg-surface pl-3.5 pr-10 text-[14px] text-ink cursor-pointer"
                    >
                      <option value="umum">umum</option>
                      <option value="kurang_tidur">kurang_tidur</option>
                      <option value="layar">layar</option>
                      <option value="tugas">tugas</option>
                      <option value="kafein">kafein</option>
                      <option value="bising">bising</option>
                      <option value="lelah">lelah</option>
                    </select>
                    <ChevronDown
                      size={16}
                      strokeWidth={1.75}
                      absoluteStrokeWidth
                      aria-hidden="true"
                      className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-2"
                    />
                  </div>
                </div>
              </div>
              <div className="flex flex-col gap-1">
                <label
                  htmlFor="tip-tpl"
                  className="text-[14px] font-medium text-ink"
                >
                  Isi saran (maks 240 karakter)
                </label>
                <textarea
                  id="tip-tpl"
                  required
                  maxLength={240}
                  rows={3}
                  value={newTipTemplate}
                  onChange={(e) => setNewTipTemplate(e.target.value)}
                  className="rounded-[4px] border border-border bg-surface px-3.5 py-2 text-[15px] text-ink"
                />
              </div>
            </>
          ) : (
            <>
              <div className="flex flex-col gap-1">
                <label
                  htmlFor="cms-name"
                  className="text-[14px] font-medium text-ink"
                >
                  Nama / judul
                </label>
                <input
                  id="cms-name"
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="h-12 rounded-[4px] border border-border bg-surface px-3.5 text-[15px] text-ink"
                />
              </div>
              {cmsSub === "caffeine-presets" ? (
                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="cms-mg"
                    className="text-[14px] font-medium text-ink"
                  >
                    Kadar kafein (mg)
                  </label>
                  <input
                    id="cms-mg"
                    type="number"
                    min={0}
                    max={500}
                    required
                    value={newMg}
                    onChange={(e) => setNewMg(Number(e.target.value))}
                    className="h-12 rounded-[4px] border border-border bg-surface px-3.5 text-[15px] text-ink tabular"
                  />
                </div>
              ) : null}
            </>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={() => setAddOpen(false)}>
              Batal
            </Button>
            <Button
              type="submit"
              variant="primary"
              loading={savingAdd}
              loadingText="Menyimpan…"
            >
              Simpan
            </Button>
          </div>
        </form>
      </Sheet>
    </div>
  );
}
