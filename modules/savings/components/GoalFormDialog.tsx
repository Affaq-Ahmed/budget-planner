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
import { Select } from "@/components/ui/select";
import { MoneyInput } from "@/components/forms/money-input";
import { DatePicker } from "@/components/forms/date-picker";
import { toast } from "@/hooks/use-toast";
import { savingsGoalSchema, type SavingsGoalInput } from "../schemas";
import { createSavingsGoal } from "../actions/create-goal";
import { updateSavingsGoal } from "../actions/update-goal";
import type { SavingCategoryOption } from "../queries/types";

interface GoalFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currency: string;
  categories: readonly SavingCategoryOption[];
  initial?: {
    id: string;
    name: string;
    target_amount_cents: number;
    target_date: string | null;
    category_id: string | null;
  };
}

export function GoalFormDialog({
  open,
  onOpenChange,
  currency,
  categories,
  initial,
}: GoalFormDialogProps) {
  const router = useRouter();
  const isEdit = Boolean(initial);
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [pending, startTransition] = React.useTransition();
  const [amountDisplay, setAmountDisplay] = React.useState(() =>
    initial ? (initial.target_amount_cents / 100).toFixed(2) : "",
  );

  const form = useForm<SavingsGoalInput>({
    resolver: zodResolver(savingsGoalSchema) as Resolver<SavingsGoalInput>,
    defaultValues: {
      name: initial?.name ?? "",
      targetAmountCents: initial ? String(initial.target_amount_cents) : "",
      targetDate: initial?.target_date ?? null,
      categoryId: initial?.category_id ?? null,
    },
  });

  React.useEffect(() => {
    if (open) {
      setServerError(null);
      setAmountDisplay(
        initial ? (initial.target_amount_cents / 100).toFixed(2) : "",
      );
      form.reset({
        name: initial?.name ?? "",
        targetAmountCents: initial ? String(initial.target_amount_cents) : "",
        targetDate: initial?.target_date ?? null,
        categoryId: initial?.category_id ?? null,
      });
    }
  }, [open, initial, form]);

  const onSubmit = form.handleSubmit((values) => {
    setServerError(null);
    startTransition(async () => {
      const payload = {
        ...values,
        // Coerce empty strings to null for the optional fields.
        targetDate: values.targetDate ? values.targetDate : null,
        categoryId: values.categoryId ? values.categoryId : null,
      };
      const result = isEdit
        ? await updateSavingsGoal({ ...payload, id: initial!.id })
        : await createSavingsGoal(payload);
      if ("error" in result) {
        setServerError(result.error);
        return;
      }
      toast.success(isEdit ? "Goal updated" : "Goal created");
      onOpenChange(false);
      router.refresh();
    });
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit goal" : "New goal"}</DialogTitle>
          <DialogDescription>
            Pick a saving-type category — the goal&apos;s progress tracks the
            saving transactions you log against it.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="goal-name">Name</Label>
            <Input
              id="goal-name"
              autoFocus
              placeholder="e.g. Emergency fund"
              {...form.register("name")}
            />
            {form.formState.errors.name && (
              <p className="text-xs text-destructive">
                {form.formState.errors.name.message}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="goal-target">Target amount</Label>
            <MoneyInput
              id="goal-target"
              value={amountDisplay}
              currencySymbol={currency === "USD" ? "$" : currency}
              onChange={(display, cents) => {
                setAmountDisplay(display);
                form.setValue("targetAmountCents", String(cents), {
                  shouldValidate: true,
                });
              }}
            />
            {form.formState.errors.targetAmountCents && (
              <p className="text-xs text-destructive">
                {form.formState.errors.targetAmountCents.message}
              </p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="goal-category">Saving category</Label>
              <Select
                id="goal-category"
                value={form.watch("categoryId") ?? ""}
                onChange={(e) =>
                  form.setValue("categoryId", e.target.value || null, {
                    shouldDirty: true,
                  })
                }
              >
                <option value="">No category</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
              {categories.length === 0 && (
                <p className="text-xs text-muted-foreground">
                  No saving categories yet — add one in Categories.
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="goal-date">Target date</Label>
              <DatePicker
                id="goal-date"
                value={form.watch("targetDate") ?? ""}
                onChange={(e) =>
                  form.setValue("targetDate", e.target.value || null, {
                    shouldDirty: true,
                  })
                }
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
              {pending ? "Saving…" : isEdit ? "Save changes" : "Create"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
