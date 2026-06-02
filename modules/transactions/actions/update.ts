"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { updateTransactionSchema } from "../schemas";
import type { TransactionActionResult } from "./create";

export async function updateTransaction(
  input: unknown,
): Promise<TransactionActionResult> {
  const parsed = updateTransactionSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const sb = await createSupabaseServerClient();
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
  return { ok: true, id: parsed.data.id };
}
