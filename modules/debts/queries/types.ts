import type { Tables } from "@/lib/supabase/types";
import type { DebtKind } from "@/types/enums";

export type DebtRow = Tables<"debts">;
export type DebtPaymentRow = Tables<"debt_payments">;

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

export interface DebtDetail extends DebtWithRemaining {
  payments: DebtPaymentRow[];
}
