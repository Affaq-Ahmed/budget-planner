import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";
import { MobileTabBar } from "@/components/layout/mobile-tab-bar";
import { CommandMenuProvider } from "@/components/command/command-menu";
import { OfflineBanner } from "@/components/feedback/offline-banner";
import { OutboxProvider } from "@/components/offline/outbox-provider";
import { Providers } from "@/components/providers";
import { QuickAddProvider, QuickAddFab } from "@/modules/transactions";
import { getTransactionFilterOptions } from "@/modules/transactions/server";
import { getOpenDebtOptions } from "@/modules/debts/server";
import { nowInTz } from "@/lib/dates";
import { format } from "date-fns";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const sb = await createSupabaseServerClient();
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await sb
    .from("profiles")
    .select("full_name, onboarded_at, currency, locale, timezone")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile?.onboarded_at) redirect("/onboarding");

  const [{ categories, accounts }, debts] = await Promise.all([
    getTransactionFilterOptions(),
    getOpenDebtOptions(),
  ]);
  const timezone = profile.timezone ?? "UTC";
  const defaultDate = format(nowInTz(timezone), "yyyy-MM-dd");

  return (
    <Providers>
      <OutboxProvider>
        <CommandMenuProvider>
          <QuickAddProvider
            categories={categories}
            accounts={accounts}
            debts={debts}
            currency={profile.currency ?? "USD"}
            locale={profile.locale ?? "en-US"}
            defaultDate={defaultDate}
          >
            <div className="flex min-h-dvh">
              <Sidebar />
              <div className="flex min-w-0 flex-1 flex-col">
                <Topbar email={user.email ?? ""} fullName={profile.full_name} />
                <OfflineBanner />
                <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-6 md:px-6 md:py-8">
                  {children}
                </main>
                <MobileTabBar />
                <QuickAddFab />
              </div>
            </div>
          </QuickAddProvider>
        </CommandMenuProvider>
      </OutboxProvider>
    </Providers>
  );
}
