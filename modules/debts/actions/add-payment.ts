"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { debtPaymentSchema } from "../schemas";

export type AddPaymentResult = { ok: true; id: string } | { error: string };

// A debt payment IS a transaction linked to the debt (transactions.debt_id).
// Type/sign is derived from the debt's kind so the user never picks a direction:
//   i_owe      → 'debt'   (money out)
//   owed_to_me → 'income' (money received)
// This makes payments show in the transactions list and count in totals; the
// debt's remaining is computed from these debt-linked transactions.
export async function addDebtPayment(
  input: unknown,
): Promise<AddPaymentResult> {
  const parsed = debtPaymentSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const sb = await createSupabaseServerClient();
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) return { error: "Not signed in" };

  // Authoritative kind (RLS scopes this to the user's own debt).
  const { data: debt, error: debtErr } = await sb
    .from("debts")
    .select("kind, counterparty")
    .eq("id", parsed.data.debtId)
    .single();
  if (debtErr || !debt) return { error: debtErr?.message ?? "Debt not found" };

  const type = debt.kind === "i_owe" ? "debt" : "income";
  const note =
    parsed.data.note?.trim() ||
    (debt.kind === "i_owe"
      ? `Debt payment: ${debt.counterparty}`
      : `Debt repayment: ${debt.counterparty}`);

  const { data, error } = await sb
    .from("transactions")
    .insert({
      user_id: user.id,
      debt_id: parsed.data.debtId,
      type,
      amount_cents: Number(parsed.data.amountCents),
      occurred_on: parsed.data.paidOn,
      note,
      account_id: parsed.data.accountId ?? null,
    })
    .select("id")
    .single();

  if (error) return { error: error.message };

  revalidatePath("/debts");
  revalidatePath("/transactions");
  revalidatePath("/accounts");
  revalidatePath("/dashboard");
  return { ok: true, id: data.id };
}
