import { Wallet } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/feedback/empty-state";

export default function BudgetsPage() {
  return (
    <div>
      <PageHeader
        title="Budgets"
        description="Plan the month, then watch projections track reality."
      />
      <EmptyState
        icon={Wallet}
        title="No budgets yet"
        description="The monthly plan + setup wizard lands in Phase 6."
      />
    </div>
  );
}
