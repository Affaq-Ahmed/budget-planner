# 0002 — Account deletion via a server-only service-role admin client

Date: 2026-06-03 · Status: Accepted · Phase: 10 (Polish)

## Context

Phase 10 requires a "delete account flow". Deleting a user means removing the
`auth.users` row, which the anon/SSR client (bound to the user's session and
RLS) **cannot** do — only the service role can call `auth.admin.deleteUser`. The
service role bypasses RLS entirely, and §18 mandates "no client-side imports of
`SUPABASE_SERVICE_ROLE_KEY`". We also want deletion to remove _all_ of the
user's data, not just the auth row.

## Decision

- Add a **server-only** admin client (`lib/supabase/admin.ts`) created with
  `SUPABASE_SERVICE_ROLE_KEY`, guarded by `import "server-only"` so any client
  import fails the build.
- Perform deletion in a `"use server"` action (`deleteAccount`) that:
  1. requires a typed `"DELETE"` confirmation,
  2. re-validates the current session server-side,
  3. calls `admin.auth.admin.deleteUser(user.id)`,
  4. signs out.
- Rely on the schema's existing **`on delete cascade`** FKs to `auth.users`
  (profiles, accounts, categories, transactions, budgets, monthly_plans,
  savings_goals, debts, debt_payments) so a single auth-row delete removes
  everything. No bespoke per-table cleanup to drift out of sync.

## Alternatives considered

1. **A Postgres RPC (`security definer`) that deletes the caller's rows + auth
   user.** Rejected: deleting from `auth.users` inside app SQL is awkward and
   ties account lifecycle to a migration; the Admin API is the supported path and
   keeps the privileged operation in one obvious server module.
2. **Soft delete (mark profile inactive).** Rejected for v1: the spec says
   "delete account"; users expect actual removal, and cascade gives us that
   cleanly. Revisit if a grace-period/undo is wanted later.
3. **Manual per-table deletes via the user's RLS client, then auth delete.**
   Rejected: redundant with the FK cascade and a chance to miss a table as the
   schema grows.

## Consequences

- Deletion is irreversible and complete; the typed confirmation + disabled
  button reduce accidental clicks.
- The server must have `SUPABASE_SERVICE_ROLE_KEY` set; the action degrades
  gracefully ("not configured on this server") if it's missing.
- The service-role key never reaches the browser (build-enforced).

---

## Related (same phase, smaller calls)

- **CSV export** is a `GET` route handler returning a `text/csv` attachment
  rather than a client-built blob — keeps the query server-side/RLS-scoped and
  emits money as integer cents (+ an integer-math decimal string), never a float.
- **Error boundaries** use a single shared `RouteError` re-exported by thin
  segment `error.tsx` files; Next's cascading boundaries mean one
  `(app)/error.tsx` covers all protected routes while keeping the shell mounted.
- **E2E** uses Playwright with a dev-server `webServer`; the smoke test needs a
  Supabase project with email confirmation disabled to obtain a session on
  signup.
