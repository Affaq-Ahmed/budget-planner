"use client";

import { Button } from "@/components/ui/button";

// Tiny client island so the static offline fallback can offer a retry button.
export function OfflineRetry() {
  return (
    <Button
      variant="outline"
      className="mt-6"
      onClick={() => window.location.reload()}
    >
      Try again
    </Button>
  );
}
