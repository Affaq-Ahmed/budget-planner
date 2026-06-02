"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Wallet } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { MonthSwitcher } from "@/components/layout/month-switcher";
import { EmptyState } from "@/components/feedback/empty-state";
import { fromCents } from "@/lib/format";
import { shiftMonth, type MonthDateString } from "@/lib/dates";
import { PlanCard } from "./PlanCard";
import { BudgetRow } from "./BudgetRow";
import type {
  BudgetStatusRow,
  MonthlyPlan,
  MonthTotals,
} from "../queries/types";

interface BudgetsViewProps {
  initialMonth: MonthDateString;
  plan: MonthlyPlan | null;
  status: BudgetStatusRow[];
  totals: MonthTotals;
  daysElapsed: number;
  daysInMonth: number;
  currency: string;
  locale: string;
  // Cap forward navigation so users don't land on next-month dashboards.
  maxMonth: MonthDateString;
}

export function BudgetsView({
  initialMonth,
  plan,
  status,
  totals,
  daysElapsed,
  daysInMonth,
  currency,
  locale,
  maxMonth,
}: BudgetsViewProps) {
  const router = useRouter();
  const [month, setMonth] = React.useState<MonthDateString>(initialMonth);

  function handleMonthChange(next: MonthDateString) {
    setMonth(next);
    const url = new URL(window.location.href);
    url.searchParams.set("month", next);
    router.push(`${url.pathname}${url.search}`);
  }

  const allocatedCents = status.reduce((s, r) => s + r.budget_cents, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <MonthSwitcher
          month={month}
          onChange={handleMonthChange}
          maxMonth={shiftMonth(maxMonth, 1)}
        />
      </div>

      <PlanCard
        month={month}
        plan={plan}
        allocatedCents={allocatedCents}
        actualIncomeCents={totals.income_cents}
        actualExpenseCents={totals.expense_cents}
        currency={currency}
        locale={locale}
      />

      {status.length === 0 ? (
        <EmptyState
          icon={Wallet}
          title="No expense categories yet"
          description="Add a few categories first — budgets are set per expense bucket."
          action={
            <Button asChild>
              <Link href="/categories">Add categories</Link>
            </Button>
          }
        />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>By category</CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <ul className="divide-y">
              {status.map((row) => (
                <BudgetRow
                  key={row.category_id}
                  row={row}
                  month={month}
                  currency={currency}
                  locale={locale}
                  daysElapsed={daysElapsed}
                  daysInMonth={daysInMonth}
                />
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Totals this month</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 pt-0 sm:grid-cols-3">
          <TotalCell
            label="Budgeted"
            value={fromCents(allocatedCents, currency, locale)}
          />
          <TotalCell
            label="Actual income"
            value={fromCents(totals.income_cents, currency, locale)}
            tone="income"
          />
          <TotalCell
            label="Actual expense"
            value={fromCents(totals.expense_cents, currency, locale)}
            tone="expense"
          />
        </CardContent>
      </Card>
    </div>
  );
}

function TotalCell({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: "income" | "expense";
}) {
  return (
    <div>
      <p className="text-xs uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <p
        data-money
        className={
          "mt-1 text-xl font-semibold tabular-nums " +
          (tone === "income"
            ? "text-emerald-600 dark:text-emerald-400"
            : tone === "expense"
              ? "text-rose-600 dark:text-rose-400"
              : "")
        }
      >
        {value}
      </p>
    </div>
  );
}
