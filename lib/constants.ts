import type { TransactionType, AccountType } from "@/types/enums";

// Starter categories seeded during onboarding (§8.1).
export interface StarterCategory {
  name: string;
  type: TransactionType;
  color: string;
  icon: string;
}

export const STARTER_CATEGORIES: readonly StarterCategory[] = [
  { name: "Salary", type: "income", color: "#10b981", icon: "briefcase" },
  { name: "Food", type: "expense", color: "#f97316", icon: "utensils" },
  { name: "Rent", type: "expense", color: "#6366f1", icon: "home" },
  { name: "Transport", type: "expense", color: "#06b6d4", icon: "car" },
  { name: "Utilities", type: "expense", color: "#eab308", icon: "plug" },
  { name: "Entertainment", type: "expense", color: "#ec4899", icon: "film" },
  { name: "Health", type: "expense", color: "#ef4444", icon: "heart-pulse" },
  { name: "Savings", type: "saving", color: "#0ea5e9", icon: "piggy-bank" },
] as const;

// Currencies the onboarding wizard suggests. Stored as ISO 4217 on profiles.currency.
export interface CurrencyOption {
  code: string;
  label: string;
  symbol: string;
}

export const CURRENCY_OPTIONS: readonly CurrencyOption[] = [
  { code: "USD", label: "US Dollar", symbol: "$" },
  { code: "EUR", label: "Euro", symbol: "€" },
  { code: "GBP", label: "British Pound", symbol: "£" },
  { code: "JPY", label: "Japanese Yen", symbol: "¥" },
  { code: "CNY", label: "Chinese Yuan", symbol: "¥" },
  { code: "INR", label: "Indian Rupee", symbol: "₹" },
  { code: "PKR", label: "Pakistani Rupee", symbol: "₨" },
  { code: "AED", label: "UAE Dirham", symbol: "د.إ" },
  { code: "AUD", label: "Australian $", symbol: "A$" },
  { code: "CAD", label: "Canadian $", symbol: "C$" },
  { code: "CHF", label: "Swiss Franc", symbol: "CHF" },
  { code: "SGD", label: "Singapore $", symbol: "S$" },
] as const;

export const ACCOUNT_TYPE_LABELS: Record<AccountType, string> = {
  cash: "Cash",
  bank: "Bank",
  card: "Card",
  wallet: "Wallet",
  other: "Other",
};

// Money color tokens map to CSS vars in app/globals.css.
export const MONEY_COLOR_VAR: Record<TransactionType, string> = {
  income: "hsl(var(--money-income))",
  expense: "hsl(var(--money-expense))",
  saving: "hsl(var(--money-saving))",
  debt: "hsl(var(--money-debt))",
};
