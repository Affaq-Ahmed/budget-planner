"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { deleteTransactionSchema } from "../schemas";

export type DeleteTransactionResult = { ok: true } | { error: string };

export async function deleteTransaction(
  input: unknown,
): Promise<DeleteTransactionResult> {
  const parsed = deleteTransactionSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const sb = await createSupabaseServerClient();

  // Deleting a debt-linked payment raises the debt's remaining — /debts must
  // be revalidated too, so look the row up before it's gone.
  const { data: existing } = await sb
    .from("transactions")
    .select("debt_id")
    .eq("id", parsed.data.id)
    .maybeSingle();

  const { error } = await sb
    .from("transactions")
    .delete()
    .eq("id", parsed.data.id);

  if (error) return { error: error.message };

  revalidatePath("/transactions");
  revalidatePath("/dashboard");
  revalidatePath("/accounts");
  if (existing?.debt_id) revalidatePath("/debts");
  return { ok: true };
}
