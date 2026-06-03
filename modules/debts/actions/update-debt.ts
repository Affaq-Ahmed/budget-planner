"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { updateDebtSchema } from "../schemas";
import type { DebtActionResult } from "./create-debt";

export async function updateDebt(input: unknown): Promise<DebtActionResult> {
  const parsed = updateDebtSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const sb = await createSupabaseServerClient();
  const { error } = await sb
    .from("debts")
    .update({
      kind: parsed.data.kind,
      counterparty: parsed.data.counterparty,
      principal_cents: Number(parsed.data.principalCents),
      due_date: parsed.data.dueDate ?? null,
      note: parsed.data.note?.trim() || null,
    })
    .eq("id", parsed.data.id);

  if (error) return { error: error.message };

  revalidatePath("/debts");
  return { ok: true, id: parsed.data.id };
}
