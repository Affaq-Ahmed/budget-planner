import { openDB, type DBSchema, type IDBPDatabase } from "idb";

// IndexedDB schema for offline support (§10.3). One object store today — the
// write outbox — keyed by a stable string id (the transaction's client_id for
// create/update, or the row id for delete) so re-enqueuing the same logical
// write replaces rather than duplicates it.

export type OutboxOp = "create" | "update" | "delete";

export type OutboxStatus = "pending" | "failed";

export interface OutboxItem {
  /** client_id (create/update) or target row id (delete). */
  id: string;
  op: OutboxOp;
  table: "transactions";
  /** The exact input object passed to the matching server action. */
  payload: Record<string, unknown>;
  attempts: number;
  createdAt: number;
  /** Epoch ms before which we won't retry (exponential backoff). */
  nextAttemptAt: number;
  /** `failed` = retries exhausted; needs a manual retry from Settings. */
  status: OutboxStatus;
  lastError?: string;
  /** Human label for the Sync-issues panel (e.g. "Coffee — $4.50"). */
  label?: string;
}

interface BudgetDB extends DBSchema {
  outbox: {
    key: string;
    value: OutboxItem;
    indexes: { "by-createdAt": number };
  };
}

const DB_NAME = "budget-offline";
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<BudgetDB>> | null = null;

export function getDB(): Promise<IDBPDatabase<BudgetDB>> {
  if (typeof indexedDB === "undefined") {
    return Promise.reject(new Error("IndexedDB unavailable"));
  }
  dbPromise ??= openDB<BudgetDB>(DB_NAME, DB_VERSION, {
    upgrade(db) {
      const store = db.createObjectStore("outbox", { keyPath: "id" });
      store.createIndex("by-createdAt", "createdAt");
    },
  });
  return dbPromise;
}
