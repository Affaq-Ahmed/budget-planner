"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { format, parseISO } from "date-fns";
import {
  Check,
  CircleDot,
  MoreVertical,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { fromCents } from "@/lib/format";
import { cn } from "@/lib/utils";
import { toast } from "@/hooks/use-toast";
import { markDebtSettled } from "../actions/mark-settled";
import { deleteDebt } from "../actions/delete-debt";
import { AddPaymentDialog } from "./AddPaymentDialog";
import { DebtFormDialog } from "./DebtFormDialog";
import type { DebtWithRemaining } from "../queries/types";
import type { AccountOption } from "@/components/forms/account-select";

interface Props {
  debt: DebtWithRemaining;
  accounts: readonly AccountOption[];
  currency: string;
  locale: string;
}

const STATUS_LABEL = {
  settled: "Settled",
  overdue: "Overdue",
  due_soon: "Due soon",
  active: "Active",
} as const;

const STATUS_VARIANT: Record<
  DebtWithRemaining["status"],
  "income" | "expense" | "saving" | "outline" | "secondary"
> = {
  settled: "income",
  overdue: "expense",
  due_soon: "saving",
  active: "secondary",
};

export function DebtCard({ debt, accounts, currency, locale }: Props) {
  const router = useRouter();
  const [payOpen, setPayOpen] = React.useState(false);
  const [editOpen, setEditOpen] = React.useState(false);
  const [pending, startTransition] = React.useTransition();

  const percentPaid =
    debt.principal_cents > 0
      ? (debt.paid_cents / debt.principal_cents) * 100
      : 0;

  function onMarkSettled(settled: boolean) {
    // Settling with a balance outstanding is a write-off — say so explicitly.
    const writeOff = settled && debt.remaining_cents > 0;
    if (settled) {
      const message = writeOff
        ? `"${debt.counterparty}" still has ${fromCents(
            debt.remaining_cents,
            currency,
            locale,
          )} remaining. Settle anyway and write off the remainder?`
        : `Mark "${debt.counterparty}" as fully settled?`;
      if (!confirm(message)) return;
    }
    startTransition(async () => {
      const result = await markDebtSettled({
        id: debt.id,
        settled,
        writeOffRemainder: writeOff || undefined,
      });
      if ("error" in result) {
        toast.error(result.error);
        return;
      }
      toast.success(settled ? "Marked settled" : "Reopened");
      router.refresh();
    });
  }

  function onDelete() {
    if (
      !confirm(
        `Delete this debt? Payments will be removed too. This can't be undone.`,
      )
    )
      return;
    startTransition(async () => {
      const result = await deleteDebt({ id: debt.id });
      if ("error" in result) {
        toast.error(result.error);
        return;
      }
      toast.success("Debt deleted");
      router.refresh();
    });
  }

  return (
    <Card>
      <CardContent className="space-y-3 p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate text-base font-semibold">
              {debt.counterparty}
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <Badge variant={STATUS_VARIANT[debt.status]}>
                {STATUS_LABEL[debt.status]}
              </Badge>
              {debt.due_date && (
                <span className="text-xs text-muted-foreground">
                  due {format(parseISO(debt.due_date), "MMM d, yyyy")}
                </span>
              )}
            </div>
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Actions for ${debt.counterparty}`}
              >
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {debt.status !== "settled" && debt.remaining_cents > 0 && (
                <DropdownMenuItem onClick={() => setPayOpen(true)}>
                  <Plus className="h-4 w-4" />
                  Add payment
                </DropdownMenuItem>
              )}
              {debt.settled_at ? (
                <DropdownMenuItem
                  onClick={() => onMarkSettled(false)}
                  disabled={pending}
                >
                  <RotateCcw className="h-4 w-4" />
                  Reopen
                </DropdownMenuItem>
              ) : (
                <DropdownMenuItem
                  onClick={() => onMarkSettled(true)}
                  disabled={pending}
                >
                  <Check className="h-4 w-4" />
                  Mark settled
                </DropdownMenuItem>
              )}
              <DropdownMenuItem onClick={() => setEditOpen(true)}>
                <Pencil className="h-4 w-4" />
                Edit
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={onDelete}
                disabled={pending}
                className="text-destructive focus:bg-destructive/10 focus:text-destructive"
              >
                <Trash2 className="h-4 w-4" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <div>
          <div className="mb-1 flex items-baseline justify-between text-sm">
            <span
              data-money
              className={cn(
                "font-semibold tabular-nums",
                debt.status === "settled"
                  ? "text-emerald-600 dark:text-emerald-400"
                  : debt.kind === "i_owe"
                    ? "text-rose-600 dark:text-rose-400"
                    : "text-emerald-600 dark:text-emerald-400",
              )}
            >
              {fromCents(debt.remaining_cents, currency, locale)}
            </span>
            <span className="text-xs tabular-nums text-muted-foreground">
              remaining of {fromCents(debt.principal_cents, currency, locale)}
            </span>
          </div>
          <Progress
            value={percentPaid}
            barClassName={
              debt.status === "settled" ? "bg-emerald-500" : "bg-primary"
            }
          />
          <div className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
            <CircleDot className="h-3 w-3" />
            Paid {fromCents(debt.paid_cents, currency, locale)}
          </div>
        </div>

        {debt.note && (
          <p className="rounded-md bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
            {debt.note}
          </p>
        )}

        {debt.status !== "settled" && debt.remaining_cents > 0 && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="w-full gap-2"
            onClick={() => setPayOpen(true)}
          >
            <Plus className="h-3.5 w-3.5" />
            Add payment
          </Button>
        )}
      </CardContent>

      <AddPaymentDialog
        open={payOpen}
        onOpenChange={setPayOpen}
        debt={{
          id: debt.id,
          counterparty: debt.counterparty,
          remaining_cents: debt.remaining_cents,
          kind: debt.kind,
        }}
        accounts={accounts}
        currency={currency}
        locale={locale}
      />

      <DebtFormDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        currency={currency}
        initial={{
          id: debt.id,
          kind: debt.kind,
          counterparty: debt.counterparty,
          principal_cents: debt.principal_cents,
          due_date: debt.due_date,
          note: debt.note,
        }}
      />
    </Card>
  );
}
