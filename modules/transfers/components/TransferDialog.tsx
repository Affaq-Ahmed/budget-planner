"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MoneyInput } from "@/components/forms/money-input";
import { DatePicker } from "@/components/forms/date-picker";
import {
  AccountSelect,
  type AccountOption,
} from "@/components/forms/account-select";
import { fromCents, toCents } from "@/lib/format";
import { toast } from "@/hooks/use-toast";
import { transferSchema, type TransferInput } from "../schemas";
import { createTransfer } from "../actions/create-transfer";

interface TransferDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  accounts: readonly AccountOption[];
  currency: string;
  locale: string;
  defaultDate: string;
}

export function TransferDialog({
  open,
  onOpenChange,
  accounts,
  currency,
  locale,
  defaultDate,
}: TransferDialogProps) {
  const router = useRouter();
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [pending, startTransition] = React.useTransition();
  const [amountDisplay, setAmountDisplay] = React.useState("");

  const form = useForm<TransferInput>({
    resolver: zodResolver(transferSchema) as Resolver<TransferInput>,
    defaultValues: {
      fromAccountId: "",
      toAccountId: "",
      amountCents: "",
      occurredOn: defaultDate,
      note: "",
      clientId: crypto.randomUUID(),
    },
  });

  // Reset for a clean slate each time the dialog opens.
  React.useEffect(() => {
    if (open) {
      setAmountDisplay("");
      setServerError(null);
      form.reset({
        fromAccountId: "",
        toAccountId: "",
        amountCents: "",
        occurredOn: defaultDate,
        note: "",
        clientId: crypto.randomUUID(),
      });
    }
  }, [open, defaultDate, form]);

  const onSubmit = form.handleSubmit((values) => {
    setServerError(null);
    startTransition(async () => {
      const result = await createTransfer({
        ...values,
        note: values.note?.trim() ? values.note.trim() : null,
      });
      if ("error" in result) {
        setServerError(result.error);
        return;
      }
      toast.success("Transfer recorded");
      router.refresh();
      onOpenChange(false);
    });
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Transfer money</DialogTitle>
          <DialogDescription>
            Move money between your accounts. This doesn&apos;t count as income
            or expense.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label
              htmlFor="tr-amount"
              className="text-xs uppercase tracking-wide"
            >
              Amount
            </Label>
            <MoneyInput
              id="tr-amount"
              value={amountDisplay}
              currencySymbol={currency === "USD" ? "$" : currency}
              autoFocus
              inputMode="decimal"
              className="h-12 text-xl"
              onChange={(display, cents) => {
                setAmountDisplay(display);
                form.setValue("amountCents", String(cents), {
                  shouldValidate: true,
                });
              }}
            />
            {form.formState.errors.amountCents && (
              <p className="text-xs text-destructive">
                {form.formState.errors.amountCents.message}
              </p>
            )}
            {amountDisplay && (
              <p className="text-xs text-muted-foreground">
                {fromCents(toCents(amountDisplay), currency, locale)}
              </p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="tr-from">From</Label>
              <AccountSelect
                id="tr-from"
                options={accounts}
                placeholder="Source account"
                value={form.watch("fromAccountId")}
                onChange={(e) =>
                  form.setValue("fromAccountId", e.target.value, {
                    shouldValidate: true,
                  })
                }
              />
              {form.formState.errors.fromAccountId && (
                <p className="text-xs text-destructive">
                  {form.formState.errors.fromAccountId.message}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="tr-to">To</Label>
              <AccountSelect
                id="tr-to"
                options={accounts}
                placeholder="Destination account"
                value={form.watch("toAccountId")}
                onChange={(e) =>
                  form.setValue("toAccountId", e.target.value, {
                    shouldValidate: true,
                  })
                }
              />
              {form.formState.errors.toAccountId && (
                <p className="text-xs text-destructive">
                  {form.formState.errors.toAccountId.message}
                </p>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="tr-date">Date</Label>
              <DatePicker id="tr-date" {...form.register("occurredOn")} />
              {form.formState.errors.occurredOn && (
                <p className="text-xs text-destructive">
                  {form.formState.errors.occurredOn.message}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="tr-note">Note</Label>
              <Input
                id="tr-note"
                placeholder="Optional"
                {...form.register("note")}
              />
            </div>
          </div>

          {serverError && (
            <p role="alert" className="text-sm text-destructive">
              {serverError}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Saving…" : "Transfer"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
