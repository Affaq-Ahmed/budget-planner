import { LayoutDashboard } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/feedback/empty-state";

export default function DashboardPage() {
  return (
    <div>
      <PageHeader
        title="Dashboard"
        description="Live numbers land in Phase 7."
      />
      <EmptyState
        icon={LayoutDashboard}
        title="Your dashboard will go here"
        description="KPI cards, the savings split, projections, and budget rail arrive in Phase 7."
      />
    </div>
  );
}
