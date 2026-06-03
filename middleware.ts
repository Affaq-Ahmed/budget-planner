import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

export async function middleware(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  matcher: [
    // Skip Next internals, static assets, the image optimizer, and the public
    // SEO/crawler endpoints (robots, sitemap, llms.txt, OG image) — these must
    // stay reachable without a session, so the auth middleware must not run.
    "/((?!_next/static|_next/image|favicon.ico|icons/|screenshots/|manifest.webmanifest|robots.txt|sitemap.xml|llms.txt|opengraph-image|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|webmanifest)$).*)",
  ],
};
