// Shapes consumed by Dashboard / Analytics / History.

import type { BudgetStatusRow, MonthlyPlan } from "@/modules/budgets";

export interface MonthSummary {
  income_cents: number;
  expense_cents: number;
  saving_cents: number;
  debt_cents: number;
}

export interface RecentTransaction {
  id: string;
  type: "income" | "expense" | "saving" | "debt";
  amount_cents: number;
  occurred_on: string;
  note: string | null;
  category_name: string | null;
  category_color: string | null;
}

export interface CategoryBreakdownRow {
  category_id: string;
  category_name: string;
  category_color: string;
  amount_cents: number;
}

export interface DailySpendPoint {
  day: string;
  amount_cents: number;
}

export interface MonthSummaryRangeRow {
  month: string;
  expected_income_cents: number;
  income_cents: number;
  expense_cents: number;
  explicit_saving_cents: number;
  total_budget_cents: number;
  underspend_cents: number;
}

export interface DashboardData {
  month: string;
  summary: MonthSummary;
  plan: MonthlyPlan | null;
  status: BudgetStatusRow[];
  recent: RecentTransaction[];
  daysElapsed: number;
  daysInMonth: number;
}

export interface InsightSet {
  topCategory: { name: string; share: number; amountCents: number } | null;
  largestExpense: {
    amount_cents: number;
    date: string;
    note: string | null;
  } | null;
  savingRate: number | null; // 0..1; null when income == 0
  bestUnderspend: { name: string; amount_cents: number } | null;
}

export interface AnalyticsData {
  month: string;
  monthRange: MonthSummaryRangeRow[];
  dailySpend: DailySpendPoint[];
  breakdown: CategoryBreakdownRow[];
  budgetStatus: BudgetStatusRow[];
  insights: InsightSet;
}
