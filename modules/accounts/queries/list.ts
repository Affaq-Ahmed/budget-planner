import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Tables } from "@/lib/supabase/types";
import type { AccountType, DebtKind, TransactionType } from "@/types/enums";

export type AccountRow = Tables<"accounts">;

export interface AccountWithBalance extends AccountRow {
  type: AccountType;
  balance_cents: number;
}

// Account balance — the single source of truth, folding every balance-affecting
// ledger together (§8.9):
//   opening
//     + Σ(income + saving) − Σ(expense + debt)        [transactions]
//     + Σ(transfers in)    − Σ(transfers out)          [transfers]
//     − Σ(i_owe payments)  + Σ(owed_to_me repayments)  [account-linked debt_payments]
// Transfers and debt payments deliberately never touch income/expense/budget
// reporting — they are balance-sheet movements only.
export async function getAccountsWithBalance(): Promise<AccountWithBalance[]> {
  const sb = await createSupabaseServerClient();

  const [
    { data: accounts, error: accErr },
    { data: txns, error: txnErr },
    { data: transfers, error: trErr },
    { data: debtPays, error: dpErr },
  ] = await Promise.all([
    sb
      .from("accounts")
      .select("*")
      .eq("archived", false)
      .order("name", { ascending: true }),
    sb
      .from("transactions")
      .select("account_id, type, amount_cents")
      .not("account_id", "is", null),
    sb.from("transfers").select("from_account_id, to_account_id, amount_cents"),
    sb
      .from("debt_payments")
      .select("account_id, amount_cents, debts ( kind )")
      .not("account_id", "is", null),
  ]);

  if (accErr) throw new Error(accErr.message);
  if (txnErr) throw new Error(txnErr.message);
  if (trErr) throw new Error(trErr.message);
  if (dpErr) throw new Error(dpErr.message);

  const deltas = new Map<string, number>();
  const add = (accountId: string | null, amount: number) => {
    if (!accountId) return;
    deltas.set(accountId, (deltas.get(accountId) ?? 0) + amount);
  };

  for (const row of txns ?? []) {
    const type = row.type as TransactionType;
    const sign = type === "income" || type === "saving" ? 1 : -1;
    add(row.account_id, sign * row.amount_cents);
  }

  for (const row of transfers ?? []) {
    add(row.from_account_id, -row.amount_cents);
    add(row.to_account_id, row.amount_cents);
  }

  for (const row of debtPays ?? []) {
    const debt = Array.isArray(row.debts) ? row.debts[0] : row.debts;
    const kind = debt?.kind as DebtKind | undefined;
    if (!kind) continue;
    // Paying down what you owe leaves the account; a repayment of what you're
    // owed lands in it.
    const sign = kind === "i_owe" ? -1 : 1;
    add(row.account_id, sign * row.amount_cents);
  }

  return (accounts ?? []).map((a) => ({
    ...a,
    type: a.type as AccountType,
    balance_cents: a.opening_balance_cents + (deltas.get(a.id) ?? 0),
  }));
}
