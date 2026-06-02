import { ArrowRightLeft } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/feedback/empty-state";

export default function TransactionsPage() {
  return (
    <div>
      <PageHeader
        title="Transactions"
        description="Log income, expenses, savings, and debt movements."
      />
      <EmptyState
        icon={ArrowRightLeft}
        title="No transactions yet"
        description="Add your first one — full CRUD lands in Phase 5."
      />
    </div>
  );
}
