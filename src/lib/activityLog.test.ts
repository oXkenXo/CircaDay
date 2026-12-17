import { describe, expect, it } from "vitest";
import { normalizeActivityRoute } from "@/lib/activityLog";
import { activityLogSchema, adminActivityQuerySchema } from "@/lib/schemas/activity";

describe("activityLogSchema & normalizeActivityRoute", () => {
  it("menerima payload aktivitas enum valid tanpa teks bebas", () => {
    const ok = activityLogSchema.safeParse({
      event: "auth.login",
      route: "/auth",
      status: "OK",
      method: "password",
      code: "rec-4",
    });
    expect(ok.success).toBe(true);
  });

  it("menolak event bebas, rute ilegal, atau code mengandung spasi/HTML", () => {
    expect(
      activityLogSchema.safeParse({
        event: "free text event",
        route: "/hari-ini",
      }).success,
    ).toBe(false);

    expect(
      activityLogSchema.safeParse({
        event: "nav.page_view",
        route: "/secret-path",
      }).success,
    ).toBe(false);

    expect(
      activityLogSchema.safeParse({
        event: "action.recovery_start",
        route: "/recovery",
        code: "<script>alert(1)</script>",
      }).success,
    ).toBe(false);
  });

  it("adminActivityQuerySchema memvalidasi filter kelompok & paginasi", () => {
    const parsed = adminActivityQuerySchema.safeParse({
      group: "auth",
      status: "DENIED",
      page: "2",
      pageSize: "50",
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.page).toBe(2);
      expect(parsed.data.pageSize).toBe(50);
    }
    expect(adminActivityQuerySchema.safeParse({ group: "unknown" }).success).toBe(false);
  });

  it("normalizeActivityRoute memetakan sub-rute ke enum resmi", () => {
    expect(normalizeActivityRoute("/admin/logs")).toBe("/admin");
    expect(normalizeActivityRoute("/hari-ini")).toBe("/hari-ini");
    expect(normalizeActivityRoute("/tidak-dikenal")).toBe("/");
  });
});
