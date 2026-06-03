import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { LandingPage, buildStructuredData } from "@/modules/marketing";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: SITE.title,
  description: SITE.description,
  alternates: { canonical: "/" },
  openGraph: {
    title: SITE.title,
    description: SITE.description,
    url: "/",
  },
};

// Public landing page at `/`. Signed-in users are sent straight to their
// dashboard (the onboarding gate downstream still applies); everyone else sees
// the marketing page. `/` is whitelisted in the auth middleware so visitors are
// not bounced to /login first.
export default async function Home() {
  const sb = await createSupabaseServerClient();
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (user) redirect("/dashboard");

  const jsonLd = buildStructuredData();

  return (
    <>
      <script
        type="application/ld+json"
        // Structured data for SEO + generative engines. Trusted, app-generated.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <LandingPage />
    </>
  );
}
