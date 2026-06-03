"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { debtSchema } from "../schemas";

export type DebtActionResult = { ok: true; id: string } | { error: string };

export async function createDebt(input: unknown): Promise<DebtActionResult> {
  const parsed = debtSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const sb = await createSupabaseServerClient();
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) return { error: "Not signed in" };

  const { data, error } = await sb
    .from("debts")
    .insert({
      user_id: user.id,
      kind: parsed.data.kind,
      counterparty: parsed.data.counterparty,
      principal_cents: Number(parsed.data.principalCents),
      due_date: parsed.data.dueDate ?? null,
      note: parsed.data.note?.trim() || null,
    })
    .select("id")
    .single();

  if (error) return { error: error.message };

  revalidatePath("/debts");
  return { ok: true, id: data.id };
}
