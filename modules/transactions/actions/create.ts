"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { transactionSchema } from "../schemas";

export type TransactionActionResult =
  | { ok: true; id: string }
  | { error: string };

// Upsert on (user_id, client_id) so the offline outbox (Phase 9) can retry
// the same client_id without creating duplicates (§10.3).
export async function createTransaction(
  input: unknown,
): Promise<TransactionActionResult> {
  const parsed = transactionSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const sb = await createSupabaseServerClient();
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) return { error: "Not signed in" };

  const row = {
    user_id: user.id,
    type: parsed.data.type,
    amount_cents: Number(parsed.data.amountCents),
    occurred_on: parsed.data.occurredOn,
    category_id: parsed.data.categoryId ?? null,
    account_id: parsed.data.accountId ?? null,
    note: parsed.data.note?.trim() || null,
    payment_method: parsed.data.paymentMethod?.trim() || null,
    client_id: parsed.data.clientId ?? null,
  };

  // Idempotent only when client_id is present: upsert on the
  // (user_id, client_id) unique index so the offline outbox can replay the
  // same client_id without duplicating. Without a client_id we plain insert
  // (NULL client_ids are distinct, so there is nothing to conflict on).
  const query = parsed.data.clientId
    ? sb
        .from("transactions")
        .upsert(row, { onConflict: "user_id,client_id" })
        .select("id")
        .single()
    : sb.from("transactions").insert(row).select("id").single();

  const { data, error } = await query;
  if (error) return { error: error.message };

  revalidatePath("/transactions");
  revalidatePath("/dashboard");
  return { ok: true, id: data.id };
}
