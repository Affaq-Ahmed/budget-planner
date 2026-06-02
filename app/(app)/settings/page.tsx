import { Settings as SettingsIcon } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/feedback/empty-state";

export default function SettingsPage() {
  return (
    <div>
      <PageHeader
        title="Settings"
        description="Profile, preferences, data, and install."
      />
      <EmptyState icon={SettingsIcon} title="Settings panes land in Phase 10" />
    </div>
  );
}
