"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { debtPaymentSchema } from "../schemas";

export type AddPaymentResult = { ok: true; id: string } | { error: string };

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

  const { data, error } = await sb
    .from("debt_payments")
    .insert({
      user_id: user.id,
      debt_id: parsed.data.debtId,
      amount_cents: Number(parsed.data.amountCents),
      paid_on: parsed.data.paidOn,
      note: parsed.data.note?.trim() || null,
      account_id: parsed.data.accountId ?? null,
    })
    .select("id")
    .single();

  if (error) return { error: error.message };

  revalidatePath("/debts");
  // A linked payment changes an account balance, so refresh those surfaces too.
  if (parsed.data.accountId) {
    revalidatePath("/accounts");
    revalidatePath("/dashboard");
  }
  return { ok: true, id: data.id };
}
