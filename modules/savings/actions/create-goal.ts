"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { savingsGoalSchema } from "../schemas";

export type SavingsGoalActionResult =
  | { ok: true; id: string }
  | { error: string };

export async function createSavingsGoal(
  input: unknown,
): Promise<SavingsGoalActionResult> {
  const parsed = savingsGoalSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const sb = await createSupabaseServerClient();
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) return { error: "Not signed in" };

  const { data, error } = await sb
    .from("savings_goals")
    .insert({
      user_id: user.id,
      name: parsed.data.name,
      target_amount_cents: Number(parsed.data.targetAmountCents),
      target_date: parsed.data.targetDate ?? null,
      category_id: parsed.data.categoryId ?? null,
    })
    .select("id")
    .single();

  if (error) return { error: error.message };

  revalidatePath("/savings");
  return { ok: true, id: data.id };
}
