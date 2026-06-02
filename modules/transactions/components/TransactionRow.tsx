"use client";

import Link from "next/link";
import { MoreVertical, Pencil, Trash2 } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { fromCents } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { TransactionWithLabels } from "../queries/types";

const AMOUNT_TONE = {
  income: "text-emerald-600 dark:text-emerald-400",
  expense: "text-rose-600 dark:text-rose-400",
  saving: "text-sky-600 dark:text-sky-400",
  debt: "text-amber-600 dark:text-amber-400",
} as const;

const AMOUNT_PREFIX = {
  income: "+",
  expense: "−",
  saving: "→",
  debt: "•",
} as const;

interface TransactionRowProps {
  transaction: TransactionWithLabels;
  currency: string;
  locale: string;
  onDelete: (tx: TransactionWithLabels) => void;
}

export function TransactionRow({
  transaction,
  currency,
  locale,
  onDelete,
}: TransactionRowProps) {
  const label =
    transaction.note?.trim() ||
    transaction.category_name ||
    transaction.type[0].toUpperCase() + transaction.type.slice(1);

  return (
    <li className="group flex items-center gap-3 py-2">
      <span
        aria-hidden
        className="mt-0.5 inline-block h-2.5 w-2.5 shrink-0 rounded-full"
        style={{
          backgroundColor:
            transaction.category_color ?? "hsl(var(--muted-foreground))",
        }}
      />
      <Link
        href={`/transactions/${transaction.id}`}
        className="min-w-0 flex-1 focus:outline-none"
      >
        <p className="truncate text-sm font-medium">{label}</p>
        <p className="mt-0.5 truncate text-xs text-muted-foreground">
          {transaction.category_name ? (
            <span>{transaction.category_name}</span>
          ) : (
            <span className="italic">No category</span>
          )}
          {transaction.account_name && (
            <span>
              {" • "}
              {transaction.account_name}
            </span>
          )}
        </p>
      </Link>
      <div className="flex shrink-0 items-center gap-2">
        <div className="text-right">
          <p
            data-money
            className={cn(
              "text-sm font-semibold tabular-nums",
              AMOUNT_TONE[transaction.type],
            )}
          >
            {AMOUNT_PREFIX[transaction.type]}{" "}
            {fromCents(transaction.amount_cents, currency, locale)}
          </p>
          <Badge
            variant={transaction.type}
            className="mt-0.5 text-[10px] uppercase"
          >
            {transaction.type}
          </Badge>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Actions for ${label}`}
              className="h-8 w-8 opacity-60 transition-opacity hover:opacity-100 focus:opacity-100"
            >
              <MoreVertical className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem asChild>
              <Link href={`/transactions/${transaction.id}`}>
                <Pencil className="h-4 w-4" />
                Edit
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => onDelete(transaction)}
              className="text-destructive focus:bg-destructive/10 focus:text-destructive"
            >
              <Trash2 className="h-4 w-4" />
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </li>
  );
}
