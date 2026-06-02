"use client";

import * as React from "react";
import { Select, type SelectProps } from "@/components/ui/select";
import type { AccountType } from "@/types/enums";

export interface AccountOption {
  id: string;
  name: string;
  type: AccountType;
}

interface AccountSelectProps extends Omit<SelectProps, "children"> {
  options: readonly AccountOption[];
  placeholder?: string;
}

const AccountSelect = React.forwardRef<HTMLSelectElement, AccountSelectProps>(
  ({ options, placeholder = "Pick an account", ...props }, ref) => {
    return (
      <Select ref={ref} {...props}>
        <option value="" disabled>
          {placeholder}
        </option>
        {options.map((o) => (
          <option key={o.id} value={o.id}>
            {o.name}
          </option>
        ))}
      </Select>
    );
  },
);
AccountSelect.displayName = "AccountSelect";

export { AccountSelect };
