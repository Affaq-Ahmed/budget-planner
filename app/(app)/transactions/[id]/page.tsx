import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { TransactionForm } from "@/modules/transactions";
import {
  getTransactionById,
  getTransactionFilterOptions,
} from "@/modules/transactions/server";
import { DeleteTransactionButton } from "./delete-button";
import { nowInTz } from "@/lib/dates";
import type { TransactionType } from "@/types/enums";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function EditTransactionPage({ params }: PageProps) {
  const { id } = await params;

  const tx = await getTransactionById(id);
  if (!tx) notFound();

  const sb = await createSupabaseServerClient();
  const {
    data: { user },
  } = await sb.auth.getUser();
  const { data: profile } = await sb
    .from("profiles")
    .select("currency, locale, timezone")
    .eq("id", user!.id)
    .maybeSingle();

  const { categories, accounts } = await getTransactionFilterOptions();

  return (
    <div className="mx-auto w-full max-w-2xl space-y-6">
      <div>
        <Button asChild variant="ghost" size="sm" className="-ml-2 mb-2 gap-2">
          <Link href="/transactions">
            <ArrowLeft className="h-3.5 w-3.5" />
            All transactions
          </Link>
        </Button>
        <h1 className="text-2xl font-semibold tracking-tight">
          Edit transaction
        </h1>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Details</CardTitle>
        </CardHeader>
        <CardContent>
          <TransactionForm
            mode="edit"
            currency={profile?.currency ?? "USD"}
            locale={profile?.locale ?? "en-US"}
            categories={categories}
            accounts={accounts}
            defaultDate={format(
              nowInTz(profile?.timezone ?? "UTC"),
              "yyyy-MM-dd",
            )}
            initial={{
              id: tx.id,
              type: tx.type as TransactionType,
              amountCents: tx.amount_cents,
              occurredOn: tx.occurred_on,
              categoryId: tx.category_id,
              accountId: tx.account_id,
              note: tx.note,
              paymentMethod: tx.payment_method,
            }}
            secondary={<DeleteTransactionButton id={tx.id} />}
          />
        </CardContent>
      </Card>
    </div>
  );
}
