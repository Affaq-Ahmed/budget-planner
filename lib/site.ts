// Single source of truth for brand + author identity. Consumed by metadata,
// JSON-LD structured data, the sitemap/robots, the OG image, and the marketing
// footer so copy, SEO, and GEO signals never drift.

const FALLBACK_URL = "https://budgetplanner.affaqahmed.com";

// Absolute site origin (no trailing slash). Set NEXT_PUBLIC_SITE_URL in the
// host (Vercel) to the production URL; falls back to the known subdomain.
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ?? FALLBACK_URL
).replace(/\/$/, "");

export interface SiteAuthor {
  name: string;
  url: string;
  github: string;
  /** Leave empty until the real profile URL is known; empty links are dropped. */
  linkedin: string;
}

export const AUTHOR: SiteAuthor = {
  name: "Affaq Ahmed",
  url: "https://affaqahmed.com",
  github: "https://github.com/Affaq-Ahmed",
  linkedin: "https://www.linkedin.com/in/affaq-ahmed/", // TODO: paste LinkedIn profile URL to enable the sameAs + footer link
};

export const SITE = {
  name: "Cashboard",
  tagline: "Budget Planner",
  /** Used in <title> and OG titles. */
  title: "Cashboard — Budget Planner by Affaq Ahmed",
  description:
    "Cashboard is a free, offline-first budget planner by Affaq Ahmed. Plan income-first monthly budgets, track expenses, savings and debts, and see live insights — installable as an app and works offline.",
  keywords: [
    "budget planner",
    "personal finance app",
    "expense tracker",
    "money management",
    "offline budgeting app",
    "savings tracker",
    "debt tracker",
    "income budgeting",
    "PWA finance app",
    "Affaq Ahmed",
  ],
  url: SITE_URL,
  author: AUTHOR,
  /** Identity links for Person structured data; empty entries filtered out. */
  sameAs: [AUTHOR.url, AUTHOR.github, AUTHOR.linkedin].filter(Boolean),
} as const;

/** Absolute URL helper for canonical/OG/sitemap entries. */
export function absoluteUrl(path = "/"): string {
  return new URL(path, SITE_URL).toString();
}
