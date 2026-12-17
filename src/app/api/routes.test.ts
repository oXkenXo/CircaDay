import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  mockGetPublicCmsData,
  mockRequireRole,
  mockCheckRateLimit,
  mockLogAudit,
  mockLogAi,
  mockListCms,
  mockCreateCms,
  mockUpdateCms,
  mockDeleteCms,
  mockGetUserDailyData,
  mockSyncUserDailyData,
  mockDeleteUserAndAllData,
  mockCreateClient,
  mockCreateAdminClient,
  mockGetAppConfig,
} = vi.hoisted(() => ({
  mockGetPublicCmsData: vi.fn(),
  mockRequireRole: vi.fn(),
  mockCheckRateLimit: vi.fn(),
  mockLogAudit: vi.fn(),
  mockLogAi: vi.fn(),
  mockListCms: vi.fn(),
  mockCreateCms: vi.fn(),
  mockUpdateCms: vi.fn(),
  mockDeleteCms: vi.fn(),
  mockGetUserDailyData: vi.fn(),
  mockSyncUserDailyData: vi.fn(),
  mockDeleteUserAndAllData: vi.fn(),
  mockCreateClient: vi.fn(),
  mockCreateAdminClient: vi.fn(),
  mockGetAppConfig: vi.fn(),
}));

vi.mock("@/lib/server/cms", () => ({
  getPublicCmsData: mockGetPublicCmsData,
  getActiveEnergyTipsSafe: vi.fn().mockResolvedValue([]),
}));

vi.mock("@/lib/server/auth", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/server/auth")>();
  return {
    ...actual,
    requireRole: mockRequireRole,
  };
});

vi.mock("@/lib/server/rateLimit", () => ({
  checkRateLimit: mockCheckRateLimit,
  checkDailyCap: vi.fn().mockResolvedValue({ allowed: true, count: 0, limit: 500 }),
}));

vi.mock("@/lib/server/log", () => ({
  logAudit: mockLogAudit,
  logError: vi.fn().mockResolvedValue(undefined),
  logAi: mockLogAi,
}));

vi.mock("@/lib/server/config", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/server/config")>();
  return {
    ...actual,
    getAppConfig: mockGetAppConfig,
  };
});

vi.mock("@/lib/server/adminCms", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/server/adminCms")>();
  return {
    ...actual,
    listCmsResource: mockListCms,
    createCmsResource: mockCreateCms,
    updateCmsResource: mockUpdateCms,
    deleteCmsResource: mockDeleteCms,
  };
});

vi.mock("@/lib/server/dailyLogs", () => ({
  getUserDailyData: mockGetUserDailyData,
  syncUserDailyData: mockSyncUserDailyData,
}));

vi.mock("@/lib/server/userData", () => ({
  deleteUserAndAllData: mockDeleteUserAndAllData,
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: mockCreateClient,
}));

vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: mockCreateAdminClient,
}));

import {
  DELETE as deleteAdminCms,
  GET as getAdminCms,
  PATCH as patchAdminCms,
  POST as postAdminCms,
} from "@/app/api/admin/cms/[resource]/route";
import { GET as getAdminLogs } from "@/app/api/admin/logs/route";
import {
  GET as getAdminUsers,
  PATCH as patchAdminUsers,
} from "@/app/api/admin/users/route";
import { POST as postAiInsight } from "@/app/api/ai/insight/route";
import { POST as postAiSchedule } from "@/app/api/ai/schedule/route";
import { POST as postAiWeekly } from "@/app/api/ai/weekly-pattern/route";
import { POST as postAuthDemo } from "@/app/api/auth/demo/route";
import { GET as getPublicCms } from "@/app/api/cms/public/route";
import { GET as getDailyLogs, POST as postDailyLogs } from "@/app/api/logs/daily/route";
import { DELETE as deleteUserData } from "@/app/api/user/data/route";
import { DEFAULT_CONSTANTS } from "@/lib/engine/engine";
import { resetServerEnvCache } from "@/lib/server/env";
import { ApiError } from "@/lib/server/errors";

