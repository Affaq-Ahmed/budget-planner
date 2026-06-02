// Row shape consumed by /budgets — derived from the get_budget_status RPC
// (§6.2) joined with category metadata.
export interface BudgetStatusRow {
  category_id: string;
  category_name: string;
  category_color: string;
  category_icon: string;
  budget_cents: number;
  spent_cents: number;
}

export interface MonthlyPlan {
  month: string;
  expected_income_cents: number;
  note: string | null;
}

export interface MonthTotals {
  income_cents: number;
  expense_cents: number;
}

// Prefill values for /budgets/setup, computed from the month immediately
// preceding the target month.
export interface PlanPrefill {
  lastMonthIncomeCents: number;
  lastMonthBudgetsByCategory: Record<string, number>;
}
