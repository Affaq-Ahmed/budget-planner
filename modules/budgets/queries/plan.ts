import { format, lastDayOfMonth, parseISO } from "date-fns";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { shiftMonth } from "@/lib/dates";
import type { MonthlyPlan, PlanPrefill } from "./types";

export async function getMonthlyPlan(
  month: string,
): Promise<MonthlyPlan | null> {
  const sb = await createSupabaseServerClient();
  const { data, error } = await sb
    .from("monthly_plans")
    .select("month, expected_income_cents, note")
    .eq("month", month)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}

// Reads the month *before* `month` for the wizard's prefill.
export async function getPlanPrefill(month: string): Promise<PlanPrefill> {
  const prev = shiftMonth(month, -1);
  const prevStart = parseISO(prev);
  const prevEnd = format(lastDayOfMonth(prevStart), "yyyy-MM-dd");

  const sb = await createSupabaseServerClient();
  const [incomeRes, budgetsRes] = await Promise.all([
    sb
      .from("transactions")
      .select("amount_cents")
      .eq("type", "income")
      .gte("occurred_on", prev)
      .lte("occurred_on", prevEnd),
    sb.from("budgets").select("category_id, amount_cents").eq("month", prev),
  ]);

  if (incomeRes.error) throw new Error(incomeRes.error.message);
  if (budgetsRes.error) throw new Error(budgetsRes.error.message);

  const lastMonthIncomeCents = (incomeRes.data ?? []).reduce(
    (sum, r) => sum + r.amount_cents,
    0,
  );
  const lastMonthBudgetsByCategory: Record<string, number> = {};
  for (const row of budgetsRes.data ?? []) {
    lastMonthBudgetsByCategory[row.category_id] = row.amount_cents;
  }

  return { lastMonthIncomeCents, lastMonthBudgetsByCategory };
}
