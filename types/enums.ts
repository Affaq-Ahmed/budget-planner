// Narrow unions for columns that are TEXT with a CHECK constraint at the DB
// layer. The Supabase type generator widens these to `string`; re-narrow here
// so app code can switch exhaustively.

export type TransactionType = "income" | "expense" | "saving" | "debt";
export type AccountType = "cash" | "bank" | "card" | "wallet" | "other";
export type DebtKind = "owed_to_me" | "i_owe";
export type Theme = "light" | "dark" | "system";

export const TRANSACTION_TYPES = [
  "income",
  "expense",
  "saving",
  "debt",
] as const satisfies readonly TransactionType[];

export const ACCOUNT_TYPES = [
  "cash",
  "bank",
  "card",
  "wallet",
  "other",
] as const satisfies readonly AccountType[];

export const DEBT_KINDS = [
  "owed_to_me",
  "i_owe",
] as const satisfies readonly DebtKind[];

export const THEMES = [
  "light",
  "dark",
  "system",
] as const satisfies readonly Theme[];
