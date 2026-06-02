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
import type { BudgetStatusRow } from "@/modules/budgets";

interface Props {
  status: BudgetStatusRow[];
  currency: string;
  locale: string;
}

export function BudgetVsActualChart({ status, currency, locale }: Props) {
  const data = status
    .filter((r) => r.budget_cents > 0 || r.spent_cents > 0)
    .map((r) => ({
      name: r.category_name,
      budget: r.budget_cents / 100,
      actual: r.spent_cents / 100,
      color: r.category_color,
    }));

  if (data.length === 0) {
    return (
      <div className="flex h-72 items-center justify-center text-sm text-muted-foreground">
        Set budgets to compare against actuals.
      </div>
    );
  }

  const fmtAxis = (value: number) =>
    new Intl.NumberFormat(locale, {
      notation: "compact",
      maximumFractionDigits: 1,
    }).format(value);

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer>
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 8, right: 16, left: 0, bottom: 0 }}
          barGap={4}
        >
          <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
          <XAxis
            type="number"
            tickFormatter={fmtAxis}
            tickLine={false}
            axisLine={false}
            className="text-xs"
          />
          <YAxis
            type="category"
            dataKey="name"
            tickLine={false}
            axisLine={false}
            width={96}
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
              name === "budget" ? "Budget" : "Actual",
            ]}
          />
          <Legend
            iconSize={10}
            wrapperStyle={{ fontSize: "0.75rem" }}
            formatter={(v) => (v === "budget" ? "Budget" : "Actual")}
          />
          <Bar
            dataKey="budget"
            fill="hsl(var(--muted-foreground))"
            opacity={0.4}
          />
          <Bar dataKey="actual" fill="hsl(var(--money-expense))" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
