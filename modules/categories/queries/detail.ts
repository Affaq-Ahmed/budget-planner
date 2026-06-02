import { createSupabaseServerClient } from "@/lib/supabase/server";
import { currentMonthKey } from "@/lib/dates";
import type { Tables } from "@/lib/supabase/types";
import type { TransactionType } from "@/types/enums";

export type CategoryRow = Tables<"categories">;
export type TransactionRow = Tables<"transactions">;

export interface CategoryHistoryRow {
  month: string;
  budget_cents: number;
  spent_cents: number;
}

export interface CategoryBudgetStatus {
  budget_cents: number;
  spent_cents: number;
}

export interface CategoryLifetimeStats {
  lifetime_total_cents: number;
  largest_single_cents: number;
  active_months: number;
  months_over_budget: number;
}

export interface CategoryDetail {
  category: CategoryRow & { type: TransactionType };
  history: CategoryHistoryRow[];
  thisMonth: CategoryBudgetStatus;
  recentTransactions: TransactionRow[];
  stats: CategoryLifetimeStats;
}

export async function getCategoryDetail(
  id: string,
  timezone = "UTC",
): Promise<CategoryDetail | null> {
  const sb = await createSupabaseServerClient();

  const { data: category, error: catErr } = await sb
    .from("categories")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (catErr) throw new Error(catErr.message);
  if (!category) return null;

  const monthKeyStr = currentMonthKey(timezone);

  const [historyRes, statusRes, txRes, lifetimeRes] = await Promise.all([
    sb.rpc("get_category_history", { p_category_id: id, p_months: 12 }),
    sb.rpc("get_budget_status", { p_month: monthKeyStr }),
    sb
      .from("transactions")
      .select("*")
      .eq("category_id", id)
      .order("occurred_on", { ascending: false })
      .limit(20),
    sb.from("transactions").select("amount_cents").eq("category_id", id),
  ]);

  if (historyRes.error) throw new Error(historyRes.error.message);
  if (statusRes.error) throw new Error(statusRes.error.message);
  if (txRes.error) throw new Error(txRes.error.message);
  if (lifetimeRes.error) throw new Error(lifetimeRes.error.message);

  const history = (historyRes.data ?? []) as CategoryHistoryRow[];

  const thisMonth: CategoryBudgetStatus = (() => {
    const row = (statusRes.data ?? []).find((r) => r.category_id === id);
    return {
      budget_cents: row?.budget_cents ?? 0,
      spent_cents: row?.spent_cents ?? 0,
    };
  })();

  // Stats derived from the 12-month history + lifetime totals.
  const monthsOverBudget = history.filter(
    (m) => m.budget_cents > 0 && m.spent_cents > m.budget_cents,
  ).length;
  const activeMonths = history.filter((m) => m.spent_cents > 0).length;

  const lifetimeRows = lifetimeRes.data ?? [];
  const lifetimeTotal = lifetimeRows.reduce(
    (sum, row) => sum + row.amount_cents,
    0,
  );
  const largestSingle = lifetimeRows.reduce(
    (max, row) => (row.amount_cents > max ? row.amount_cents : max),
    0,
  );

  return {
    category: { ...category, type: category.type as TransactionType },
    history,
    thisMonth,
    recentTransactions: txRes.data ?? [],
    stats: {
      lifetime_total_cents: lifetimeTotal,
      largest_single_cents: largestSingle,
      active_months: activeMonths,
      months_over_budget: monthsOverBudget,
    },
  };
}
