"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { savePlanSchema } from "../schemas";

export type SavePlanResult = { ok: true } | { error: string };

// Wraps the save_monthly_plan RPC: upserts the monthly_plans row + all
// budget rows for the month in one transaction (§8.5).
export async function saveMonthlyPlan(input: unknown): Promise<SavePlanResult> {
  const parsed = savePlanSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const sb = await createSupabaseServerClient();
  const { error } = await sb.rpc("save_monthly_plan", {
    p_month: parsed.data.month,
    p_income_cents: Number(parsed.data.expectedIncomeCents),
    p_allocations: parsed.data.allocations.map((a) => ({
      categoryId: a.categoryId,
      amountCents: a.amountCents,
    })),
  });

  if (error) return { error: error.message };

  revalidatePath("/budgets");
  revalidatePath("/dashboard");
  return { ok: true };
}
