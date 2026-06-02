import * as React from "react";
import { cn } from "@/lib/utils";

interface ProgressProps extends React.HTMLAttributes<HTMLDivElement> {
  value: number; // 0–100
  // Optional ghost overlay (e.g. projected) painted under the main bar.
  overlayValue?: number;
  barClassName?: string;
  overlayClassName?: string;
}

export function Progress({
  value,
  overlayValue,
  className,
  barClassName,
  overlayClassName,
  ...props
}: ProgressProps) {
  const clamped = Math.min(100, Math.max(0, value));
  const overlay =
    overlayValue !== undefined
      ? Math.min(100, Math.max(0, overlayValue))
      : null;

  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(clamped)}
      className={cn(
        "relative h-2 w-full overflow-hidden rounded-full bg-muted",
        className,
      )}
      {...props}
    >
      {overlay !== null && (
        <div
          className={cn(
            "absolute inset-y-0 left-0 bg-primary/30 transition-all",
            overlayClassName,
          )}
          style={{ width: `${overlay}%` }}
        />
      )}
      <div
        className={cn(
          "relative h-full bg-primary transition-all",
          barClassName,
        )}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}
