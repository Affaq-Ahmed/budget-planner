import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { DashboardView } from "@/modules/analytics";
import { getDashboardData } from "@/modules/analytics/server";
import { currentMonthKey, formatMonthLabel } from "@/lib/dates";

interface PageProps {
  params: Promise<{ month: string }>;
}

// /history/YYYY-MM — frozen snapshot using the same DashboardView with
// readOnly = true (§8.11).
export default async function HistorySnapshotPage({ params }: PageProps) {
  const { month: monthParam } = await params;
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(monthParam)) notFound();
  const month = `${monthParam}-01`;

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
  const data = await getDashboardData(month, timezone);

  return (
    <div className="space-y-4">
      <Button asChild variant="ghost" size="sm" className="-ml-2 gap-2">
        <Link href="/history">
          <ArrowLeft className="h-3.5 w-3.5" />
          All months
        </Link>
      </Button>
      <DashboardView
        data={data}
        greeting={formatMonthLabel(month)}
        currency={profile?.currency ?? "USD"}
        locale={profile?.locale ?? "en-US"}
        maxMonth={currentMonthKey(timezone)}
        readOnly
      />
    </div>
  );
}
