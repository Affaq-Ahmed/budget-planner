"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { archiveCategorySchema } from "../schemas";

export type ArchiveResult = { ok: true } | { error: string };

// Archive (soft-delete) — never hard-delete, because transactions may
// reference the row and the user should keep their history readable. The
// edit dialog explains this behavior; the UI never offers a destructive
// delete on categories.
export async function archiveCategory(input: unknown): Promise<ArchiveResult> {
  const parsed = archiveCategorySchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const sb = await createSupabaseServerClient();
  const { error } = await sb
    .from("categories")
    .update({ archived: true })
    .eq("id", parsed.data.id);

  if (error) return { error: error.message };

  revalidatePath("/categories");
  revalidatePath(`/categories/${parsed.data.id}`);
  return { ok: true };
}
