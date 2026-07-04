import { differenceInCalendarDays, parseISO } from "date-fns";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { DebtKind } from "@/types/enums";
import type { DebtWithRemaining } from "./types";

// Lightweight option shape for the "apply to a tracked debt" picker in the
// transaction form.
export interface DebtOption {
  id: string;
  counterparty: string;
  kind: DebtKind;
  remaining_cents: number;
}

// Unsettled debts with a positive remaining balance — candidates for a payment.
export async function getOpenDebtOptions(): Promise<DebtOption[]> {
  const debts = await getDebtsWithRemaining();
  return debts
    .filter((d) => d.status !== "settled" && d.remaining_cents > 0)
    .map((d) => ({
      id: d.id,
      counterparty: d.counterparty,
      kind: d.kind,
      remaining_cents: d.remaining_cents,
    }));
}

function deriveStatus(args: {
  settled_at: string | null;
  remaining_cents: number;
  due_date: string | null;
}): DebtWithRemaining["status"] {
  if (args.settled_at || args.remaining_cents <= 0) return "settled";
  if (args.due_date) {
    const days = differenceInCalendarDays(parseISO(args.due_date), new Date());
    if (days < 0) return "overdue";
    if (days <= 7) return "due_soon";
  }
  return "active";
}

export async function getDebtsWithRemaining(): Promise<DebtWithRemaining[]> {
  const sb = await createSupabaseServerClient();

  // Payments are debt-linked transactions (transactions.debt_id); each reduces
  // the debt's remaining regardless of its type (debt for i_owe, income for
  // owed_to_me repayments).
  const [debtsRes, paymentsRes] = await Promise.all([
    sb.from("debts").select("*").order("created_at", { ascending: false }),
    sb
      .from("transactions")
      .select("debt_id, amount_cents")
      .not("debt_id", "is", null),
  ]);

  if (debtsRes.error) throw new Error(debtsRes.error.message);
  if (paymentsRes.error) throw new Error(paymentsRes.error.message);

  const paidByDebt = new Map<string, number>();
  for (const p of paymentsRes.data ?? []) {
    if (!p.debt_id) continue;
    paidByDebt.set(
      p.debt_id,
      (paidByDebt.get(p.debt_id) ?? 0) + p.amount_cents,
    );
  }

  return (debtsRes.data ?? []).map((d) => {
    const paid_cents = paidByDebt.get(d.id) ?? 0;
    const remaining_cents = Math.max(d.principal_cents - paid_cents, 0);
    return {
      id: d.id,
      kind: d.kind as DebtKind,
      counterparty: d.counterparty,
      principal_cents: d.principal_cents,
      due_date: d.due_date,
      note: d.note,
      settled_at: d.settled_at,
      paid_cents,
      remaining_cents,
      status: deriveStatus({
        settled_at: d.settled_at,
        remaining_cents,
        due_date: d.due_date,
      }),
    };
  });
}
