"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { updateTransactionSchema } from "../schemas";
import { validateTransactionRefs } from "./validate";
import type { TransactionActionResult } from "./create";

export async function updateTransaction(
  input: unknown,
): Promise<TransactionActionResult> {
  const parsed = updateTransactionSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const sb = await createSupabaseServerClient();

  const { data: existing, error: fetchError } = await sb
    .from("transactions")
    .select("type, debt_id, category_id, account_id")
    .eq("id", parsed.data.id)
    .maybeSingle();
  if (fetchError) return { error: fetchError.message };
  if (!existing) return { error: "Transaction not found" };

  // A debt-linked transaction's type is derived from the debt's kind
  // (i_owe → debt, owed_to_me → income); changing it would desync the
  // debt's remaining. Plain transactions can't become debt payments here —
  // that's addDebtPayment's job.
  if (existing.debt_id && parsed.data.type !== existing.type) {
    return { error: "This is a debt payment — its type can't be changed" };
  }
  if (!existing.debt_id && parsed.data.type === "debt") {
    return {
      error:
        "Debt payments must be applied to a tracked debt — delete this transaction and record a payment on the Debts page instead.",
    };
  }

  // Archived refs are only rejected when they *change* — an old row may
  // legitimately keep a since-archived category/account.
  const refError = await validateTransactionRefs(sb, {
    type: parsed.data.type,
    categoryId: parsed.data.categoryId ?? null,
    accountId: parsed.data.accountId ?? null,
    requireActive: {
      category: (parsed.data.categoryId ?? null) !== existing.category_id,
      account: (parsed.data.accountId ?? null) !== existing.account_id,
    },
  });
  if (refError) return { error: refError };

  const { error } = await sb
    .from("transactions")
    .update({
      type: parsed.data.type,
      amount_cents: Number(parsed.data.amountCents),
      occurred_on: parsed.data.occurredOn,
      category_id: parsed.data.categoryId ?? null,
      account_id: parsed.data.accountId ?? null,
      note: parsed.data.note?.trim() || null,
      payment_method: parsed.data.paymentMethod?.trim() || null,
    })
    .eq("id", parsed.data.id);

  if (error) return { error: error.message };

  revalidatePath("/transactions");
  revalidatePath(`/transactions/${parsed.data.id}`);
  revalidatePath("/dashboard");
  revalidatePath("/accounts");
  if (existing.debt_id) revalidatePath("/debts");
  return { ok: true, id: parsed.data.id };
}
