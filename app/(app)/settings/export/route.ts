import { NextResponse } from "next/server";
import { format } from "date-fns";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { toCsv, type CsvValue } from "@/lib/csv";

// GET /settings/export — streams the signed-in user's full transaction
// history as a CSV download. RLS scopes the query to the current user; we add
// an explicit auth guard so an unauthenticated request gets 401 rather than an
// empty file.

// Render integer cents as a fixed-2-decimal string without ever touching a
// float (e.g. 1234n -> "12.34", -5n -> "-0.05").
function centsToDecimal(cents: number): string {
  const negative = cents < 0;
  const abs = Math.abs(cents);
  const whole = Math.trunc(abs / 100);
  const frac = (abs % 100).toString().padStart(2, "0");
  return `${negative ? "-" : ""}${whole}.${frac}`;
}

export async function GET() {
  const sb = await createSupabaseServerClient();
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  const { data, error } = await sb
    .from("transactions")
    .select(
      `
      occurred_on, type, amount_cents, note, payment_method,
      categories ( name ),
      accounts ( name )
    `,
    )
    .order("occurred_on", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const headers = [
    "date",
    "type",
    "amount",
    "amount_cents",
    "category",
    "account",
    "note",
    "payment_method",
  ];

  const rows: CsvValue[][] = (data ?? []).map((r) => {
    const category = Array.isArray(r.categories)
      ? r.categories[0]
      : r.categories;
    const account = Array.isArray(r.accounts) ? r.accounts[0] : r.accounts;
    return [
      r.occurred_on,
      r.type,
      centsToDecimal(r.amount_cents),
      r.amount_cents,
      category?.name ?? "",
      account?.name ?? "",
      r.note ?? "",
      r.payment_method ?? "",
    ];
  });

  const csv = toCsv(headers, rows);
  const filename = `budget-transactions-${format(new Date(), "yyyy-MM-dd")}.csv`;

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
