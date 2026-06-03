"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "@/hooks/use-toast";
import { flushOutbox } from "@/lib/offline/sync";
import { onOutboxChanged } from "@/lib/offline/outbox";
import { onNetworkChange, isOnline } from "@/lib/offline/network";
import { useOutboxStore } from "@/lib/offline/store";

// Periodic flush cadence while the app is open and online (§10.3).
const FLUSH_INTERVAL_MS = 30_000;

// Owns the outbox flush lifecycle: triggers a drain on mount, on reconnect, on
// focus, and every 30s; keeps the global store in sync; and refreshes the RSC
// tree once queued writes land so they appear in lists/dashboard.
export function OutboxProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const setSyncing = useOutboxStore((s) => s.setSyncing);
  const refresh = useOutboxStore((s) => s.refresh);

  const runFlush = React.useCallback(async () => {
    if (!isOnline()) return;
    setSyncing(true);
    try {
      const result = await flushOutbox();
      await refresh();
      if (result.synced > 0) {
        toast.success(
          result.synced === 1
            ? "Synced 1 offline change"
            : `Synced ${result.synced} offline changes`,
        );
        // Pull fresh server data so the synced rows render.
        router.refresh();
      }
    } finally {
      setSyncing(false);
    }
  }, [router, setSyncing, refresh]);

  React.useEffect(() => {
    void refresh();
    void runFlush();

    // Re-derive counts whenever the outbox is written to (enqueue/flush).
    const offChanged = onOutboxChanged(() => void refresh());

    // Flush the moment we regain connectivity.
    const offNetwork = onNetworkChange((online) => {
      if (online) void runFlush();
    });

    // Flush when the tab regains focus / becomes visible again.
    const onVisible = () => {
      if (document.visibilityState === "visible") void runFlush();
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", runFlush);

    const interval = window.setInterval(
      () => void runFlush(),
      FLUSH_INTERVAL_MS,
    );

    return () => {
      offChanged();
      offNetwork();
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", runFlush);
      window.clearInterval(interval);
    };
  }, [refresh, runFlush]);

  return <>{children}</>;
}
