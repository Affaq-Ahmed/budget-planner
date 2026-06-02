import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { SetupWizard } from "@/modules/budgets";
import {
  getExpenseCategories,
  getMonthlyPlan,
  getPlanPrefill,
} from "@/modules/budgets/server";
import { currentMonthKey, formatMonthLabel } from "@/lib/dates";

interface PageProps {
  searchParams: Promise<{ month?: string }>;
}

export default async function BudgetSetupPage({ searchParams }: PageProps) {
  const sp = await searchParams;

  const sb = await createSupabaseServerClient();
  const {
    data: { user },
  } = await sb.auth.getUser();
  const { data: profile } = await sb
    .from("profiles")
    .select("currency, locale, timezone")
    .eq("id", user!.id)
    .maybeSingle();

  const timezone = profile?.timezone ?? "UTC";
  const month = /^\d{4}-\d{2}-01$/.test(sp.month ?? "")
    ? sp.month!
    : currentMonthKey(timezone);

  const [existingPlan, prefill, categories, existingBudgetsRes] =
    await Promise.all([
      getMonthlyPlan(month),
      getPlanPrefill(month),
      getExpenseCategories(),
      sb.from("budgets").select("category_id, amount_cents").eq("month", month),
    ]);

  if (existingBudgetsRes.error)
    throw new Error(existingBudgetsRes.error.message);

  const existingBudgetsByCategory: Record<string, number> = {};
  for (const row of existingBudgetsRes.data ?? []) {
    existingBudgetsByCategory[row.category_id] = row.amount_cents;
  }

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6">
      <div>
        <Button asChild variant="ghost" size="sm" className="-ml-2 mb-2 gap-2">
          <Link href={`/budgets?month=${month}`}>
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to budgets
          </Link>
        </Button>
        <h1 className="text-2xl font-semibold tracking-tight">
          Plan {formatMonthLabel(month)}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Set what you expect to earn, then allocate it across categories.
        </p>
      </div>

      <SetupWizard
        month={month}
        existingPlan={existingPlan}
        existingBudgetsByCategory={existingBudgetsByCategory}
        prefill={prefill}
        categories={categories}
        currency={profile?.currency ?? "USD"}
        locale={profile?.locale ?? "en-US"}
      />
    </div>
  );
}
