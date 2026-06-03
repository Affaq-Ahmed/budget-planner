# Phase 9 — Offline / PWA

Status: **Implemented** · Spec refs: §10 (PWA & Offline Strategy), §17 build plan
Phase 9, acceptance criteria for offline.

## Goal

Make the app installable and resilient to flaky/absent connectivity:

- It installs to the home screen (manifest + icons + service worker).
- Already-visited routes keep rendering while offline.
- A new transaction logged offline is **queued on-device** and **syncs
  automatically on reconnect**, with no duplicates.
- Failed syncs surface in a **Sync-issues panel** in Settings with manual
  retry/discard.

This matches the Phase 9 "Done when": _Chrome DevTools "Offline" mode allows
browsing visited pages and queuing a new transaction that syncs on reconnect._

## What was built

### 1. PWA shell (§10.1)

- **`next.config.ts`** wraps the config with `@ducanh2912/next-pwa`:
  - `dest: "public"`, `register: true`, `cacheOnFrontEndNav: true`,
    `aggressiveFrontEndNavCaching: true`, `reloadOnOnline: true`.
  - `disable` in development (so HMR isn't served stale assets).
  - `fallbacks.document: "/offline"` — the precached document shown when both
    the SW cache and the network miss a navigation.
  - `navigateFallbackDenylist` for `/api`, `/login`, `/signup` so auth flows
    keep their own redirects/RSC payloads.
  - The Workbox **default runtime cache** is used as-is: `NetworkFirst` for
    pages/RSC data, `StaleWhileRevalidate` for static assets. Server Actions are
    `POST`, which Workbox never caches → effectively `NetworkOnly`, so offline
    writes are owned entirely by our outbox.
- **`app/manifest.ts`** — `MetadataRoute.Manifest`: `start_url: /dashboard`,
  `display: standalone`, theme `#10b981` / background `#0a0a0a`, the three icons,
  and a **Quick Add** shortcut → `/transactions?quickAdd=1`.
- **`app/layout.tsx`** — `manifest`, `appleWebApp`, icon links, and a
  `viewport.themeColor` (light/dark).
- **Icons** — `scripts/generate-icons.mjs` renders the icon set
  (`icon-192`, `icon-512`, `maskable-512`, `apple-touch-icon`) into
  `public/icons/` pixel-by-pixel and emits minimal RGBA PNGs via Node `zlib` (no
  binary image dependency). The maskable variant keeps the mark inside the inner
  80% safe zone.
- **`app/offline/page.tsx`** — static fallback document (inline SVG, no network
  fetches) with a client `OfflineRetry` button.

### 2. Offline reads (§10.2)

Handled by the service worker's default `NetworkFirst` page cache +
`cacheOnFrontEndNav`. Visited routes render from cache; the `OfflineBanner`
("showing last synced data") signals staleness.

### 3. Offline writes — the outbox (§10.3)

All under `lib/offline/`:

| File         | Responsibility                                                                   |
| ------------ | -------------------------------------------------------------------------------- |
| `db.ts`      | `idb` schema + opener. One store: `outbox`, keyed by `id`, index `by-createdAt`. |
| `outbox.ts`  | Enqueue/list/remove/count + failure bookkeeping + a change pub/sub.              |
| `network.ts` | `isOnline()` / `onNetworkChange()` — non-component connectivity helpers.         |
| `submit.ts`  | `submitWrite()` — the offline-aware write path used by forms.                    |
| `sync.ts`    | `flushOutbox()` — FIFO drain that calls the server actions.                      |
| `store.ts`   | Zustand store (`pending`, `failed`, `syncing`) for the UI.                       |

**Outbox item shape** (`db.ts`):

```ts
{ id, op: "create"|"update"|"delete", table: "transactions",
  payload, attempts, createdAt, nextAttemptAt, status: "pending"|"failed",
  lastError?, label? }
```

- `id` = the transaction's `client_id` (create/update) or row id (delete). Using
  it as the key means re-enqueuing the same logical write **replaces** rather
  than duplicates. If a pending `create` already exists for an id, a later edit
  keeps `op: "create"` so it still upserts a not-yet-synced row.

**Write path** (`submit.ts`, called from `TransactionForm`):

```
offline up front        → enqueue, return "queued" (skip server round-trip)
online + success        → return "synced"
online + structured err → return { error } (don't queue a bad payload)
online + transport dies → enqueue, return "queued"
```

`TransactionForm` generates `client_id` once per mount and routes both create
and update through `submitWrite`; on `"queued"` it toasts "Saved offline — will
sync when you reconnect".

**Flush** (`sync.ts` + `OutboxProvider`):

- Triggers: on mount, on `online`, on focus/visibility, and every 30s while
  online (`components/offline/outbox-provider.tsx`).
- Drains FIFO; skips items that are `failed` (await manual retry) or still
  backing off (`nextAttemptAt`).
- **Idempotency**: `createTransaction` upserts on `(user_id, client_id)` (partial
  unique index `transactions_user_client_id_uidx`), so replaying an item is safe.
- **Network failure** → exponential backoff (2s base, ×2, cap 5 min), max 5
  attempts, then `status: "failed"`.
- **Structured server error** → marked `failed` immediately (retrying the same
  payload won't help).
- After a flush that synced ≥1 item, the provider toasts and calls
  `router.refresh()` so the synced rows appear in lists/dashboard.

### 4. UI surfaces

- **`OfflineBanner`** — offline message + queued count; a sky "Syncing N
  changes…" strip while draining.
- **Settings → `SyncIssuesPanel`** — "Waiting to sync" (auto) and "Sync issues"
  (manual **Retry** / **Discard**, with the last error).
- **Settings → `InstallButton`** — captures `beforeinstallprompt`, shows an
  Install button, hides when already standalone/installed.

## What does NOT go offline (§10.4, by design)

Auth, analytics RPCs (read-only; cached + banner), and category/account
creation. Only transaction create/update flow through the outbox today (delete is
wired in the `op` union for future use but the list still deletes online).

## Files

```
next.config.ts                              # next-pwa wiring
app/manifest.ts                             # manifest
app/layout.tsx                              # metadata + viewport themeColor
app/offline/{page,offline-retry}.tsx        # SW document fallback
scripts/generate-icons.mjs                  # icon generator
public/icons/*.png                          # committed icons
lib/offline/{db,outbox,network,submit,sync,store}.ts
components/offline/{outbox-provider,sync-issues-panel,install-button}.tsx
components/feedback/offline-banner.tsx       # queued/syncing state
app/(app)/layout.tsx                         # mounts OutboxProvider
app/(app)/settings/page.tsx                  # renders Install + Sync panels
modules/transactions/components/TransactionForm.tsx  # submitWrite path
modules/transactions/components/QuickAddSheet.tsx    # ?quickAdd=1 deep link
.gitignore / eslint.config.mjs               # ignore generated SW artifacts
```

Generated SW artifacts (`public/sw.js`, `workbox-*.js`, `swe-worker-*.js`,
`fallback-*.js`, and `.map`s) are git-ignored and eslint-ignored — they are
build output, regenerated by `next build`.

## Verification

- `npm run typecheck` — clean.
- `npm run lint` — clean.
- `npm run build` — succeeds; emits `public/sw.js` + `workbox-*.js`; routes
  include `/manifest.webmanifest` and `/offline`.

**Manual (acceptance):** `next build && next start` → load `/dashboard` (SW
installs) → DevTools **Network: Offline** → navigate visited routes (still
render) → Quick Add a transaction (toast "Saved offline"; appears in Settings →
Sync "Waiting to sync") → toggle back **Online** → outbox flushes, toast "Synced
1 offline change", row appears with no duplicate.

> Note: the SW is disabled in `next dev`; offline behaviour must be tested
> against a production build (`next build && next start`).
