import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { AccountType, TransactionType } from "@/types/enums";

export interface CategoryOption {
  id: string;
  name: string;
  type: TransactionType;
  color: string;
  icon: string;
}

export interface AccountOption {
  id: string;
  name: string;
  type: AccountType;
}

// Active (non-archived) categories and accounts — the picker lists used by
// TransactionForm and FilterBar.
export async function getTransactionFilterOptions(): Promise<{
  categories: CategoryOption[];
  accounts: AccountOption[];
}> {
  const sb = await createSupabaseServerClient();
  const [catsRes, accsRes] = await Promise.all([
    sb
      .from("categories")
      .select("id, name, type, color, icon")
      .eq("archived", false)
      .order("name", { ascending: true }),
    sb
      .from("accounts")
      .select("id, name, type")
      .eq("archived", false)
      .order("name", { ascending: true }),
  ]);
  if (catsRes.error) throw new Error(catsRes.error.message);
  if (accsRes.error) throw new Error(accsRes.error.message);

  return {
    categories: (catsRes.data ?? []).map((c) => ({
      id: c.id,
      name: c.name,
      type: c.type as TransactionType,
      color: c.color,
      icon: c.icon,
    })),
    accounts: (accsRes.data ?? []).map((a) => ({
      id: a.id,
      name: a.name,
      type: a.type as AccountType,
    })),
  };
}
