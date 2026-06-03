import { PageHeader } from "@/components/layout/page-header";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { SavingsView } from "@/modules/savings";
import {
  getSavingsGoalsWithProgress,
  getSavingsSummary,
  getSavingCategories,
} from "@/modules/savings/server";

export default async function SavingsPage() {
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

  const [goals, summary, categories] = await Promise.all([
    getSavingsGoalsWithProgress(),
    getSavingsSummary(timezone),
    getSavingCategories(),
  ]);

  return (
    <div>
      <PageHeader
        title="Savings"
        description="Explicit savings plus implicit underspend — both, always together."
      />
      <SavingsView
        goals={goals}
        summary={summary}
        categories={categories}
        currency={profile?.currency ?? "USD"}
        locale={profile?.locale ?? "en-US"}
      />
    </div>
  );
}
