import Link from "next/link";
import { notFound } from "next/navigation";
import { format, parseISO } from "date-fns";
import { ArrowLeft, BarChart3 } from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  getCategoryDetail,
  CategoryActions,
  CategoryTrendChart,
} from "@/modules/categories";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/feedback/empty-state";
import { fromCents } from "@/lib/format";
import { nowInTz, daysInMonthOf, dayOfMonth } from "@/lib/dates";
import { projectMonth } from "@/lib/analytics/projections";
import type { TransactionType } from "@/types/enums";

const TYPE_VARIANT: Record<
  TransactionType,
  "income" | "expense" | "saving" | "debt"
> = {
  income: "income",
  expense: "expense",
  saving: "saving",
  debt: "debt",
};

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function CategoryDetailPage({ params }: PageProps) {
  const { id } = await params;

  const sb = await createSupabaseServerClient();
  const {
    data: { user },
  } = await sb.auth.getUser();
  const { data: profile } = await sb
    .from("profiles")
    .select("currency, locale, timezone")
    .eq("id", user!.id)
    .maybeSingle();

  const currency = profile?.currency ?? "USD";
  const locale = profile?.locale ?? "en-US";
  const timezone = profile?.timezone ?? "UTC";

  const detail = await getCategoryDetail(id, timezone);
  if (!detail) notFound();

  const { category, history, thisMonth, recentTransactions, stats } = detail;
  const now = nowInTz(timezone);
  const daysInMonth = daysInMonthOf(now);
  const daysElapsed = dayOfMonth(now);

  const projection = projectMonth({
    spentCents: BigInt(thisMonth.spent_cents),
    budgetCents: BigInt(thisMonth.budget_cents),
    daysElapsed,
    daysInMonth,
  });

  const percentSpent =
    thisMonth.budget_cents > 0
      ? (thisMonth.spent_cents / thisMonth.budget_cents) * 100
      : 0;
  const percentProjected =
    thisMonth.budget_cents > 0
      ? (Number(projection.projectedSpendCents) / thisMonth.budget_cents) * 100
      : 0;

  const barColor =
    percentSpent > 100
      ? "bg-rose-500"
      : percentSpent >= 75
        ? "bg-amber-500"
        : "bg-emerald-500";

  const avgPerMonthCents =
    stats.active_months > 0
      ? Math.round(stats.lifetime_total_cents / stats.active_months)
      : 0;

  return (
    <div className="space-y-6">
      <div>
        <Button asChild variant="ghost" size="sm" className="-ml-2 mb-2 gap-2">
          <Link href="/categories">
            <ArrowLeft className="h-3.5 w-3.5" />
            All categories
          </Link>
        </Button>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span
              aria-hidden
              className="inline-block h-6 w-6 rounded-full"
              style={{ backgroundColor: category.color }}
            />
            <div>
              <h1 className="text-2xl font-semibold tracking-tight">
                {category.name}
              </h1>
              <div className="mt-1 flex items-center gap-2">
                <Badge variant={TYPE_VARIANT[category.type]}>
                  {category.type}
                </Badge>
                {category.archived && <Badge variant="outline">Archived</Badge>}
              </div>
            </div>
          </div>
          <CategoryActions
            category={{
              id: category.id,
              name: category.name,
              type: category.type,
              color: category.color,
              icon: category.icon,
              archived: category.archived,
            }}
          />
        </div>
      </div>

      {category.type === "expense" && (
        <Card>
          <CardHeader>
            <CardTitle>This month</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {thisMonth.budget_cents === 0 ? (
              <p className="text-sm text-muted-foreground">
                No budget set this month. You&apos;ve spent{" "}
                <span className="font-medium tabular-nums text-foreground">
                  {fromCents(thisMonth.spent_cents, currency, locale)}
                </span>{" "}
                so far.
              </p>
            ) : (
              <>
                <div className="flex items-baseline justify-between">
                  <span className="text-sm text-muted-foreground">Spent</span>
                  <span className="text-lg font-semibold tabular-nums">
                    {fromCents(thisMonth.spent_cents, currency, locale)}
                    <span className="text-sm font-normal text-muted-foreground">
                      {" "}
                      / {fromCents(thisMonth.budget_cents, currency, locale)}
                    </span>
                  </span>
                </div>
                <Progress
                  value={percentSpent}
                  overlayValue={percentProjected}
                  barClassName={barColor}
                />
                <div className="grid gap-3 pt-1 sm:grid-cols-3">
                  <Stat
                    label="Projected month-end"
                    value={fromCents(
                      projection.projectedSpendCents,
                      currency,
                      locale,
                    )}
                  />
                  <Stat
                    label={
                      projection.overBudget
                        ? "Projected over"
                        : "Projected underspend"
                    }
                    value={fromCents(
                      projection.overBudget
                        ? projection.projectedSpendCents -
                            BigInt(thisMonth.budget_cents)
                        : projection.projectedUnderspendCents,
                      currency,
                      locale,
                    )}
                    tone={projection.overBudget ? "expense" : "income"}
                  />
                  <Stat
                    label="Days remaining"
                    value={`${daysInMonth - daysElapsed}`}
                  />
                </div>
              </>
            )}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>12-month trend</CardTitle>
        </CardHeader>
        <CardContent>
          {history.every((h) => h.budget_cents === 0 && h.spent_cents === 0) ? (
            <EmptyState
              icon={BarChart3}
              title="Nothing to chart yet"
              description="Log some transactions and we'll show 12 months here."
            />
          ) : (
            <CategoryTrendChart
              history={history}
              currency={currency}
              locale={locale}
              categoryColor={category.color}
            />
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Lifetime stats</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Stat
            label="Lifetime total"
            value={fromCents(stats.lifetime_total_cents, currency, locale)}
          />
          <Stat
            label="Average per month"
            value={fromCents(avgPerMonthCents, currency, locale)}
          />
          <Stat
            label="Largest single"
            value={fromCents(stats.largest_single_cents, currency, locale)}
          />
          <Stat
            label="Months over budget"
            value={`${stats.months_over_budget} of 12`}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Recent transactions</CardTitle>
        </CardHeader>
        <CardContent>
          {recentTransactions.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No activity in this category yet.
            </p>
          ) : (
            <ul className="divide-y">
              {recentTransactions.map((t) => (
                <li
                  key={t.id}
                  className="flex items-center justify-between gap-3 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">
                      {t.note?.trim() ||
                        t.type[0].toUpperCase() + t.type.slice(1)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {format(parseISO(t.occurred_on), "MMM d, yyyy")}
                    </p>
                  </div>
                  <span data-money className="text-sm font-medium tabular-nums">
                    {fromCents(t.amount_cents, currency, locale)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function Stat({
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
          "mt-1 text-base font-semibold tabular-nums " +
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
