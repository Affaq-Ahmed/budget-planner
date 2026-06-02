"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { fromCents } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { BudgetStatusRow } from "@/modules/budgets";

interface Props {
  explicitSavingCents: number;
  status: BudgetStatusRow[];
  currency: string;
  locale: string;
}

// Per §4.6: the two savings figures coexist and must be labelled
// distinctly so the user knows which behaviour produced which.
export function TwoSavingsCard({
  explicitSavingCents,
  status,
  currency,
  locale,
}: Props) {
  const underspendCents = status.reduce(
    (sum, row) => sum + Math.max(row.budget_cents - row.spent_cents, 0),
    0,
  );
  const total = explicitSavingCents + underspendCents;

  const explicitShare = total > 0 ? (explicitSavingCents / total) * 100 : 0;
  const underspendShare = total > 0 ? (underspendCents / total) * 100 : 0;

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle>Savings this month</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 pt-0">
        <div>
          <p className="text-xs uppercase tracking-wide text-muted-foreground">
            Total saved
          </p>
          <p
            data-money
            className="mt-1 text-3xl font-semibold tabular-nums text-sky-600 dark:text-sky-400"
          >
            {fromCents(total, currency, locale)}
          </p>
        </div>

        {total > 0 ? (
          <div
            aria-label="Savings composition"
            className="flex h-2.5 w-full overflow-hidden rounded-full bg-muted"
          >
            <span
              className="bg-sky-500"
              style={{ width: `${explicitShare}%` }}
              title={`Explicit: ${fromCents(
                explicitSavingCents,
                currency,
                locale,
              )}`}
            />
            <span
              className="bg-emerald-500"
              style={{ width: `${underspendShare}%` }}
              title={`Underspend: ${fromCents(
                underspendCents,
                currency,
                locale,
              )}`}
            />
          </div>
        ) : null}

        <dl className="grid gap-3 sm:grid-cols-2">
          <SavingsStat
            dot="bg-sky-500"
            label="Explicit savings"
            sub="From transactions you tagged as Saving"
            amount={fromCents(explicitSavingCents, currency, locale)}
          />
          <SavingsStat
            dot="bg-emerald-500"
            label="Underspend savings"
            sub="Money budgeted but not spent"
            amount={fromCents(underspendCents, currency, locale)}
          />
        </dl>
      </CardContent>
    </Card>
  );
}

function SavingsStat({
  dot,
  label,
  sub,
  amount,
}: {
  dot: string;
  label: string;
  sub: string;
  amount: string;
}) {
  return (
    <div className="flex items-start gap-3 rounded-lg border bg-card p-3">
      <span className={cn("mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full", dot)} />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium">{label}</p>
        <p className="text-xs text-muted-foreground">{sub}</p>
        <p data-money className="mt-1 text-lg font-semibold tabular-nums">
          {amount}
        </p>
      </div>
    </div>
  );
}