describe("Route handler integration tests (seluruh 10 endpoint API)", () => {
  beforeEach(() => {
    resetServerEnvCache();
    Object.assign(process.env, {
      NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon-key",
      SUPABASE_SERVICE_ROLE_KEY: "service-role",
      IP_HASH_SALT: "salt-test",
      GEMINI_API_KEY: "",
      GEMINI_MODEL: "",
      DEMO_JUDGE_EMAIL: "juri@circaday.id",
      DEMO_JUDGE_PASSWORD: "demo-password",
    });

    vi.clearAllMocks();
    mockCheckRateLimit.mockResolvedValue({
      allowed: true,
      count: 0,
      limit: 10,
      retryAfterSec: 60,
    });
    mockGetAppConfig.mockResolvedValue({
      engine_constants: DEFAULT_CONSTANTS,
      ai_rate_limit_per_min: 10,
      ai_daily_cap: 500,
      ai_timeout_ms: 5000,
    });
    mockLogAudit.mockResolvedValue(undefined);
    mockLogAi.mockResolvedValue(undefined);
  });

  it("3 route /api/ai/* menjawab 200 source=fallback saat GEMINI_API_KEY kosong", async () => {
    const schedRes = await postAiSchedule(
      new Request("http://localhost/api/ai/schedule", {
        method: "POST",
        body: JSON.stringify({
          energyProfile: {
            wakeHour: 7,
            bedHour: 23,
            curve: Array.from({ length: 25 }, () => 70),
            peakHours: [7, 8, 9],
            criticalHours: [22],
          },
          tasks: [{ id: "t1", title: "Laporan", load: "heavy" }],
        }),
      }),
    );
    expect(schedRes.status).toBe(200);
    expect(((await schedRes.json()) as { source: string }).source).toBe("fallback");

    const insightRes = await postAiInsight(
      new Request("http://localhost/api/ai/insight", {
        method: "POST",
        body: JSON.stringify({
          zone: "Kritis",
          metrics: {
            sleepHours: 5,
            targetSleepHours: 8,
            screenHours: 10,
            caffeineAtBed: 66,
            caffeineCutoff: 19,
            sleepReadiness: 70,
            avgEnergy: 35,
            energyAtBed: 4.3,
            heavyTaskCount: 2,
            factorTotals: { dasar: 40, layar: 15, tugas: 19, bising: 4.5, lelah: 5.1 },
          },
        }),
      }),
    );
    expect(insightRes.status).toBe(200);
    expect(((await insightRes.json()) as { source: string }).source).toBe("fallback");

    const day = {
      date: "2026-12-14",
      avgEnergy: 60,
      sleepHours: 7,
      screenHours: 8,
      caffeineMg: 150,
      lateCaffeine: false,
      heavyTaskCount: 2,
      recoveryCount: 1,
    };
    const weeklyRes = await postAiWeekly(
      new Request("http://localhost/api/ai/weekly-pattern", {
        method: "POST",
        body: JSON.stringify({ days: Array.from({ length: 7 }, () => day) }),
      }),
    );
    expect(weeklyRes.status).toBe(200);
    const weeklyJson = (await weeklyRes.json()) as {
      source: string;
      patterns: unknown[];
    };
    expect(weeklyJson.source).toBe("fallback");
    expect(weeklyJson.patterns).toHaveLength(3);
  });

  it("GET /api/cms/public mengembalikan Cache-Control 60 detik", async () => {
    mockGetPublicCmsData.mockResolvedValue({
      recoveryProtocols: [],
      caffeinePresets: [],
      scenarios: [],
      energyTips: [],
      engineConstants: {},
      updatedAt: "2026-12-14T00:00:00.000Z",
    });

    const res = await getPublicCms();
    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toBe(
      "public, s-maxage=60, stale-while-revalidate=300",
    );
  });

  it("POST /api/auth/demo menolak 429 saat rate limit, menolak role bukan demo_admin, dan sukses untuk demo_admin", async () => {
    mockCheckRateLimit.mockResolvedValueOnce({
      allowed: false,
      count: 10,
      limit: 10,
      retryAfterSec: 60,
    });
    const res429 = await postAuthDemo(
      new Request("http://localhost/api/auth/demo", { method: "POST" }),
    );
    expect(res429.status).toBe(429);
    expect(res429.headers.get("Retry-After")).toBe("60");

    // Akun bukan demo_admin -> signOut + 403
    const signOut = vi.fn().mockResolvedValue({});
    mockCreateClient.mockResolvedValueOnce({
      auth: {
        signInWithPassword: vi.fn().mockResolvedValue({
          data: { user: { id: "u-admin" } },
          error: null,
        }),
        signOut,
      },
      from: vi.fn().mockReturnValue({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            maybeSingle: vi.fn().mockResolvedValue({ data: { role: "admin" }, error: null }),
          }),
        }),
      }),
    });

    const res403 = await postAuthDemo(
      new Request("http://localhost/api/auth/demo", { method: "POST" }),
    );
    expect(res403.status).toBe(403);
    expect(signOut).toHaveBeenCalledTimes(1);

    // Sukses login demo_admin + pulihkan kata sandi & full_name juri lewat admin.updateUserById
    const mockUpdateUserById = vi.fn().mockResolvedValue({ data: { user: { id: "u-juri" } }, error: null });
    const mockProfileUpdateEq = vi.fn().mockResolvedValue({ error: null });
    mockCreateAdminClient.mockReturnValueOnce({
      auth: {
        admin: {
          updateUserById: mockUpdateUserById,
        },
      },
      from: vi.fn().mockReturnValue({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              maybeSingle: vi.fn().mockResolvedValue({
                data: { id: "u-juri", role: "demo_admin" },
                error: null,
              }),
            }),
          }),
        }),
        update: vi.fn().mockReturnValue({
          eq: mockProfileUpdateEq,
        }),
      }),
    });

    mockCreateClient.mockResolvedValueOnce({
      auth: {
        signInWithPassword: vi.fn().mockResolvedValue({
          data: { user: { id: "u-juri" } },
          error: null,
        }),
        signOut: vi.fn(),
      },
      from: vi.fn().mockReturnValue({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            maybeSingle: vi
              .fn()
              .mockResolvedValue({ data: { role: "demo_admin" }, error: null }),
          }),
        }),
      }),
    });

    const res200 = await postAuthDemo(
      new Request("http://localhost/api/auth/demo", { method: "POST" }),
    );
    expect(res200.status).toBe(200);
    expect(mockUpdateUserById).toHaveBeenCalledWith("u-juri", {
      password: "demo-password",
      user_metadata: { full_name: "Juri CircaDay" },
    });
    expect(mockProfileUpdateEq).toHaveBeenCalledWith("id", "u-juri");
    expect(await res200.json()).toEqual({
      ok: true,
      redirectTo: "/admin",
      role: "demo_admin",
    });
  });

  it("Admin CMS menangani GET/POST/PATCH/DELETE, 403 READ_ONLY, dan 404 resource asing", async () => {
    mockRequireRole.mockRejectedValueOnce(
      new ApiError(403, "READ_ONLY", "Hanya baca"),
    );
    const resReadOnly = await patchAdminCms(
      new Request("http://localhost/api/admin/cms/scenarios", {
        method: "PATCH",
        body: JSON.stringify({}),
      }),
      { params: Promise.resolve({ resource: "scenarios" }) },
    );
    expect(resReadOnly.status).toBe(403);

    mockRequireRole.mockResolvedValue({
      user: { id: "a-1", email: "admin@test.com" },
      role: "admin",
    });

    const resNotFound = await getAdminCms(
      new Request("http://localhost/api/admin/cms/unknown-table", { method: "GET" }),
      { params: Promise.resolve({ resource: "unknown-table" }) },
    );
    expect(resNotFound.status).toBe(404);

    mockCreateCms.mockResolvedValueOnce({ item: { id: "c-1" } });
    const resCreate = await postAdminCms(
      new Request("http://localhost/api/admin/cms/caffeine-presets", {
        method: "POST",
        body: JSON.stringify({ name: "Matcha", caffeine_mg: 70 }),
      }),
      { params: Promise.resolve({ resource: "caffeine-presets" }) },
    );
    expect(resCreate.status).toBe(201);

    mockDeleteCms.mockResolvedValueOnce({ deleted: true, id: "c-1" });
    const resDelete = await deleteAdminCms(
      new Request("http://localhost/api/admin/cms/caffeine-presets?id=c-1", {
        method: "DELETE",
      }),
      { params: Promise.resolve({ resource: "caffeine-presets" }) },
    );
    expect(resDelete.status).toBe(200);
  });

  it("GET /api/admin/logs memvalidasi pageSize <= 100 dan mengembalikan paginasi", async () => {
    mockRequireRole.mockResolvedValue({
      user: { id: "j-1", email: "juri@test.com" },
      role: "demo_admin",
    });

    const badPageSize = await getAdminLogs(
      new Request("http://localhost/api/admin/logs?pageSize=200", { method: "GET" }),
    );
    expect(badPageSize.status).toBe(400);

    const queryResult = {
      data: [{ id: "log-1", category: "ai", status: "SUCCESS", latency_ms: 42 }],
      count: 1,
      error: null,
    };
    const chain = {
      select: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnThis(),
      range: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      ilike: vi.fn().mockReturnThis(),
      gte: vi.fn().mockReturnThis(),
      lte: vi.fn().mockReturnThis(),
      then: (resolve: (v: unknown) => void) => resolve(queryResult),
    };
    mockCreateClient.mockResolvedValueOnce({
      from: vi.fn().mockReturnValue(chain),
    });

    const okLogs = await getAdminLogs(
      new Request("http://localhost/api/admin/logs?category=ai&status=SUCCESS&page=1&pageSize=25", {
        method: "GET",
      }),
    );
    expect(okLogs.status).toBe(200);
    expect(await okLogs.json()).toEqual({
      items: queryResult.data,
      total: 1,
      page: 1,
      pageSize: 25,
    });
  });

  it("GET & PATCH /api/admin/users menyamarkan email untuk demo_admin dan melarang admin menurunkan perannya sendiri", async () => {
    mockRequireRole.mockResolvedValueOnce({
      user: { id: "j-1", email: "juri@test.com" },
      role: "demo_admin",
    });
    mockCreateClient.mockResolvedValueOnce({
      from: vi.fn().mockReturnValue({
        select: vi.fn().mockReturnValue({
          order: vi.fn().mockResolvedValue({
            data: [{ id: "u-1", email: "keanu@gmail.com", role: "user" }],
            error: null,
          }),
        }),
      }),
      rpc: vi.fn().mockResolvedValue({ data: [], error: null }),
    });

    const resDemoUsers = await getAdminUsers(
      new Request("http://localhost/api/admin/users", { method: "GET" }),
    );
    expect(resDemoUsers.status).toBe(200);
    const demoBody = (await resDemoUsers.json()) as {
      users: { email: string }[];
    };
    expect(demoBody.users[0].email).toBe("ke***@g***.com");

    const adminId = "550e8400-e29b-41d4-a716-446655440000";
    mockRequireRole.mockResolvedValueOnce({
      user: { id: adminId, email: "admin@test.com" },
      role: "admin",
    });

    const resSelfDemote = await patchAdminUsers(
      new Request("http://localhost/api/admin/users", {
        method: "PATCH",
        body: JSON.stringify({ id: adminId, role: "user" }),
      }),
    );
    expect(resSelfDemote.status).toBe(400);
  });

  it("GET & POST /api/logs/daily memvalidasi query >31 hari dan memakai user_id sesi", async () => {
    mockRequireRole.mockResolvedValue({
      user: { id: "user-session-id", email: "u@test.com" },
      role: "user",
    });

    const badRange = await getDailyLogs(
      new Request(
        "http://localhost/api/logs/daily?from=2026-10-01&to=2026-12-14",
        { method: "GET" },
      ),
    );
    expect(badRange.status).toBe(400);

    mockSyncUserDailyData.mockResolvedValue({
      logs: [],
      tasks: [],
      synced: { logsWritten: 0, tasksWritten: 0 },
    });
    const okPost = await postDailyLogs(
      new Request("http://localhost/api/logs/daily", {
        method: "POST",
        body: JSON.stringify({
          user_id: "attacker-id-ignored",
          logs: [],
          tasks: [],
        }),
      }),
    );
    expect(okPost.status).toBe(200);
    expect(mockSyncUserDailyData).toHaveBeenCalledWith("user-session-id", {
      logs: [],
      tasks: [],
    });

    // Total boost recovery_entries > R_harian_max (baik lewat Zod maupun app_config server) ditolak 400
    const overDefaultCap = await postDailyLogs(
      new Request("http://localhost/api/logs/daily", {
        method: "POST",
        body: JSON.stringify({
          logs: [
            {
              log_date: "2026-12-14",
              wake_hour: 7,
              sleep_hours: 7,
              screen_hours: 6,
              screen_intensity: "sedang",
              target_bedtime: 23,
              screen_off_time: 22,
              mental_state: "biasa",
              recovery_entries: [
                { time: 10, boost: 12 },
                { time: 14, boost: 10 },
              ],
              updated_at: "2026-12-14T14:00:00.000Z",
            },
          ],
          tasks: [],
        }),
      }),
    );
    expect(overDefaultCap.status).toBe(400);

    mockGetAppConfig.mockResolvedValueOnce({
      engine_constants: { ...DEFAULT_CONSTANTS, R_harian_max: 10 },
      ai_rate_limit_per_min: 10,
      ai_daily_cap: 500,
      ai_timeout_ms: 5000,
    });
    const overServerConfigCap = await postDailyLogs(
      new Request("http://localhost/api/logs/daily", {
        method: "POST",
        body: JSON.stringify({
          logs: [
            {
              log_date: "2026-12-14",
              wake_hour: 7,
              sleep_hours: 7,
              screen_hours: 6,
              screen_intensity: "sedang",
              target_bedtime: 23,
              screen_off_time: 22,
              mental_state: "biasa",
              recovery_entries: [
                { time: 10, boost: 6 },
                { time: 14, boost: 6 },
              ],
              updated_at: "2026-12-14T14:00:00.000Z",
            },
          ],
          tasks: [],
        }),
      }),
    );
    expect(overServerConfigCap.status).toBe(400);
    const overBody = (await overServerConfigCap.json()) as { error?: { message?: string } };
    expect(overBody.error?.message).toContain("melebihi batas harian 10%");
  });

  it("DELETE /api/user/data mewajibkan confirm=HAPUS dan meneruskan ke deleteUserAndAllData", async () => {
    mockRequireRole.mockResolvedValue({
      user: { id: "u-del", email: "del@test.com" },
      role: "user",
    });

    const badConfirm = await deleteUserData(
      new Request("http://localhost/api/user/data", {
        method: "DELETE",
        body: JSON.stringify({ confirm: "SALAH" }),
      }),
    );
    expect(badConfirm.status).toBe(400);
    expect(mockDeleteUserAndAllData).not.toHaveBeenCalled();

    mockDeleteUserAndAllData.mockResolvedValue({ deleted: true });
    const okDel = await deleteUserData(
      new Request("http://localhost/api/user/data", {
        method: "DELETE",
        body: JSON.stringify({ confirm: "HAPUS" }),
      }),
    );
    expect(okDel.status).toBe(200);
    expect(await okDel.json()).toEqual({ deleted: true });
    expect(mockDeleteUserAndAllData).toHaveBeenCalledWith("u-del", expect.any(String));
  });
});
