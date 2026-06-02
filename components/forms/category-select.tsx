"use client";

import * as React from "react";
import { Select, type SelectProps } from "@/components/ui/select";
import type { TransactionType } from "@/types/enums";

export interface CategoryOption {
  id: string;
  name: string;
  type: TransactionType;
}

interface CategorySelectProps extends Omit<SelectProps, "children"> {
  options: readonly CategoryOption[];
  filterByType?: TransactionType;
  placeholder?: string;
}

const CategorySelect = React.forwardRef<HTMLSelectElement, CategorySelectProps>(
  (
    { options, filterByType, placeholder = "Pick a category", ...props },
    ref,
  ) => {
    const filtered = filterByType
      ? options.filter((o) => o.type === filterByType)
      : options;
    return (
      <Select ref={ref} {...props}>
        <option value="" disabled>
          {placeholder}
        </option>
        {filtered.map((o) => (
          <option key={o.id} value={o.id}>
            {o.name}
          </option>
        ))}
      </Select>
    );
  },
);
CategorySelect.displayName = "CategorySelect";

export { CategorySelect };
