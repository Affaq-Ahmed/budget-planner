"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { onboardingSchema } from "../schemas";

export type OnboardingResult = { error: string } | { ok: true };

export async function completeOnboarding(
  input: unknown,
): Promise<OnboardingResult> {
  const parsed = onboardingSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const sb = await createSupabaseServerClient();
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) return { error: "Sign in to continue" };

  const { error } = await sb.rpc("complete_onboarding", {
    p_full_name: parsed.data.fullName,
    p_currency: parsed.data.currency,
    p_locale: parsed.data.locale,
    p_timezone: parsed.data.timezone,
    p_categories: parsed.data.categories,
    p_account: parsed.data.account,
  });
  if (error) return { error: error.message };

  revalidatePath("/dashboard");
  redirect("/dashboard");
}
