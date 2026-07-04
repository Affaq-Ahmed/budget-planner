"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { markSettledSchema } from "../schemas";

export type MarkSettledResult = { ok: true } | { error: string };

export async function markDebtSettled(
  input: unknown,
): Promise<MarkSettledResult> {
  const parsed = markSettledSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const sb = await createSupabaseServerClient();

  // Settling with money still outstanding requires an explicit write-off,
  // otherwise the remaining balance silently disappears from the books.
  if (parsed.data.settled && !parsed.data.writeOffRemainder) {
    const [{ data: debt }, { data: paidRows }] = await Promise.all([
      sb
        .from("debts")
        .select("principal_cents")
        .eq("id", parsed.data.id)
        .maybeSingle(),
      sb
        .from("transactions")
        .select("amount_cents")
        .eq("debt_id", parsed.data.id),
    ]);
    if (!debt) return { error: "Debt not found" };

    const paid = (paidRows ?? []).reduce((sum, r) => sum + r.amount_cents, 0);
    const remaining = debt.principal_cents - paid;
    if (remaining > 0) {
      return {
        error: `This debt still has ${(remaining / 100).toFixed(2)} remaining — record the payment, or settle again to write it off`,
      };
    }
  }

  const { error } = await sb
    .from("debts")
    .update({
      settled_at: parsed.data.settled ? new Date().toISOString() : null,
    })
    .eq("id", parsed.data.id);

  if (error) return { error: error.message };

  revalidatePath("/debts");
  return { ok: true };
}
