"use client";

import * as React from "react";
import { PiggyBank, Plus } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/feedback/empty-state";
import { fromCents } from "@/lib/format";
import { GoalCard } from "./GoalCard";
import { GoalFormDialog } from "./GoalFormDialog";
import type {
  SavingsGoalWithProgress,
  SavingsSummary,
  SavingCategoryOption,
} from "../queries/types";

interface Props {
  goals: SavingsGoalWithProgress[];
  summary: SavingsSummary;
  categories: readonly SavingCategoryOption[];
  currency: string;
  locale: string;
}

export function SavingsView({
  goals,
  summary,
  categories,
  currency,
  locale,
}: Props) {
  const [newOpen, setNewOpen] = React.useState(false);

  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="grid gap-6 p-6 sm:grid-cols-2">
          <Stat
            label="Saved this month"
            amount={fromCents(summary.thisMonthCents, currency, locale)}
          />
          <Stat
            label="Saved all-time"
            amount={fromCents(summary.allTimeCents, currency, locale)}
          />
        </CardContent>
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Goals</h2>
        <Button onClick={() => setNewOpen(true)} className="gap-2">
          <Plus className="h-4 w-4" />
          New goal
        </Button>
      </div>

      {goals.length === 0 ? (
        <EmptyState
          icon={PiggyBank}
          title="No goals yet"
          description="Create one to track progress against a target amount."
          action={
            <Button onClick={() => setNewOpen(true)} className="gap-2">
              <Plus className="h-4 w-4" />
              New goal
            </Button>
          }
        />
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {goals.map((g) => (
            <li key={g.id}>
              <GoalCard
                goal={g}
                currency={currency}
                locale={locale}
                categories={categories}
              />
            </li>
          ))}
        </ul>
      )}

      <GoalFormDialog
        open={newOpen}
        onOpenChange={setNewOpen}
        currency={currency}
        categories={categories}
      />
    </div>
  );
}

function Stat({ label, amount }: { label: string; amount: string }) {
  return (
    <div>
      <p className="text-xs uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <p
        data-money
        className="mt-1 text-2xl font-semibold tabular-nums text-sky-600 dark:text-sky-400"
      >
        {amount}
      </p>
    </div>
  );
}
