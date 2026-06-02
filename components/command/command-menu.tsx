"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Command } from "cmdk";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { NAV_ITEMS } from "@/components/layout/nav";
import { cn } from "@/lib/utils";

interface CommandMenuContextValue {
  open: () => void;
  close: () => void;
  isOpen: boolean;
}

const CommandMenuContext = React.createContext<CommandMenuContextValue | null>(
  null,
);

export function useCommandMenu(): CommandMenuContextValue {
  const ctx = React.useContext(CommandMenuContext);
  if (!ctx) {
    // Topbar may render before the provider mounts in tests — return a no-op
    // shape rather than throwing so the UI stays usable.
    return { open: () => {}, close: () => {}, isOpen: false };
  }
  return ctx;
}

export function CommandMenuProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isOpen, setIsOpen] = React.useState(false);
  const router = useRouter();

  React.useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setIsOpen((v) => !v);
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const value = React.useMemo<CommandMenuContextValue>(
    () => ({
      open: () => setIsOpen(true),
      close: () => setIsOpen(false),
      isOpen,
    }),
    [isOpen],
  );

  function go(href: string) {
    setIsOpen(false);
    router.push(href);
  }

  return (
    <CommandMenuContext.Provider value={value}>
      {children}
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="overflow-hidden p-0" hideClose>
          <DialogTitle className="sr-only">Command menu</DialogTitle>
          <DialogDescription className="sr-only">
            Jump to a section.
          </DialogDescription>
          <Command className="flex w-full flex-col" label="Command menu">
            <Command.Input
              placeholder="Jump to…"
              className={cn(
                "flex h-12 w-full border-b bg-transparent px-4 text-sm outline-none placeholder:text-muted-foreground",
              )}
            />
            <Command.List className="max-h-80 overflow-y-auto p-2">
              <Command.Empty className="py-6 text-center text-sm text-muted-foreground">
                No matches.
              </Command.Empty>
              <Command.Group
                heading="Navigate"
                className="text-xs font-medium text-muted-foreground"
              >
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Command.Item
                      key={item.href}
                      value={item.label}
                      onSelect={() => go(item.href)}
                      className="flex cursor-pointer items-center gap-2 rounded-sm px-2 py-2 text-sm text-foreground aria-selected:bg-accent aria-selected:text-accent-foreground"
                    >
                      <Icon
                        className="h-4 w-4 text-muted-foreground"
                        aria-hidden
                      />
                      {item.label}
                    </Command.Item>
                  );
                })}
              </Command.Group>
            </Command.List>
          </Command>
        </DialogContent>
      </Dialog>
    </CommandMenuContext.Provider>
  );
}
