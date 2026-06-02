import { History } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/feedback/empty-state";

export default function HistoryPage() {
  return (
    <div>
      <PageHeader
        title="History"
        description="Past months as read-only snapshots."
      />
      <EmptyState
        icon={History}
        title="Monthly archive lands in Phase 7"
        description="Jump back to any past month and see a frozen view of the dashboard."
      />
    </div>
  );
}
