"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { updateAccountSchema } from "../schemas";
import type { AccountActionResult } from "./create";

export async function updateAccount(
  input: unknown,
): Promise<AccountActionResult> {
  const parsed = updateAccountSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const sb = await createSupabaseServerClient();
  const { error } = await sb
    .from("accounts")
    .update({
      name: parsed.data.name,
      type: parsed.data.type,
      opening_balance_cents: Number(parsed.data.openingBalanceCents),
    })
    .eq("id", parsed.data.id);

  if (error) return { error: error.message };

  revalidatePath("/accounts");
  return { ok: true, id: parsed.data.id };
}
