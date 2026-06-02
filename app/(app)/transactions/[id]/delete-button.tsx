"use client";

import { useRouter } from "next/navigation";
import * as React from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { deleteTransaction } from "@/modules/transactions";
import { toast } from "@/hooks/use-toast";

export function DeleteTransactionButton({ id }: { id: string }) {
  const router = useRouter();
  const [pending, startTransition] = React.useTransition();

  function onDelete() {
    if (!confirm("Delete this transaction? You can undo right after.")) return;
    startTransition(async () => {
      const result = await deleteTransaction({ id });
      if ("error" in result) {
        toast.error(result.error);
        return;
      }
      toast.success("Transaction deleted");
      router.push("/transactions");
      router.refresh();
    });
  }

  return (
    <Button
      type="button"
      variant="outline"
      onClick={onDelete}
      disabled={pending}
      className="gap-2 text-destructive hover:bg-destructive/10 hover:text-destructive"
    >
      <Trash2 className="h-3.5 w-3.5" />
      {pending ? "Deleting…" : "Delete"}
    </Button>
  );
}
