"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  formatMonthLabel,
  shiftMonth,
  type MonthDateString,
} from "@/lib/dates";

interface MonthSwitcherProps {
  month: MonthDateString; // YYYY-MM-01
  onChange: (month: MonthDateString) => void;
  // Disable forward when we don't want to peek into the future month.
  maxMonth?: MonthDateString;
}

export function MonthSwitcher({
  month,
  onChange,
  maxMonth,
}: MonthSwitcherProps) {
  const canGoForward = !maxMonth || month < maxMonth;
  return (
    <div className="flex items-center gap-2">
      <Button
        type="button"
        variant="outline"
        size="icon"
        aria-label="Previous month"
        onClick={() => onChange(shiftMonth(month, -1))}
      >
        <ChevronLeft className="h-4 w-4" />
      </Button>
      <div className="min-w-[8.5rem] text-center text-sm font-medium tabular-nums">
        {formatMonthLabel(month)}
      </div>
      <Button
        type="button"
        variant="outline"
        size="icon"
        disabled={!canGoForward}
        aria-label="Next month"
        onClick={() => onChange(shiftMonth(month, 1))}
      >
        <ChevronRight className="h-4 w-4" />
      </Button>
    </div>
  );
}
