"use client";

import * as React from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { TransactionForm } from "./TransactionForm";
import type { AccountOption, CategoryOption } from "../queries/filter-options";
import type { DebtOption } from "@/modules/debts";

interface QuickAddContextValue {
  open: () => void;
  close: () => void;
  isOpen: boolean;
}

const QuickAddContext = React.createContext<QuickAddContextValue | null>(null);

export function useQuickAdd(): QuickAddContextValue {
  const ctx = React.useContext(QuickAddContext);
  if (!ctx) {
    return { open: () => {}, close: () => {}, isOpen: false };
  }
  return ctx;
}

interface QuickAddProviderProps {
  categories: readonly CategoryOption[];
  accounts: readonly AccountOption[];
  debts: readonly DebtOption[];
  currency: string;
  locale: string;
  defaultDate: string;
  children: React.ReactNode;
}

export function QuickAddProvider({
  categories,
  accounts,
  debts,
  currency,
  locale,
  defaultDate,
  children,
}: QuickAddProviderProps) {
  const [isOpen, setIsOpen] = React.useState(false);

  // Manifest "Quick Add" shortcut deep-links to /transactions?quickAdd=1.
  // Read location directly (no useSearchParams → no Suspense requirement) and
  // strip the param so a refresh doesn't reopen the sheet.
  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("quickAdd") === "1") {
      setIsOpen(true);
      params.delete("quickAdd");
      const qs = params.toString();
      window.history.replaceState(
        null,
        "",
        window.location.pathname + (qs ? `?${qs}` : ""),
      );
    }
  }, []);

  const value = React.useMemo<QuickAddContextValue>(
    () => ({
      open: () => setIsOpen(true),
      close: () => setIsOpen(false),
      isOpen,
    }),
    [isOpen],
  );

  return (
    <QuickAddContext.Provider value={value}>
      {children}
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>New transaction</DialogTitle>
            <DialogDescription>
              Quick-log income, expense, saving, or debt.
            </DialogDescription>
          </DialogHeader>
          <TransactionForm
            mode="create"
            currency={currency}
            locale={locale}
            categories={categories}
            accounts={accounts}
            debts={debts}
            defaultDate={defaultDate}
            onSuccess={() => setIsOpen(false)}
          />
        </DialogContent>
      </Dialog>
    </QuickAddContext.Provider>
  );
}
