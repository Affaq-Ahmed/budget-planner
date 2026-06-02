import { format, lastDayOfMonth } from "date-fns";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { MonthSummaryRangeRow } from "./types";

// Months in a given year for /history. Drops months with no activity so the
// list doesn't show 12 empty cards for new users.
export async function getHistoryYear(
  year: number,
): Promise<MonthSummaryRangeRow[]> {
  const sb = await createSupabaseServerClient();
  const from = `${year}-01-01`;
  const to = format(lastDayOfMonth(new Date(year, 11, 1)), "yyyy-MM-dd");

  const { data, error } = await sb.rpc("get_month_summary_range", {
    p_from: from,
    p_to: to,
  });
  if (error) throw new Error(error.message);

  const rows: MonthSummaryRangeRow[] = (data ?? []).map((r) => ({
    month: r.month,
    expected_income_cents: r.expected_income_cents,
    income_cents: r.income_cents,
    expense_cents: r.expense_cents,
    explicit_saving_cents: r.explicit_saving_cents,
    total_budget_cents: r.total_budget_cents,
    underspend_cents: r.underspend_cents,
  }));

  // Filter out months with no transactions and no plan — empty cards add
  // noise to the archive.
  return rows.filter(
    (r) =>
      r.income_cents +
        r.expense_cents +
        r.explicit_saving_cents +
        r.expected_income_cents +
        r.total_budget_cents >
      0,
  );
}

// Year boundaries for the year switcher — earliest year with activity to
// the current year.
export async function getHistoryAvailableYears(): Promise<number[]> {
  const sb = await createSupabaseServerClient();
  const { data, error } = await sb
    .from("transactions")
    .select("occurred_on")
    .order("occurred_on", { ascending: true })
    .limit(1);
  if (error) throw new Error(error.message);

  const currentYear = new Date().getUTCFullYear();
  const earliest = data?.[0]?.occurred_on
    ? new Date(data[0].occurred_on).getUTCFullYear()
    : currentYear;
  const out: number[] = [];
  for (let y = currentYear; y >= earliest; y--) out.push(y);
  return out;
}
