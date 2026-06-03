import { Settings as SettingsIcon } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/feedback/empty-state";
import { InstallButton } from "@/components/offline/install-button";
import { SyncIssuesPanel } from "@/components/offline/sync-issues-panel";

export default function SettingsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        description="Profile, preferences, data, and install."
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <InstallButton />
        <SyncIssuesPanel />
      </div>

      <EmptyState
        icon={SettingsIcon}
        title="More settings land in Phase 10"
        description="Profile, currency, theme, data export, and account deletion."
      />
    </div>
  );
}
