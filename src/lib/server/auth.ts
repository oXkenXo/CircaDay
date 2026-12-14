import "server-only";
import { ApiError } from "@/lib/server/errors";
import { createClient } from "@/lib/supabase/server";

export type Role = "user" | "demo_admin" | "admin";

export interface SessionContext {
  user: {
    id: string;
    email: string;
  };
  role: Role;
}

const VALID_ROLES = new Set<Role>(["user", "demo_admin", "admin"]);

function parseRole(raw: unknown): Role {
  if (typeof raw === "string" && VALID_ROLES.has(raw as Role)) {
    return raw as Role;
  }
  return "user";
}

export async function getSessionUser(): Promise<SessionContext | null> {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return null;
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  return {
    user: {
      id: user.id,
      email: user.email ?? "",
    },
    role: parseRole(profile?.role),
  };
}

/**
 * Penjaga RBAC lapisan kedua di route handler (BACKEND.md 5.2):
 * - Tanpa sesi -> 401 UNAUTHENTICATED
 * - Peran di luar allowed -> 403 FORBIDDEN
 * - demo_admin dengan operasi tulis (write=true atau method selain GET/HEAD) -> 403 READ_ONLY
 */
export async function requireRole(
  req: Request,
  allowed: Role[],
  opts?: { write?: boolean },
): Promise<SessionContext> {
  const session = await getSessionUser();
  if (!session) {
    throw new ApiError(401, "UNAUTHENTICATED", "Silakan masuk terlebih dahulu.");
  }

  if (!allowed.includes(session.role)) {
    throw new ApiError(
      403,
      "FORBIDDEN",
      "Anda tidak memiliki izin untuk mengakses sumber daya ini.",
    );
  }

  const isWrite = opts?.write ?? (req.method !== "GET" && req.method !== "HEAD");
  if (isWrite && session.role === "demo_admin") {
    throw new ApiError(
      403,
      "READ_ONLY",
      "Akun demo juri hanya memiliki akses baca dan tidak dapat mengubah data.",
    );
  }

  return session;
}

/**
 * Menyamarkan alamat email untuk tampilan demo_admin (BACKEND.md 7.9):
 * contoh: "keanu@gmail.com" -> "ke***@g***.com"
 */
export function maskEmailForDemo(email: string | null | undefined): string {
  if (!email) return "***";
  const parts = email.split("@");
  if (parts.length !== 2) return "***";

  const [local, domain] = parts;
  const localPrefix = local.slice(0, Math.min(2, local.length));

  const domainParts = domain.split(".");
  if (domainParts.length < 2) {
    return `${localPrefix}***@${domain.slice(0, 1)}***`;
  }

  const tld = domainParts.pop();
  const host = domainParts.join(".");
  const hostPrefix = host.slice(0, 1);

  return `${localPrefix}***@${hostPrefix}***.${tld}`;
}
