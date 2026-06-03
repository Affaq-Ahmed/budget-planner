import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

// Closing conversion band.
export function FinalCta() {
  return (
    <section className="border-t bg-muted/30">
      <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 md:py-20">
        <div className="overflow-hidden rounded-2xl border bg-gradient-to-br from-primary/10 to-card p-8 text-center sm:p-12">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Take control of your money today
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-muted-foreground">
            Free to start, works offline, and ready in minutes. Your next budget
            is one click away.
          </p>
          <div className="mt-8 flex justify-center">
            <Button asChild size="lg">
              <Link href="/signup">
                Create your free account
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
