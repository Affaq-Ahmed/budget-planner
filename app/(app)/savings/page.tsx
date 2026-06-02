import { PiggyBank } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/feedback/empty-state";

export default function SavingsPage() {
  return (
    <div>
      <PageHeader
        title="Savings"
        description="Explicit savings plus implicit underspend — both, always together."
      />
      <EmptyState icon={PiggyBank} title="Savings & goals land in Phase 8" />
    </div>
  );
}
