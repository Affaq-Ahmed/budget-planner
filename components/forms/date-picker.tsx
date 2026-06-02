"use client";

import * as React from "react";
import { Input, type InputProps } from "@/components/ui/input";

// Phase 3 leans on the native <input type="date"> control — battle-tested,
// accessible, and works offline. A Radix-based calendar lands in Phase 10
// polish.
export type DatePickerProps = Omit<InputProps, "type">;

const DatePicker = React.forwardRef<HTMLInputElement, DatePickerProps>(
  (props, ref) => <Input ref={ref} type="date" {...props} />,
);
DatePicker.displayName = "DatePicker";

export { DatePicker };
