"use client";

// Segment error boundary for every protected route. Because Next.js error
// boundaries cascade, this catches errors thrown by any (app)/* page that
// doesn't define its own error.tsx — the sidebar/topbar stay mounted.
import { RouteError } from "@/components/feedback/route-error";

export default function AppError(props: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return <RouteError {...props} />;
}
