"use client";

import * as React from "react";
import { Download } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { SITE } from "@/lib/site";

// Minimal typing for the non-standard install prompt event (§10.1).
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

// "Install app" card. Captures the deferred `beforeinstallprompt` event and
// surfaces a button; hides itself once installed or when the browser already
// runs the app in standalone mode.
export function InstallButton() {
  const [deferred, setDeferred] =
    React.useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = React.useState(false);

  React.useEffect(() => {
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      // iOS Safari
      (window.navigator as { standalone?: boolean }).standalone === true;
    if (standalone) setInstalled(true);

    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setDeferred(null);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  async function handleInstall() {
    if (!deferred) return;
    await deferred.prompt();
    const { outcome } = await deferred.userChoice;
    if (outcome === "accepted") setInstalled(true);
    setDeferred(null);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Install app</CardTitle>
        <CardDescription>
          Add {SITE.name} to your home screen for a full-screen, offline-capable
          experience.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {installed ? (
          <p className="text-sm text-muted-foreground">App is installed. 🎉</p>
        ) : deferred ? (
          <Button onClick={handleInstall} className="gap-2">
            <Download className="h-4 w-4" />
            Install
          </Button>
        ) : (
          <p className="text-sm text-muted-foreground">
            Use your browser&apos;s “Add to Home Screen” / “Install” option. On
            supported browsers an Install button appears here automatically.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
