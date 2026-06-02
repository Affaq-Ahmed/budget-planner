import { PageHeader } from "@/components/layout/page-header";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { AnalyticsViewer } from "@/modules/analytics";
import { getAnalyticsData } from "@/modules/analytics/server";

export default async function AnalyticsPage() {
  const sb = await createSupabaseServerClient();
  const {
    data: { user },
  } = await sb.auth.getUser();
  const { data: profile } = await sb
    .from("profiles")
    .select("currency, locale, timezone")
    .eq("id", user!.id)
    .maybeSingle();

  const data = await getAnalyticsData(profile?.timezone ?? "UTC");

  return (
    <div>
      <PageHeader
        title="Analytics"
        description="Spending trends, category mix, and the two savings figures together."
      />
      <AnalyticsViewer
        data={data}
        currency={profile?.currency ?? "USD"}
        locale={profile?.locale ?? "en-US"}
      />
    </div>
  );
}
