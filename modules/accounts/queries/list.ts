import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Tables } from "@/lib/supabase/types";
import type { AccountType, TransactionType } from "@/types/enums";

export type AccountRow = Tables<"accounts">;

export interface AccountWithBalance extends AccountRow {
  type: AccountType;
  balance_cents: number;
}

// Account balance (§8.9):
//   opening + Σ(income + saving) − Σ(expense + debt)
// "saving" here is treated as money still in the account that was earmarked;
// it does not reduce the running balance. Adjust with v1.1 if the user shifts
// to a sweep model.
export async function getAccountsWithBalance(): Promise<AccountWithBalance[]> {
  const sb = await createSupabaseServerClient();

  const [{ data: accounts, error: accErr }, { data: txns, error: txnErr }] =
    await Promise.all([
      sb
        .from("accounts")
        .select("*")
        .eq("archived", false)
        .order("name", { ascending: true }),
      sb
        .from("transactions")
        .select("account_id, type, amount_cents")
        .not("account_id", "is", null),
    ]);

  if (accErr) throw new Error(accErr.message);
  if (txnErr) throw new Error(txnErr.message);

  const deltas = new Map<string, number>();
  for (const row of txns ?? []) {
    if (!row.account_id) continue;
    const type = row.type as TransactionType;
    const sign = type === "income" || type === "saving" ? 1 : -1;
    deltas.set(
      row.account_id,
      (deltas.get(row.account_id) ?? 0) + sign * row.amount_cents,
    );
  }

  return (accounts ?? []).map((a) => ({
    ...a,
    type: a.type as AccountType,
    balance_cents: a.opening_balance_cents + (deltas.get(a.id) ?? 0),
  }));
}
