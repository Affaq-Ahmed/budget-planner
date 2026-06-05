// Client-safe barrel. Server queries live in `./server`.

export {
  debtSchema,
  updateDebtSchema,
  deleteDebtSchema,
  markSettledSchema,
  debtPaymentSchema,
  type DebtInput,
  type UpdateDebtInput,
  type DebtPaymentInput,
} from "./schemas";

export { createDebt, type DebtActionResult } from "./actions/create-debt";
export { updateDebt } from "./actions/update-debt";
export { deleteDebt, type DeleteDebtResult } from "./actions/delete-debt";
export {
  markDebtSettled,
  type MarkSettledResult,
} from "./actions/mark-settled";
export { addDebtPayment, type AddPaymentResult } from "./actions/add-payment";

export type {
  DebtWithRemaining,
  DebtDetail,
  DebtRow,
  DebtPaymentRow,
} from "./queries/types";
export type { DebtOption } from "./queries/list";

export { DebtsView } from "./components/DebtsView";
export { DebtFormDialog } from "./components/DebtFormDialog";
