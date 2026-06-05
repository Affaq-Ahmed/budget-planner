"use client";

import * as React from "react";
import { Handshake, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { EmptyState } from "@/components/feedback/empty-state";
import { fromCents } from "@/lib/format";
import { cn } from "@/lib/utils";
import { DebtCard } from "./DebtCard";
import { DebtFormDialog } from "./DebtFormDialog";
import type { DebtWithRemaining } from "../queries/types";
import type { DebtKind } from "@/types/enums";
import type { AccountOption } from "@/components/forms/account-select";

interface Props {
  debts: DebtWithRemaining[];
  accounts: readonly AccountOption[];
  currency: string;
  locale: string;
}

const KIND_LABEL: Record<DebtKind, string> = {
  i_owe: "I owe",
  owed_to_me: "Owed to me",
};

export function DebtsView({ debts, accounts, currency, locale }: Props) {
  const [tab, setTab] = React.useState<DebtKind>("i_owe");
  const [dialogOpen, setDialogOpen] = React.useState(false);

  const grouped: Record<DebtKind, DebtWithRemaining[]> = {
    i_owe: [],
    owed_to_me: [],
  };
  for (const d of debts) grouped[d.kind].push(d);

  const totals: Record<DebtKind, number> = {
    i_owe: grouped.i_owe.reduce((s, d) => s + d.remaining_cents, 0),
    owed_to_me: grouped.owed_to_me.reduce((s, d) => s + d.remaining_cents, 0),
  };

  return (
    <div className="space-y-6">
      <Tabs value={tab} onValueChange={(v) => setTab(v as DebtKind)}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <TabsList>
            <TabsTrigger value="i_owe">
              {KIND_LABEL.i_owe}
              <span className="ml-2 text-xs tabular-nums text-muted-foreground">
                {grouped.i_owe.length}
              </span>
            </TabsTrigger>
            <TabsTrigger value="owed_to_me">
              {KIND_LABEL.owed_to_me}
              <span className="ml-2 text-xs tabular-nums text-muted-foreground">
                {grouped.owed_to_me.length}
              </span>
            </TabsTrigger>
          </TabsList>
          <Button onClick={() => setDialogOpen(true)} className="gap-2">
            <Plus className="h-4 w-4" />
            New debt
          </Button>
        </div>

        {(["i_owe", "owed_to_me"] as const).map((k) => (
          <TabsContent key={k} value={k}>
            <div className="mb-4 rounded-lg border bg-card p-4">
              <p className="text-xs uppercase tracking-wide text-muted-foreground">
                Total {k === "i_owe" ? "you owe" : "owed to you"}
              </p>
              <p
                data-money
                className={cn(
                  "mt-1 text-2xl font-semibold tabular-nums",
                  k === "i_owe"
                    ? "text-rose-600 dark:text-rose-400"
                    : "text-emerald-600 dark:text-emerald-400",
                )}
              >
                {fromCents(totals[k], currency, locale)}
              </p>
            </div>

            {grouped[k].length === 0 ? (
              <EmptyState
                icon={Handshake}
                title={`Nothing ${k === "i_owe" ? "you owe" : "owed to you"}`}
                description="Add a debt to start tracking payments and remaining balances."
                action={
                  <Button onClick={() => setDialogOpen(true)} className="gap-2">
                    <Plus className="h-4 w-4" />
                    New debt
                  </Button>
                }
              />
            ) : (
              <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {grouped[k].map((d) => (
                  <li key={d.id}>
                    <DebtCard
                      debt={d}
                      accounts={accounts}
                      currency={currency}
                      locale={locale}
                    />
                  </li>
                ))}
              </ul>
            )}
          </TabsContent>
        ))}
      </Tabs>

      <DebtFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        currency={currency}
        defaultKind={tab}
      />
    </div>
  );
}
