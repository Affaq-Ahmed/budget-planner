// Purely decorative dashboard preview built from divs (no real data, no
// screenshots). Uses the app's money color tokens so the marketing hero looks
// like the product. Hidden from assistive tech.
export function DashboardMockup() {
  return (
    <div
      aria-hidden
      className="pointer-events-none select-none rounded-xl border bg-card p-4 shadow-2xl shadow-primary/10 sm:p-5"
    >
      {/* Top bar */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="h-6 w-6 rounded-md bg-primary" />
          <div className="h-3 w-20 rounded bg-muted" />
        </div>
        <div className="h-6 w-6 rounded-full bg-muted" />
      </div>

      {/* KPI row */}
      <div className="mt-4 grid grid-cols-3 gap-2">
        {[
          { label: "Income", value: "$4,200", tone: "money-income" },
          { label: "Spent", value: "$2,860", tone: "money-expense" },
          { label: "Saved", value: "$980", tone: "money-saving" },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-lg border bg-background p-2.5"
          >
            <div className="text-[10px] uppercase tracking-wide text-muted-foreground">
              {kpi.label}
            </div>
            <div
              className="mt-1 text-sm font-semibold tabular-nums"
              style={{ color: `hsl(var(--${kpi.tone}))` }}
            >
              {kpi.value}
            </div>
          </div>
        ))}
      </div>

      {/* Budget bars */}
      <div className="mt-4 space-y-2.5">
        {[
          { w: "72%", tone: "money-expense" },
          { w: "45%", tone: "money-saving" },
          { w: "88%", tone: "money-debt" },
        ].map((bar, i) => (
          <div key={i} className="space-y-1">
            <div className="flex justify-between">
              <div className="h-2 w-16 rounded bg-muted" />
              <div className="h-2 w-10 rounded bg-muted" />
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full"
                style={{
                  width: bar.w,
                  backgroundColor: `hsl(var(--${bar.tone}))`,
                }}
              />
            </div>
          </div>
        ))}
      </div>

      {/* Recent list */}
      <div className="mt-4 space-y-2 border-t pt-3">
        {[
          { tone: "money-expense", v: "−$24.00" },
          { tone: "money-income", v: "+$4,200" },
          { tone: "money-saving", v: "→$200" },
        ].map((row, i) => (
          <div key={i} className="flex items-center gap-2">
            <div
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: `hsl(var(--${row.tone}))` }}
            />
            <div className="h-2.5 flex-1 rounded bg-muted" />
            <div
              className="text-xs font-semibold tabular-nums"
              style={{ color: `hsl(var(--${row.tone}))` }}
            >
              {row.v}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
