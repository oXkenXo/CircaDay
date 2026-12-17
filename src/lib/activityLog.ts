"use client";

import type { ActivityLogInput, ActivityRoute } from "@/lib/schemas/activity";
import { ACTIVITY_ROUTES } from "@/lib/schemas/activity";

const VALID_ROUTE_SET = new Set<string>(ACTIVITY_ROUTES);

export function normalizeActivityRoute(pathname: string | null | undefined): ActivityRoute {
  if (!pathname) return "/";
  if (VALID_ROUTE_SET.has(pathname)) return pathname as ActivityRoute;
  if (pathname.startsWith("/admin")) return "/admin";
  if (pathname.startsWith("/hari-ini")) return "/hari-ini";
  if (pathname.startsWith("/recovery")) return "/recovery";
  if (pathname.startsWith("/history")) return "/history";
  if (pathname.startsWith("/settings")) return "/settings";
  if (pathname.startsWith("/privacy")) return "/privacy";
  if (pathname.startsWith("/cara-kerja")) return "/cara-kerja";
  if (pathname.startsWith("/auth")) return "/auth";
  return "/";
}

/**
 * Mengirim log aktivitas & login terstruktur (tanpa teks bebas/PII) secara best-effort.
 * Tidak pernah memblokir interaksi atau memunculkan error ke pengguna.
 */
export function trackActivity(payload: ActivityLogInput): void {
  if (typeof window === "undefined" || typeof fetch !== "function") return;
  try {
    void fetch("/api/logs/activity", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      keepalive: true,
    }).catch(() => {
      // Abaikan saat luring
    });
  } catch {
    // Abaikan
  }
}
