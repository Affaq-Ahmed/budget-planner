import { create } from "zustand";
import { countOutbox } from "./outbox";

// Lightweight global view of outbox state for the UI (sync badge in the
// topbar, Sync-issues panel in Settings). Components subscribe with selectors;
// the OutboxProvider keeps it in sync with IndexedDB.
interface OutboxStore {
  pending: number;
  failed: number;
  syncing: boolean;
  setSyncing: (syncing: boolean) => void;
  /** Reload counts from IndexedDB. */
  refresh: () => Promise<void>;
}

export const useOutboxStore = create<OutboxStore>((set) => ({
  pending: 0,
  failed: 0,
  syncing: false,
  setSyncing: (syncing) => set({ syncing }),
  refresh: async () => {
    try {
      const { pending, failed } = await countOutbox();
      set({ pending, failed });
    } catch {
      // IndexedDB unavailable (SSR / private mode) — leave counts at zero.
    }
  },
}));
