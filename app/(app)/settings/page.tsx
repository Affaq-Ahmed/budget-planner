import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/layout/page-header";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { InstallButton } from "@/components/offline/install-button";
import { SyncIssuesPanel } from "@/components/offline/sync-issues-panel";
import { DataExportCard, DangerZoneCard } from "@/modules/profile";
import { CURRENCY_OPTIONS } from "@/lib/constants";

export default async function SettingsPage() {
  const sb = await createSupabaseServerClient();
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await sb
    .from("profiles")
    .select("full_name, currency, locale, timezone")
    .eq("id", user.id)
    .maybeSingle();

  const currency = profile?.currency ?? "USD";
  const currencyLabel =
    CURRENCY_OPTIONS.find((c) => c.code === currency)?.label ?? currency;

  const fields: { label: string; value: string }[] = [
    { label: "Name", value: profile?.full_name?.trim() || "—" },
    { label: "Email", value: user.email ?? "—" },
    { label: "Currency", value: `${currencyLabel} (${currency})` },
    { label: "Locale", value: profile?.locale ?? "—" },
    { label: "Timezone", value: profile?.timezone ?? "—" },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        description="Profile, preferences, data, and install."
      />

      <Card>
        <CardHeader>
          <CardTitle>Profile</CardTitle>
          <CardDescription>
            Your account details and money preferences.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
            {fields.map((f) => (
              <div key={f.label} className="flex flex-col">
                <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                  {f.label}
                </dt>
                <dd className="mt-0.5 text-sm font-medium">{f.value}</dd>
              </div>
            ))}
          </dl>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <InstallButton />
        <SyncIssuesPanel />
        <DataExportCard />
      </div>

      <DangerZoneCard />
    </div>
  );
}
