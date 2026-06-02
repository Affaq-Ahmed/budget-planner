import { createSupabaseServerClient } from "@/lib/supabase/server";
import { filterSchema, type TransactionFilter } from "../schemas";
import type { TransactionWithLabels, TransactionsPage } from "./types";
import type { TransactionType } from "@/types/enums";

export const PAGE_SIZE = 20;

interface ListParams {
  filter?: TransactionFilter;
  offset?: number;
  limit?: number;
}

// Returns the next page of transactions joined with their category and
// account labels. Offset-based — easier to wire to TanStack
// useInfiniteQuery; keyset pagination is a Phase-10 polish.
export async function getTransactions({
  filter,
  offset = 0,
  limit = PAGE_SIZE,
}: ListParams = {}): Promise<TransactionsPage> {
  const parsed = filter
    ? filterSchema.parse(filter)
    : ({} as TransactionFilter);
  const sb = await createSupabaseServerClient();

  let query = sb
    .from("transactions")
    .select(
      `
      id, type, amount_cents, occurred_on, note, payment_method, client_id,
      account_id, category_id,
      categories ( name, color, icon ),
      accounts ( name )
    `,
    )
    .order("occurred_on", { ascending: false })
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (parsed.types && parsed.types.length > 0) {
    query = query.in("type", parsed.types);
  }
  if (parsed.categoryId) query = query.eq("category_id", parsed.categoryId);
  if (parsed.accountId) query = query.eq("account_id", parsed.accountId);
  if (parsed.from) query = query.gte("occurred_on", parsed.from);
  if (parsed.to) query = query.lte("occurred_on", parsed.to);
  if (parsed.q && parsed.q.length > 0)
    query = query.ilike("note", `%${parsed.q}%`);

  const { data, error } = await query;
  if (error) throw new Error(error.message);

  const rows: TransactionWithLabels[] = (data ?? []).map((r) => {
    const category = Array.isArray(r.categories)
      ? r.categories[0]
      : r.categories;
    const account = Array.isArray(r.accounts) ? r.accounts[0] : r.accounts;
    return {
      id: r.id,
      type: r.type as TransactionType,
      amount_cents: r.amount_cents,
      occurred_on: r.occurred_on,
      note: r.note,
      payment_method: r.payment_method,
      client_id: r.client_id,
      account_id: r.account_id,
      category_id: r.category_id,
      category_name: category?.name ?? null,
      category_color: category?.color ?? null,
      category_icon: category?.icon ?? null,
      account_name: account?.name ?? null,
    };
  });

  const nextOffset = rows.length === limit ? offset + limit : null;
  return { rows, nextOffset, totalSoFar: offset + rows.length };
}
