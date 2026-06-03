import { format, lastDayOfMonth, parseISO } from "date-fns";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { currentMonthKey } from "@/lib/dates";
import type { SavingsSummary } from "./types";

export async function getSavingsSummary(
  timezone: string,
): Promise<SavingsSummary> {
  const sb = await createSupabaseServerClient();
  const month = currentMonthKey(timezone);
  const start = month;
  const end = format(lastDayOfMonth(parseISO(month)), "yyyy-MM-dd");

  const [thisMonthRes, allTimeRes] = await Promise.all([
    sb
      .from("transactions")
      .select("amount_cents")
      .eq("type", "saving")
      .gte("occurred_on", start)
      .lte("occurred_on", end),
    sb.from("transactions").select("amount_cents").eq("type", "saving"),
  ]);

  if (thisMonthRes.error) throw new Error(thisMonthRes.error.message);
  if (allTimeRes.error) throw new Error(allTimeRes.error.message);

  return {
    thisMonthCents: (thisMonthRes.data ?? []).reduce(
      (s, r) => s + r.amount_cents,
      0,
    ),
    allTimeCents: (allTimeRes.data ?? []).reduce(
      (s, r) => s + r.amount_cents,
      0,
    ),
  };
}
