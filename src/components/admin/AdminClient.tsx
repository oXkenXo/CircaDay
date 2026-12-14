"use client";

import * as Switch from "@radix-ui/react-switch";
import { Check, Plus, RotateCcw } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { MiniBattery } from "@/components/battery/Battery24";
import { Button } from "@/components/ui/Button";
import { Panel } from "@/components/ui/Panel";
import { Sheet } from "@/components/ui/Sheet";
import { DEFAULT_SCENARIOS } from "@/lib/cms/fallback";
import {
  DEFAULT_CONSTANTS,
  type EngineConstants,
  simulate,
  withConstants,
} from "@/lib/engine/engine";
import { engineConstantsSchema } from "@/lib/schemas/cms";
import { useStatusStore } from "@/lib/stores/statusStore";

type MainTab = "cms" | "constants" | "logs" | "users";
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
  latency_ms: number | null;
  status: string | null;
  metadata: Record<string, unknown> | null;
  created_at: string;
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

export function AdminClient() {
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
  const [constants, setConstants] = useState<EngineConstants>({ ...DEFAULT_CONSTANTS });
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

  const isDemoAdmin = user?.role === "demo_admin";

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
        showToast(json?.error?.message ?? "Gagal menyimpan perubahan. Coba lagi.");
      }
      return false;
    },
    [showToast],
  );

  // Fetch CMS resource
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

  // Fetch app_config constants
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

  // Fetch logs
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

  // Fetch users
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

  useEffect(() => {
    let active = true;
    const run = async () => {
      await Promise.resolve();
      if (!active) return;
      if (tab === "cms") await loadCms(cmsSub);
      else if (tab === "constants") await loadConstants();
      else if (tab === "logs") await loadLogs();
      else if (tab === "users") await loadUsers();
    };
    void run();
    return () => {
      active = false;
    };
  }, [tab, cmsSub, loadCms, loadConstants, loadLogs, loadUsers]);

  // Toggle is_active (NON-OPTIMISTIS agar juri melihat penolakan 403 — FRONTEND.md Lampiran B no. 6)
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
        body = { name: newName.trim(), caffeine_mg: Number(newMg), icon_name: "coffee" };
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
          energy_boost: 10,
          steps: [{ text: "Regangkan bahu perlahan", check: { type: "timer" }, hold_sec: 10 }],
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
      setConstError(parsed.error.issues[0]?.message ?? "Rentang konstanta tidak valid.");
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

  return (
    <div className="mx-auto max-w-[1120px] px-4 md:px-6 lg:px-8 pt-8 lg:pt-12 flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <h1 className="text-page-title text-ink">Panel admin</h1>

        {isDemoAdmin ? (
          <div className="rounded-[12px] bg-band border border-border px-4 py-3 text-[15px] text-ink">
            Mode juri: kamu bisa melihat semua, perubahan tidak disimpan.
          </div>
        ) : null}

        {/* Tab utama */}
        <div
          role="tablist"
          aria-label="Bagian panel admin"
          className="flex flex-wrap gap-2 border-b border-border pb-3"
        >
          {(
            [
              { id: "cms", label: "Konten" },
              { id: "constants", label: "Konstanta" },
              { id: "logs", label: "Log AI" },
              { id: "users", label: "Pengguna" },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              data-text={item.label}
              onClick={() => setTab(item.id)}
              className={`tab-stable h-11 px-4 rounded-full text-[15px] cursor-pointer ${
                tab === item.id
                  ? "bg-ink text-on-ink font-medium"
                  : "bg-surface text-ink border border-border"
              }`}
            >
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: KONTEN CMS (FR-37) */}
      {tab === "cms" ? (
        <Panel
          title="Konten aplikasi"
          rightSlot={
            <Button variant="primary" onClick={() => setAddOpen(true)}>
              <Plus className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              Tambah
            </Button>
          }
        >
          <div className="flex flex-wrap gap-2 mb-4">
            {(
              [
                { id: "recovery-protocols", label: "Protokol pemulihan" },
                { id: "caffeine-presets", label: "Katalog kafein" },
                { id: "scenarios", label: "Skenario" },
                { id: "energy-tips", label: "Kartu saran" },
              ] as const
            ).map((sub) => (
              <button
                key={sub.id}
                type="button"
                aria-pressed={cmsSub === sub.id}
                data-text={sub.label}
                onClick={() => setCmsSub(sub.id)}
                className={`tab-stable h-10 px-3.5 rounded-[10px] text-[14px] cursor-pointer border ${
                  cmsSub === sub.id
                    ? "bg-band text-ink border-ink font-medium"
                    : "bg-surface text-ink-2 border-border"
                }`}
              >
                <span>{sub.label}</span>
              </button>
            ))}
          </div>

          {cmsError ? (
            <div className="flex items-center gap-3 py-4">
              <p className="text-[15px] text-accent-text">{cmsError}</p>
              <Button variant="text" onClick={() => void loadCms(cmsSub)}>
                Coba lagi
              </Button>
            </div>
          ) : cmsLoading ? (
            <div className="flex flex-col gap-3 py-4" aria-busy="true">
              <div className="h-10 w-full rounded-[6px] bg-border" />
              <div className="h-10 w-full rounded-[6px] bg-border" />
              <div className="h-10 w-full rounded-[6px] bg-border" />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-[14px]">
                <thead>
                  <tr className="border-b border-border text-ink-2">
                    <th className="sticky left-0 bg-surface z-10 py-2.5 pr-4 font-medium">Nama / judul</th>
                    <th className="py-2.5 px-4 font-medium">Detail</th>
                    <th className="py-2.5 pl-4 font-medium text-right">Aktif</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {cmsItems.map((item) => {
                    const id = String(item.id ?? "");
                    const title = String(
                      item.title ?? item.name ?? `${item.zone} · ${item.factor}`,
                    );
                    const detail =
                      cmsSub === "caffeine-presets"
                        ? `${item.caffeine_mg} mg`
                        : cmsSub === "recovery-protocols"
                          ? `${item.sensor_type} · ${item.duration_sec}d · +${item.energy_boost}%`
                          : cmsSub === "energy-tips"
                            ? String(item.template ?? "")
                            : String(item.description ?? item.slug ?? "");
                    const active = Boolean(item.is_active);

                    return (
                      <tr key={id} className="h-12">
                        <td className="sticky left-0 bg-surface z-10 py-2.5 pr-4 font-medium text-ink">
                          {title}
                        </td>
                        <td className="py-2.5 px-4 text-ink-2 max-w-[360px] truncate">
                          {detail}
                        </td>
                        <td className="py-2.5 pl-4 text-right">
                          <Switch.Root
                            checked={active}
                            aria-label={`Aktifkan ${title}`}
                            onCheckedChange={(v) => void handleToggleActive(id, v)}
                            className="w-11 h-6 rounded-full border border-border bg-bg data-[state=checked]:bg-ink relative cursor-pointer inline-flex items-center"
                          >
                            <Switch.Thumb className="block w-4 h-4 rounded-full bg-surface border border-border translate-x-1 data-[state=checked]:translate-x-5 transition-transform" />
                          </Switch.Root>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      ) : null}

      {/* TAB 2: KONSTANTA MESIN (FR-38) */}
      {tab === "constants" ? (
        <Panel title="Konstanta mesin energi">
          <div className="mb-5 pb-4 border-b border-border flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-[15px] font-medium text-ink">
                Pratinjau skenario “Begadang & Ngopi Sore”
              </p>
              <p className="text-[14px] text-ink-2 tabular">
                Energi saat tidur {previewSim.energyAtBed.toFixed(1).replace(".", ",")}% · Kesiapan tidur {Math.round(previewSim.sleepReadiness)}
              </p>
            </div>
            <MiniBattery result={previewSim} />
          </div>

          <form onSubmit={handleSaveConstants} className="flex flex-col gap-4">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-[14px]">
                <thead>
                  <tr className="border-b border-border text-ink-2">
                    <th className="sticky left-0 bg-surface z-10 py-2 pr-4 font-medium">Konstanta</th>
                    <th className="py-2 px-4 font-medium">Rentang</th>
                    <th className="py-2 pl-4 font-medium text-right">Nilai</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border tabular">
                  {CONSTANT_FIELDS.map((f) => (
                    <tr key={f.key}>
                      <td className="sticky left-0 bg-surface z-10 py-2.5 pr-4 text-ink">
                        <label htmlFor={`const-${f.key}`}>{f.label}</label>
                      </td>
                      <td className="py-2.5 px-4 text-ink-2">{f.range}</td>
                      <td className="py-2.5 pl-4 text-right">
                        <input
                          id={`const-${f.key}`}
                          type="number"
                          step={f.step}
                          value={constants[f.key]}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            if (!Number.isNaN(val)) {
                              setConstants((prev) => ({ ...prev, [f.key]: val }));
                            }
                          }}
                          className="h-10 w-24 rounded-[10px] border border-border bg-surface px-2.5 text-right text-[15px] text-ink tabular"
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
        </Panel>
      ) : null}

      {/* TAB 3: LOG AI & TELEMETRI (FR-39) */}
      {tab === "logs" ? (
        <Panel title="Log telemetri AI dan sistem">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
            <div className="flex flex-col gap-1">
              <label htmlFor="log-cat" className="text-[14px] font-medium text-ink">
                Kategori
              </label>
              <select
                id="log-cat"
                value={logCategory}
                onChange={(e) => {
                  setLogCategory(e.target.value);
                  setLogPage(1);
                }}
                className="h-11 rounded-[10px] border border-border bg-surface px-3 text-[14px] text-ink"
              >
                <option value="">Semua</option>
                <option value="ai">AI</option>
                <option value="audit">Audit</option>
                <option value="error">Error</option>
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="log-status" className="text-[14px] font-medium text-ink">
                Status
              </label>
              <select
                id="log-status"
                value={logStatus}
                onChange={(e) => {
                  setLogStatus(e.target.value);
                  setLogPage(1);
                }}
                className="h-11 rounded-[10px] border border-border bg-surface px-3 text-[14px] text-ink"
              >
                <option value="">Semua</option>
                <option value="SUCCESS">SUCCESS</option>
                <option value="FALLBACK_LOCAL">FALLBACK_LOCAL</option>
                <option value="RATE_LIMITED">RATE_LIMITED</option>
                <option value="OK">OK</option>
                <option value="DENIED">DENIED</option>
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="log-search" className="text-[14px] font-medium text-ink">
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
                className="h-11 rounded-[10px] border border-border bg-surface px-3 text-[14px] text-ink"
              />
            </div>
          </div>

          {logsLoading ? (
            <div className="flex flex-col gap-3 py-4" aria-busy="true">
              <div className="h-10 w-full rounded-[6px] bg-border" />
              <div className="h-10 w-full rounded-[6px] bg-border" />
            </div>
          ) : logs.length === 0 ? (
            <p className="text-[15px] text-ink-2 py-4">
              Belum ada log yang cocok dengan filter ini.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-[14px]">
                <thead>
                  <tr className="border-b border-border text-ink-2">
                    <th className="sticky left-0 bg-surface z-10 py-2.5 pr-4 font-medium">Waktu</th>
                    <th className="py-2.5 px-4 font-medium">Fitur</th>
                    <th className="py-2.5 px-4 font-medium text-right">Latensi</th>
                    <th className="py-2.5 px-4 font-medium">Status</th>
                    <th className="py-2.5 pl-4 font-medium">Alasan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {logs.map((row) => {
                    const reason =
                      row.metadata && typeof row.metadata.reason === "string"
                        ? row.metadata.reason
                        : "—";
                    const isSuccess =
                      row.status === "SUCCESS" || row.status === "OK";
                    return (
                      <tr key={row.id} className="h-12">
                        <td className="sticky left-0 bg-surface z-10 py-2 pr-4 text-ink-2 whitespace-nowrap mono-slashed">
                          {new Date(row.created_at).toLocaleString("id-ID", {
                            day: "2-digit",
                            month: "short",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </td>
                        <td className="py-2 px-4 text-ink mono-slashed whitespace-nowrap">
                          {row.action}
                        </td>
                        <td className="py-2 px-4 text-right text-ink mono-slashed whitespace-nowrap">
                          {row.latency_ms !== null ? `${row.latency_ms} ms` : "—"}
                        </td>
                        <td className="py-2 px-4 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1.5 text-ink">
                            {isSuccess ? (
                              <Check className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                            ) : (
                              <RotateCcw className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                            )}
                            <span className="mono-slashed">{row.status ?? "—"}</span>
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

          <div className="flex items-center justify-between pt-4 mt-2 border-t border-border text-[14px] text-ink-2 tabular">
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
        </Panel>
      ) : null}

      {/* TAB 4: PENGGUNA & STATISTIK ANONIM (FR-40) */}
      {tab === "users" ? (
        <div className="flex flex-col gap-6">
          {dailyStats.length > 0 ? (
            <Panel title="Statistik harian anonim (7 hari)">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-[14px] tabular">
                  <thead>
                    <tr className="border-b border-border text-ink-2">
                      <th className="sticky left-0 bg-surface z-10 py-2 pr-4 font-medium">Tanggal</th>
                      <th className="py-2 px-4 font-medium text-right">Pengguna</th>
                      <th className="py-2 px-4 font-medium text-right">Rata energi</th>
                      <th className="py-2 px-4 font-medium text-right">Rata tidur</th>
                      <th className="py-2 pl-4 font-medium text-right">Skor tidur</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {dailyStats.map((s) => (
                      <tr key={s.log_date} className="h-11">
                        <td className="sticky left-0 bg-surface z-10 py-2 pr-4 text-ink whitespace-nowrap">{s.log_date}</td>
                        <td className="py-2 px-4 text-right text-ink">{s.users}</td>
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
            </Panel>
          ) : null}

          <Panel title="Daftar akun">
            {usersLoading ? (
              <div className="h-24 rounded-[6px] bg-border" aria-busy="true" />
            ) : users.length === 0 ? (
              <p className="text-[15px] text-ink-2">Belum ada akun terdaftar.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-[14px]">
                  <thead>
                    <tr className="border-b border-border text-ink-2">
                      <th className="sticky left-0 bg-surface z-10 py-2.5 pr-4 font-medium">Email</th>
                      <th className="py-2.5 px-4 font-medium">Nama</th>
                      <th className="py-2.5 pl-4 font-medium text-right">Peran</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {users.map((u) => (
                      <tr key={u.id} className="h-12">
                        <td className="sticky left-0 bg-surface z-10 py-2 pr-4 text-ink whitespace-nowrap">{u.email ?? "—"}</td>
                        <td className="py-2 px-4 text-ink-2">{u.full_name || "—"}</td>
                        <td className="py-2 pl-4 text-right">
                          <select
                            aria-label={`Ubah peran ${u.email ?? u.id}`}
                            value={u.role}
                            onChange={(e) =>
                              void handleRoleChange(
                                u.id,
                                e.target.value as AdminUserRow["role"],
                              )
                            }
                            className="h-10 rounded-[10px] border border-border bg-surface px-2.5 text-[14px] text-ink cursor-pointer"
                          >
                            <option value="user">user</option>
                            <option value="demo_admin">demo_admin</option>
                            <option value="admin">admin</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>
        </div>
      ) : null}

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
                  <label htmlFor="tip-zone" className="text-[14px] font-medium text-ink">
                    Zona
                  </label>
                  <select
                    id="tip-zone"
                    value={newTipZone}
                    onChange={(e) => setNewTipZone(e.target.value)}
                    className="h-11 rounded-[10px] border border-border bg-surface px-3 text-[14px] text-ink"
                  >
                    <option value="Semua">Semua</option>
                    <option value="Puncak">Puncak</option>
                    <option value="Stabil">Stabil</option>
                    <option value="Rendah">Rendah</option>
                    <option value="Kritis">Kritis</option>
                  </select>
                </div>
                <div className="flex flex-col gap-1">
                  <label htmlFor="tip-factor" className="text-[14px] font-medium text-ink">
                    Faktor
                  </label>
                  <select
                    id="tip-factor"
                    value={newTipFactor}
                    onChange={(e) => setNewTipFactor(e.target.value)}
                    className="h-11 rounded-[10px] border border-border bg-surface px-3 text-[14px] text-ink"
                  >
                    <option value="umum">umum</option>
                    <option value="kurang_tidur">kurang_tidur</option>
                    <option value="layar">layar</option>
                    <option value="tugas">tugas</option>
                    <option value="kafein">kafein</option>
                    <option value="bising">bising</option>
                    <option value="lelah">lelah</option>
                  </select>
                </div>
              </div>
              <div className="flex flex-col gap-1">
                <label htmlFor="tip-tpl" className="text-[14px] font-medium text-ink">
                  Isi saran (maks 240 karakter)
                </label>
                <textarea
                  id="tip-tpl"
                  required
                  maxLength={240}
                  rows={3}
                  value={newTipTemplate}
                  onChange={(e) => setNewTipTemplate(e.target.value)}
                  className="rounded-[10px] border border-border bg-surface px-3 py-2 text-[15px] text-ink"
                />
              </div>
            </>
          ) : (
            <>
              <div className="flex flex-col gap-1">
                <label htmlFor="cms-name" className="text-[14px] font-medium text-ink">
                  Nama / judul
                </label>
                <input
                  id="cms-name"
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="h-12 rounded-[10px] border border-border bg-surface px-3 text-[15px] text-ink"
                />
              </div>
              {cmsSub === "caffeine-presets" ? (
                <div className="flex flex-col gap-1">
                  <label htmlFor="cms-mg" className="text-[14px] font-medium text-ink">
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
                    className="h-12 rounded-[10px] border border-border bg-surface px-3 text-[15px] text-ink tabular"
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
