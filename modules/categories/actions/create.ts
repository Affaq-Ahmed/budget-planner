"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { categorySchema } from "../schemas";

export type CategoryActionResult = { ok: true; id: string } | { error: string };

export async function createCategory(
  input: unknown,
): Promise<CategoryActionResult> {
  const parsed = categorySchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const sb = await createSupabaseServerClient();
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) return { error: "Not signed in" };

  const { data, error } = await sb
    .from("categories")
    .insert({
      user_id: user.id,
      name: parsed.data.name,
      type: parsed.data.type,
      color: parsed.data.color,
      icon: parsed.data.icon,
    })
    .select("id")
    .single();

  if (error) return { error: error.message };

  revalidatePath("/categories");
  return { ok: true, id: data.id };
}
