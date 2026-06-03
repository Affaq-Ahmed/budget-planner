"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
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
import { fromCents } from "@/lib/format";
import { toast } from "@/hooks/use-toast";
import { debtPaymentSchema, type DebtPaymentInput } from "../schemas";
import { addDebtPayment } from "../actions/add-payment";

interface AddPaymentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  debt: {
    id: string;
    counterparty: string;
    remaining_cents: number;
  };
  currency: string;
  locale: string;
}

export function AddPaymentDialog({
  open,
  onOpenChange,
  debt,
  currency,
  locale,
}: AddPaymentDialogProps) {
  const router = useRouter();
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [pending, startTransition] = React.useTransition();
  const [amountDisplay, setAmountDisplay] = React.useState("");

  const form = useForm<DebtPaymentInput>({
    resolver: zodResolver(debtPaymentSchema) as Resolver<DebtPaymentInput>,
    defaultValues: {
      debtId: debt.id,
      amountCents: "",
      paidOn: format(new Date(), "yyyy-MM-dd"),
      note: "",
    },
  });

  React.useEffect(() => {
    if (open) {
      setServerError(null);
      setAmountDisplay("");
      form.reset({
        debtId: debt.id,
        amountCents: "",
        paidOn: format(new Date(), "yyyy-MM-dd"),
        note: "",
      });
    }
  }, [open, debt.id, form]);

  const onSubmit = form.handleSubmit((values) => {
    setServerError(null);
    startTransition(async () => {
      const payload = {
        ...values,
        note: values.note?.trim() ? values.note.trim() : null,
      };
      const result = await addDebtPayment(payload);
      if ("error" in result) {
        setServerError(result.error);
        return;
      }
      toast.success(`Payment recorded for ${debt.counterparty}`);
      onOpenChange(false);
      router.refresh();
    });
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Record payment</DialogTitle>
          <DialogDescription>
            {debt.counterparty} — remaining{" "}
            <span className="font-medium tabular-nums text-foreground">
              {fromCents(debt.remaining_cents, currency, locale)}
            </span>
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="pay-amount">Amount</Label>
            <MoneyInput
              id="pay-amount"
              value={amountDisplay}
              currencySymbol={currency === "USD" ? "$" : currency}
              autoFocus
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
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="pay-date">Paid on</Label>
              <DatePicker id="pay-date" {...form.register("paidOn")} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="pay-note">Note</Label>
              <Input
                id="pay-note"
                placeholder="Cash, transfer…"
                {...form.register("note")}
              />
            </div>
          </div>

          {serverError && (
            <p role="alert" className="text-sm text-destructive">
              {serverError}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
              disabled={pending}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Recording…" : "Record payment"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
