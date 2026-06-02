"use client";

import * as React from "react";
import { Archive, CreditCard, Pencil, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/feedback/empty-state";
import { fromCents } from "@/lib/format";
import { ACCOUNT_TYPE_LABELS } from "@/lib/constants";
import { AccountFormDialog } from "./AccountFormDialog";
import { archiveAccount } from "../actions/archive";
import type { AccountWithBalance } from "../queries/list";
import { useRouter } from "next/navigation";

interface AccountsViewProps {
  accounts: AccountWithBalance[];
  currency: string;
  locale: string;
}

export function AccountsView({
  accounts,
  currency,
  locale,
}: AccountsViewProps) {
  const router = useRouter();
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<AccountWithBalance | null>(null);
  const [pendingArchive, setPendingArchive] = React.useState<string | null>(
    null,
  );
  const [archiveError, setArchiveError] = React.useState<string | null>(null);

  function openNew() {
    setEditing(null);
    setDialogOpen(true);
  }

  function openEdit(acc: AccountWithBalance) {
    setEditing(acc);
    setDialogOpen(true);
  }

  async function onArchive(acc: AccountWithBalance) {
    if (
      !confirm(
        `Archive "${acc.name}"? It disappears from pickers; past transactions stay.`,
      )
    )
      return;
    setArchiveError(null);
    setPendingArchive(acc.id);
    const result = await archiveAccount({ id: acc.id });
    setPendingArchive(null);
    if ("error" in result) {
      setArchiveError(result.error);
      return;
    }
    router.refresh();
  }

  if (accounts.length === 0) {
    return (
      <>
        <EmptyState
          icon={CreditCard}
          title="No accounts yet"
          description="Add a cash wallet, bank, or card to start tracking money flow."
          action={
            <Button onClick={openNew} className="gap-2">
              <Plus className="h-4 w-4" />
              New account
            </Button>
          }
        />
        <AccountFormDialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          currency={currency}
        />
      </>
    );
  }

  return (
    <>
      <div className="mb-4 flex justify-end">
        <Button onClick={openNew} className="gap-2">
          <Plus className="h-4 w-4" />
          New account
        </Button>
      </div>

      {archiveError && (
        <p role="alert" className="mb-3 text-sm text-destructive">
          {archiveError}
        </p>
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {accounts.map((acc) => (
          <div
            key={acc.id}
            className="flex flex-col gap-3 rounded-lg border bg-card p-4"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{acc.name}</p>
                <Badge variant="secondary" className="mt-1">
                  {ACCOUNT_TYPE_LABELS[acc.type]}
                </Badge>
              </div>
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => openEdit(acc)}
                  aria-label={`Edit ${acc.name}`}
                >
                  <Pencil className="h-3.5 w-3.5" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  disabled={pendingArchive === acc.id}
                  onClick={() => onArchive(acc)}
                  aria-label={`Archive ${acc.name}`}
                >
                  <Archive className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Current balance</p>
              <p
                data-money
                className="mt-0.5 text-2xl font-semibold tabular-nums"
              >
                {fromCents(acc.balance_cents, currency, locale)}
              </p>
              {acc.opening_balance_cents !== acc.balance_cents && (
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Opened with{" "}
                  {fromCents(acc.opening_balance_cents, currency, locale)}
                </p>
              )}
            </div>
          </div>
        ))}
      </div>

      <AccountFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        currency={currency}
        initial={
          editing
            ? {
                id: editing.id,
                name: editing.name,
                type: editing.type,
                opening_balance_cents: editing.opening_balance_cents,
              }
            : undefined
        }
      />
    </>
  );
}
