import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

// Handles magic-link and OAuth callbacks: ?code=<...> from Supabase.
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const nextParam = request.nextUrl.searchParams.get("next");

  if (code) {
    const sb = await createSupabaseServerClient();
    const { error } = await sb.auth.exchangeCodeForSession(code);
    if (error) {
      const failureUrl = request.nextUrl.clone();
      failureUrl.pathname = "/login";
      failureUrl.search = `?error=${encodeURIComponent(error.message)}`;
      return NextResponse.redirect(failureUrl);
    }
  }

  const destination = request.nextUrl.clone();
  destination.pathname =
    nextParam && nextParam.startsWith("/") ? nextParam : "/dashboard";
  destination.search = "";
  return NextResponse.redirect(destination);
}
