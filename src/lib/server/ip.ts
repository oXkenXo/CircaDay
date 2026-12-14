import "server-only";
import { createHash } from "node:crypto";
import { getServerEnv } from "@/lib/server/env";

/**
 * Ambil IP klien dari header proxy:
 * x-forwarded-for (IP pertama) -> x-real-ip -> "unknown".
 */
export function getClientIp(req: Request): string {
  const xff = req.headers.get("x-forwarded-for");
  if (xff) {
    const first = xff.split(",")[0]?.trim();
    if (first) return first;
  }

  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;

  return "unknown";
}

/**
 * Hash IP satu arah: SHA-256(IP_HASH_SALT + ip) dalam hex.
 * Deterministik untuk salt dan IP yang sama; IP mentah tidak pernah disimpan.
 */
export function hashIp(ip: string, salt?: string): string {
  const effectiveSalt = salt ?? getServerEnv().IP_HASH_SALT;
  return createHash("sha256")
    .update(effectiveSalt + ip)
    .digest("hex");
}

export function getClientIpHash(req: Request): string {
  return hashIp(getClientIp(req));
}
