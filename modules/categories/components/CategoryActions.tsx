"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Archive, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CategoryFormDialog } from "./CategoryFormDialog";
import { archiveCategory } from "../actions/archive";
import type { TransactionType } from "@/types/enums";

interface CategoryActionsProps {
  category: {
    id: string;
    name: string;
    type: TransactionType;
    color: string;
    icon: string;
    archived: boolean;
  };
}

export function CategoryActions({ category }: CategoryActionsProps) {
  const router = useRouter();
  const [editOpen, setEditOpen] = React.useState(false);
  const [pending, startTransition] = React.useTransition();
  const [error, setError] = React.useState<string | null>(null);

  function onArchive() {
    if (
      !confirm(
        `Archive "${category.name}"? Past transactions stay, but it disappears from pickers.`,
      )
    )
      return;
    setError(null);
    startTransition(async () => {
      const result = await archiveCategory({ id: category.id });
      if ("error" in result) {
        setError(result.error);
        return;
      }
      router.push("/categories");
      router.refresh();
    });
  }

  return (
    <div className="flex items-center gap-2">
      <Button
        variant="outline"
        size="sm"
        onClick={() => setEditOpen(true)}
        className="gap-2"
      >
        <Pencil className="h-3.5 w-3.5" />
        Edit
      </Button>
      {!category.archived && (
        <Button
          variant="outline"
          size="sm"
          onClick={onArchive}
          disabled={pending}
          className="gap-2"
        >
          <Archive className="h-3.5 w-3.5" />
          {pending ? "Archiving…" : "Archive"}
        </Button>
      )}
      {error && (
        <span role="alert" className="text-xs text-destructive">
          {error}
        </span>
      )}
      <CategoryFormDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        initial={category}
      />
    </div>
  );
}
