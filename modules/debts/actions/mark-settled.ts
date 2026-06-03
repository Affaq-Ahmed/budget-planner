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
