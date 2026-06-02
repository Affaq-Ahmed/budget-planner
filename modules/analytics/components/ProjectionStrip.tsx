"use client";

import { CalendarClock, PiggyBank, TrendingUp } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { fromCents } from "@/lib/format";
import { projectMonth } from "@/lib/analytics/projections";
import type { BudgetStatusRow } from "@/modules/budgets";

interface Props {
  status: BudgetStatusRow[];
  explicitSavingCents: number;
  totalExpenseCents: number;
  daysElapsed: number;
  daysInMonth: number;
  currency: string;
  locale: string;
}

export function ProjectionStrip({
  status,
  explicitSavingCents,
  totalExpenseCents,
  daysElapsed,
  daysInMonth,
  currency,
  locale,
}: Props) {
  // Linear projection of *total* expense — spec uses the simple formula
  // (spent * daysInMonth / daysElapsed) regardless of category.
  const projectedTotalExpense =
    daysElapsed > 0
      ? (BigInt(totalExpenseCents) * BigInt(daysInMonth)) / BigInt(daysElapsed)
      : 0n;

  // Projected underspend = Σ projection per expense category.
  let projectedUnderspendCents = 0n;
  for (const row of status) {
    const p = projectMonth({
      spentCents: BigInt(row.spent_cents),
      budgetCents: BigInt(row.budget_cents),
      daysElapsed,
      daysInMonth,
    });
    projectedUnderspendCents += p.projectedUnderspendCents;
  }
  const projectedTotalSavings =
    BigInt(explicitSavingCents) + projectedUnderspendCents;

  const daysRemaining = Math.max(daysInMonth - daysElapsed, 0);

  return (
    <Card>
      <CardContent className="grid gap-4 p-4 sm:grid-cols-3">
        <Stat
          icon={<TrendingUp className="h-4 w-4" />}
          label="Projected month-end spend"
          value={fromCents(projectedTotalExpense, currency, locale)}
        />
        <Stat
          icon={<PiggyBank className="h-4 w-4" />}
          label="Projected total savings"
          value={fromCents(projectedTotalSavings, currency, locale)}
        />
        <Stat
          icon={<CalendarClock className="h-4 w-4" />}
          label="Days remaining"
          value={`${daysRemaining}`}
        />
      </CardContent>
    </Card>
  );
}

function Stat({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-muted text-muted-foreground">
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-xs uppercase tracking-wide text-muted-foreground">
          {label}
        </p>
        <p
          data-money
          className="mt-0.5 truncate text-base font-semibold tabular-nums"
        >
          {value}
        </p>
      </div>
    </div>
  );
}
