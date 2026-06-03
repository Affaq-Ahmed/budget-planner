# 0003 — Public landing at `/`, "Cashboard" brand, and SEO/GEO discoverability

Date: 2026-06-03 · Status: Accepted

## Context

The product needed a marketing front door and to be discoverable both in classic
search and in AI/generative answers, while being clearly attributed to the author
so that searching "Affaq Ahmed" surfaces it. The app already occupied `/` with a
stub, and the auth middleware redirected all unauthenticated, non-allowlisted
routes to `/login` — including `/`.

## Decisions

1. **`/` is the public landing; signed-in users are redirected to `/dashboard`.**
   Implemented by allowlisting exact `/` in the middleware `PUBLIC_ROUTES` and
   doing the authed redirect inside `app/page.tsx`. Chosen over a separate
   `/home` or `/welcome` route because the canonical/SEO value belongs on the
   root, and the URL is literally `budgetplanner.affaqahmed.com`.

2. **Brand: "Cashboard" with tagline "Budget Planner."** A distinctive,
   memorable name aids brand recall and GEO, while the descriptor + the
   subdomain keep the "budget planner" keyword for classic SEO. A single
   `lib/site.ts` config feeds metadata, structured data, sitemap, OG image, and
   the footer so nothing drifts.

3. **Exclude SEO/crawler endpoints from auth middleware.** `robots.txt`,
   `sitemap.xml`, `llms.txt`, and `opengraph-image` are added to the middleware
   matcher's negative lookahead. Without this, anonymous crawlers/social
   scrapers got 307→/login and the endpoints were useless. (Caught during
   runtime verification — the original matcher only excluded image assets.)

4. **GEO via JSON-LD + `llms.txt`, generated from the same data as the UI.** The
   `FAQPage`/`SoftwareApplication`/`Person` graph is built from the same
   `FEATURES`/`FAQS`/`SITE` constants the page renders, so structured data can't
   fall out of sync with visible copy. `llms.txt` gives generative engines a
   clean factual brief.

5. **Author imprint is data-driven and degrades gracefully.** `AUTHOR.sameAs`
   filters out empty links, so shipping before the LinkedIn URL is known is safe
   — the footer simply omits it until the constant is filled.

## Alternatives considered

- **Marketing on a separate route / separate site.** Rejected: splits SEO
  authority and complicates the domain story; the root subdomain should rank.
- **Static screenshots in the hero.** Rejected in favor of a divs-only
  `DashboardMockup` using the app's own color tokens — no asset pipeline, always
  theme-correct, and zero extra bytes.
- **A JS accordion for the FAQ.** Rejected for native `<details>/<summary>` —
  zero JS, accessible, fully crawlable.

## Consequences

- The landing is server-rendered with only the theme toggle as client JS.
- `NEXT_PUBLIC_SITE_URL` must be set in the host for correct absolute URLs;
  falls back to the production subdomain.
- Discoverability outcomes (ranking, AI citations) depend on deployment +
  indexing (Search Console, live `sameAs` links), tracked as follow-ups.
