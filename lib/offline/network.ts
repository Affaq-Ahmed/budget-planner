// Low-level connectivity primitives shared by the outbox/sync layer.
// `hooks/use-online.ts` is the React-component-facing equivalent; this module
// is importable from non-component code (sync loop, submit helper).

export function isOnline(): boolean {
  if (typeof navigator === "undefined") return true;
  return navigator.onLine;
}

// Subscribe to connectivity changes. Returns an unsubscribe fn.
export function onNetworkChange(
  listener: (online: boolean) => void,
): () => void {
  if (typeof window === "undefined") return () => {};
  const on = () => listener(true);
  const off = () => listener(false);
  window.addEventListener("online", on);
  window.addEventListener("offline", off);
  return () => {
    window.removeEventListener("online", on);
    window.removeEventListener("offline", off);
  };
}
