import { getDB, type OutboxItem, type OutboxOp } from "./db";

export type { OutboxItem, OutboxOp, OutboxStatus } from "./db";

// Pub/sub so the UI (sync badge, Settings panel) can react to outbox writes
// from anywhere without prop-drilling. Browser-only.
const target =
  typeof window !== "undefined" ? new EventTarget() : ({} as EventTarget);
const CHANGED = "outbox:changed";

export function onOutboxChanged(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  target.addEventListener(CHANGED, listener);
  return () => target.removeEventListener(CHANGED, listener);
}

function emitChanged() {
  if (typeof window !== "undefined") target.dispatchEvent(new Event(CHANGED));
}

const MAX_ATTEMPTS = 5;
const BACKOFF_BASE_MS = 2_000;
const BACKOFF_CAP_MS = 5 * 60_000;

export interface EnqueueInput {
  id: string;
  op: OutboxOp;
  table: "transactions";
  payload: Record<string, unknown>;
  label?: string;
}

// Add (or replace) an item. If a pending `create` already exists for this id,
// keep it a `create` so a later edit still upserts a not-yet-synced row
// instead of failing an update against a non-existent server row (§10.3).
export async function enqueue(input: EnqueueInput): Promise<void> {
  const db = await getDB();
  const existing = await db.get("outbox", input.id);
  const op = existing?.op === "create" ? "create" : input.op;
  const item: OutboxItem = {
    id: input.id,
    op,
    table: input.table,
    payload: input.payload,
    label: input.label ?? existing?.label,
    attempts: 0,
    createdAt: existing?.createdAt ?? Date.now(),
    nextAttemptAt: 0,
    status: "pending",
  };
  await db.put("outbox", item);
  emitChanged();
}

export async function listOutbox(): Promise<OutboxItem[]> {
  const db = await getDB();
  return db.getAllFromIndex("outbox", "by-createdAt");
}

export async function remove(id: string): Promise<void> {
  const db = await getDB();
  await db.delete("outbox", id);
  emitChanged();
}

export async function countOutbox(): Promise<{
  pending: number;
  failed: number;
}> {
  const items = await listOutbox();
  return {
    pending: items.filter((i) => i.status === "pending").length,
    failed: items.filter((i) => i.status === "failed").length,
  };
}

// Record a failed attempt: back off exponentially, or mark `failed` once we've
// exhausted the retry budget so it surfaces in the Sync-issues panel.
export async function recordFailure(id: string, error: string): Promise<void> {
  const db = await getDB();
  const item = await db.get("outbox", id);
  if (!item) return;
  const attempts = item.attempts + 1;
  const exhausted = attempts >= MAX_ATTEMPTS;
  const delay = Math.min(BACKOFF_BASE_MS * 2 ** (attempts - 1), BACKOFF_CAP_MS);
  await db.put("outbox", {
    ...item,
    attempts,
    lastError: error,
    nextAttemptAt: Date.now() + delay,
    status: exhausted ? "failed" : "pending",
  });
  emitChanged();
}

// Mark an item failed immediately (non-retryable). Used when the server
// returns a structured error — the request reached the server, so retrying the
// identical payload won't help; let the user fix or discard it in Settings.
export async function failItem(id: string, error: string): Promise<void> {
  const db = await getDB();
  const item = await db.get("outbox", id);
  if (!item) return;
  await db.put("outbox", {
    ...item,
    attempts: MAX_ATTEMPTS,
    lastError: error,
    nextAttemptAt: Date.now(),
    status: "failed",
  });
  emitChanged();
}

// Manual retry from the Sync-issues panel: clear the failed state so the next
// flush picks it up immediately.
export async function retryItem(id: string): Promise<void> {
  const db = await getDB();
  const item = await db.get("outbox", id);
  if (!item) return;
  await db.put("outbox", {
    ...item,
    attempts: 0,
    nextAttemptAt: 0,
    status: "pending",
  });
  emitChanged();
}

export { MAX_ATTEMPTS };
