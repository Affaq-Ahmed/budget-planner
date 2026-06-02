"use client";

import * as React from "react";
import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { MonthSwitcher } from "@/components/layout/month-switcher";
import { currentMonthKey, shiftMonth, type MonthDateString } from "@/lib/dates";
import { format, lastDayOfMonth, parseISO } from "date-fns";
import { FilterBar } from "./FilterBar";
import { TransactionList } from "./TransactionList";
import { useQuickAdd } from "./QuickAddSheet";
import { fetchTransactionsPage } from "../actions/fetch-page";
import type { TransactionsPage } from "../queries/types";
import type { TransactionFilter } from "../schemas";
import type { AccountOption, CategoryOption } from "../queries/filter-options";

interface TransactionsViewProps {
  initialPage: TransactionsPage;
  initialFilter: TransactionFilter;
  initialMonth: MonthDateString;
  categories: readonly CategoryOption[];
  accounts: readonly AccountOption[];
  currency: string;
  locale: string;
  timezone: string;
}

function monthBounds(month: MonthDateString): {
  from: string;
  to: string;
} {
  const start = parseISO(month);
  return {
    from: format(start, "yyyy-MM-dd"),
    to: format(lastDayOfMonth(start), "yyyy-MM-dd"),
  };
}

export function TransactionsView({
  initialPage,
  initialFilter,
  initialMonth,
  categories,
  accounts,
  currency,
  locale,
  timezone,
}: TransactionsViewProps) {
  const router = useRouter();
  const { open: openQuickAdd } = useQuickAdd();
  const [month, setMonth] = React.useState<MonthDateString>(initialMonth);

  // Track non-date filters separately; date range derives from the month.
  const [rest, setRest] = React.useState<TransactionFilter>(() => {
    const copy = { ...initialFilter };
    delete copy.from;
    delete copy.to;
    return copy;
  });

  const filter: TransactionFilter = React.useMemo(() => {
    const { from, to } = monthBounds(month);
    return { ...rest, from, to };
  }, [rest, month]);

  // Re-fetch the RSC tree when month/filter changes so initialPage matches.
  // The list itself re-queries via TanStack on filter change.
  function handleMonthChange(next: MonthDateString) {
    setMonth(next);
    router.refresh();
  }

  const currentMax = currentMonthKey(timezone);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <MonthSwitcher
          month={month}
          onChange={handleMonthChange}
          maxMonth={shiftMonth(currentMax, 1)}
        />
        <Button onClick={openQuickAdd} className="gap-2">
          <Plus className="h-4 w-4" />
          New transaction
        </Button>
      </div>

      <FilterBar
        value={rest}
        onChange={setRest}
        categories={categories}
        accounts={accounts}
      />

      <TransactionList
        initialPage={initialPage}
        filter={filter}
        currency={currency}
        locale={locale}
        fetcher={fetchTransactionsPage}
      />
    </div>
  );
}
