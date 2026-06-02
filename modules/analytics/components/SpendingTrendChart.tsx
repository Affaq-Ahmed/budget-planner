"use client";

import * as React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { format, parseISO, startOfWeek, subDays } from "date-fns";
import { fromCents } from "@/lib/format";
import { formatMonthShort } from "@/lib/dates";
import type { DailySpendPoint, MonthSummaryRangeRow } from "../queries/types";
import type { AnalyticsView } from "./AnalyticsView";

interface Props {
  view: AnalyticsView;
  daily: DailySpendPoint[];
  monthRange: MonthSummaryRangeRow[];
  currency: string;
  locale: string;
}

interface ChartRow {
  key: string;
  label: string;
  amount: number;
}

export function SpendingTrendChart({
  view,
  daily,
  monthRange,
  currency,
  locale,
}: Props) {
  const data: ChartRow[] = React.useMemo(() => {
    if (view === "daily") {
      // Last 30 days, oldest first.
      const cutoff = subDays(new Date(), 30);
      return daily
        .filter((d) => parseISO(d.day) >= cutoff)
        .map((d) => ({
          key: d.day,
          label: format(parseISO(d.day), "MMM d"),
          amount: d.amount_cents / 100,
        }));
    }

    if (view === "weekly") {
      // Bucket the last 12 weeks (84 days) into ISO-week starts.
      const cutoff = subDays(new Date(), 84);
      const buckets = new Map<string, number>();
      for (const d of daily) {
        const date = parseISO(d.day);
        if (date < cutoff) continue;
        const wkStart = startOfWeek(date, { weekStartsOn: 1 });
        const key = format(wkStart, "yyyy-MM-dd");
        buckets.set(key, (buckets.get(key) ?? 0) + d.amount_cents);
      }
      return Array.from(buckets.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .slice(-12)
        .map(([key, cents]) => ({
          key,
          label: format(parseISO(key), "MMM d"),
          amount: cents / 100,
        }));
    }

    // Monthly — 12 months from get_month_summary_range.
    return monthRange.map((r) => ({
      key: r.month,
      label: formatMonthShort(r.month),
      amount: r.expense_cents / 100,
    }));
  }, [view, daily, monthRange]);

  const fmtAxis = (value: number) =>
    new Intl.NumberFormat(locale, {
      notation: "compact",
      maximumFractionDigits: 1,
    }).format(value);

  if (data.every((d) => d.amount === 0)) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-muted-foreground">
        No spending data in this range yet.
      </div>
    );
  }

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer>
        <BarChart
          data={data}
          margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
        >
          <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            className="text-xs"
            interval="preserveStartEnd"
          />
          <YAxis
            tickFormatter={fmtAxis}
            tickLine={false}
            axisLine={false}
            className="text-xs"
          />
          <Tooltip
            cursor={{ fill: "hsl(var(--muted))", opacity: 0.4 }}
            contentStyle={{
              background: "hsl(var(--popover))",
              border: "1px solid hsl(var(--border))",
              borderRadius: "0.5rem",
              fontSize: "0.75rem",
            }}
            formatter={(value) => [
              fromCents(
                BigInt(Math.round((value as number) * 100)),
                currency,
                locale,
              ),
              "Spent",
            ]}
          />
          <Bar dataKey="amount" fill="hsl(var(--money-expense))" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
