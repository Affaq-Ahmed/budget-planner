"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { archiveAccountSchema } from "../schemas";

export type ArchiveAccountResult = { ok: true } | { error: string };

export async function archiveAccount(
  input: unknown,
): Promise<ArchiveAccountResult> {
  const parsed = archiveAccountSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const sb = await createSupabaseServerClient();
  const { error } = await sb
    .from("accounts")
    .update({ archived: true })
    .eq("id", parsed.data.id);

  if (error) return { error: error.message };

  revalidatePath("/accounts");
  return { ok: true };
}
