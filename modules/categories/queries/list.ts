import { createSupabaseServerClient } from "@/lib/supabase/server";
import { currentMonthKey } from "@/lib/dates";
import type { Tables } from "@/lib/supabase/types";
import type { TransactionType } from "@/types/enums";

export type CategoryRow = Tables<"categories">;

export interface CategoryWithBudget extends CategoryRow {
  type: TransactionType;
  current_month_budget_cents: number;
}

// All active categories for the signed-in user, with this-month's budget
// joined in (if any). Used by the /categories grid.
export async function getCategoriesWithBudget(
  timezone = "UTC",
): Promise<CategoryWithBudget[]> {
  const sb = await createSupabaseServerClient();
  const month = currentMonthKey(timezone);

  const [{ data: cats, error: catErr }, { data: budgets, error: budErr }] =
    await Promise.all([
      sb
        .from("categories")
        .select("*")
        .eq("archived", false)
        .order("name", { ascending: true }),
      sb.from("budgets").select("category_id, amount_cents").eq("month", month),
    ]);

  if (catErr) throw new Error(catErr.message);
  if (budErr) throw new Error(budErr.message);

  const budgetMap = new Map<string, number>(
    (budgets ?? []).map((b) => [b.category_id, b.amount_cents]),
  );

  return (cats ?? []).map((c) => ({
    ...c,
    type: c.type as TransactionType,
    current_month_budget_cents: budgetMap.get(c.id) ?? 0,
  }));
}
