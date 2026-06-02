"use client";

import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { fromCents } from "@/lib/format";
import { projectMonth } from "@/lib/analytics/projections";
import { cn } from "@/lib/utils";
import type { BudgetStatusRow } from "@/modules/budgets";

interface Props {
  status: BudgetStatusRow[];
  daysElapsed: number;
  daysInMonth: number;
  currency: string;
  locale: string;
  readOnly?: boolean;
}

function threshold(pct: number) {
  if (pct > 100) return "bg-rose-500";
  if (pct >= 75) return "bg-amber-500";
  return "bg-emerald-500";
}

export function BudgetRail({
  status,
  daysElapsed,
  daysInMonth,
  currency,
  locale,
  readOnly = false,
}: Props) {
  if (status.length === 0) return null;

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle>Budget rail</CardTitle>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="-mx-2 overflow-x-auto pb-2">
          <ul className="flex min-w-full snap-x snap-mandatory gap-3 px-2">
            {status.map((row) => {
              const percentSpent = row.budget_cents
                ? (row.spent_cents / row.budget_cents) * 100
                : 0;
              const p = projectMonth({
                spentCents: BigInt(row.spent_cents),
                budgetCents: BigInt(row.budget_cents),
                daysElapsed,
                daysInMonth,
              });
              const percentProjected = row.budget_cents
                ? (Number(p.projectedSpendCents) / row.budget_cents) * 100
                : 0;
              return (
                <li key={row.category_id} className="w-44 shrink-0 snap-start">
                  <Wrapper
                    readOnly={readOnly}
                    href={`/categories/${row.category_id}`}
                  >
                    <div className="space-y-2 rounded-lg border bg-card p-3 transition-colors hover:bg-accent/40">
                      <div className="flex items-center gap-2">
                        <span
                          aria-hidden
                          className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: row.category_color }}
                        />
                        <span className="truncate text-sm font-medium">
                          {row.category_name}
                        </span>
                      </div>
                      <Progress
                        value={percentSpent}
                        overlayValue={percentProjected}
                        barClassName={threshold(percentSpent)}
                      />
                      <div className="flex items-baseline justify-between text-xs">
                        <span
                          data-money
                          className={cn(
                            "font-medium tabular-nums",
                            percentSpent > 100
                              ? "text-rose-600 dark:text-rose-400"
                              : "",
                          )}
                        >
                          {fromCents(row.spent_cents, currency, locale)}
                        </span>
                        <span className="tabular-nums text-muted-foreground">
                          / {fromCents(row.budget_cents, currency, locale)}
                        </span>
                      </div>
                    </div>
                  </Wrapper>
                </li>
              );
            })}
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}

function Wrapper({
  readOnly,
  href,
  children,
}: {
  readOnly: boolean;
  href: string;
  children: React.ReactNode;
}) {
  if (readOnly) return <div>{children}</div>;
  return (
    <Link href={href} className="block focus:outline-none">
      {children}
    </Link>
  );
}
