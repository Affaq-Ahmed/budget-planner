import { PageHeader } from "@/components/layout/page-header";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { BudgetsView } from "@/modules/budgets";
import {
  getBudgetStatus,
  getMonthlyPlan,
  getMonthTotals,
} from "@/modules/budgets/server";
import {
  currentMonthKey,
  daysInMonthOf,
  dayOfMonth,
  nowInTz,
  parseMonth,
} from "@/lib/dates";

interface PageProps {
  searchParams: Promise<{ month?: string }>;
}

export default async function BudgetsPage({ searchParams }: PageProps) {
  const sp = await searchParams;

  const sb = await createSupabaseServerClient();
  const {
    data: { user },
  } = await sb.auth.getUser();
  const { data: profile } = await sb
    .from("profiles")
    .select("currency, locale, timezone")
    .eq("id", user!.id)
    .maybeSingle();

  const timezone = profile?.timezone ?? "UTC";
  const month = /^\d{4}-\d{2}-01$/.test(sp.month ?? "")
    ? sp.month!
    : currentMonthKey(timezone);

  const [plan, status, totals] = await Promise.all([
    getMonthlyPlan(month),
    getBudgetStatus(month),
    getMonthTotals(month),
  ]);

  // Project on whatever month we're showing — but only treat the current
  // month as "in progress"; past/future months use full elapsed/no elapsed
  // so projection collapses to the actual.
  const now = nowInTz(timezone);
  const isThisMonth = currentMonthKey(timezone) === month;
  const refDate = isThisMonth ? now : parseMonth(month);
  const daysInMonth = daysInMonthOf(refDate);
  const daysElapsed = isThisMonth ? dayOfMonth(now) : daysInMonth;

  return (
    <div>
      <PageHeader
        title="Budgets"
        description="Plan the month, then watch projections track reality."
      />
      <BudgetsView
        initialMonth={month}
        plan={plan}
        status={status}
        totals={totals}
        daysElapsed={daysElapsed}
        daysInMonth={daysInMonth}
        currency={profile?.currency ?? "USD"}
        locale={profile?.locale ?? "en-US"}
        maxMonth={currentMonthKey(timezone)}
      />
    </div>
  );
}
