"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { updateSavingsGoalSchema } from "../schemas";
import type { SavingsGoalActionResult } from "./create-goal";

export async function updateSavingsGoal(
  input: unknown,
): Promise<SavingsGoalActionResult> {
  const parsed = updateSavingsGoalSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const sb = await createSupabaseServerClient();
  const { error } = await sb
    .from("savings_goals")
    .update({
      name: parsed.data.name,
      target_amount_cents: Number(parsed.data.targetAmountCents),
      target_date: parsed.data.targetDate ?? null,
      category_id: parsed.data.categoryId ?? null,
    })
    .eq("id", parsed.data.id);

  if (error) return { error: error.message };

  revalidatePath("/savings");
  return { ok: true, id: parsed.data.id };
}
