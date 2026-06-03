import { enqueue, type OutboxOp } from "./outbox";
import { isOnline } from "./network";

export type SubmitResult =
  | { status: "synced"; id?: string }
  | { status: "queued" }
  | { error: string };

interface SubmitParams {
  op: OutboxOp;
  /** client_id (create/update) or row id (delete). */
  key: string;
  payload: Record<string, unknown>;
  label?: string;
  /** The server action to attempt while online. */
  action: () => Promise<{ ok: true; id?: string } | { error: string }>;
}

// The offline-aware write path (§10.3):
//   - offline up front        → queue directly, skip the server round-trip
//   - online but transport dies → queue so it retries on reconnect
//   - online + structured error → surface it (don't queue a bad payload)
//   - online + success          → done
export async function submitWrite(params: SubmitParams): Promise<SubmitResult> {
  const { op, key, payload, label, action } = params;

  if (!isOnline()) {
    await enqueue({ id: key, op, table: "transactions", payload, label });
    return { status: "queued" };
  }

  try {
    const result = await action();
    if ("error" in result) return { error: result.error };
    return { status: "synced", id: result.id };
  } catch {
    // Network/transport failure mid-request — fall back to the outbox.
    await enqueue({ id: key, op, table: "transactions", payload, label });
    return { status: "queued" };
  }
}
