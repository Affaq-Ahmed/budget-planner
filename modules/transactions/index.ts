// Client-safe barrel. Server queries (next/headers-dependent) live in
// `./server`; importing them from a client component would pull
// `next/headers` into the browser bundle.

export {
  transactionSchema,
  updateTransactionSchema,
  deleteTransactionSchema,
  filterSchema,
} from "./schemas";
export type {
  TransactionInput,
  UpdateTransactionInput,
  TransactionFilter,
} from "./schemas";

export {
  createTransaction,
  type TransactionActionResult,
} from "./actions/create";
export { updateTransaction } from "./actions/update";
export {
  deleteTransaction,
  type DeleteTransactionResult,
} from "./actions/delete";
export { fetchTransactionsPage } from "./actions/fetch-page";

export type { CategoryOption, AccountOption } from "./queries/filter-options";
export type {
  TransactionWithLabels,
  TransactionsPage,
  TransactionRow as TransactionDbRow,
} from "./queries/types";

export { TransactionForm } from "./components/TransactionForm";
export { TransactionsView } from "./components/TransactionsView";
export { QuickAddProvider, useQuickAdd } from "./components/QuickAddSheet";
export { QuickAddFab } from "./components/QuickAddFab";
