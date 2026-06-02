import { PageHeader } from "@/components/layout/page-header";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { AccountsView, getAccountsWithBalance } from "@/modules/accounts";

export default async function AccountsPage() {
  const sb = await createSupabaseServerClient();
  const {
    data: { user },
  } = await sb.auth.getUser();
  const { data: profile } = await sb
    .from("profiles")
    .select("currency, locale")
    .eq("id", user!.id)
    .maybeSingle();

  const accounts = await getAccountsWithBalance();

  return (
    <div>
      <PageHeader
        title="Accounts"
        description="Cash, bank, card, wallet — balances update with every transaction."
      />
      <AccountsView
        accounts={accounts}
        currency={profile?.currency ?? "USD"}
        locale={profile?.locale ?? "en-US"}
      />
    </div>
  );
}
