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
import { cn } from "@/lib/utils";
import { toast } from "@/hooks/use-toast";
import { DEBT_KINDS, type DebtKind } from "@/types/enums";
import { debtSchema, type DebtInput } from "../schemas";
import { createDebt } from "../actions/create-debt";
import { updateDebt } from "../actions/update-debt";

interface DebtFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currency: string;
  defaultKind?: DebtKind;
  initial?: {
    id: string;
    kind: DebtKind;
    counterparty: string;
    principal_cents: number;
    due_date: string | null;
    note: string | null;
  };
}

const KIND_LABEL: Record<DebtKind, string> = {
  i_owe: "I owe",
  owed_to_me: "Owed to me",
};

export function DebtFormDialog({
  open,
  onOpenChange,
  currency,
  defaultKind,
  initial,
}: DebtFormDialogProps) {
  const router = useRouter();
  const isEdit = Boolean(initial);
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [pending, startTransition] = React.useTransition();
  const [principalDisplay, setPrincipalDisplay] = React.useState(() =>
    initial ? (initial.principal_cents / 100).toFixed(2) : "",
  );

  const form = useForm<DebtInput>({
    resolver: zodResolver(debtSchema) as Resolver<DebtInput>,
    defaultValues: {
      kind: initial?.kind ?? defaultKind ?? "i_owe",
      counterparty: initial?.counterparty ?? "",
      principalCents: initial ? String(initial.principal_cents) : "",
      dueDate: initial?.due_date ?? null,
      note: initial?.note ?? "",
    },
  });

  React.useEffect(() => {
    if (open) {
      setServerError(null);
      setPrincipalDisplay(
        initial ? (initial.principal_cents / 100).toFixed(2) : "",
      );
      form.reset({
        kind: initial?.kind ?? defaultKind ?? "i_owe",
        counterparty: initial?.counterparty ?? "",
        principalCents: initial ? String(initial.principal_cents) : "",
        dueDate: initial?.due_date ?? null,
        note: initial?.note ?? "",
      });
    }
  }, [open, initial, defaultKind, form]);

  const watchedKind = form.watch("kind");

  const onSubmit = form.handleSubmit((values) => {
    setServerError(null);
    startTransition(async () => {
      const payload = {
        ...values,
        dueDate: values.dueDate ? values.dueDate : null,
        note: values.note?.trim() ? values.note.trim() : null,
      };
      const result = isEdit
        ? await updateDebt({ ...payload, id: initial!.id })
        : await createDebt(payload);
      if ("error" in result) {
        setServerError(result.error);
        return;
      }
      toast.success(isEdit ? "Debt updated" : "Debt added");
      onOpenChange(false);
      router.refresh();
    });
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit debt" : "New debt"}</DialogTitle>
          <DialogDescription>
            Remaining is computed from payments — you only enter the original
            principal here.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>Direction</Label>
            <div
              role="group"
              className="grid grid-cols-2 overflow-hidden rounded-md border bg-muted/30"
            >
              {DEBT_KINDS.map((k) => {
                const active = watchedKind === k;
                return (
                  <button
                    key={k}
                    type="button"
                    onClick={() =>
                      form.setValue("kind", k, { shouldDirty: true })
                    }
                    aria-pressed={active}
                    data-active={active}
                    className={cn(
                      "h-10 text-xs font-medium uppercase tracking-wide text-muted-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring data-[active=true]:bg-background data-[active=true]:font-semibold",
                      active &&
                        k === "i_owe" &&
                        "data-[active=true]:text-rose-600 dark:data-[active=true]:text-rose-400",
                      active &&
                        k === "owed_to_me" &&
                        "data-[active=true]:text-emerald-600 dark:data-[active=true]:text-emerald-400",
                    )}
                  >
                    {KIND_LABEL[k]}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="debt-cp">
              {watchedKind === "i_owe" ? "Owed to" : "Owed by"}
            </Label>
            <Input
              id="debt-cp"
              autoFocus
              placeholder="e.g. Maya"
              {...form.register("counterparty")}
            />
            {form.formState.errors.counterparty && (
              <p className="text-xs text-destructive">
                {form.formState.errors.counterparty.message}
              </p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="debt-principal">Principal</Label>
              <MoneyInput
                id="debt-principal"
                value={principalDisplay}
                currencySymbol={currency === "USD" ? "$" : currency}
                onChange={(display, cents) => {
                  setPrincipalDisplay(display);
                  form.setValue("principalCents", String(cents), {
                    shouldValidate: true,
                  });
                }}
              />
              {form.formState.errors.principalCents && (
                <p className="text-xs text-destructive">
                  {form.formState.errors.principalCents.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="debt-due">Due date</Label>
              <DatePicker
                id="debt-due"
                value={form.watch("dueDate") ?? ""}
                onChange={(e) =>
                  form.setValue("dueDate", e.target.value || null, {
                    shouldDirty: true,
                  })
                }
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="debt-note">Note</Label>
            <Input
              id="debt-note"
              placeholder="What's this for?"
              {...form.register("note")}
            />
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
