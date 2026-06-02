import { format, lastDayOfMonth, subDays, subMonths } from "date-fns";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { currentMonthKey, nowInTz } from "@/lib/dates";
import { getBudgetStatus } from "@/modules/budgets/server";
import type {
  AnalyticsData,
  CategoryBreakdownRow,
  DailySpendPoint,
  InsightSet,
  MonthSummaryRangeRow,
} from "./types";

// Loads everything /analytics shows for all view modes (daily/weekly/monthly).
// View-switching is then a pure client transform of these arrays.
export async function getAnalyticsData(
  timezone: string,
): Promise<AnalyticsData> {
  const sb = await createSupabaseServerClient();
  const now = nowInTz(timezone);
  const month = currentMonthKey(timezone);

  const today = format(now, "yyyy-MM-dd");
  const ninetyAgo = format(subDays(now, 90), "yyyy-MM-dd");
  const twelveMonthsAgo = format(subMonths(now, 11), "yyyy-MM-01");

  const [dailyRes, rangeRes, breakdownRes, largestExpenseRes, budgetStatus] =
    await Promise.all([
      sb.rpc("get_daily_spend", { p_from: ninetyAgo, p_to: today }),
      sb.rpc("get_month_summary_range", {
        p_from: twelveMonthsAgo,
        p_to: format(lastDayOfMonth(now), "yyyy-MM-dd"),
      }),
      sb.rpc("get_category_breakdown", { p_month: month, p_type: "expense" }),
      sb
        .from("transactions")
        .select("amount_cents, occurred_on, note")
        .eq("type", "expense")
        .gte("occurred_on", ninetyAgo)
        .lte("occurred_on", today)
        .order("amount_cents", { ascending: false })
        .limit(1),
      getBudgetStatus(month),
    ]);

  if (dailyRes.error) throw new Error(dailyRes.error.message);
  if (rangeRes.error) throw new Error(rangeRes.error.message);
  if (breakdownRes.error) throw new Error(breakdownRes.error.message);
  if (largestExpenseRes.error) throw new Error(largestExpenseRes.error.message);

  const dailySpend: DailySpendPoint[] = (dailyRes.data ?? []).map((r) => ({
    day: r.day,
    amount_cents: r.amount_cents,
  }));

  const monthRange: MonthSummaryRangeRow[] = (rangeRes.data ?? []).map((r) => ({
    month: r.month,
    expected_income_cents: r.expected_income_cents,
    income_cents: r.income_cents,
    expense_cents: r.expense_cents,
    explicit_saving_cents: r.explicit_saving_cents,
    total_budget_cents: r.total_budget_cents,
    underspend_cents: r.underspend_cents,
  }));

  const breakdown: CategoryBreakdownRow[] = (breakdownRes.data ?? []).map(
    (r) => ({
      category_id: r.category_id,
      category_name: r.category_name,
      category_color: r.category_color,
      amount_cents: r.amount_cents,
    }),
  );

  // Insights computed from the data above. Cheap server-side aggregations.
  const totalThisMonthExpense = breakdown.reduce(
    (s, r) => s + r.amount_cents,
    0,
  );
  const top =
    breakdown.length > 0
      ? breakdown.reduce((a, b) => (a.amount_cents > b.amount_cents ? a : b))
      : null;

  const thisMonthRow = monthRange.find((r) => r.month === month);
  const savingRate =
    thisMonthRow && thisMonthRow.income_cents > 0
      ? (thisMonthRow.explicit_saving_cents + thisMonthRow.underspend_cents) /
        thisMonthRow.income_cents
      : null;

  const bestUnderspendRow =
    budgetStatus.length > 0
      ? budgetStatus
          .filter((r) => r.budget_cents > 0)
          .reduce<{ id: string; name: string; amount: number } | null>(
            (best, row) => {
              const u = Math.max(row.budget_cents - row.spent_cents, 0);
              if (u <= 0) return best;
              if (!best || u > best.amount)
                return {
                  id: row.category_id,
                  name: row.category_name,
                  amount: u,
                };
              return best;
            },
            null,
          )
      : null;

  const largestExpense = (() => {
    const row = largestExpenseRes.data?.[0];
    if (!row) return null;
    return {
      amount_cents: row.amount_cents,
      date: row.occurred_on,
      note: row.note,
    };
  })();

  const insights: InsightSet = {
    topCategory: top
      ? {
          name: top.category_name,
          share:
            totalThisMonthExpense > 0
              ? top.amount_cents / totalThisMonthExpense
              : 0,
          amountCents: top.amount_cents,
        }
      : null,
    largestExpense,
    savingRate,
    bestUnderspend: bestUnderspendRow
      ? {
          name: bestUnderspendRow.name,
          amount_cents: bestUnderspendRow.amount,
        }
      : null,
  };

  return {
    month,
    monthRange,
    dailySpend,
    breakdown,
    budgetStatus,
    insights,
  };
}
