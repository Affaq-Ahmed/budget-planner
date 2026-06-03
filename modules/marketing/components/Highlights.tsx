import { Check } from "lucide-react";
import { HIGHLIGHTS } from "../data";

// Compact reassurance strip (offline, privacy, theming, mobile).
export function Highlights() {
  return (
    <section className="border-t bg-muted/30">
      <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {HIGHLIGHTS.map((h) => (
            <div key={h.title} className="flex gap-3">
              <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[hsl(var(--money-income)/0.15)]">
                <Check
                  className="h-3.5 w-3.5 text-[hsl(var(--money-income))]"
                  aria-hidden
                />
              </div>
              <div>
                <h3 className="text-sm font-semibold">{h.title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  {h.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
