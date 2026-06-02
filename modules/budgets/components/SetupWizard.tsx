"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Wand2, Copy, RotateCcw } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { MoneyInput } from "@/components/forms/money-input";
import { Label } from "@/components/ui/label";
import { fromCents, toCents } from "@/lib/format";
import { formatMonthLabel } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { toast } from "@/hooks/use-toast";
import { saveMonthlyPlan } from "../actions/save-plan";
import type { ExpenseCategoryOption } from "../queries/categories";
import type { MonthlyPlan, PlanPrefill } from "../queries/types";

interface SetupWizardProps {
  month: string;
  existingPlan: MonthlyPlan | null;
  existingBudgetsByCategory: Record<string, number>;
  prefill: PlanPrefill;
  categories: readonly ExpenseCategoryOption[];
  currency: string;
  locale: string;
}

type Step = 0 | 1 | 2;

function centsToDisplay(cents: number): string {
  return (cents / 100).toFixed(2);
}

export function SetupWizard({
  month,
  existingPlan,
  existingBudgetsByCategory,
  prefill,
  categories,
  currency,
  locale,
}: SetupWizardProps) {
  const router = useRouter();
  const [step, setStep] = React.useState<Step>(0);
  const [pending, startTransition] = React.useTransition();

  // Income display string with a derived cents value.
  const [incomeDisplay, setIncomeDisplay] = React.useState<string>(() => {
    if (existingPlan) return centsToDisplay(existingPlan.expected_income_cents);
    if (prefill.lastMonthIncomeCents > 0)
      return centsToDisplay(prefill.lastMonthIncomeCents);
    return "";
  });

  // Per-category allocation display map.
  const [allocs, setAllocs] = React.useState<Record<string, string>>(() => {
    const init: Record<string, string> = {};
    for (const c of categories) {
      const existing = existingBudgetsByCategory[c.id];
      const last = prefill.lastMonthBudgetsByCategory[c.id];
      const cents = existing ?? last ?? 0;
      init[c.id] = cents > 0 ? centsToDisplay(cents) : "0.00";
    }
    return init;
  });

  const incomeCents = React.useMemo(
    () => toCents(incomeDisplay || "0"),
    [incomeDisplay],
  );
  const allocatedCents = React.useMemo(() => {
    let sum = 0n;
    for (const v of Object.values(allocs)) sum += toCents(v || "0");
    return sum;
  }, [allocs]);
  const unallocatedCents = incomeCents - allocatedCents;

  function setAlloc(catId: string, display: string) {
    setAllocs((a) => ({ ...a, [catId]: display }));
  }

  function copyLastMonth() {
    setAllocs((a) => {
      const next = { ...a };
      for (const c of categories) {
        const cents = prefill.lastMonthBudgetsByCategory[c.id] ?? 0;
        next[c.id] = centsToDisplay(cents);
      }
      return next;
    });
    toast.success("Copied last month's allocations");
  }

  function resetToZero() {
    setAllocs(Object.fromEntries(categories.map((c) => [c.id, "0.00"])));
  }

  // Distributes the unallocated remainder across categories that currently
  // have non-zero allocations, proportionally. Integer cents — any
  // rounding remainder is dropped on the largest bucket.
  function autoBalance() {
    if (incomeCents === 0n) {
      toast.error("Set expected income first");
      return;
    }
    const nonZero = categories.filter((c) => toCents(allocs[c.id] || "0") > 0n);
    if (nonZero.length === 0) {
      toast.error("Set at least one category to a non-zero amount");
      return;
    }
    const remainder = unallocatedCents;
    if (remainder === 0n) {
      toast.success("Already balanced");
      return;
    }

    const baseTotal = nonZero.reduce(
      (sum, c) => sum + toCents(allocs[c.id]),
      0n,
    );
    if (baseTotal === 0n) return;

    let distributed = 0n;
    const next = { ...allocs };
    for (const cat of nonZero) {
      const base = toCents(allocs[cat.id]);
      const share = (remainder * base) / baseTotal;
      const updated = base + share;
      distributed += share;
      next[cat.id] = centsToDisplay(Number(updated));
    }
    const leftover = remainder - distributed;
    if (leftover !== 0n) {
      const largest = nonZero.reduce((a, b) =>
        toCents(allocs[a.id]) > toCents(allocs[b.id]) ? a : b,
      );
      const updated = toCents(next[largest.id]) + leftover;
      next[largest.id] = centsToDisplay(Number(updated));
    }
    setAllocs(next);
    toast.success("Allocations balanced to expected income");
  }

  function next() {
    setStep((s) => Math.min(s + 1, 2) as Step);
  }
  function back() {
    setStep((s) => Math.max(s - 1, 0) as Step);
  }

  function confirm() {
    startTransition(async () => {
      const result = await saveMonthlyPlan({
        month,
        expectedIncomeCents: incomeCents.toString(),
        allocations: categories.map((c) => ({
          categoryId: c.id,
          amountCents: toCents(allocs[c.id] || "0").toString(),
        })),
      });
      if ("error" in result) {
        toast.error(result.error);
        return;
      }
      toast.success(`Plan saved for ${formatMonthLabel(month)}`);
      router.push(`/budgets?month=${month}`);
      router.refresh();
    });
  }

  const overAllocated = unallocatedCents < 0n;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>
            {step === 0 && "Expected income"}
            {step === 1 && "Allocate"}
            {step === 2 && "Review"}
          </CardTitle>
          <p className="text-xs uppercase tracking-wide text-muted-foreground">
            Step {step + 1} of 3
          </p>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {step === 0 && (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="income">
                What do you expect to earn this month?
              </Label>
              <MoneyInput
                id="income"
                value={incomeDisplay}
                currencySymbol={currency === "USD" ? "$" : currency}
                className="h-14 text-2xl"
                autoFocus
                onChange={(display) => setIncomeDisplay(display)}
              />
              <p className="text-xs text-muted-foreground">
                Last month you earned{" "}
                <span className="font-medium tabular-nums text-foreground">
                  {fromCents(prefill.lastMonthIncomeCents, currency, locale)}
                </span>
                .
              </p>
            </div>
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setIncomeDisplay("");
                next();
              }}
              className="-ml-2"
            >
              Skip — I don&apos;t want to set a target
            </Button>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            <div
              className={cn(
                "flex items-baseline justify-between rounded-lg border p-3 text-sm",
                overAllocated
                  ? "border-rose-500/40 bg-rose-500/5"
                  : "border-emerald-500/40 bg-emerald-500/5",
              )}
            >
              <div className="flex flex-col">
                <span className="text-xs uppercase tracking-wide text-muted-foreground">
                  {overAllocated ? "Over-allocated" : "Unallocated"}
                </span>
                <span
                  data-money
                  className={cn(
                    "text-xl font-semibold tabular-nums",
                    overAllocated
                      ? "text-rose-600 dark:text-rose-400"
                      : "text-emerald-600 dark:text-emerald-400",
                  )}
                >
                  {fromCents(
                    overAllocated
                      ? -Number(unallocatedCents)
                      : Number(unallocatedCents),
                    currency,
                    locale,
                  )}
                </span>
              </div>
              <div className="text-right text-xs tabular-nums text-muted-foreground">
                <div>
                  Allocated:{" "}
                  {fromCents(Number(allocatedCents), currency, locale)}
                </div>
                <div>
                  Expected: {fromCents(Number(incomeCents), currency, locale)}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={copyLastMonth}
                className="gap-2"
              >
                <Copy className="h-3.5 w-3.5" />
                Copy last month
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={autoBalance}
                className="gap-2"
              >
                <Wand2 className="h-3.5 w-3.5" />
                Auto-balance
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={resetToZero}
                className="gap-2"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </Button>
            </div>

            <ul className="divide-y rounded-md border">
              {categories.length === 0 && (
                <li className="px-3 py-6 text-center text-sm text-muted-foreground">
                  No expense categories yet — add some first.
                </li>
              )}
              {categories.map((c) => (
                <li key={c.id} className="flex items-center gap-3 px-3 py-2">
                  <span
                    aria-hidden
                    className="inline-block h-3 w-3 shrink-0 rounded-full"
                    style={{ backgroundColor: c.color }}
                  />
                  <span className="min-w-0 flex-1 truncate text-sm font-medium">
                    {c.name}
                  </span>
                  <MoneyInput
                    value={allocs[c.id] ?? "0.00"}
                    currencySymbol={currency === "USD" ? "$" : currency}
                    className="h-9 w-32 text-right text-sm"
                    onChange={(display) => setAlloc(c.id, display)}
                  />
                </li>
              ))}
            </ul>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <dl className="grid gap-3 sm:grid-cols-3">
              <ReviewStat
                label="Expected income"
                value={fromCents(Number(incomeCents), currency, locale)}
              />
              <ReviewStat
                label="Allocated"
                value={fromCents(Number(allocatedCents), currency, locale)}
              />
              <ReviewStat
                label={overAllocated ? "Over by" : "Unallocated"}
                value={fromCents(
                  overAllocated
                    ? -Number(unallocatedCents)
                    : Number(unallocatedCents),
                  currency,
                  locale,
                )}
                tone={overAllocated ? "expense" : "income"}
              />
            </dl>

            <div className="overflow-hidden rounded-md border">
              <table className="w-full text-sm">
                <thead className="bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2 text-left">Category</th>
                    <th className="px-3 py-2 text-right">Allocation</th>
                  </tr>
                </thead>
                <tbody>
                  {categories.map((c) => {
                    const cents = Number(toCents(allocs[c.id] || "0"));
                    return (
                      <tr key={c.id} className="border-t">
                        <td className="flex items-center gap-2 px-3 py-2">
                          <span
                            aria-hidden
                            className="inline-block h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: c.color }}
                          />
                          {c.name}
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums">
                          {fromCents(cents, currency, locale)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {overAllocated && (
              <p
                role="alert"
                className="text-sm text-rose-600 dark:text-rose-400"
              >
                You&apos;re over-allocating. You can still save — just know your
                plan exceeds expected income.
              </p>
            )}
          </div>
        )}

        <div className="flex items-center justify-between border-t pt-4">
          <Button
            type="button"
            variant="ghost"
            onClick={back}
            disabled={step === 0 || pending}
            className="gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </Button>
          {step < 2 ? (
            <Button
              type="button"
              onClick={next}
              disabled={pending}
              className="gap-2"
            >
              Continue
              <ArrowRight className="h-4 w-4" />
            </Button>
          ) : (
            <Button type="button" onClick={confirm} disabled={pending}>
              {pending ? "Saving plan…" : "Confirm plan"}
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function ReviewStat({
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
      <dt className="text-xs uppercase tracking-wide text-muted-foreground">
        {label}
      </dt>
      <dd
        data-money
        className={cn(
          "mt-1 text-xl font-semibold tabular-nums",
          tone === "income" && "text-emerald-600 dark:text-emerald-400",
          tone === "expense" && "text-rose-600 dark:text-rose-400",
        )}
      >
        {value}
      </dd>
    </div>
  );
}
