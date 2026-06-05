import { createSupabaseServerClient } from "@/lib/supabase/server";

export interface TransferWithLabels {
  id: string;
  amount_cents: number;
  occurred_on: string;
  note: string | null;
  from_account_id: string | null;
  to_account_id: string | null;
  from_account_name: string | null;
  to_account_name: string | null;
}

// Recent transfers for the Accounts page. Disambiguate the two account FKs by
// embedding through the specific column.
export async function getRecentTransfers(
  limit = 10,
): Promise<TransferWithLabels[]> {
  const sb = await createSupabaseServerClient();
  const { data, error } = await sb
    .from("transfers")
    .select(
      `
      id, amount_cents, occurred_on, note, from_account_id, to_account_id,
      from_account:from_account_id ( name ),
      to_account:to_account_id ( name )
    `,
    )
    .order("occurred_on", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) throw new Error(error.message);

  return (data ?? []).map((r) => {
    const from = Array.isArray(r.from_account)
      ? r.from_account[0]
      : r.from_account;
    const to = Array.isArray(r.to_account) ? r.to_account[0] : r.to_account;
    return {
      id: r.id,
      amount_cents: r.amount_cents,
      occurred_on: r.occurred_on,
      note: r.note,
      from_account_id: r.from_account_id,
      to_account_id: r.to_account_id,
      from_account_name: from?.name ?? null,
      to_account_name: to?.name ?? null,
    };
  });
}
