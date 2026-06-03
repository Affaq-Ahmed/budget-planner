import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/site";

// Crawlers may index the public marketing/auth pages; the authed app routes are
// behind login and carry personal data, so keep them out of the index.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/login", "/signup"],
      disallow: [
        "/dashboard",
        "/transactions",
        "/categories",
        "/accounts",
        "/budgets",
        "/analytics",
        "/history",
        "/savings",
        "/debts",
        "/settings",
        "/onboarding",
        "/offline",
      ],
    },
    sitemap: absoluteUrl("/sitemap.xml"),
    host: absoluteUrl("/").replace(/\/$/, ""),
  };
}
