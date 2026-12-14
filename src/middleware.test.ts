import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockGetUser, mockFrom } = vi.hoisted(() => ({
  mockGetUser: vi.fn(),
  mockFrom: vi.fn(),
}));

vi.mock("@supabase/ssr", () => ({
  createServerClient: vi.fn().mockImplementation(() => ({
    auth: {
      getUser: mockGetUser,
    },
    from: mockFrom,
  })),
}));

import { middleware } from "./middleware";

function mockRole(role: string | null) {
  mockFrom.mockReturnValue({
    select: vi.fn().mockReturnValue({
      eq: vi.fn().mockReturnValue({
        maybeSingle: vi.fn().mockResolvedValue({
          data: role ? { role } : null,
          error: null,
        }),
      }),
    }),
  });
}

describe("middleware.ts RBAC proteksi /admin (FR-03)", () => {
  beforeEach(() => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "anon-key";
    mockGetUser.mockReset();
    mockFrom.mockReset();
  });

  it("mengizinkan rute publik (/) tanpa login jika belum ada cookie cd_seen", async () => {
    mockGetUser.mockResolvedValue({ data: { user: null }, error: null });
    const req = new NextRequest("http://localhost:3000/");
    const res = await middleware(req);
    expect(res.status).toBe(200);
    expect(res.headers.get("location")).toBeNull();
  });

  it("mengalihkan / ke /hari-ini (307) jika cookie cd_seen=1 dan tanpa ?tentang=1", async () => {
    const req = new NextRequest("http://localhost:3000/", {
      headers: { cookie: "cd_seen=1" },
    });
    const res = await middleware(req);
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe("http://localhost:3000/hari-ini");
  });

  it("tetap membuka landing jika /?tentang=1 walau cookie cd_seen=1 ada", async () => {
    mockGetUser.mockResolvedValue({ data: { user: null }, error: null });
    const req = new NextRequest("http://localhost:3000/?tentang=1", {
      headers: { cookie: "cd_seen=1" },
    });
    const res = await middleware(req);
    expect(res.status).toBe(200);
    expect(res.headers.get("location")).toBeNull();
  });

  it("mengalihkan /admin ke /auth jika belum login", async () => {
    mockGetUser.mockResolvedValue({ data: { user: null }, error: null });
    const req = new NextRequest("http://localhost:3000/admin");
    const res = await middleware(req);
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe("http://localhost:3000/auth");
  });

  it("mengalihkan /admin ke /auth jika peran adalah user biasa", async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: "u-1" } },
      error: null,
    });
    mockRole("user");

    const req = new NextRequest("http://localhost:3000/admin/logs");
    const res = await middleware(req);
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe("http://localhost:3000/auth");
  });

  it("mengizinkan /admin untuk peran demo_admin dan admin", async () => {
    for (const role of ["demo_admin", "admin"]) {
      mockGetUser.mockResolvedValue({
        data: { user: { id: `u-${role}` } },
        error: null,
      });
      mockRole(role);

      const req = new NextRequest("http://localhost:3000/admin");
      const res = await middleware(req);
      expect(res.status).toBe(200);
      expect(res.headers.get("location")).toBeNull();
    }
  });
});
