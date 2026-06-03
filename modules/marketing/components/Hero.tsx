import Link from "next/link";
import { ArrowRight, Sparkles, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SITE, AUTHOR } from "@/lib/site";
import { DashboardMockup } from "./DashboardMockup";

// Above-the-fold hero. The H1 carries the primary keyword ("budget planner")
// for SEO; the visible author credit links out for the personal-brand imprint.
export function Hero() {
  return (
    <section className="relative overflow-hidden">
      {/* Soft brand glow */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 -top-32 h-72 bg-[radial-gradient(60%_60%_at_50%_0%,hsl(var(--primary)/0.18),transparent)]"
      />
      <div className="mx-auto grid w-full max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 md:grid-cols-2 md:py-24">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
            <WifiOff
              className="h-3.5 w-3.5 text-[hsl(var(--money-debt))]"
              aria-hidden
            />
            Offline-first · installable
          </span>

          <h1 className="mt-5 text-4xl font-bold tracking-tight sm:text-5xl">
            The budget planner that{" "}
            <span className="text-primary">works offline</span>.
          </h1>

          <p className="mt-5 max-w-xl text-lg text-muted-foreground">
            {SITE.name} is a free, income-first {SITE.tagline.toLowerCase()}.
            Plan monthly budgets, track expenses, savings, and debts, and see
            live insights — anywhere, even with no signal.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Button asChild size="lg">
              <Link href="/signup">
                Get started free
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="/login">Log in</Link>
            </Button>
          </div>

          <p className="mt-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground">
            <Sparkles className="h-4 w-4 text-primary" aria-hidden />
            Crafted by{" "}
            <a
              href={AUTHOR.url}
              target="_blank"
              rel="noopener noreferrer author"
              className="font-medium text-foreground underline-offset-4 hover:underline"
            >
              {AUTHOR.name}
            </a>
          </p>
        </div>

        <div className="md:pl-6">
          <DashboardMockup />
        </div>
      </div>
    </section>
  );
}
