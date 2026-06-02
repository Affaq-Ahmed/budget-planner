"use client";

import * as React from "react";
import { Filter, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { TRANSACTION_TYPES, type TransactionType } from "@/types/enums";
import { cn } from "@/lib/utils";
import type { TransactionFilter } from "../schemas";
import type { AccountOption, CategoryOption } from "../queries/filter-options";

interface FilterBarProps {
  value: TransactionFilter;
  onChange: (next: TransactionFilter) => void;
  categories: readonly CategoryOption[];
  accounts: readonly AccountOption[];
}

const TYPE_LABEL: Record<TransactionType, string> = {
  income: "Income",
  expense: "Expense",
  saving: "Saving",
  debt: "Debt",
};

export function FilterBar({
  value,
  onChange,
  categories,
  accounts,
}: FilterBarProps) {
  const [expanded, setExpanded] = React.useState(false);
  const selectedTypes = value.types ?? [];

  function toggleType(t: TransactionType) {
    const has = selectedTypes.includes(t);
    const next = has
      ? selectedTypes.filter((x) => x !== t)
      : [...selectedTypes, t];
    onChange({ ...value, types: next.length === 0 ? undefined : next });
  }

  const hasActive =
    selectedTypes.length > 0 ||
    Boolean(value.categoryId) ||
    Boolean(value.accountId) ||
    Boolean(value.from) ||
    Boolean(value.to) ||
    Boolean(value.q);

  function clearAll() {
    onChange({});
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[12rem] flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            value={value.q ?? ""}
            onChange={(e) =>
              onChange({ ...value, q: e.target.value || undefined })
            }
            placeholder="Search notes…"
            className="pl-9"
          />
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
          className="gap-2"
        >
          <Filter className="h-4 w-4" />
          Filters
          {hasActive && (
            <span className="ml-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[10px] font-semibold text-primary-foreground">
              {(selectedTypes.length > 0 ? 1 : 0) +
                (value.categoryId ? 1 : 0) +
                (value.accountId ? 1 : 0) +
                (value.from || value.to ? 1 : 0)}
            </span>
          )}
        </Button>
        {hasActive && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={clearAll}
            className="gap-2 text-muted-foreground"
          >
            <X className="h-3.5 w-3.5" />
            Clear
          </Button>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {TRANSACTION_TYPES.map((t) => {
          const active = selectedTypes.includes(t);
          return (
            <button
              key={t}
              type="button"
              onClick={() => toggleType(t)}
              aria-pressed={active}
              className={cn(
                "inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                active
                  ? "border-transparent bg-primary text-primary-foreground"
                  : "border-input bg-background text-muted-foreground hover:bg-accent",
              )}
            >
              {TYPE_LABEL[t]}
            </button>
          );
        })}
      </div>

      {expanded && (
        <div className="grid gap-3 rounded-lg border bg-card p-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1">
            <Label htmlFor="f-category" className="text-xs">
              Category
            </Label>
            <Select
              id="f-category"
              value={value.categoryId ?? ""}
              onChange={(e) =>
                onChange({
                  ...value,
                  categoryId: e.target.value || undefined,
                })
              }
            >
              <option value="">Any</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.type})
                </option>
              ))}
            </Select>
          </div>
          <div className="space-y-1">
            <Label htmlFor="f-account" className="text-xs">
              Account
            </Label>
            <Select
              id="f-account"
              value={value.accountId ?? ""}
              onChange={(e) =>
                onChange({ ...value, accountId: e.target.value || undefined })
              }
            >
              <option value="">Any</option>
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </Select>
          </div>
          <div className="space-y-1">
            <Label htmlFor="f-from" className="text-xs">
              From
            </Label>
            <Input
              id="f-from"
              type="date"
              value={value.from ?? ""}
              onChange={(e) =>
                onChange({ ...value, from: e.target.value || undefined })
              }
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="f-to" className="text-xs">
              To
            </Label>
            <Input
              id="f-to"
              type="date"
              value={value.to ?? ""}
              onChange={(e) =>
                onChange({ ...value, to: e.target.value || undefined })
              }
            />
          </div>
        </div>
      )}
    </div>
  );
}
