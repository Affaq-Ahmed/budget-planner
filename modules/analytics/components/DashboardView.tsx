"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MonthSwitcher } from "@/components/layout/month-switcher";
import { shiftMonth, type MonthDateString } from "@/lib/dates";
import { PlanCard } from "@/modules/budgets";
import { MonthlySummaryCards } from "./MonthlySummaryCards";
import { TwoSavingsCard } from "./TwoSavingsCard";
import { ProjectionStrip } from "./ProjectionStrip";
import { BudgetRail } from "./BudgetRail";
import { RecentTransactions } from "./RecentTransactions";
import type { DashboardData } from "../queries/types";

interface DashboardViewProps {
  data: DashboardData;
  greeting: string;
  currency: string;
  locale: string;
  maxMonth: MonthDateString;
  readOnly?: boolean;
}

export function DashboardView({
  data,
  greeting,
  currency,
  locale,
  maxMonth,
  readOnly = false,
}: DashboardViewProps) {
  const router = useRouter();
  const [month, setMonth] = React.useState<MonthDateString>(
    data.month as MonthDateString,
  );

  function handleMonthChange(next: MonthDateString) {
    setMonth(next);
    const url = new URL(window.location.href);
    url.searchParams.set("month", next);
    router.push(`${url.pathname}${url.search}`);
  }

  const allocatedCents = data.status.reduce((s, r) => s + r.budget_cents, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{greeting}</h1>
          {readOnly && (
            <p className="mt-1 text-xs uppercase tracking-wide text-muted-foreground">
              Read-only snapshot
            </p>
          )}
        </div>
        {!readOnly && (
          <MonthSwitcher
            month={month}
            onChange={handleMonthChange}
            maxMonth={shiftMonth(maxMonth, 1)}
          />
        )}
      </div>

      <PlanCard
        month={data.month}
        plan={data.plan}
        allocatedCents={allocatedCents}
        actualIncomeCents={data.summary.income_cents}
        actualExpenseCents={data.summary.expense_cents}
        currency={currency}
        locale={locale}
        readOnly={readOnly}
      />

      <MonthlySummaryCards
        summary={data.summary}
        currency={currency}
        locale={locale}
      />

      <TwoSavingsCard
        explicitSavingCents={data.summary.saving_cents}
        status={data.status}
        currency={currency}
        locale={locale}
      />

      {!readOnly && (
        <ProjectionStrip
          status={data.status}
          explicitSavingCents={data.summary.saving_cents}
          totalExpenseCents={data.summary.expense_cents}
          daysElapsed={data.daysElapsed}
          daysInMonth={data.daysInMonth}
          currency={currency}
          locale={locale}
        />
      )}

      <BudgetRail
        status={data.status}
        daysElapsed={data.daysElapsed}
        daysInMonth={data.daysInMonth}
        currency={currency}
        locale={locale}
        readOnly={readOnly}
      />

      <RecentTransactions
        rows={data.recent}
        currency={currency}
        locale={locale}
        month={data.month}
        variant={readOnly ? "snapshot" : "live"}
      />

      {readOnly && (
        <div className="flex flex-wrap gap-3">
          <Button asChild variant="outline" className="gap-2">
            <Link href={`/transactions?month=${data.month}`}>
              View transactions for this month
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
          <Button asChild variant="outline" className="gap-2">
            <Link href={`/budgets?month=${data.month}`}>
              View budgets for this month
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
      )}
    </div>
  );
}
