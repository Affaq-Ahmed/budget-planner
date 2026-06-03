import { FEATURES } from "../data";

// "Everything you need" grid — one card per product capability so the page
// depicts the whole app. Section id anchors the nav link.
export function FeatureGrid() {
  return (
    <section id="features" className="border-t bg-muted/30">
      <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 md:py-24">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Everything you need to run your money
          </h2>
          <p className="mt-4 text-muted-foreground">
            One focused app for budgets, transactions, savings, debts, and the
            insights that tie them together.
          </p>
        </div>

        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <div
              key={f.title}
              className="rounded-xl border bg-card p-6 transition-shadow hover:shadow-md"
            >
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-lg border bg-background">
                <f.icon className={`h-5 w-5 ${f.tone}`} aria-hidden />
              </div>
              <h3 className="mt-4 text-base font-semibold">{f.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">
                {f.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
