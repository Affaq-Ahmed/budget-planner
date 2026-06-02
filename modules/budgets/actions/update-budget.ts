"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { updateBudgetSchema } from "../schemas";

export type UpdateBudgetResult = { ok: true } | { error: string };

// Inline budget edit on /budgets — upserts one (user, category, month)
// row. Negative amounts are rejected by the DB CHECK; we re-validate the
// floor here to surface a friendlier message.
export async function updateBudget(
  input: unknown,
): Promise<UpdateBudgetResult> {
  const parsed = updateBudgetSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  const cents = Number(parsed.data.amountCents);
  if (cents < 0) return { error: "Budgets can't be negative" };

  const sb = await createSupabaseServerClient();
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) return { error: "Not signed in" };

  const { error } = await sb.from("budgets").upsert(
    {
      user_id: user.id,
      category_id: parsed.data.categoryId,
      month: parsed.data.month,
      amount_cents: cents,
    },
    { onConflict: "user_id,category_id,month" },
  );

  if (error) return { error: error.message };

  revalidatePath("/budgets");
  revalidatePath("/dashboard");
  revalidatePath(`/categories/${parsed.data.categoryId}`);
  return { ok: true };
}
