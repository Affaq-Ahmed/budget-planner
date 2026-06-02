import { format, lastDayOfMonth, parseISO } from "date-fns";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  currentMonthKey,
  dayOfMonth,
  daysInMonthOf,
  nowInTz,
} from "@/lib/dates";
import { getBudgetStatus, getMonthlyPlan } from "@/modules/budgets/server";
import type { TransactionType } from "@/types/enums";
import type { DashboardData, MonthSummary, RecentTransaction } from "./types";

export async function getDashboardData(
  month: string,
  timezone: string,
): Promise<DashboardData> {
  const sb = await createSupabaseServerClient();
  const start = parseISO(month);
  const end = format(lastDayOfMonth(start), "yyyy-MM-dd");

  const [summaryRes, plan, status, recentRes] = await Promise.all([
    sb.rpc("get_monthly_summary", { p_month: month }),
    getMonthlyPlan(month),
    getBudgetStatus(month),
    sb
      .from("transactions")
      .select(
        `id, type, amount_cents, occurred_on, note, category_id,
         categories ( name, color )`,
      )
      .gte("occurred_on", month)
      .lte("occurred_on", end)
      .order("occurred_on", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(5),
  ]);

  if (summaryRes.error) throw new Error(summaryRes.error.message);
  if (recentRes.error) throw new Error(recentRes.error.message);

  const sumRow = summaryRes.data?.[0];
  const summary: MonthSummary = {
    income_cents: sumRow?.total_income_cents ?? 0,
    expense_cents: sumRow?.total_expense_cents ?? 0,
    saving_cents: sumRow?.total_saving_cents ?? 0,
    debt_cents: sumRow?.total_debt_cents ?? 0,
  };

  const recent: RecentTransaction[] = (recentRes.data ?? []).map((r) => {
    const cat = Array.isArray(r.categories) ? r.categories[0] : r.categories;
    return {
      id: r.id,
      type: r.type as TransactionType,
      amount_cents: r.amount_cents,
      occurred_on: r.occurred_on,
      note: r.note,
      category_name: cat?.name ?? null,
      category_color: cat?.color ?? null,
    };
  });

  // Days elapsed only counts on the *current* month; past months collapse
  // to full elapsed so projection == actual.
  const now = nowInTz(timezone);
  const isThisMonth = currentMonthKey(timezone) === month;
  const refDate = isThisMonth ? now : start;
  const daysInMonth = daysInMonthOf(refDate);
  const daysElapsed = isThisMonth ? dayOfMonth(now) : daysInMonth;

  return {
    month,
    summary,
    plan,
    status,
    recent,
    daysElapsed,
    daysInMonth,
  };
}
