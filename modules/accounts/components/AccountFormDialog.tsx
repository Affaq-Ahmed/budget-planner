"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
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
import { Select } from "@/components/ui/select";
import { MoneyInput } from "@/components/forms/money-input";
import { ACCOUNT_TYPES, type AccountType } from "@/types/enums";
import { ACCOUNT_TYPE_LABELS } from "@/lib/constants";
import { fromCents, toCents } from "@/lib/format";
import { accountSchema, type AccountInput } from "../schemas";
import { createAccount } from "../actions/create";
import { updateAccount } from "../actions/update";

interface AccountFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currency: string;
  initial?: {
    id: string;
    name: string;
    type: AccountType;
    opening_balance_cents: number;
  };
}

export function AccountFormDialog({
  open,
  onOpenChange,
  currency,
  initial,
}: AccountFormDialogProps) {
  const isEdit = Boolean(initial);
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [pending, startTransition] = React.useTransition();
  const [openingDisplay, setOpeningDisplay] = React.useState(
    initial ? (initial.opening_balance_cents / 100).toFixed(2) : "0.00",
  );

  const form = useForm<AccountInput>({
    resolver: zodResolver(accountSchema),
    defaultValues: {
      name: initial?.name ?? "",
      type: initial?.type ?? "cash",
      openingBalanceCents: initial
        ? String(initial.opening_balance_cents)
        : "0",
    },
  });

  React.useEffect(() => {
    if (open) {
      setServerError(null);
      const display = initial
        ? (initial.opening_balance_cents / 100).toFixed(2)
        : "0.00";
      setOpeningDisplay(display);
      form.reset({
        name: initial?.name ?? "",
        type: initial?.type ?? "cash",
        openingBalanceCents: initial
          ? String(initial.opening_balance_cents)
          : "0",
      });
    }
  }, [open, initial, form]);

  const onSubmit = form.handleSubmit((values) => {
    setServerError(null);
    startTransition(async () => {
      const payload = isEdit ? { ...values, id: initial!.id } : values;
      const result = isEdit
        ? await updateAccount(payload)
        : await createAccount(payload);
      if ("error" in result) {
        setServerError(result.error);
        return;
      }
      onOpenChange(false);
    });
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit account" : "New account"}</DialogTitle>
          <DialogDescription>
            Cash, bank, card, wallet — anything that holds money. Opening
            balance is the starting point; transactions move it from there.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="acc-name">Name</Label>
            <Input id="acc-name" autoFocus {...form.register("name")} />
            {form.formState.errors.name && (
              <p className="text-xs text-destructive">
                {form.formState.errors.name.message}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="acc-type">Type</Label>
            <Select id="acc-type" {...form.register("type")}>
              {ACCOUNT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {ACCOUNT_TYPE_LABELS[t]}
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="acc-opening">Opening balance</Label>
            <MoneyInput
              id="acc-opening"
              value={openingDisplay}
              currencySymbol={currency === "USD" ? "$" : currency}
              onChange={(display, cents) => {
                setOpeningDisplay(display);
                form.setValue("openingBalanceCents", String(cents), {
                  shouldValidate: true,
                });
              }}
            />
            <p className="text-xs text-muted-foreground">
              Current value:{" "}
              {fromCents(toCents(openingDisplay), currency, "en-US")}
            </p>
            {form.formState.errors.openingBalanceCents && (
              <p className="text-xs text-destructive">
                {form.formState.errors.openingBalanceCents.message}
              </p>
            )}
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
              {pending ? "Saving…" : isEdit ? "Save changes" : "Create"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
