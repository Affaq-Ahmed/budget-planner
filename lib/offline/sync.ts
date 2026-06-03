import {
  listOutbox,
  countOutbox,
  remove,
  recordFailure,
  failItem,
  type OutboxItem,
} from "./outbox";
import { isOnline } from "./network";
import {
  createTransaction,
  updateTransaction,
  deleteTransaction,
} from "@/modules/transactions";

type ActionResult = { ok: true; id?: string } | { error: string };

// Idempotency lives in the server actions: create upserts on
// (user_id, client_id), so replaying the same outbox item is safe (§10.3).
function runItem(item: OutboxItem): Promise<ActionResult> {
  switch (item.op) {
    case "create":
      return createTransaction(item.payload);
    case "update":
      return updateTransaction(item.payload);
    case "delete":
      return deleteTransaction(item.payload);
  }
}

export interface FlushResult {
  synced: number;
  pending: number;
  failed: number;
}

// Guard against overlapping drains (focus + online + interval can all fire at
// once). A simple module-level flag is enough since this is single-threaded.
let flushing = false;

// Drain the outbox FIFO. Network failures back off and stay queued; structured
// server errors are marked failed for manual resolution in Settings.
export async function flushOutbox(): Promise<FlushResult> {
  if (flushing || !isOnline()) {
    const c = await countOutbox();
    return { synced: 0, pending: c.pending, failed: c.failed };
  }
  flushing = true;
  let synced = 0;
  try {
    const items = await listOutbox();
    const now = Date.now();
    for (const item of items) {
      if (item.status === "failed") continue; // awaits manual retry
      if (item.nextAttemptAt > now) continue; // backing off
      if (!isOnline()) break; // lost connection mid-drain
      try {
        const result = await runItem(item);
        if ("error" in result) {
          await failItem(item.id, result.error);
        } else {
          await remove(item.id);
          synced++;
        }
      } catch (err) {
        await recordFailure(
          item.id,
          err instanceof Error ? err.message : "Network error",
        );
      }
    }
  } finally {
    flushing = false;
  }
  const c = await countOutbox();
  return { synced, pending: c.pending, failed: c.failed };
}
