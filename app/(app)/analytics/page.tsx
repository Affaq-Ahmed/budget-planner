import { LineChart } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/feedback/empty-state";

export default function AnalyticsPage() {
  return (
    <div>
      <PageHeader
        title="Analytics"
        description="Spending trends, category mix, and savings composition."
      />
      <EmptyState
        icon={LineChart}
        title="Charts land in Phase 7"
        description="Daily / weekly / monthly switcher with Recharts."
      />
    </div>
  );
}
