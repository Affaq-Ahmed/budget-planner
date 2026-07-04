"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { deleteDebtSchema } from "../schemas";

export type DeleteDebtResult = { ok: true } | { error: string };

// Hard delete — debt-linked payment transactions (transactions.debt_id) and any
// legacy debt_payments cascade via their FKs, so account balances adjust back.
// The user explicitly asked to remove debts (no implicit archive).
export async function deleteDebt(input: unknown): Promise<DeleteDebtResult> {
  const parsed = deleteDebtSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const sb = await createSupabaseServerClient();
  const { error } = await sb.from("debts").delete().eq("id", parsed.data.id);
  if (error) return { error: error.message };

  revalidatePath("/debts");
  // Deleting payment transactions changes balances and totals.
  revalidatePath("/transactions");
  revalidatePath("/accounts");
  revalidatePath("/dashboard");
  return { ok: true };
}
