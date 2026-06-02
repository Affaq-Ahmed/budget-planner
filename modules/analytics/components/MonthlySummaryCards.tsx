"use client";

import { ArrowDown, ArrowUp, Wallet } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { fromCents } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { MonthSummary } from "../queries/types";

interface Props {
  summary: MonthSummary;
  currency: string;
  locale: string;
}

export function MonthlySummaryCards({ summary, currency, locale }: Props) {
  const net = summary.income_cents - summary.expense_cents;
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      <KpiCard
        label="Income"
        amount={fromCents(summary.income_cents, currency, locale)}
        Icon={ArrowUp}
        tone="income"
      />
      <KpiCard
        label="Expenses"
        amount={fromCents(summary.expense_cents, currency, locale)}
        Icon={ArrowDown}
        tone="expense"
      />
      <KpiCard
        label="Net"
        amount={fromCents(net, currency, locale)}
        Icon={Wallet}
        tone={net >= 0 ? "income" : "expense"}
      />
    </div>
  );
}

function KpiCard({
  label,
  amount,
  Icon,
  tone,
}: {
  label: string;
  amount: string;
  Icon: React.ComponentType<{ className?: string }>;
  tone: "income" | "expense";
}) {
  return (
    <Card>
      <CardContent className="flex items-center justify-between p-4">
        <div>
          <p className="text-xs uppercase tracking-wide text-muted-foreground">
            {label}
          </p>
          <p
            data-money
            className={cn(
              "mt-1 text-2xl font-semibold tabular-nums",
              tone === "income"
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-rose-600 dark:text-rose-400",
            )}
          >
            {amount}
          </p>
        </div>
        <div
          className={cn(
            "flex h-10 w-10 items-center justify-center rounded-full",
            tone === "income"
              ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
              : "bg-rose-500/10 text-rose-600 dark:text-rose-400",
          )}
        >
          <Icon className="h-5 w-5" />
        </div>
      </CardContent>
    </Card>
  );
}
