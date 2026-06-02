"use server";

import { getTransactions } from "../queries/list";
import type { TransactionFilter } from "../schemas";
import type { TransactionsPage } from "../queries/types";

// Thin server-action wrapper so the client useInfiniteQuery hook can fetch
// additional pages without exposing raw Supabase calls.
export async function fetchTransactionsPage(input: {
  filter: TransactionFilter;
  offset: number;
}): Promise<TransactionsPage> {
  return getTransactions(input);
}
