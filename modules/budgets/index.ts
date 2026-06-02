// Client-safe barrel. Server queries (next/headers-dependent) live in
// `./server`.

export {
  updateBudgetSchema,
  savePlanSchema,
  type UpdateBudgetInput,
  type SavePlanInput,
} from "./schemas";

export { updateBudget, type UpdateBudgetResult } from "./actions/update-budget";
export { saveMonthlyPlan, type SavePlanResult } from "./actions/save-plan";

export type {
  BudgetStatusRow,
  MonthlyPlan,
  MonthTotals,
  PlanPrefill,
} from "./queries/types";
export type { ExpenseCategoryOption } from "./queries/categories";

export { BudgetsView } from "./components/BudgetsView";
export { SetupWizard } from "./components/SetupWizard";
export { PlanCard } from "./components/PlanCard";
