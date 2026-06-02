"use client";

import * as React from "react";
import Link from "next/link";
import { Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { MoneyInput } from "@/components/forms/money-input";
import { fromCents, toCents } from "@/lib/format";
import { cn } from "@/lib/utils";
import { projectMonth } from "@/lib/analytics/projections";
import { useRouter } from "next/navigation";
import { toast } from "@/hooks/use-toast";
import type { BudgetStatusRow } from "../queries/types";
import { updateBudget } from "../actions/update-budget";

interface BudgetRowProps {
  row: BudgetStatusRow;
  month: string;
  currency: string;
  locale: string;
  daysElapsed: number;
  daysInMonth: number;
}

function thresholdClass(pct: number) {
  if (pct > 100) return "bg-rose-500";
  if (pct >= 75) return "bg-amber-500";
  return "bg-emerald-500";
}

export function BudgetRow({
  row,
  month,
  currency,
  locale,
  daysElapsed,
  daysInMonth,
}: BudgetRowProps) {
  const router = useRouter();
  const [editing, setEditing] = React.useState(false);
  const [pending, startTransition] = React.useTransition();
  const [draft, setDraft] = React.useState(() =>
    (row.budget_cents / 100).toFixed(2),
  );

  // Keep local edit value in sync with server changes when the row updates.
  React.useEffect(() => {
    setDraft((row.budget_cents / 100).toFixed(2));
  }, [row.budget_cents]);

  const projection = projectMonth({
    spentCents: BigInt(row.spent_cents),
    budgetCents: BigInt(row.budget_cents),
    daysElapsed,
    daysInMonth,
  });

  const percentSpent = row.budget_cents
    ? (row.spent_cents / row.budget_cents) * 100
    : 0;
  const percentProjected = row.budget_cents
    ? (Number(projection.projectedSpendCents) / row.budget_cents) * 100
    : 0;

  function cancel() {
    setDraft((row.budget_cents / 100).toFixed(2));
    setEditing(false);
  }

  function commit() {
    const nextCents = toCents(draft);
    if (nextCents === BigInt(row.budget_cents)) {
      setEditing(false);
      return;
    }
    startTransition(async () => {
      const result = await updateBudget({
        categoryId: row.category_id,
        month,
        amountCents: nextCents.toString(),
      });
      if ("error" in result) {
        toast.error(result.error);
        cancel();
        return;
      }
      toast.success(`Budget updated for ${row.category_name}`);
      setEditing(false);
      router.refresh();
    });
  }

  return (
    <li className="space-y-2 py-3">
      <div className="flex items-center gap-3">
        <span
          aria-hidden
          className="inline-block h-3 w-3 shrink-0 rounded-full"
          style={{ backgroundColor: row.category_color }}
        />
        <Link
          href={`/categories/${row.category_id}`}
          className="min-w-0 flex-1 truncate text-sm font-medium hover:underline"
        >
          {row.category_name}
        </Link>

        {editing ? (
          <div className="flex items-center gap-1">
            <MoneyInput
              value={draft}
              currencySymbol={currency === "USD" ? "$" : currency}
              autoFocus
              className="h-9 w-32 text-right text-sm"
              onChange={(display) => setDraft(display)}
              onBlur={commit}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  commit();
                } else if (e.key === "Escape") {
                  e.preventDefault();
                  cancel();
                }
              }}
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              disabled={pending}
              onMouseDown={(e) => e.preventDefault()}
              onClick={commit}
              aria-label="Save"
            >
              <Check className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              disabled={pending}
              onMouseDown={(e) => e.preventDefault()}
              onClick={cancel}
              aria-label="Cancel"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="rounded-md px-2 py-1 text-right text-sm tabular-nums hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="font-semibold">
              {fromCents(row.spent_cents, currency, locale)}
            </span>
            <span className="text-muted-foreground">
              {" "}
              / {fromCents(row.budget_cents, currency, locale)}
            </span>
          </button>
        )}
      </div>

      <Progress
        value={percentSpent}
        overlayValue={percentProjected}
        barClassName={thresholdClass(percentSpent)}
      />

      {row.budget_cents > 0 && (
        <p
          className={cn(
            "text-xs",
            projection.overBudget
              ? "text-rose-600 dark:text-rose-400"
              : "text-emerald-700 dark:text-emerald-400",
          )}
        >
          {projection.overBudget
            ? `Projected over: ${fromCents(
                projection.projectedSpendCents - BigInt(row.budget_cents),
                currency,
                locale,
              )}`
            : `Projected underspend: ${fromCents(
                projection.projectedUnderspendCents,
                currency,
                locale,
              )}`}
        </p>
      )}
    </li>
  );
}
