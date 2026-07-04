"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { MoneyInput } from "@/components/forms/money-input";
import { DatePicker } from "@/components/forms/date-picker";
import { fromCents, toCents } from "@/lib/format";
import { cn } from "@/lib/utils";
import { TRANSACTION_TYPES, type TransactionType } from "@/types/enums";
import { transactionSchema, type TransactionInput } from "../schemas";
import { createTransaction } from "../actions/create";
import { updateTransaction } from "../actions/update";
import type { AccountOption, CategoryOption } from "../queries/filter-options";
import { toast } from "@/hooks/use-toast";
import { submitWrite } from "@/lib/offline/submit";
import { isOnline } from "@/lib/offline/network";
import { addDebtPayment, type DebtOption } from "@/modules/debts";

interface TransactionFormProps {
  mode: "create" | "edit";
  currency: string;
  locale: string;
  categories: readonly CategoryOption[];
  accounts: readonly AccountOption[];
  // Open debts for the "apply to a tracked debt" picker (create + Debt type).
  debts?: readonly DebtOption[];
  defaultDate: string; // YYYY-MM-DD in the user's TZ
  initial?: {
    id?: string;
    type: TransactionType;
    amountCents: number;
    occurredOn: string;
    categoryId: string | null;
    accountId: string | null;
    note: string | null;
    paymentMethod: string | null;
  };
  onSuccess?: (id: string) => void;
  // Optional sibling button (Cancel, Delete) rendered next to the submit btn.
  secondary?: React.ReactNode;
}

const TYPE_LABEL: Record<TransactionType, string> = {
  income: "Income",
  expense: "Expense",
  saving: "Saving",
  debt: "Debt",
};

const TYPE_TONE: Record<TransactionType, string> = {
  income:
    "data-[active=true]:bg-emerald-500/10 data-[active=true]:text-emerald-600 dark:data-[active=true]:text-emerald-400",
  expense:
    "data-[active=true]:bg-rose-500/10 data-[active=true]:text-rose-600 dark:data-[active=true]:text-rose-400",
  saving:
    "data-[active=true]:bg-sky-500/10 data-[active=true]:text-sky-600 dark:data-[active=true]:text-sky-400",
  debt: "data-[active=true]:bg-amber-500/10 data-[active=true]:text-amber-600 dark:data-[active=true]:text-amber-400",
};

