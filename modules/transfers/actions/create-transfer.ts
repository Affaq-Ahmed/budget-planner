"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { transferSchema } from "../schemas";

export type TransferActionResult = { ok: true; id: string } | { error: string };

// Records a money move between two of the user's own accounts. Upserts on
// (user_id, client_id) so a double-submit is idempotent (the unique index is
// non-partial — see the transactions ON CONFLICT fix).
export async function createTransfer(
  input: unknown,
): Promise<TransferActionResult> {
  const parsed = transferSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const sb = await createSupabaseServerClient();
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) return { error: "Not signed in" };

  // Both endpoints must be the caller's own active accounts. The RLS-scoped
  // select doubles as the ownership check (mirrors the DB-side
  // validate_transfer_refs trigger with a friendlier message).
  const { data: endpoints, error: accErr } = await sb
    .from("accounts")
    .select("id, archived")
    .in("id", [parsed.data.fromAccountId, parsed.data.toAccountId]);
  if (accErr) return { error: accErr.message };
  if ((endpoints ?? []).length !== 2) return { error: "Account not found" };
  if (endpoints!.some((a) => a.archived)) {
    return { error: "One of those accounts is archived — pick another" };
  }

  const row = {
    user_id: user.id,
    from_account_id: parsed.data.fromAccountId,
    to_account_id: parsed.data.toAccountId,
    amount_cents: Number(parsed.data.amountCents),
    occurred_on: parsed.data.occurredOn,
    note: parsed.data.note?.trim() || null,
    client_id: parsed.data.clientId ?? null,
  };

  const query = parsed.data.clientId
    ? sb
        .from("transfers")
        .upsert(row, { onConflict: "user_id,client_id" })
        .select("id")
        .single()
    : sb.from("transfers").insert(row).select("id").single();

  const { data, error } = await query;
  if (error) return { error: error.message };

  revalidatePath("/accounts");
  revalidatePath("/dashboard");
  return { ok: true, id: data.id };
}
