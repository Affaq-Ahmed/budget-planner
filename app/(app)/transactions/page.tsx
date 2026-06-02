import { format, lastDayOfMonth, parseISO } from "date-fns";
import { PageHeader } from "@/components/layout/page-header";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  TransactionsView,
  type TransactionFilter,
} from "@/modules/transactions";
import {
  getTransactions,
  getTransactionFilterOptions,
} from "@/modules/transactions/server";
import { currentMonthKey } from "@/lib/dates";

interface PageProps {
  searchParams: Promise<{ month?: string }>;
}

export default async function TransactionsPage({ searchParams }: PageProps) {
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
  const start = parseISO(month);
  const initialFilter: TransactionFilter = {
    from: format(start, "yyyy-MM-dd"),
    to: format(lastDayOfMonth(start), "yyyy-MM-dd"),
  };

  const [initialPage, { categories, accounts }] = await Promise.all([
    getTransactions({ filter: initialFilter, offset: 0 }),
    getTransactionFilterOptions(),
  ]);

  return (
    <div>
      <PageHeader
        title="Transactions"
        description="Log income, expenses, savings, and debt movements."
      />
      <TransactionsView
        initialPage={initialPage}
        initialFilter={initialFilter}
        initialMonth={month}
        categories={categories}
        accounts={accounts}
        currency={profile?.currency ?? "USD"}
        locale={profile?.locale ?? "en-US"}
        timezone={timezone}
      />
    </div>
  );
}
