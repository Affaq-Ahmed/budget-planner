"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { updateCategorySchema } from "../schemas";
import type { CategoryActionResult } from "./create";

export async function updateCategory(
  input: unknown,
): Promise<CategoryActionResult> {
  const parsed = updateCategorySchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const sb = await createSupabaseServerClient();
  const { error } = await sb
    .from("categories")
    .update({
      name: parsed.data.name,
      type: parsed.data.type,
      color: parsed.data.color,
      icon: parsed.data.icon,
    })
    .eq("id", parsed.data.id);

  if (error) return { error: error.message };

  revalidatePath("/categories");
  revalidatePath(`/categories/${parsed.data.id}`);
  return { ok: true, id: parsed.data.id };
}
