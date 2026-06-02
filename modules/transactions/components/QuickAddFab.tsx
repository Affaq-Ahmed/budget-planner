"use client";

import { Fab } from "@/components/layout/fab";
import { useQuickAdd } from "./QuickAddSheet";

export function QuickAddFab() {
  const { open } = useQuickAdd();
  return <Fab onClick={open} label="New transaction" />;
}
