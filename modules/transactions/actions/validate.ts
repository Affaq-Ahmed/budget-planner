import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/types";
import type { TransactionType } from "@/types/enums";

// Friendly-message layer over the DB-side validate_transaction_refs trigger.
// The queries run through the caller's RLS, so "not found" also covers
// "belongs to another user". `newRefsOnly` relaxes the archived checks for
// updates: an existing row may legitimately keep an archived category/account,
// but a *changed* reference must be active.
export async function validateTransactionRefs(
  sb: SupabaseClient<Database>,
  input: {
    type: TransactionType;
    categoryId: string | null;
    accountId: string | null;
    requireActive?: { category: boolean; account: boolean };
  },
): Promise<string | null> {
  const requireActive = input.requireActive ?? {
    category: true,
    account: true,
  };

  if (input.categoryId) {
    const { data: cat } = await sb
      .from("categories")
      .select("type, archived")
      .eq("id", input.categoryId)
      .maybeSingle();
    if (!cat) return "Category not found";
    if (cat.type !== input.type) {
      return `That category is for ${cat.type} transactions`;
    }
    if (requireActive.category && cat.archived) {
      return "That category is archived — unarchive it or pick another";
    }
  }

  if (input.accountId) {
    const { data: acc } = await sb
      .from("accounts")
      .select("archived")
      .eq("id", input.accountId)
      .maybeSingle();
    if (!acc) return "Account not found";
    if (requireActive.account && acc.archived) {
      return "That account is archived — unarchive it or pick another";
    }
  }

  return null;
}
