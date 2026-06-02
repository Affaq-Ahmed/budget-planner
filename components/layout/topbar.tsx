"use client";

import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";
import { UserMenu } from "./user-menu";
import { useCommandMenu } from "@/components/command/command-menu";

interface TopbarProps {
  email: string;
  fullName?: string | null;
}

export function Topbar({ email, fullName }: TopbarProps) {
  const { open } = useCommandMenu();

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-2 border-b bg-background/95 px-4 backdrop-blur md:px-6">
      <Button
        variant="outline"
        onClick={open}
        className="hidden md:flex md:w-72 md:justify-between md:text-muted-foreground"
      >
        <span className="inline-flex items-center gap-2">
          <Search className="h-4 w-4" aria-hidden />
          Search…
        </span>
        <kbd className="rounded border bg-muted px-1.5 py-0.5 text-[10px] font-medium">
          ⌘K
        </kbd>
      </Button>
      <Button
        variant="ghost"
        size="icon"
        onClick={open}
        className="md:hidden"
        aria-label="Search"
      >
        <Search className="h-4 w-4" />
      </Button>
      <div className="ml-auto flex items-center gap-1">
        <ThemeToggle />
        <UserMenu email={email} fullName={fullName} />
      </div>
    </header>
  );
}
