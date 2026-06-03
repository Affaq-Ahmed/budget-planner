# Phase 10 — Polish

Status: **Implemented** · Spec refs: §17 build plan Phase 10, §18 acceptance.

## Goal

Final polish to make the app shippable:

- Error boundaries on every route (loading skeletons + empty states already
  shipped in Phases 4–8).
- CSV export of transactions.
- Account deletion flow.
- Install button (delivered in Phase 9).
- One Playwright smoke test: signup → onboard → add transaction → see it on the
  dashboard.

## What was built

### 1. Error boundaries everywhere

- **`components/feedback/route-error.tsx`** — shared `RouteError` body built on
  the existing `ErrorState`; logs the error and renders a recover (`reset`)
  button. Shows the error `digest` when present for support reference.
- **`app/(app)/error.tsx`** — segment boundary for every protected route. Next's
  boundaries cascade, so any `(app)/*` page that throws is caught here while the
  sidebar/topbar stay mounted.
- **`app/(auth)/error.tsx`** — auth-specific copy.
- **`app/global-error.tsx`** — root fatal boundary. It replaces the whole
  document, so it renders its own `<html>/<body>` with inline styles (no
  providers/fonts/Tailwind).
- **`app/not-found.tsx`** — global 404 (also used by `notFound()`).

Combined with the per-route `loading.tsx` (Phases 4–8) and module-level empty
states, every route now has loading + error + empty coverage (§18).

### 2. CSV export

- **`lib/csv.ts`** — dependency-free RFC-4180 serializer (`toCsv`). Quotes cells
  containing `, " \n \r`, doubles internal quotes.
- **`app/(app)/settings/export/route.ts`** — `GET /settings/export`. Auth-guarded
  (401 if signed out), queries the user's full transaction history (RLS-scoped),
  and streams a `text/csv` attachment `budget-transactions-<date>.csv`. Columns:
  `date, type, amount, amount_cents, category, account, note, payment_method`.
  Money is emitted as **integer cents** plus a decimal string computed with pure
  integer math — never a float (§18 "money never a float").
- **`modules/profile/components/DataExportCard.tsx`** — a plain `<a download>` to
  the route (zero client JS) in a Settings card.

### 3. Account deletion

- **`lib/supabase/admin.ts`** — service-role client. Marked `import
"server-only"` (Next bundles the shim) so any client import is a build error —
  satisfies §18 "no client-side imports of `SUPABASE_SERVICE_ROLE_KEY`".
- **`modules/profile/actions/delete-account.ts`** — `deleteAccount(confirmation)`
  server action: requires the literal `"DELETE"`, re-checks the session, then
  `admin.auth.admin.deleteUser(user.id)`. Every table FKs `auth.users` with
  `on delete cascade`, so removing the auth row wipes all the user's data in one
  step. Then signs out.
- **`modules/profile/components/DangerZoneCard.tsx`** — destructive card with a
  confirm dialog; the delete button stays disabled until the user types
  `DELETE`. On success → toast + `router.replace("/login")`.

### 4. Settings page assembled

`app/(app)/settings/page.tsx` is now a real RSC page: a **Profile** card (name,
email, currency, locale, timezone), then **Install** (Phase 9), **Sync**
(Phase 9), **Your data** (export), and a **Danger zone** (delete).

### 5. Playwright smoke test

- **`@playwright/test`** added as a dev dependency; `playwright.config.ts`
  (chromium, `webServer: npm run dev`, `reuseExistingServer` off CI).
- **`e2e/smoke.spec.ts`** — drives signup → 4-step onboarding → Quick-Add a
  transaction with a unique note → asserts the note appears on the dashboard.
- Scripts: `npm run test` / `npm run test:e2e` → `playwright test`.
- Artifacts (`test-results/`, `playwright-report/`, etc.) are git-ignored.

## How to run the smoke test

It exercises real auth, so it needs a configured Supabase:

1. Env vars loaded (`.env.local`): `NEXT_PUBLIC_SUPABASE_URL`,
   `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`.
2. **Email confirmation disabled** in Supabase Auth so `signUp` returns a session
   immediately (otherwise the flow stops at "check your email").
3. `npx playwright install chromium` once.
4. `npm run test:e2e`.

> Not run in this environment (no live Supabase / browsers). `npx playwright test
--list` confirms the spec is discovered.

## Files

```
components/feedback/route-error.tsx
app/(app)/error.tsx · app/(auth)/error.tsx · app/global-error.tsx · app/not-found.tsx
lib/csv.ts
app/(app)/settings/export/route.ts
lib/supabase/admin.ts
modules/profile/actions/delete-account.ts
modules/profile/components/{DataExportCard,DangerZoneCard}.tsx
modules/profile/index.ts                      # barrel exports
app/(app)/settings/page.tsx                   # assembled
playwright.config.ts · e2e/smoke.spec.ts · package.json (test scripts)
.gitignore                                    # playwright artifacts
```

## Verification

- `npm run typecheck` — clean.
- `npm run lint` — clean.
- `npm run build` — succeeds; `/settings/export` and `/_not-found` present;
  the `server-only` admin client builds without leaking into client bundles.
- `npx playwright test --list` — 1 test discovered.

## Acceptance notes (§18) not owned by code here

These need a live environment / manual check and are out of scope for this
implementation pass: Lighthouse scores, dark-mode parity sweep, keyboard/mobile
audits, and the demo-seed dashboard. They are tracked in §18 and verified
against a deployed build.
