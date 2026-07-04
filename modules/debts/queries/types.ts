import type { Tables } from "@/lib/supabase/types";
import type { DebtKind } from "@/types/enums";

export type DebtRow = Tables<"debts">;

export interface DebtWithRemaining {
  id: string;
  kind: DebtKind;
  counterparty: string;
  principal_cents: number;
  due_date: string | null;
  note: string | null;
  settled_at: string | null;
  paid_cents: number;
  remaining_cents: number;
  // Derived status:
  //   settled: settled_at != null OR remaining <= 0
  //   overdue: not settled AND due_date < today
  //   due_soon: not settled AND due_date within 7 days
  //   active: anything else
  status: "settled" | "overdue" | "due_soon" | "active";
}

// Payments are debt-linked transactions (transactions.debt_id) since
// decision 0005; the standalone debt_payments ledger is gone.
export interface DebtDetail extends DebtWithRemaining {
  payments: Pick<
    Tables<"transactions">,
    "id" | "amount_cents" | "occurred_on" | "note" | "account_id" | "type"
  >[];
}
