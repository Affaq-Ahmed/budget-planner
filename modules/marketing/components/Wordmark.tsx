import { BarChart3 } from "lucide-react";
import { SITE } from "@/lib/site";
import { cn } from "@/lib/utils";

// Brand wordmark: a small chart glyph (matching the PWA icon motif) + the
// product name. Used in the nav and footer.
export function Wordmark({ className }: { className?: string }) {
  return (
    <span
      className={cn("inline-flex items-center gap-2 font-semibold", className)}
    >
      <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
        <BarChart3 className="h-4 w-4" aria-hidden />
      </span>
      <span className="text-lg tracking-tight">{SITE.name}</span>
    </span>
  );
}
