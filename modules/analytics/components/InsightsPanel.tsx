"use client";

import { format, parseISO } from "date-fns";
import { Sparkles } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { fromCents, formatPercent } from "@/lib/format";
import type { InsightSet } from "../queries/types";

interface Props {
  insights: InsightSet;
  currency: string;
  locale: string;
}

export function InsightsPanel({ insights, currency, locale }: Props) {
  const items: { label: string; body: React.ReactNode }[] = [];

  if (insights.topCategory) {
    items.push({
      label: "Top spending category",
      body: (
        <>
          {insights.topCategory.name}{" "}
          <span className="text-muted-foreground">
            ({formatPercent(insights.topCategory.share, locale)}) —{" "}
            <span className="tabular-nums">
              {fromCents(insights.topCategory.amountCents, currency, locale)}
            </span>
          </span>
        </>
      ),
    });
  }

  if (insights.largestExpense) {
    items.push({
      label: "Largest single expense",
      body: (
        <>
          <span className="tabular-nums">
            {fromCents(insights.largestExpense.amount_cents, currency, locale)}
          </span>{" "}
          <span className="text-muted-foreground">
            on {format(parseISO(insights.largestExpense.date), "MMM d, yyyy")}
            {insights.largestExpense.note
              ? ` — ${insights.largestExpense.note}`
              : ""}
          </span>
        </>
      ),
    });
  }

  if (insights.savingRate !== null) {
    items.push({
      label: "Total saving rate",
      body: (
        <>
          {formatPercent(insights.savingRate, locale, 1)}{" "}
          <span className="text-muted-foreground">
            (explicit + underspend, divided by income)
          </span>
        </>
      ),
    });
  }

  if (insights.bestUnderspend) {
    items.push({
      label: "Best underspend this month",
      body: (
        <>
          {insights.bestUnderspend.name} —{" "}
          <span className="tabular-nums">
            saved{" "}
            {fromCents(insights.bestUnderspend.amount_cents, currency, locale)}
          </span>
        </>
      ),
    });
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center gap-2 pb-2">
        <Sparkles className="h-4 w-4 text-primary" />
        <CardTitle>Insights</CardTitle>
      </CardHeader>
      <CardContent className="pt-0">
        {items.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Log some transactions and set budgets to unlock insights.
          </p>
        ) : (
          <ul className="space-y-3">
            {items.map((item) => (
              <li key={item.label} className="text-sm">
                <p className="text-xs uppercase tracking-wide text-muted-foreground">
                  {item.label}
                </p>
                <p className="mt-0.5">{item.body}</p>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
