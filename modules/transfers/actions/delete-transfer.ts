"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { deleteTransferSchema } from "../schemas";

export type DeleteTransferResult = { ok: true } | { error: string };

export async function deleteTransfer(
  input: unknown,
): Promise<DeleteTransferResult> {
  const parsed = deleteTransferSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const sb = await createSupabaseServerClient();
  const { error } = await sb
    .from("transfers")
    .delete()
    .eq("id", parsed.data.id);
  if (error) return { error: error.message };

  revalidatePath("/accounts");
  revalidatePath("/dashboard");
  return { ok: true };
}
