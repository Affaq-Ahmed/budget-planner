import { Handshake } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/feedback/empty-state";

export default function DebtsPage() {
  return (
    <div>
      <PageHeader
        title="Debts"
        description="I owe vs. owed to me, with payments tracked separately."
      />
      <EmptyState icon={Handshake} title="Debt tracking lands in Phase 8" />
    </div>
  );
}
