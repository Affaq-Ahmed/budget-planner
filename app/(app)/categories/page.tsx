import { PageHeader } from "@/components/layout/page-header";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { CategoriesView, getCategoriesWithBudget } from "@/modules/categories";

export default async function CategoriesPage() {
  const sb = await createSupabaseServerClient();
  const {
    data: { user },
  } = await sb.auth.getUser();

  const { data: profile } = await sb
    .from("profiles")
    .select("currency, locale, timezone")
    .eq("id", user!.id)
    .maybeSingle();

  const categories = await getCategoriesWithBudget(profile?.timezone ?? "UTC");

  return (
    <div>
      <PageHeader
        title="Categories"
        description="Buckets for income, expenses, savings, and debt."
      />
      <CategoriesView
        categories={categories}
        currency={profile?.currency ?? "USD"}
        locale={profile?.locale ?? "en-US"}
      />
    </div>
  );
}
