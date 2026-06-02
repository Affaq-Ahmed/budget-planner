"use client";

import * as React from "react";
import { Input, type InputProps } from "@/components/ui/input";
import { toCents } from "@/lib/format";
import { cn } from "@/lib/utils";

type MoneyInputProps = Omit<InputProps, "onChange" | "value" | "type"> & {
  // Value is the display string ("12.34"). Cents are emitted via onChange.
  value?: string;
  onChange?: (display: string, cents: bigint) => void;
  currencySymbol?: string;
};

const MoneyInput = React.forwardRef<HTMLInputElement, MoneyInputProps>(
  ({ value = "", onChange, currencySymbol, className, ...props }, ref) => {
    return (
      <div className="relative">
        {currencySymbol && (
          <span
            aria-hidden
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground"
          >
            {currencySymbol}
          </span>
        )}
        <Input
          ref={ref}
          type="text"
          inputMode="decimal"
          value={value}
          data-money
          onChange={(e) => {
            const raw = e.target.value;
            // Allow only digits, one dot, optional leading minus.
            const sanitized = raw
              .replace(/[^\d.-]/g, "")
              .replace(/(?!^)-/g, "")
              .replace(/(\..*)\./g, "$1");
            onChange?.(sanitized, toCents(sanitized));
          }}
          className={cn(
            currencySymbol && "pl-7",
            "text-right tabular-nums",
            className,
          )}
          {...props}
        />
      </div>
    );
  },
);
MoneyInput.displayName = "MoneyInput";

export { MoneyInput };
