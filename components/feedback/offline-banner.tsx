"use client";

import { WifiOff } from "lucide-react";
import { useOnline } from "@/hooks/use-online";

export function OfflineBanner() {
  const online = useOnline();
  if (online) return null;

  return (
    <div
      role="status"
      className="flex items-center justify-center gap-2 bg-amber-500/10 px-4 py-2 text-xs font-medium text-amber-900 dark:text-amber-200"
    >
      <WifiOff className="h-3.5 w-3.5" aria-hidden />
      You&apos;re offline — showing last synced data.
    </div>
  );
}
