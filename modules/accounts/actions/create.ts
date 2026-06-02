"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { accountSchema } from "../schemas";

export type AccountActionResult = { ok: true; id: string } | { error: string };

export async function createAccount(
  input: unknown,
): Promise<AccountActionResult> {
  const parsed = accountSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const sb = await createSupabaseServerClient();
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) return { error: "Not signed in" };

  // Supabase JS serialises bigint via toString. The DB column is bigint, so
  // pass the raw decimal string through.
  const { data, error } = await sb
    .from("accounts")
    .insert({
      user_id: user.id,
      name: parsed.data.name,
      type: parsed.data.type,
      opening_balance_cents: Number(parsed.data.openingBalanceCents),
    })
    .select("id")
    .single();

  if (error) return { error: error.message };

  revalidatePath("/accounts");
  return { ok: true, id: data.id };
}
