import { PageHeader } from "@/components/layout/page-header";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { DebtsView } from "@/modules/debts";
import { getDebtsWithRemaining } from "@/modules/debts/server";

export default async function DebtsPage() {
  const sb = await createSupabaseServerClient();
  const {
    data: { user },
  } = await sb.auth.getUser();
  const { data: profile } = await sb
    .from("profiles")
    .select("currency, locale")
    .eq("id", user!.id)
    .maybeSingle();

  const debts = await getDebtsWithRemaining();

  return (
    <div>
      <PageHeader
        title="Debts"
        description="I owe vs. owed to me. Remaining balance is computed from payments."
      />
      <DebtsView
        debts={debts}
        currency={profile?.currency ?? "USD"}
        locale={profile?.locale ?? "en-US"}
      />
    </div>
  );
}
