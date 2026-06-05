import { PageHeader } from "@/components/layout/page-header";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { DebtsView } from "@/modules/debts";
import { getDebtsWithRemaining } from "@/modules/debts/server";
import type { AccountType } from "@/types/enums";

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

  const [debts, { data: accountRows }] = await Promise.all([
    getDebtsWithRemaining(),
    sb
      .from("accounts")
      .select("id, name, type")
      .eq("archived", false)
      .order("name"),
  ]);

  const accounts = (accountRows ?? []).map((a) => ({
    id: a.id,
    name: a.name,
    type: a.type as AccountType,
  }));

  return (
    <div>
      <PageHeader
        title="Debts"
        description="I owe vs. owed to me. Remaining balance is computed from payments."
      />
      <DebtsView
        debts={debts}
        accounts={accounts}
        currency={profile?.currency ?? "USD"}
        locale={profile?.locale ?? "en-US"}
      />
    </div>
  );
}
