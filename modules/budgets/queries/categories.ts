import { createSupabaseServerClient } from "@/lib/supabase/server";

export interface ExpenseCategoryOption {
  id: string;
  name: string;
  color: string;
  icon: string;
}

// Active expense categories — what /budgets and the setup wizard iterate.
export async function getExpenseCategories(): Promise<ExpenseCategoryOption[]> {
  const sb = await createSupabaseServerClient();
  const { data, error } = await sb
    .from("categories")
    .select("id, name, color, icon")
    .eq("archived", false)
    .eq("type", "expense")
    .order("name", { ascending: true });
  if (error) throw new Error(error.message);
  return data ?? [];
}
