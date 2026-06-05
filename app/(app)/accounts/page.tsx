import { format } from "date-fns";
import { PageHeader } from "@/components/layout/page-header";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { AccountsView, getAccountsWithBalance } from "@/modules/accounts";
import { getRecentTransfers } from "@/modules/transfers/server";
import { nowInTz } from "@/lib/dates";

export default async function AccountsPage() {
  const sb = await createSupabaseServerClient();
  const {
    data: { user },
  } = await sb.auth.getUser();
  const { data: profile } = await sb
    .from("profiles")
    .select("currency, locale, timezone")
    .eq("id", user!.id)
    .maybeSingle();

  const [accounts, transfers] = await Promise.all([
    getAccountsWithBalance(),
    getRecentTransfers(),
  ]);

  const timezone = profile?.timezone ?? "UTC";
  const defaultDate = format(nowInTz(timezone), "yyyy-MM-dd");

  return (
    <div>
      <PageHeader
        title="Accounts"
        description="Cash, bank, card, wallet — balances update with every transaction."
      />
      <AccountsView
        accounts={accounts}
        transfers={transfers}
        currency={profile?.currency ?? "USD"}
        locale={profile?.locale ?? "en-US"}
        defaultDate={defaultDate}
      />
    </div>
  );
}
