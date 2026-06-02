import { createSupabaseServerClient } from "@/lib/supabase/server";
import { currentMonthKey, nowInTz } from "@/lib/dates";
import { DashboardView } from "@/modules/analytics";
import { getDashboardData } from "@/modules/analytics/server";

interface PageProps {
  searchParams: Promise<{ month?: string }>;
}

function greetingFor(date: Date, name: string | null | undefined): string {
  const hour = date.getHours();
  const part =
    hour < 5
      ? "Good evening"
      : hour < 12
        ? "Good morning"
        : hour < 18
          ? "Good afternoon"
          : "Good evening";
  const who = name?.trim().split(" ")[0];
  return who ? `${part}, ${who}` : part;
}

export default async function DashboardPage({ searchParams }: PageProps) {
  const sp = await searchParams;

  const sb = await createSupabaseServerClient();
  const {
    data: { user },
  } = await sb.auth.getUser();
  const { data: profile } = await sb
    .from("profiles")
    .select("full_name, currency, locale, timezone")
    .eq("id", user!.id)
    .maybeSingle();

  const timezone = profile?.timezone ?? "UTC";
  const month = /^\d{4}-\d{2}-01$/.test(sp.month ?? "")
    ? sp.month!
    : currentMonthKey(timezone);

  const data = await getDashboardData(month, timezone);

  return (
    <DashboardView
      data={data}
      greeting={greetingFor(nowInTz(timezone), profile?.full_name)}
      currency={profile?.currency ?? "USD"}
      locale={profile?.locale ?? "en-US"}
      maxMonth={currentMonthKey(timezone)}
    />
  );
}
