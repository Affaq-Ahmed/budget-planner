"use client";

import Link from "next/link";
import { Wand2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { fromCents } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { MonthlyPlan } from "../queries/types";

interface PlanCardProps {
  month: string;
  plan: MonthlyPlan | null;
  allocatedCents: number;
  actualIncomeCents: number;
  actualExpenseCents: number;
  currency: string;
  locale: string;
  // History snapshots hide the Edit and "Plan this month" affordances.
  readOnly?: boolean;
}

export function PlanCard({
  month,
  plan,
  allocatedCents,
  actualIncomeCents,
  actualExpenseCents,
  currency,
  locale,
  readOnly = false,
}: PlanCardProps) {
  if (!plan) {
    if (readOnly) {
      return (
        <Card>
          <CardContent className="p-6">
            <h2 className="text-lg font-semibold">No plan was set</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              This month wasn&apos;t planned ahead of time.
            </p>
          </CardContent>
        </Card>
      );
    }
    return (
      <Card className="border-primary/30 bg-primary/5">
        <CardContent className="flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold">No plan for this month</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Set expected income and allocate it across your expense
              categories. Takes a minute.
            </p>
          </div>
          <Button asChild className="gap-2">
            <Link href={`/budgets/setup?month=${month}`}>
              <Wand2 className="h-4 w-4" />
              Plan this month
            </Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  const unallocated = plan.expected_income_cents - allocatedCents;
  const overAllocated = unallocated < 0;

  const incomeProgress = plan.expected_income_cents
    ? (actualIncomeCents / plan.expected_income_cents) * 100
    : 0;
  const allocatedProgress = allocatedCents
    ? (actualExpenseCents / allocatedCents) * 100
    : 0;

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
        <CardTitle>Plan</CardTitle>
        {!readOnly && (
          <Button asChild variant="outline" size="sm">
            <Link href={`/budgets/setup?month=${month}`}>Edit plan</Link>
          </Button>
        )}
      </CardHeader>
      <CardContent className="grid gap-6 pt-0 sm:grid-cols-3">
        <Stat
          label="Expected income"
          amount={fromCents(plan.expected_income_cents, currency, locale)}
        />
        <Stat
          label="Allocated"
          amount={fromCents(allocatedCents, currency, locale)}
        />
        <Stat
          label={overAllocated ? "Over-allocated" : "Unallocated"}
          amount={fromCents(Math.abs(unallocated), currency, locale)}
          tone={overAllocated ? "expense" : "income"}
        />

        <div className="sm:col-span-3">
          <div className="mb-1 flex items-center justify-between text-xs text-muted-foreground">
            <span>Income progress</span>
            <span className="tabular-nums">
              {fromCents(actualIncomeCents, currency, locale)} /{" "}
              {fromCents(plan.expected_income_cents, currency, locale)}
            </span>
          </div>
          <Progress value={incomeProgress} barClassName="bg-emerald-500" />
          <div className="mb-1 mt-3 flex items-center justify-between text-xs text-muted-foreground">
            <span>Spend against allocations</span>
            <span className="tabular-nums">
              {fromCents(actualExpenseCents, currency, locale)} /{" "}
              {fromCents(allocatedCents, currency, locale)}
            </span>
          </div>
          <Progress
            value={allocatedProgress}
            barClassName={cn(
              allocatedProgress > 100
                ? "bg-rose-500"
                : allocatedProgress >= 75
                  ? "bg-amber-500"
                  : "bg-primary",
            )}
          />
        </div>
      </CardContent>
    </Card>
  );
}

function Stat({
  label,
  amount,
  tone,
}: {
  label: string;
  amount: string;
  tone?: "income" | "expense";
}) {
  return (
    <div>
      <p className="text-xs uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <p
        data-money
        className={cn(
          "mt-1 text-2xl font-semibold tabular-nums",
          tone === "income" && "text-emerald-600 dark:text-emerald-400",
          tone === "expense" && "text-rose-600 dark:text-rose-400",
        )}
      >
        {amount}
      </p>
    </div>
  );
}
