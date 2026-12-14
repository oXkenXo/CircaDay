import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function middleware(request: NextRequest) {
  // Pengunjung lama yang sudah pernah membuka simulator langsung menuju /hari-ini (FE9 / FRONTEND.md 7)
  if (
    request.nextUrl.pathname === "/" &&
    request.cookies.get("cd_seen")?.value === "1" &&
    request.nextUrl.searchParams.get("tentang") !== "1"
  ) {
    return NextResponse.redirect(new URL("/hari-ini", request.url), 307);
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const isAdminPath = request.nextUrl.pathname.startsWith("/admin");

  if (!supabaseUrl || !supabaseAnonKey) {
    if (isAdminPath) {
      return NextResponse.redirect(new URL("/auth", request.url));
    }
    return NextResponse.next({ request });
  }

  let response = NextResponse.next({ request });

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
      },
    },
  });

  // Refresh sesi Supabase di setiap request.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (isAdminPath) {
    if (!user) {
      return NextResponse.redirect(new URL("/auth", request.url));
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();

    const role = profile?.role;
    if (role !== "admin" && role !== "demo_admin") {
      return NextResponse.redirect(new URL("/auth", request.url));
    }
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|wasm)$).*)",
  ],
};
