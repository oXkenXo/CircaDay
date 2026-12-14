import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient as createSupabaseJsClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { getServerEnv } from "@/lib/server/env";

// TODO(BACKEND.md 4.3): Pasang generic <Database> setelah menjalankan:
// npx supabase gen types typescript --project-id <id> > src/lib/supabase/database.types.ts
export async function createClient() {
  const env = getServerEnv();
  const cookieStore = await cookies();

  return createServerClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => {
              cookieStore.set(name, value, options);
            });
          } catch {
            // Dipanggil dari Server Component yang tidak bisa menulis cookie;
            // refresh sesi ditangani oleh middleware.
          }
        },
      },
    },
  );
}

/**
 * Anon client tanpa cookie untuk endpoint publik yang di-cache CDN (GET /api/cms/public)
 * sehingga RLS anon tetap berlaku dan respons tidak bergantung pada sesi/cookie pengguna.
 */
export function createAnonClient() {
  const env = getServerEnv();
  return createSupabaseJsClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
        detectSessionInUrl: false,
      },
    },
  );
}
