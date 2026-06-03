"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { deleteDebtSchema } from "../schemas";

export type DeleteDebtResult = { ok: true } | { error: string };

// Hard delete — debt_payments cascade via the FK. The user explicitly asked
// to remove it (no implicit archive on debts; they're event records).
export async function deleteDebt(input: unknown): Promise<DeleteDebtResult> {
  const parsed = deleteDebtSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const sb = await createSupabaseServerClient();
  const { error } = await sb.from("debts").delete().eq("id", parsed.data.id);
  if (error) return { error: error.message };

  revalidatePath("/debts");
  return { ok: true };
}
