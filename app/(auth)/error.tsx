"use client";

import { RouteError } from "@/components/feedback/route-error";

export default function AuthError(props: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <RouteError
      {...props}
      title="Authentication error"
      description="Something went wrong while signing you in. Try again."
    />
  );
}
