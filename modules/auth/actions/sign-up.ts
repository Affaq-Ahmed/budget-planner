"use server";

import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { signupSchema } from "../schemas";
import type { AuthActionResult } from "./sign-in";

export async function signUp(input: unknown): Promise<AuthActionResult> {
  const parsed = signupSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const sb = await createSupabaseServerClient();
  const { error, data } = await sb.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { full_name: parsed.data.fullName },
    },
  });
  if (error) return { error: error.message };

  // If email confirmation is required, session will be null.
  if (!data.session) {
    return {
      error:
        "Check your email to confirm your account, then sign in to finish setup.",
    };
  }

  redirect("/onboarding");
}
