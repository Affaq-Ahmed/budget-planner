"use client";

import * as React from "react";
import { Plus, Grid3x3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { EmptyState } from "@/components/feedback/empty-state";
import { TRANSACTION_TYPES, type TransactionType } from "@/types/enums";
import { CategoryCard } from "./CategoryCard";
import { CategoryFormDialog } from "./CategoryFormDialog";
import type { CategoryWithBudget } from "../queries/list";

interface CategoriesViewProps {
  categories: CategoryWithBudget[];
  currency: string;
  locale: string;
}

const TAB_LABEL: Record<TransactionType, string> = {
  income: "Income",
  expense: "Expense",
  saving: "Saving",
  debt: "Debt",
};

export function CategoriesView({
  categories,
  currency,
  locale,
}: CategoriesViewProps) {
  const [activeTab, setActiveTab] = React.useState<TransactionType>("expense");
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<CategoryWithBudget | null>(null);

  function openNew() {
    setEditing(null);
    setDialogOpen(true);
  }

  function openEdit(cat: CategoryWithBudget) {
    setEditing(cat);
    setDialogOpen(true);
  }

  const grouped = React.useMemo(() => {
    const m: Record<TransactionType, CategoryWithBudget[]> = {
      income: [],
      expense: [],
      saving: [],
      debt: [],
    };
    for (const c of categories) m[c.type].push(c);
    return m;
  }, [categories]);

  return (
    <>
      <Tabs
        value={activeTab}
        onValueChange={(v) => setActiveTab(v as TransactionType)}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <TabsList>
            {TRANSACTION_TYPES.map((t) => (
              <TabsTrigger key={t} value={t}>
                {TAB_LABEL[t]}
                <span className="ml-2 text-xs tabular-nums text-muted-foreground">
                  {grouped[t].length}
                </span>
              </TabsTrigger>
            ))}
          </TabsList>
          <Button onClick={openNew} className="gap-2">
            <Plus className="h-4 w-4" />
            New category
          </Button>
        </div>

        {TRANSACTION_TYPES.map((t) => (
          <TabsContent key={t} value={t}>
            {grouped[t].length === 0 ? (
              <EmptyState
                icon={Grid3x3}
                title={`No ${TAB_LABEL[t].toLowerCase()} categories yet`}
                description="Create one to start tracking this type."
                action={
                  <Button onClick={openNew} className="gap-2">
                    <Plus className="h-4 w-4" />
                    New {TAB_LABEL[t].toLowerCase()} category
                  </Button>
                }
              />
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {grouped[t].map((cat) => (
                  <CategoryCard
                    key={cat.id}
                    category={cat}
                    currency={currency}
                    locale={locale}
                    onEdit={openEdit}
                  />
                ))}
              </div>
            )}
          </TabsContent>
        ))}
      </Tabs>

      <CategoryFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        initial={
          editing
            ? {
                id: editing.id,
                name: editing.name,
                type: editing.type,
                color: editing.color,
                icon: editing.icon,
              }
            : undefined
        }
        defaultType={activeTab}
      />
    </>
  );
}
