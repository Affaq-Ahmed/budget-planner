"use client";

import {
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import { fromCents } from "@/lib/format";
import type { CategoryBreakdownRow } from "../queries/types";

interface Props {
  rows: CategoryBreakdownRow[];
  currency: string;
  locale: string;
}

export function CategoryPieChart({ rows, currency, locale }: Props) {
  if (rows.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-muted-foreground">
        No expense activity to chart this period.
      </div>
    );
  }

  const data = rows.map((r) => ({
    name: r.category_name,
    value: r.amount_cents / 100,
    color: r.category_color,
  }));

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer>
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            innerRadius={50}
            outerRadius={88}
            stroke="hsl(var(--background))"
            strokeWidth={2}
          >
            {data.map((entry) => (
              <Cell key={entry.name} fill={entry.color} />
            ))}
          </Pie>
          <Tooltip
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
              name,
            ]}
          />
          <Legend iconSize={10} wrapperStyle={{ fontSize: "0.75rem" }} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
