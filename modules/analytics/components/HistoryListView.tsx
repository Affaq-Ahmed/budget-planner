"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  History as HistoryIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/feedback/empty-state";
import { fromCents } from "@/lib/format";
import { formatMonthLabel } from "@/lib/dates";
import { cn } from "@/lib/utils";
import type { MonthSummaryRangeRow } from "../queries/types";

interface Props {
  year: number;
  availableYears: number[];
  rows: MonthSummaryRangeRow[];
  currency: string;
  locale: string;
}

interface MonthCardData {
  row: MonthSummaryRangeRow;
  totalSavingCents: number;
  status: "on-track" | "over" | "no-plan";
}

function deriveStatus(row: MonthSummaryRangeRow): MonthCardData["status"] {
  if (row.total_budget_cents === 0 && row.expected_income_cents === 0) {
    return "no-plan";
  }
  if (
    row.total_budget_cents > 0 &&
    row.expense_cents > row.total_budget_cents
  ) {
    return "over";
  }
  return "on-track";
}

const STATUS_LABEL = {
  "on-track": "On track",
  over: "Over budget",
  "no-plan": "No plan",
} as const;

const STATUS_VARIANT: Record<
  MonthCardData["status"],
  "income" | "expense" | "outline"
> = {
  "on-track": "income",
  over: "expense",
  "no-plan": "outline",
};

export function HistoryListView({
  year,
  availableYears,
  rows,
  currency,
  locale,
}: Props) {
  const router = useRouter();

  function goTo(nextYear: number) {
    const url = new URL(window.location.href);
    url.searchParams.set("year", String(nextYear));
    router.push(`${url.pathname}${url.search}`);
  }

  const yearIdx = availableYears.indexOf(year);
  const canGoPrev = yearIdx >= 0 && yearIdx < availableYears.length - 1;
  const canGoNext = yearIdx > 0;

  // Most recent first.
  const sorted = [...rows].sort((a, b) => b.month.localeCompare(a.month));
  const cards: MonthCardData[] = sorted.map((row) => ({
    row,
    totalSavingCents: row.explicit_saving_cents + row.underspend_cents,
    status: deriveStatus(row),
  }));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-center gap-3">
        <Button
          variant="outline"
          size="icon"
          aria-label="Previous year"
          disabled={!canGoPrev}
          onClick={() => goTo(availableYears[yearIdx + 1])}
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <div className="min-w-[6rem] text-center text-lg font-semibold tabular-nums">
          {year}
        </div>
        <Button
          variant="outline"
          size="icon"
          aria-label="Next year"
          disabled={!canGoNext}
          onClick={() => goTo(availableYears[yearIdx - 1])}
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>

      {cards.length === 0 ? (
        <EmptyState
          icon={HistoryIcon}
          title={`No activity in ${year}`}
          description="Pick another year, or start logging transactions."
        />
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map(({ row, totalSavingCents, status }) => {
            const explicitShare =
              totalSavingCents > 0
                ? (row.explicit_saving_cents / totalSavingCents) * 100
                : 0;
            const underspendShare =
              totalSavingCents > 0
                ? (row.underspend_cents / totalSavingCents) * 100
                : 0;
            return (
              <li key={row.month}>
                <Link
                  href={`/history/${row.month.slice(0, 7)}`}
                  className="block rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Card className="transition-colors hover:bg-accent/30">
                    <CardContent className="space-y-3 p-4">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-base font-semibold">
                          {formatMonthLabel(row.month)}
                        </p>
                        <Badge variant={STATUS_VARIANT[status]}>
                          {STATUS_LABEL[status]}
                        </Badge>
                      </div>

                      <dl className="grid grid-cols-3 gap-2 text-xs">
                        <Cell
                          label="Income"
                          amount={fromCents(row.income_cents, currency, locale)}
                          tone="income"
                        />
                        <Cell
                          label="Expenses"
                          amount={fromCents(
                            row.expense_cents,
                            currency,
                            locale,
                          )}
                          tone="expense"
                        />
                        <Cell
                          label="Savings"
                          amount={fromCents(totalSavingCents, currency, locale)}
                          tone="saving"
                        />
                      </dl>

                      {totalSavingCents > 0 && (
                        <div
                          aria-label="Savings split"
                          className="flex h-1.5 w-full overflow-hidden rounded-full bg-muted"
                        >
                          <span
                            className="bg-sky-500"
                            style={{ width: `${explicitShare}%` }}
                          />
                          <span
                            className="bg-emerald-500"
                            style={{ width: `${underspendShare}%` }}
                          />
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function Cell({
  label,
  amount,
  tone,
}: {
  label: string;
  amount: string;
  tone: "income" | "expense" | "saving";
}) {
  return (
    <div>
      <dt className="text-[10px] uppercase tracking-wide text-muted-foreground">
        {label}
      </dt>
      <dd
        data-money
        className={cn(
          "mt-0.5 tabular-nums",
          tone === "income" && "text-emerald-600 dark:text-emerald-400",
          tone === "expense" && "text-rose-600 dark:text-rose-400",
          tone === "saving" && "text-sky-600 dark:text-sky-400",
        )}
      >
        {amount}
      </dd>
    </div>
  );
}
