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
import { formatMonthShort } from "@/lib/dates";
import { fromCents } from "@/lib/format";
import type { CategoryHistoryRow } from "../queries/detail";

interface CategoryTrendChartProps {
  history: CategoryHistoryRow[];
  currency: string;
  locale: string;
  categoryColor: string;
}

interface ChartRow {
  month: string;
  monthLabel: string;
  budget: number;
  spent: number;
}

export function CategoryTrendChart({
  history,
  currency,
  locale,
  categoryColor,
}: CategoryTrendChartProps) {
  const data: ChartRow[] = history.map((row) => ({
    month: row.month,
    monthLabel: formatMonthShort(row.month),
    budget: row.budget_cents / 100,
    spent: row.spent_cents / 100,
  }));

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
            dataKey="monthLabel"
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
              name === "budget" ? "Budget" : "Spent",
            ]}
          />
          <Legend
            iconSize={10}
            wrapperStyle={{ fontSize: "0.75rem" }}
            formatter={(v) => (v === "budget" ? "Budget" : "Spent")}
          />
          <Bar
            dataKey="budget"
            fill="hsl(var(--muted-foreground))"
            opacity={0.4}
          />
          <Bar dataKey="spent" fill={categoryColor} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
