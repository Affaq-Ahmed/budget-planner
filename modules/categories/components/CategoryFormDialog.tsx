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
import { TRANSACTION_TYPES, type TransactionType } from "@/types/enums";
import { categorySchema, type CategoryInput } from "../schemas";
import { createCategory } from "../actions/create";
import { updateCategory } from "../actions/update";

interface CategoryFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  // When editing, pass the existing row; create mode otherwise.
  initial?: Partial<CategoryInput> & { id?: string };
  defaultType?: TransactionType;
}

const PALETTE = [
  "#6366f1",
  "#10b981",
  "#f97316",
  "#06b6d4",
  "#eab308",
  "#ec4899",
  "#ef4444",
  "#0ea5e9",
  "#8b5cf6",
  "#84cc16",
  "#f43f5e",
  "#14b8a6",
];

export function CategoryFormDialog({
  open,
  onOpenChange,
  initial,
  defaultType,
}: CategoryFormDialogProps) {
  const isEdit = Boolean(initial?.id);
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [pending, startTransition] = React.useTransition();

  const form = useForm<CategoryInput>({
    resolver: zodResolver(categorySchema),
    defaultValues: {
      name: initial?.name ?? "",
      type: initial?.type ?? defaultType ?? "expense",
      color: initial?.color ?? PALETTE[0],
      icon: initial?.icon ?? "wallet",
    },
  });

  // Reset whenever the dialog opens with a different row.
  React.useEffect(() => {
    if (open) {
      setServerError(null);
      form.reset({
        name: initial?.name ?? "",
        type: initial?.type ?? defaultType ?? "expense",
        color: initial?.color ?? PALETTE[0],
        icon: initial?.icon ?? "wallet",
      });
    }
  }, [open, initial, defaultType, form]);

  const onSubmit = form.handleSubmit((values) => {
    setServerError(null);
    startTransition(async () => {
      const result = isEdit
        ? await updateCategory({ ...values, id: initial!.id! })
        : await createCategory(values);
      if ("error" in result) {
        setServerError(result.error);
        return;
      }
      onOpenChange(false);
    });
  });

  const selectedColor = form.watch("color");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit category" : "New category"}</DialogTitle>
          <DialogDescription>
            Categories are never deleted — archive them when you no longer use
            them. Past transactions stay readable either way.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="cat-name">Name</Label>
            <Input id="cat-name" autoFocus {...form.register("name")} />
            {form.formState.errors.name && (
              <p className="text-xs text-destructive">
                {form.formState.errors.name.message}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="cat-type">Type</Label>
            <Select id="cat-type" disabled={isEdit} {...form.register("type")}>
              {TRANSACTION_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t[0].toUpperCase() + t.slice(1)}
                </option>
              ))}
            </Select>
            {isEdit && (
              <p className="text-xs text-muted-foreground">
                Type can&apos;t change after creation.
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label>Color</Label>
            <div className="flex flex-wrap gap-2">
              {PALETTE.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() =>
                    form.setValue("color", c, { shouldDirty: true })
                  }
                  aria-label={`Pick ${c}`}
                  aria-pressed={selectedColor === c}
                  className="h-7 w-7 rounded-full ring-offset-background transition-transform focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 aria-[pressed=true]:scale-110 aria-[pressed=true]:ring-2 aria-[pressed=true]:ring-ring"
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
            {form.formState.errors.color && (
              <p className="text-xs text-destructive">
                {form.formState.errors.color.message}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="cat-icon">Icon</Label>
            <Input
              id="cat-icon"
              placeholder="wallet"
              {...form.register("icon")}
            />
            <p className="text-xs text-muted-foreground">
              Any lucide-react icon name. Visual picker arrives in Phase 10.
            </p>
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
