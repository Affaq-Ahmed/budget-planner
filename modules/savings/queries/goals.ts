import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { SavingCategoryOption, SavingsGoalWithProgress } from "./types";

// "Current saved toward goal" = Σ saving transactions in the goal's linked
// category (§8.7). Goals without a category report 0 — the user can attach
// one later.
export async function getSavingsGoalsWithProgress(): Promise<
  SavingsGoalWithProgress[]
> {
  const sb = await createSupabaseServerClient();

  const [goalsRes, savingTxnsRes, catsRes] = await Promise.all([
    sb
      .from("savings_goals")
      .select("*")
      .eq("archived", false)
      .order("created_at", { ascending: false }),
    sb
      .from("transactions")
      .select("category_id, amount_cents")
      .eq("type", "saving")
      .not("category_id", "is", null),
    sb.from("categories").select("id, name, color").eq("type", "saving"),
  ]);

  if (goalsRes.error) throw new Error(goalsRes.error.message);
  if (savingTxnsRes.error) throw new Error(savingTxnsRes.error.message);
  if (catsRes.error) throw new Error(catsRes.error.message);

  const sumByCategory = new Map<string, number>();
  for (const row of savingTxnsRes.data ?? []) {
    if (!row.category_id) continue;
    sumByCategory.set(
      row.category_id,
      (sumByCategory.get(row.category_id) ?? 0) + row.amount_cents,
    );
  }
  const catById = new Map<string, { name: string; color: string }>(
    (catsRes.data ?? []).map((c) => [c.id, { name: c.name, color: c.color }]),
  );

  return (goalsRes.data ?? []).map((g) => {
    const current = g.category_id ? (sumByCategory.get(g.category_id) ?? 0) : 0;
    const cat = g.category_id ? catById.get(g.category_id) : null;
    return {
      id: g.id,
      name: g.name,
      target_amount_cents: g.target_amount_cents,
      target_date: g.target_date,
      category_id: g.category_id,
      category_name: cat?.name ?? null,
      category_color: cat?.color ?? null,
      archived: g.archived,
      current_cents: current,
      reached: current >= g.target_amount_cents,
    };
  });
}

export async function getSavingCategories(): Promise<SavingCategoryOption[]> {
  const sb = await createSupabaseServerClient();
  const { data, error } = await sb
    .from("categories")
    .select("id, name, color")
    .eq("type", "saving")
    .eq("archived", false)
    .order("name", { ascending: true });
  if (error) throw new Error(error.message);
  return data ?? [];
}
