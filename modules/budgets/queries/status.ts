import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { BudgetStatusRow, MonthTotals } from "./types";

// Expense-category status for a given month (§8.5 category list).
// Joins the RPC's color-less shape with category metadata so the row knows
// its icon for the future visual picker.
export async function getBudgetStatus(
  month: string,
): Promise<BudgetStatusRow[]> {
  const sb = await createSupabaseServerClient();

  const [statusRes, catsRes] = await Promise.all([
    sb.rpc("get_budget_status", { p_month: month }),
    sb
      .from("categories")
      .select("id, icon")
      .eq("archived", false)
      .eq("type", "expense"),
  ]);

  if (statusRes.error) throw new Error(statusRes.error.message);
  if (catsRes.error) throw new Error(catsRes.error.message);

  const iconById = new Map(
    (catsRes.data ?? []).map((c) => [c.id, c.icon as string]),
  );

  return (statusRes.data ?? []).map((row) => ({
    category_id: row.category_id,
    category_name: row.category_name,
    category_color: row.category_color,
    category_icon: iconById.get(row.category_id) ?? "wallet",
    budget_cents: row.budget_cents,
    spent_cents: row.spent_cents,
  }));
}

// Totals across all transaction types for the /budgets footer.
export async function getMonthTotals(month: string): Promise<MonthTotals> {
  const sb = await createSupabaseServerClient();
  const { data, error } = await sb.rpc("get_monthly_summary", {
    p_month: month,
  });
  if (error) throw new Error(error.message);
  const row = data?.[0];
  return {
    income_cents: row?.total_income_cents ?? 0,
    expense_cents: row?.total_expense_cents ?? 0,
  };
}
