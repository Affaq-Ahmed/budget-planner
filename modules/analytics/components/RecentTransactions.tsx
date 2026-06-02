"use client";

import Link from "next/link";
import { format, isToday, isYesterday, parseISO } from "date-fns";
import { ArrowRightLeft } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/feedback/empty-state";
import { fromCents } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { RecentTransaction } from "../queries/types";

const AMOUNT_TONE = {
  income: "text-emerald-600 dark:text-emerald-400",
  expense: "text-rose-600 dark:text-rose-400",
  saving: "text-sky-600 dark:text-sky-400",
  debt: "text-amber-600 dark:text-amber-400",
} as const;

const PREFIX = {
  income: "+",
  expense: "−",
  saving: "→",
  debt: "•",
} as const;

interface Props {
  rows: RecentTransaction[];
  currency: string;
  locale: string;
  month: string;
  // History snapshots link to /transactions?month=YYYY-MM instead of /transactions.
  variant?: "live" | "snapshot";
}

export function RecentTransactions({
  rows,
  currency,
  locale,
  month,
  variant = "live",
}: Props) {
  const viewAllHref =
    variant === "snapshot" ? `/transactions?month=${month}` : "/transactions";

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
        <CardTitle>Recent transactions</CardTitle>
        <Button asChild variant="ghost" size="sm">
          <Link href={viewAllHref}>View all</Link>
        </Button>
      </CardHeader>
      <CardContent className="pt-0">
        {rows.length === 0 ? (
          <EmptyState
            icon={ArrowRightLeft}
            title="No transactions this month"
            description={
              variant === "snapshot"
                ? "This month had no recorded activity."
                : "Tap the + button to log your first."
            }
          />
        ) : (
          <ul className="divide-y">
            {rows.map((t) => (
              <li key={t.id} className="flex items-center gap-3 py-3">
                <span
                  aria-hidden
                  className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{
                    backgroundColor:
                      t.category_color ?? "hsl(var(--muted-foreground))",
                  }}
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">
                    {t.note?.trim() ||
                      t.category_name ||
                      t.type[0].toUpperCase() + t.type.slice(1)}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {dayLabel(t.occurred_on)}
                    {t.category_name && t.note ? ` • ${t.category_name}` : ""}
                  </p>
                </div>
                <div className="text-right">
                  <p
                    data-money
                    className={cn(
                      "text-sm font-semibold tabular-nums",
                      AMOUNT_TONE[t.type],
                    )}
                  >
                    {PREFIX[t.type]}{" "}
                    {fromCents(t.amount_cents, currency, locale)}
                  </p>
                  <Badge
                    variant={t.type}
                    className="mt-0.5 text-[10px] uppercase"
                  >
                    {t.type}
                  </Badge>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

function dayLabel(occurredOn: string) {
  const d = parseISO(occurredOn);
  if (isToday(d)) return "Today";
  if (isYesterday(d)) return "Yesterday";
  return format(d, "MMM d, yyyy");
}
