"use client";

import Link from "next/link";
import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { fromCents } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { CategoryWithBudget } from "../queries/list";

interface CategoryCardProps {
  category: CategoryWithBudget;
  currency: string;
  locale: string;
  onEdit: (cat: CategoryWithBudget) => void;
}

export function CategoryCard({
  category,
  currency,
  locale,
  onEdit,
}: CategoryCardProps) {
  return (
    <div className="group relative flex items-start gap-3 rounded-lg border bg-card p-4 transition-colors hover:bg-accent/30">
      <span
        aria-hidden
        className="mt-1 inline-block h-3 w-3 shrink-0 rounded-full"
        style={{ backgroundColor: category.color }}
      />
      <Link
        href={`/categories/${category.id}`}
        className="min-w-0 flex-1 focus:outline-none"
      >
        <p className="truncate text-sm font-medium">{category.name}</p>
        <p
          className={cn(
            "mt-1 text-xs tabular-nums text-muted-foreground",
            category.current_month_budget_cents > 0 && "text-foreground",
          )}
        >
          {category.current_month_budget_cents > 0
            ? `Budget: ${fromCents(
                category.current_month_budget_cents,
                currency,
                locale,
              )}`
            : "No budget this month"}
        </p>
      </Link>
      <Button
        variant="ghost"
        size="icon"
        className="opacity-0 transition-opacity focus:opacity-100 group-hover:opacity-100"
        aria-label={`Edit ${category.name}`}
        onClick={(e) => {
          e.preventDefault();
          onEdit(category);
        }}
      >
        <Pencil className="h-3.5 w-3.5" />
      </Button>
    </div>
  );
}