export function TransactionForm({
  mode,
  currency,
  locale,
  categories,
  accounts,
  debts = [],
  defaultDate,
  initial,
  onSuccess,
  secondary,
}: TransactionFormProps) {
  const router = useRouter();
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [pending, startTransition] = React.useTransition();
  const [amountDisplay, setAmountDisplay] = React.useState(() =>
    initial ? (initial.amountCents / 100).toFixed(2) : "",
  );
  // A Debt-type entry must be applied to a tracked debt — freeform debt
  // transactions counted in the debt KPI while reducing no debt's remaining,
  // so the server now rejects them.
  const [appliedDebtId, setAppliedDebtId] = React.useState("");

  const form = useForm<TransactionInput>({
    resolver: zodResolver(transactionSchema) as Resolver<TransactionInput>,
    defaultValues: {
      id: initial?.id,
      type: initial?.type ?? "expense",
      amountCents: initial ? String(initial.amountCents) : "",
      occurredOn: initial?.occurredOn ?? defaultDate,
      categoryId: initial?.categoryId ?? null,
      accountId: initial?.accountId ?? null,
      note: initial?.note ?? "",
      paymentMethod: initial?.paymentMethod ?? "",
      // Generate once per form mount — the same client_id is reused on
      // resubmit attempts, which the upsert relies on for idempotency.
      clientId: initial?.id ? undefined : crypto.randomUUID(),
    },
  });

  const watchedType = form.watch("type");
  const filteredCategories = React.useMemo(
    () => categories.filter((c) => c.type === watchedType),
    [categories, watchedType],
  );

  // When type changes, clear the category if it no longer matches.
  React.useEffect(() => {
    const current = form.getValues("categoryId");
    if (current && !filteredCategories.some((c) => c.id === current)) {
      form.setValue("categoryId", null);
    }
  }, [filteredCategories, form]);

  // The debt link only applies to a new Debt-type entry; drop it otherwise.
  React.useEffect(() => {
    if (watchedType !== "debt") setAppliedDebtId("");
  }, [watchedType]);

  const showDebtPicker = mode === "create" && watchedType === "debt";
  // Debt payments derive their type from the debt's kind; editing can't
  // change it, and a plain transaction can't become a debt payment.
  const isDebtPayment = mode === "edit" && initial?.type === "debt";

  const onSubmit = form.handleSubmit((values) => {
    setServerError(null);
    startTransition(async () => {
      const payload = {
        ...values,
        // Empty strings → null for optional text fields.
        note: values.note?.trim() ? values.note.trim() : null,
        paymentMethod: values.paymentMethod?.trim()
          ? values.paymentMethod.trim()
          : null,
      };

      // A Debt-type entry IS a debt payment: addDebtPayment inserts a
      // transaction linked to the tracked debt (transactions.debt_id) with
      // its type derived from the debt's kind. Online-only.
      if (mode === "create" && values.type === "debt") {
        if (!appliedDebtId) {
          setServerError(
            debts.length > 0
              ? "Pick the debt this payment applies to."
              : "No open debts to pay — track the debt first on the Debts page.",
          );
          return;
        }
        if (!isOnline()) {
          setServerError(
            "You're offline — applying a payment to a debt needs a connection.",
          );
          return;
        }
        const payResult = await addDebtPayment({
          debtId: appliedDebtId,
          amountCents: values.amountCents,
          paidOn: values.occurredOn,
          accountId: payload.accountId ?? null,
          note: payload.note,
        });
        if ("error" in payResult) {
          setServerError(payResult.error);
          return;
        }
        toast.success("Debt payment recorded");
        router.refresh();
        onSuccess?.("");
        return;
      }

      // Short label for the offline Sync-issues panel.
      const label = `${payload.note ?? TYPE_LABEL[values.type]} · ${fromCents(
        toCents(amountDisplay || "0"),
        currency,
        locale,
      )}`;

      // Route through the offline-aware writer: it calls the server action when
      // online and falls back to the IndexedDB outbox when offline or the
      // request fails mid-flight (§10.3). The create's client_id makes replays
      // idempotent.
      const result =
        mode === "edit"
          ? await submitWrite({
              op: "update",
              key: initial!.id!,
              payload: { ...payload, id: initial!.id! },
              label,
              action: () => updateTransaction({ ...payload, id: initial!.id! }),
            })
          : await submitWrite({
              op: "create",
              key: values.clientId!,
              payload,
              label,
              action: () => createTransaction(payload),
            });

      if ("error" in result) {
        setServerError(result.error);
        return;
      }

      if (result.status === "queued") {
        toast.success("Saved offline — will sync when you reconnect");
      } else {
        toast.success(
          mode === "edit" ? "Transaction updated" : "Transaction added",
        );
      }
      router.refresh();
      onSuccess?.(result.status === "synced" ? (result.id ?? "") : "");
    });
  });

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <div className="space-y-2">
        <Label htmlFor="tx-amount" className="text-xs uppercase tracking-wide">
          Amount
        </Label>
        <MoneyInput
          id="tx-amount"
          value={amountDisplay}
          currencySymbol={currency === "USD" ? "$" : currency}
          autoFocus
          inputMode="decimal"
          className="h-14 text-2xl"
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

      <div className="space-y-2">
        <Label className="text-xs uppercase tracking-wide">Type</Label>
        <div
          role="group"
          aria-label="Transaction type"
          className="grid grid-cols-4 overflow-hidden rounded-md border bg-muted/30"
        >
          {TRANSACTION_TYPES.map((t) => {
            const active = watchedType === t;
            // Debt payments keep their derived type; plain transactions can't
            // become one from the edit form (server enforces both).
            const disabled = isDebtPayment
              ? t !== "debt"
              : mode === "edit" && t === "debt";
            return (
              <button
                key={t}
                type="button"
                disabled={disabled}
                onClick={() => form.setValue("type", t, { shouldDirty: true })}
                aria-pressed={active}
                data-active={active}
                className={cn(
                  "h-10 text-xs font-medium uppercase tracking-wide text-muted-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-40 data-[active=true]:bg-background data-[active=true]:font-semibold",
                  TYPE_TONE[t],
                )}
              >
                {TYPE_LABEL[t]}
              </button>
            );
          })}
        </div>
        {isDebtPayment && (
          <p className="text-xs text-muted-foreground">
            This is a debt payment — its type follows the debt it pays down.
          </p>
        )}
      </div>

      {showDebtPicker && (
        <div className="space-y-2 rounded-md border border-amber-500/30 bg-amber-500/5 p-3">
          <Label htmlFor="tx-debt">Which debt does this pay?</Label>
          {debts.length > 0 ? (
            <Select
              id="tx-debt"
              value={appliedDebtId}
              onChange={(e) => setAppliedDebtId(e.target.value)}
            >
              <option value="">Pick a debt…</option>
              {debts.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.counterparty} (
                  {d.kind === "i_owe" ? "I owe" : "owed to me"} ·{" "}
                  {fromCents(d.remaining_cents, currency, locale)} left)
                </option>
              ))}
            </Select>
          ) : (
            <p className="text-xs text-muted-foreground">
              No open debts to pay — track the debt first on the Debts page.
            </p>
          )}
          {appliedDebtId && (
            <p className="text-xs text-muted-foreground">
              {debts.find((d) => d.id === appliedDebtId)?.kind === "owed_to_me"
                ? "Records as an income transaction (repayment received) and pays down the debt."
                : "Records as a debt transaction (payment made) and pays down the debt."}{" "}
              Adjusts the account selected below.
            </p>
          )}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {/* Debt payments carry no category — their home is the linked debt. */}
        {watchedType !== "debt" && (
          <div className="space-y-2">
            <Label htmlFor="tx-category">Category</Label>
            <Select
              id="tx-category"
              value={form.watch("categoryId") ?? ""}
              onChange={(e) =>
                form.setValue("categoryId", e.target.value || null, {
                  shouldDirty: true,
                })
              }
            >
              <option value="">No category</option>
              {filteredCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
            {filteredCategories.length === 0 && (
              <p className="text-xs text-muted-foreground">
                No {TYPE_LABEL[watchedType].toLowerCase()} categories yet.
              </p>
            )}
          </div>
        )}

        <div className="space-y-2">
          <Label htmlFor="tx-account">Account</Label>
          <Select
            id="tx-account"
            value={form.watch("accountId") ?? ""}
            onChange={(e) =>
              form.setValue("accountId", e.target.value || null, {
                shouldDirty: true,
              })
            }
          >
            <option value="">No account</option>
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="tx-date">Date</Label>
          <DatePicker id="tx-date" {...form.register("occurredOn")} />
          {form.formState.errors.occurredOn && (
            <p className="text-xs text-destructive">
              {form.formState.errors.occurredOn.message}
            </p>
          )}
        </div>
        <div className="space-y-2">
          <Label htmlFor="tx-payment">Payment method</Label>
          <Input
            id="tx-payment"
            placeholder="e.g. Visa ••1234"
            {...form.register("paymentMethod")}
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="tx-note">Note</Label>
        <Input
          id="tx-note"
          placeholder="What was this for?"
          {...form.register("note")}
        />
      </div>

      {serverError && (
        <p role="alert" className="text-sm text-destructive">
          {serverError}
        </p>
      )}

      <div className="flex items-center justify-end gap-2 pt-1">
        {secondary}
        <Button type="submit" disabled={pending}>
          {pending
            ? mode === "edit"
              ? "Saving…"
              : "Adding…"
            : mode === "edit"
              ? "Save changes"
              : "Add transaction"}
        </Button>
      </div>
    </form>
  );
}
