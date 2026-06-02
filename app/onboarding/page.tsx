import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { OnboardingWizard } from "@/modules/profile";

export default async function OnboardingPage() {
  const sb = await createSupabaseServerClient();
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await sb
    .from("profiles")
    .select("full_name, onboarded_at")
    .eq("id", user.id)
    .maybeSingle();

  if (profile?.onboarded_at) redirect("/dashboard");

  return (
    <main className="flex min-h-dvh items-start justify-center bg-background p-6 sm:items-center">
      <OnboardingWizard
        defaultFullName={
          profile?.full_name ??
          (user.user_metadata?.full_name as string | undefined) ??
          ""
        }
        defaultEmail={user.email ?? ""}
      />
    </main>
  );
}
