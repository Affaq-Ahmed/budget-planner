"use client";

import * as React from "react";
import { AlertTriangle, CheckCircle2, RefreshCw, Trash2 } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import {
  listOutbox,
  onOutboxChanged,
  remove,
  retryItem,
  type OutboxItem,
} from "@/lib/offline/outbox";
import { flushOutbox } from "@/lib/offline/sync";
import { useOutboxStore } from "@/lib/offline/store";

const OP_LABEL: Record<OutboxItem["op"], string> = {
  create: "New transaction",
  update: "Edited transaction",
  delete: "Deleted transaction",
};

// Settings panel listing queued/failed offline writes (§10.3). Pending items
// sync automatically; failed items (retries exhausted or rejected by the
// server) get manual Retry / Discard controls.
export function SyncIssuesPanel() {
  const [items, setItems] = React.useState<OutboxItem[] | null>(null);
  const refresh = useOutboxStore((s) => s.refresh);

  const reload = React.useCallback(() => {
    listOutbox()
      .then(setItems)
      .catch(() => setItems([]));
  }, []);

  React.useEffect(() => {
    reload();
    return onOutboxChanged(reload);
  }, [reload]);

  async function handleRetry(id: string) {
    await retryItem(id);
    const result = await flushOutbox();
    await refresh();
    if (result.synced > 0) toast.success("Synced");
  }

  async function handleDiscard(id: string) {
    await remove(id);
    await refresh();
    toast.success("Discarded");
  }

  async function handleRetryAll() {
    if (!items) return;
    await Promise.all(
      items.filter((i) => i.status === "failed").map((i) => retryItem(i.id)),
    );
    const result = await flushOutbox();
    await refresh();
    if (result.synced > 0) toast.success(`Synced ${result.synced}`);
  }

  const pending = items?.filter((i) => i.status === "pending") ?? [];
  const failed = items?.filter((i) => i.status === "failed") ?? [];

  return (
    <Card>
      <CardHeader className="flex-row items-start justify-between gap-3 space-y-0">
        <div className="space-y-1.5">
          <CardTitle>Sync</CardTitle>
          <CardDescription>
            Changes you make offline are queued on this device and synced when
            you reconnect.
          </CardDescription>
        </div>
        {failed.length > 0 && (
          <Button size="sm" variant="outline" onClick={handleRetryAll}>
            <RefreshCw className="h-4 w-4" />
            Retry all
          </Button>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        {items === null ? (
          <p className="text-sm text-muted-foreground">Loading…</p>
        ) : items.length === 0 ? (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <CheckCircle2 className="h-4 w-4 text-emerald-500" aria-hidden />
            Everything is synced.
          </div>
        ) : (
          <>
            {pending.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Waiting to sync ({pending.length})
                </p>
                <ul className="divide-y rounded-md border">
                  {pending.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-center justify-between gap-3 px-3 py-2 text-sm"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium">
                          {item.label ?? OP_LABEL[item.op]}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {OP_LABEL[item.op]}
                        </p>
                      </div>
                      <RefreshCw
                        className="h-4 w-4 shrink-0 text-muted-foreground"
                        aria-label="Pending"
                      />
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {failed.length > 0 && (
              <div className="space-y-2">
                <p className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-destructive">
                  <AlertTriangle className="h-3.5 w-3.5" aria-hidden />
                  Sync issues ({failed.length})
                </p>
                <ul className="divide-y rounded-md border border-destructive/30">
                  {failed.map((item) => (
                    <li key={item.id} className="px-3 py-2 text-sm">
                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate font-medium">
                            {item.label ?? OP_LABEL[item.op]}
                          </p>
                          {item.lastError && (
                            <p className="truncate text-xs text-destructive">
                              {item.lastError}
                            </p>
                          )}
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleRetry(item.id)}
                          >
                            <RefreshCw className="h-4 w-4" />
                            Retry
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-destructive hover:text-destructive"
                            onClick={() => handleDiscard(item.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                            Discard
                          </Button>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
