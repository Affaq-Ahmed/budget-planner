import type { Metadata } from "next";
import { OfflineRetry } from "./offline-retry";

export const metadata: Metadata = {
  title: "Offline",
};

// Document fallback precached by the service worker (next.config.ts
// `fallbacks.document`). Shown only when a navigation misses both the SW cache
// and the network — visited routes still render from cache. Kept fully static
// so it works with zero connectivity.
export default function OfflinePage() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <div className="mx-auto flex max-w-sm flex-col items-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400">
          {/* Inline SVG so the icon renders without a network/font fetch. */}
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="28"
            height="28"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
          >
            <path d="m2 2 20 20" />
            <path d="M8.5 16.5a5 5 0 0 1 7 0" />
            <path d="M2 8.82a15 15 0 0 1 4.17-2.65" />
            <path d="M10.66 5c4.01-.36 8.14.9 11.34 3.76" />
            <path d="M16.85 11.25a10 10 0 0 1 2.22 1.68" />
            <path d="M5 13a10 10 0 0 1 5.24-2.76" />
          </svg>
        </div>
        <h1 className="mt-5 text-xl font-semibold">You&apos;re offline</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          This page hasn&apos;t been visited yet, so it isn&apos;t cached.
          Anything you log while offline is saved on this device and syncs
          automatically when you reconnect.
        </p>
        <OfflineRetry />
      </div>
    </main>
  );
}
