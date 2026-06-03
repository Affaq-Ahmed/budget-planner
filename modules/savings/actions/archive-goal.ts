"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { archiveSavingsGoalSchema } from "../schemas";

export type ArchiveGoalResult = { ok: true } | { error: string };

// "Mark complete" is implemented as archive — the goal is preserved for
// history but disappears from the active list (§8.7).
export async function archiveSavingsGoal(
  input: unknown,
): Promise<ArchiveGoalResult> {
  const parsed = archiveSavingsGoalSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const sb = await createSupabaseServerClient();
  const { error } = await sb
    .from("savings_goals")
    .update({ archived: true })
    .eq("id", parsed.data.id);

  if (error) return { error: error.message };

  revalidatePath("/savings");
  return { ok: true };
}
