"use client";

import * as React from "react";
import { ErrorState } from "@/components/feedback/error-state";

interface RouteErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
  title?: string;
  description?: string;
}

// Shared body for Next.js `error.tsx` segment boundaries. Each route's
// error.tsx re-exports this so every segment gets a consistent recover-able
// error state (§Phase 10: error boundaries everywhere).
export function RouteError({
  error,
  reset,
  title,
  description,
}: RouteErrorProps) {
  React.useEffect(() => {
    // Surface for logging/observability; replace with a real sink later.
    console.error(error);
  }, [error]);

  return (
    <div className="py-10">
      <ErrorState
        title={title}
        description={
          description ??
          (error.digest
            ? `We couldn't load this. Try again — reference ${error.digest}.`
            : undefined)
        }
        onRetry={reset}
      />
    </div>
  );
}
