# 0001 — Offline writes via an IndexedDB outbox with client_id idempotency

Date: 2026-06-03 · Status: Accepted · Phase: 9 (Offline / PWA)

## Context

The app is a PWA that must "work offline — sync on reconnect" (§1). Reads are
covered by the service worker cache, but **writes** need an explicit answer to
the open question from §0 (#13): _what happens to pending writes when the user
is offline or the request fails mid-flight?_ Constraints:

- Writes are **Server Actions** (`POST`), which Workbox does not cache — so the
  SW cannot transparently replay them.
- Replays must not create duplicate rows (a flush can fire from several triggers
  and a request may have actually succeeded before the network dropped).
- Money correctness is paramount; a silently dropped or doubled transaction is
  unacceptable.

## Decision

Queue offline/failed writes in an **IndexedDB outbox** and flush them through the
existing server actions when connectivity returns, made safe by
**client-generated `client_id` idempotency**.

- **Store**: one `outbox` object store (`idb`), keyed by `id` = the write's
  `client_id` (create/update) or row id (delete). Same logical write → same key
  → replace, not duplicate.
- **Idempotency**: `createTransaction` upserts on `(user_id, client_id)` backed
  by the partial unique index `transactions_user_client_id_uidx`. Replaying an
  outbox item is therefore a no-op-or-update, never a duplicate. The form
  generates the `client_id` once per mount.
- **Write path** (`submitWrite`): offline → enqueue directly; online → call the
  action, falling back to the outbox only on a thrown transport error.
  Structured `{ error }` responses (validation/permission) are **not** queued.
- **Flush** (`flushOutbox`): FIFO drain triggered on mount / `online` / focus /
  every 30s. Transport failures back off exponentially (2s→cap 5m, max 5
  attempts) then mark the item `failed`; structured errors mark `failed`
  immediately. Failed items wait for manual Retry/Discard in Settings.
- **Scope**: only transaction create/update flow offline (§10.4). Auth,
  analytics, and category/account creation stay online-only to keep the offline
  write surface narrow and safe.

## Alternatives considered

1. **Background Sync API (Workbox `BackgroundSyncPlugin`).** Rejected: weak
   Safari/iOS support, and it replays raw `POST`s — it can't express our
   `client_id` upsert idempotency or surface per-item failures in the UI. An
   app-owned outbox gives full control over retries, dedup, and the Sync panel.
2. **Last-write-wins with no idempotency key.** Rejected: duplicates whenever a
   request succeeds server-side but the response is lost — exactly the failure
   mode offline introduces.
3. **Optimistic insert into the TanStack infinite-query cache while offline.**
   Deferred: meaningful extra complexity (page/cursor reconciliation on flush)
   for marginal benefit. We instead `router.refresh()` after a successful flush
   so synced rows appear. Revisit in Phase 10 polish if desired.

## Consequences

- Offline create/update is durable and duplicate-free; the user gets immediate
  "Saved offline" feedback and automatic sync.
- A small client-side state surface (`lib/offline/*`, a zustand store, the
  `OutboxProvider`) must be maintained and is browser-only (guards for
  SSR/no-IndexedDB).
- Delete is modelled in the `op` union but not yet wired offline (online-only),
  because it carries an undo flow that needs separate reconciliation.
- Offline behaviour only exists in production builds — the SW is disabled in
  `next dev` — so it must be tested with `next build && next start`.
