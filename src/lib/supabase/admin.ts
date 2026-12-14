import "server-only";
import { createClient } from "@supabase/supabase-js";
import { getServerEnv } from "@/lib/server/env";

// TODO(BACKEND.md 4.3): Pasang generic <Database> setelah menjalankan:
// npx supabase gen types typescript --project-id <id> > src/lib/supabase/database.types.ts
export function createAdminClient() {
  const env = getServerEnv();

  return createClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.SUPABASE_SERVICE_ROLE_KEY,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
        detectSessionInUrl: false,
      },
    },
  );
}
