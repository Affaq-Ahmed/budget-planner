import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { TransactionRow } from "./types";

export async function getTransactionById(
  id: string,
): Promise<TransactionRow | null> {
  const sb = await createSupabaseServerClient();
  const { data, error } = await sb
    .from("transactions")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}
