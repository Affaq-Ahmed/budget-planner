import type { Tables } from "@/lib/supabase/types";
import type { TransactionType } from "@/types/enums";

export type TransactionRow = Tables<"transactions">;

// Row enriched with denormalised label fields used by the list UI so we
// avoid an N+1 fetch when rendering a date-grouped list.
export interface TransactionWithLabels {
  id: string;
  type: TransactionType;
  amount_cents: number;
  occurred_on: string;
  note: string | null;
  payment_method: string | null;
  client_id: string | null;
  account_id: string | null;
  category_id: string | null;
  account_name: string | null;
  category_name: string | null;
  category_color: string | null;
  category_icon: string | null;
}

export interface TransactionsPage {
  rows: TransactionWithLabels[];
  nextOffset: number | null;
  totalSoFar: number;
}
