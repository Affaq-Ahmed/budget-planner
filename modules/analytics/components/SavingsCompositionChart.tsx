"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { fromCents } from "@/lib/format";
import { formatMonthShort } from "@/lib/dates";
import type { MonthSummaryRangeRow } from "../queries/types";

interface Props {
  rows: MonthSummaryRangeRow[];
  currency: string;
  locale: string;
}

// Stacked bar of explicit savings + underspend per month (§4.6).
export function SavingsCompositionChart({ rows, currency, locale }: Props) {
  const data = rows.map((r) => ({
    label: formatMonthShort(r.month),
    explicit: r.explicit_saving_cents / 100,
    underspend: r.underspend_cents / 100,
  }));

  if (data.every((d) => d.explicit === 0 && d.underspend === 0)) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-muted-foreground">
        Tag transactions as Saving or stay under budget to populate this.
      </div>
    );
  }

  const fmtAxis = (value: number) =>
    new Intl.NumberFormat(locale, {
      notation: "compact",
      maximumFractionDigits: 1,
    }).format(value);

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
            formatter={(value, name) => [
              fromCents(
                BigInt(Math.round((value as number) * 100)),
                currency,
                locale,
              ),
              name === "explicit" ? "Explicit" : "Underspend",
            ]}
          />
          <Legend
            iconSize={10}
            wrapperStyle={{ fontSize: "0.75rem" }}
            formatter={(v) => (v === "explicit" ? "Explicit" : "Underspend")}
          />
          <Bar
            dataKey="explicit"
            stackId="savings"
            fill="hsl(var(--money-saving))"
          />
          <Bar
            dataKey="underspend"
            stackId="savings"
            fill="hsl(var(--money-income))"
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
