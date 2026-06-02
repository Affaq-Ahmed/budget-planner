import { PageHeader } from "@/components/layout/page-header";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { HistoryListView } from "@/modules/analytics";
import {
  getHistoryAvailableYears,
  getHistoryYear,
} from "@/modules/analytics/server";

interface PageProps {
  searchParams: Promise<{ year?: string }>;
}

export default async function HistoryPage({ searchParams }: PageProps) {
  const sp = await searchParams;

  const sb = await createSupabaseServerClient();
  const {
    data: { user },
  } = await sb.auth.getUser();
  const { data: profile } = await sb
    .from("profiles")
    .select("currency, locale")
    .eq("id", user!.id)
    .maybeSingle();

  const currentYear = new Date().getUTCFullYear();
  const requested = Number(sp.year);
  const year =
    Number.isFinite(requested) && requested >= 1970 && requested <= 9999
      ? requested
      : currentYear;

  const [rows, years] = await Promise.all([
    getHistoryYear(year),
    getHistoryAvailableYears(),
  ]);

  return (
    <div>
      <PageHeader
        title="History"
        description="Past months as read-only snapshots."
      />
      <HistoryListView
        year={year}
        availableYears={years}
        rows={rows}
        currency={profile?.currency ?? "USD"}
        locale={profile?.locale ?? "en-US"}
      />
    </div>
  );
}
