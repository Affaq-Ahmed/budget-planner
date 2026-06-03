# Landing page, branding, SEO & GEO

Status: **Implemented** · Scope: public marketing site + discoverability.

## Context

The root route was the Phase-0 stub. We turned `/` into a public marketing
landing page for the product — now branded **Cashboard** (tagline "Budget
Planner") — optimized for classic search (SEO) and generative engines (GEO), and
attributed to **Affaq Ahmed** so the site surfaces under his name. Signed-in
users skip the landing and go to `/dashboard`.

## Brand / config

`lib/site.ts` is the single source of truth (`SITE`, `AUTHOR`, `SITE_URL`,
`absoluteUrl()`):

- name **Cashboard**, tagline **Budget Planner**, description, keywords.
- author **Affaq Ahmed** + identity links (`sameAs`): portfolio
  `affaqahmed.com`, GitHub `Affaq-Ahmed`, **LinkedIn (empty until provided —
  empty entries are filtered, so nothing broken ships)**.
- `SITE_URL` from `NEXT_PUBLIC_SITE_URL` (added to `.env.local.example`), falling
  back to `https://budgetplanner.affaqahmed.com`.

## Routing

- `lib/supabase/middleware.ts`: `/` added to `PUBLIC_ROUTES` (exact-root match
  only), so logged-out visitors see the landing instead of being bounced to
  `/login`.
- `middleware.ts` matcher: excludes `robots.txt`, `sitemap.xml`, `llms.txt`,
  `opengraph-image` so these stay reachable without a session (crawlers/social
  scrapers are anonymous).
- `app/page.tsx`: async RSC — `getUser()`; if signed in → `redirect("/dashboard")`
  (onboarding gate still applies downstream); else render `<LandingPage>` + the
  JSON-LD script. Exports page-level metadata (canonical `/`).

## Landing page

`modules/marketing/` (barrel `index.ts`), all server components except the nav's
theme toggle. Sections (`components/`): `MarketingNav`, `Hero` (+
`DashboardMockup`, a divs-only product preview using `--money-*` tokens),
`FeatureGrid` (one card per capability — dashboard, transactions, income-first
budgets, two-figure savings, debts, analytics, history, categories/accounts,
offline PWA), `HowItWorks`, `Highlights`, `Faq` (native `<details>` accordion),
`FinalCta`, `Footer` (author imprint + identity links). Content lives in
`modules/marketing/data.ts` (`FEATURES`, `STEPS`, `HIGHLIGHTS`, `FAQS`).
Reuses `components/ui/button`, `components/theme-toggle`, design tokens; responsive

- full dark mode.

## SEO

- `app/layout.tsx`: `metadataBase` (= `SITE.url`), keywords,
  `authors/creator/publisher` = Affaq Ahmed, Open Graph + Twitter
  (`summary_large_image`), canonical.
- `app/robots.ts`: allow `/`, `/login`, `/signup`; disallow authed app routes;
  declare the sitemap.
- `app/sitemap.ts`: public URLs (`/`, `/signup`, `/login`).
- `app/opengraph-image.tsx`: dynamic 1200×630 social card via `next/og`
  (brand gradient, "by Affaq Ahmed").

## GEO (Generative Engine Optimization)

- `modules/marketing/structured-data.ts` → JSON-LD `@graph` built from
  `SITE`/`AUTHOR`/`FAQS`: `Person` (Affaq Ahmed + `sameAs`), `WebSite`,
  `SoftwareApplication`/`WebApplication` (FinanceApplication, free, `featureList`,
  author), and `FAQPage` (same data as the visible FAQ → no drift). Linked by
  `@id`. Injected in `app/page.tsx`.
- `public/llms.txt`: concise factual brief of what Cashboard is, its features,
  that Affaq Ahmed built it, and canonical links — the format generative engines
  ingest.

## Author imprint ("Affaq Ahmed")

Threaded through metadata (`authors/creator/publisher`), the `Person` node with
`sameAs`, the visible hero + footer credits (linking out), the OG image caption,
and `llms.txt`.

## Verification

- `npm run typecheck`, `npm run lint`, `npm run build` — green; `build` emits
  `/`, `/opengraph-image`, `/robots.txt`, `/sitemap.xml`.
- Runtime (dev server): `/` → 200 with hero/JSON-LD/`FAQPage`/author markers;
  `/robots.txt`, `/sitemap.xml`, `/llms.txt`, `/opengraph-image` → 200 with
  correct content types; `/dashboard` while logged out → 307 → `/login`.

## Follow-ups (outside code)

- Provide the **LinkedIn URL** → set `AUTHOR.linkedin` in `lib/site.ts`.
- Set `NEXT_PUBLIC_SITE_URL` in Vercel.
- After deploy: submit the sitemap in Google Search Console; validate JSON-LD in
  the Rich Results Test.
- Optional: align PWA `theme_color`/icon (emerald) with the indigo brand.
