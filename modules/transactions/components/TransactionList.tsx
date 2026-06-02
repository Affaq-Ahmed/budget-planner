"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { format, isToday, isYesterday, parseISO, startOfDay } from "date-fns";
import { ArrowRightLeft } from "lucide-react";
import { EmptyState } from "@/components/feedback/empty-state";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/hooks/use-toast";
import { deleteTransaction } from "../actions/delete";
import { createTransaction } from "../actions/create";
import { TransactionRow } from "./TransactionRow";
import type { TransactionFilter } from "../schemas";
import type { TransactionWithLabels, TransactionsPage } from "../queries/types";

interface TransactionListProps {
  initialPage: TransactionsPage;
  filter: TransactionFilter;
  currency: string;
  locale: string;
  fetcher: (params: {
    filter: TransactionFilter;
    offset: number;
  }) => Promise<TransactionsPage>;
}

function dayLabel(occurredOn: string) {
  const d = parseISO(occurredOn);
  if (isToday(d)) return "Today";
  if (isYesterday(d)) return "Yesterday";
  return format(d, "EEEE, MMM d, yyyy");
}

export function TransactionList({
  initialPage,
  filter,
  currency,
  locale,
  fetcher,
}: TransactionListProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const sentinelRef = React.useRef<HTMLDivElement | null>(null);

  // Stable key so filter changes invalidate the cache.
  const queryKey = React.useMemo(
    () => ["transactions", filter] as const,
    [filter],
  );

  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isError,
    refetch,
  } = useInfiniteQuery({
    queryKey,
    initialPageParam: 0,
    queryFn: ({ pageParam }) => fetcher({ filter, offset: pageParam }),
    initialData: { pages: [initialPage], pageParams: [0] },
    getNextPageParam: (last) => last.nextOffset ?? undefined,
  });

  // Auto-load the next page when sentinel scrolls into view.
  React.useEffect(() => {
    const node = sentinelRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && hasNextPage && !isFetchingNextPage) {
          fetchNextPage();
        }
      },
      { rootMargin: "200px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const rows = React.useMemo(
    () => (data?.pages ?? []).flatMap((p) => p.rows),
    [data],
  );

  async function handleDelete(tx: TransactionWithLabels) {
    // Optimistically drop it from every cached infinite-query page.
    queryClient.setQueriesData<{
      pages: TransactionsPage[];
      pageParams: number[];
    }>({ queryKey: ["transactions"] }, (old) => {
      if (!old) return old;
      return {
        ...old,
        pages: old.pages.map((p) => ({
          ...p,
          rows: p.rows.filter((r) => r.id !== tx.id),
        })),
      };
    });

    const result = await deleteTransaction({ id: tx.id });
    if ("error" in result) {
      toast.error(`Couldn't delete: ${result.error}`);
      queryClient.invalidateQueries({ queryKey: ["transactions"] });
      return;
    }

    toast.success("Transaction deleted", {
      action: {
        label: "Undo",
        onClick: async () => {
          // Re-create with the original id so revalidation reconciles.
          const restore = await createTransaction({
            id: tx.id,
            clientId: tx.client_id ?? crypto.randomUUID(),
            type: tx.type,
            amountCents: String(tx.amount_cents),
            occurredOn: tx.occurred_on,
            categoryId: tx.category_id,
            accountId: tx.account_id,
            note: tx.note,
            paymentMethod: tx.payment_method,
          });
          if ("error" in restore) {
            toast.error("Could not restore");
          } else {
            queryClient.invalidateQueries({ queryKey: ["transactions"] });
            router.refresh();
          }
        },
      },
    });
    router.refresh();
  }

  if (isError) {
    return (
      <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-6 text-sm text-destructive">
        Couldn&apos;t load transactions.{" "}
        <Button
          size="sm"
          variant="outline"
          onClick={() => refetch()}
          className="ml-2"
        >
          Retry
        </Button>
      </div>
    );
  }

  if (rows.length === 0) {
    return (
      <EmptyState
        icon={ArrowRightLeft}
        title="No transactions match"
        description="Try clearing filters, or log your first transaction with the FAB."
      />
    );
  }

  // Group rows by day for the date headings.
  const grouped: { day: string; key: string; rows: TransactionWithLabels[] }[] =
    [];
  for (const r of rows) {
    const key = format(startOfDay(parseISO(r.occurred_on)), "yyyy-MM-dd");
    const last = grouped[grouped.length - 1];
    if (last && last.key === key) {
      last.rows.push(r);
    } else {
      grouped.push({ day: dayLabel(r.occurred_on), key, rows: [r] });
    }
  }

  return (
    <div className="space-y-6">
      {grouped.map((group) => (
        <section key={group.key} aria-labelledby={`day-${group.key}`}>
          <h2
            id={`day-${group.key}`}
            className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground"
          >
            {group.day}
          </h2>
          <ul className="divide-y rounded-lg border bg-card px-3">
            {group.rows.map((tx) => (
              <TransactionRow
                key={tx.id}
                transaction={tx}
                currency={currency}
                locale={locale}
                onDelete={handleDelete}
              />
            ))}
          </ul>
        </section>
      ))}
      <div ref={sentinelRef} aria-hidden className="h-1" />
      {isFetchingNextPage && (
        <div className="space-y-2">
          <Skeleton className="h-14" />
          <Skeleton className="h-14" />
        </div>
      )}
      {!hasNextPage && rows.length > 0 && (
        <p className="pb-2 text-center text-xs text-muted-foreground">
          That&apos;s everything.
        </p>
      )}
    </div>
  );
}
