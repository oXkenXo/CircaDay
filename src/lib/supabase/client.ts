import { createBrowserClient } from "@supabase/ssr";

// TODO(BACKEND.md 4.3): Pasang generic <Database> setelah menjalankan:
// npx supabase gen types typescript --project-id <id> > src/lib/supabase/database.types.ts
export function createClient() {
  // Next.js hanya menyisipkan env publik ke bundle klien jika dibaca literal.
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY wajib diisi untuk browser client Supabase.",
    );
  }

  return createBrowserClient(supabaseUrl, supabaseAnonKey);
}
