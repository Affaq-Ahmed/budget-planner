"use client";

import { RefreshCw, WifiOff } from "lucide-react";
import { useOnline } from "@/hooks/use-online";
import { useOutboxStore } from "@/lib/offline/store";

export function OfflineBanner() {
  const online = useOnline();
  const pending = useOutboxStore((s) => s.pending);
  const syncing = useOutboxStore((s) => s.syncing);

  if (!online) {
    return (
      <div
        role="status"
        className="flex items-center justify-center gap-2 bg-amber-500/10 px-4 py-2 text-xs font-medium text-amber-900 dark:text-amber-200"
      >
        <WifiOff className="h-3.5 w-3.5" aria-hidden />
        You&apos;re offline — showing last synced data.
        {pending > 0 && (
          <span>
            {" "}
            {pending} change{pending === 1 ? "" : "s"} will sync on reconnect.
          </span>
        )}
      </div>
    );
  }

  // Online with work still draining — brief reassurance that nothing is lost.
  if (syncing && pending > 0) {
    return (
      <div
        role="status"
        className="flex items-center justify-center gap-2 bg-sky-500/10 px-4 py-2 text-xs font-medium text-sky-900 dark:text-sky-200"
      >
        <RefreshCw className="h-3.5 w-3.5 animate-spin" aria-hidden />
        Syncing {pending} change{pending === 1 ? "" : "s"}…
      </div>
    );
  }

  return null;
}
