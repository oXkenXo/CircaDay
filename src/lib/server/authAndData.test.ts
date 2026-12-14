import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockGetUser, mockFrom } = vi.hoisted(() => ({
  mockGetUser: vi.fn(),
  mockFrom: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn().mockResolvedValue({
    auth: {
      getUser: mockGetUser,
    },
    from: mockFrom,
  }),
}));

import { parseCmsResource } from "./adminCms";
import { maskEmailForDemo, requireRole } from "./auth";
import { shouldAcceptIncoming } from "./dailyLogs";

function mockProfileRole(role: string) {
  mockFrom.mockReturnValue({
    select: vi.fn().mockReturnValue({
      eq: vi.fn().mockReturnValue({
        maybeSingle: vi.fn().mockResolvedValue({ data: { role }, error: null }),
      }),
    }),
  });
}

describe("auth.ts (F8)", () => {
  beforeEach(() => {
    mockGetUser.mockReset();
    mockFrom.mockReset();
  });

  it("requireRole menolak 401 saat belum login", async () => {
    mockGetUser.mockResolvedValue({ data: { user: null }, error: null });
    const req = new Request("http://localhost/api/admin/logs", { method: "GET" });

    await expect(requireRole(req, ["admin", "demo_admin"])).rejects.toMatchObject({
      status: 401,
      code: "UNAUTHENTICATED",
    });
  });

  it("requireRole menolak 403 FORBIDDEN saat user biasa mengakses endpoint admin", async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: "u-1", email: "user@test.com" } },
      error: null,
    });
    mockProfileRole("user");

    const req = new Request("http://localhost/api/admin/logs", { method: "GET" });
    await expect(requireRole(req, ["admin", "demo_admin"])).rejects.toMatchObject({
      status: 403,
      code: "FORBIDDEN",
    });
  });

  it("requireRole mengizinkan demo_admin pada GET, tetapi menolak 403 READ_ONLY pada POST/PATCH/DELETE", async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: "j-1", email: "juri@test.com" } },
      error: null,
    });
    mockProfileRole("demo_admin");

    const getReq = new Request("http://localhost/api/admin/cms/scenarios", {
      method: "GET",
    });
    const session = await requireRole(getReq, ["admin", "demo_admin"]);
    expect(session.role).toBe("demo_admin");

    const patchReq = new Request("http://localhost/api/admin/cms/scenarios", {
      method: "PATCH",
    });
    await expect(requireRole(patchReq, ["admin", "demo_admin"])).rejects.toMatchObject({
      status: 403,
      code: "READ_ONLY",
    });
  });

  it("requireRole mengizinkan admin pada operasi tulis", async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: "a-1", email: "admin@test.com" } },
      error: null,
    });
    mockProfileRole("admin");

    const postReq = new Request("http://localhost/api/admin/cms/scenarios", {
      method: "POST",
    });
    const session = await requireRole(postReq, ["admin", "demo_admin"], {
      write: true,
    });
    expect(session.role).toBe("admin");
    expect(session.user.id).toBe("a-1");
  });

  it("maskEmailForDemo menyamarkan email dengan aman", () => {
    expect(maskEmailForDemo("keanu@gmail.com")).toBe("ke***@g***.com");
    expect(maskEmailForDemo("a@b.id")).toBe("a***@b***.id");
    expect(maskEmailForDemo(null)).toBe("***");
    expect(maskEmailForDemo("bukan-email")).toBe("***");
  });
});

describe("adminCms.ts & dailyLogs.ts (F9 & F10)", () => {
  it("parseCmsResource hanya menerima 5 resource whitelist dan menolak lainnya dengan 404", () => {
    expect(parseCmsResource("recovery-protocols")).toBe("recovery-protocols");
    expect(parseCmsResource("caffeine-presets")).toBe("caffeine-presets");
    expect(parseCmsResource("scenarios")).toBe("scenarios");
    expect(parseCmsResource("energy-tips")).toBe("energy-tips");
    expect(parseCmsResource("app-config")).toBe("app-config");

    expect(() => parseCmsResource("profiles")).toThrowError();
    expect(() => parseCmsResource("system_logs")).toThrowError();
  });

  it("shouldAcceptIncoming menerapkan aturan last-write-wins berdasarkan updated_at", () => {
    expect(shouldAcceptIncoming("2026-12-14T10:00:00.000Z", null)).toBe(true);
    expect(
      shouldAcceptIncoming("2026-12-14T10:05:00.000Z", "2026-12-14T10:00:00.000Z"),
    ).toBe(true);
    expect(
      shouldAcceptIncoming("2026-12-14T10:00:00.000Z", "2026-12-14T10:00:00.000Z"),
    ).toBe(false);
    expect(
      shouldAcceptIncoming("2026-12-14T09:55:00.000Z", "2026-12-14T10:00:00.000Z"),
    ).toBe(false);
  });
});
