"use client";

import * as React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SpendingTrendChart } from "./SpendingTrendChart";
import { CategoryPieChart } from "./CategoryPieChart";
import { BudgetVsActualChart } from "./BudgetVsActualChart";
import { SavingsCompositionChart } from "./SavingsCompositionChart";
import { InsightsPanel } from "./InsightsPanel";
import type { AnalyticsData } from "../queries/types";

export type AnalyticsView = "daily" | "weekly" | "monthly";

interface Props {
  data: AnalyticsData;
  currency: string;
  locale: string;
}

export function AnalyticsViewer({ data, currency, locale }: Props) {
  const [view, setView] = React.useState<AnalyticsView>("monthly");

  return (
    <div className="space-y-6">
      <Tabs value={view} onValueChange={(v) => setView(v as AnalyticsView)}>
        <TabsList>
          <TabsTrigger value="daily">Daily</TabsTrigger>
          <TabsTrigger value="weekly">Weekly</TabsTrigger>
          <TabsTrigger value="monthly">Monthly</TabsTrigger>
        </TabsList>
      </Tabs>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle>Spending trend</CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <SpendingTrendChart
              view={view}
              daily={data.dailySpend}
              monthRange={data.monthRange}
              currency={currency}
              locale={locale}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle>Category mix</CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <CategoryPieChart
              rows={data.breakdown}
              currency={currency}
              locale={locale}
            />
          </CardContent>
        </Card>

        {view === "monthly" && (
          <>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle>Budget vs actual (this month)</CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <BudgetVsActualChart
                  status={data.budgetStatus}
                  currency={currency}
                  locale={locale}
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle>Savings composition</CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <SavingsCompositionChart
                  rows={data.monthRange}
                  currency={currency}
                  locale={locale}
                />
              </CardContent>
            </Card>
          </>
        )}
      </div>

      <InsightsPanel
        insights={data.insights}
        currency={currency}
        locale={locale}
      />
    </div>
  );
}
