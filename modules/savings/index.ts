// Client-safe barrel. Server queries live in `./server`.

export {
  savingsGoalSchema,
  updateSavingsGoalSchema,
  archiveSavingsGoalSchema,
  type SavingsGoalInput,
  type UpdateSavingsGoalInput,
} from "./schemas";

export {
  createSavingsGoal,
  type SavingsGoalActionResult,
} from "./actions/create-goal";
export { updateSavingsGoal } from "./actions/update-goal";
export {
  archiveSavingsGoal,
  type ArchiveGoalResult,
} from "./actions/archive-goal";

export type {
  SavingsGoalWithProgress,
  SavingsSummary,
  SavingCategoryOption,
} from "./queries/types";

export { SavingsView } from "./components/SavingsView";
export { GoalFormDialog } from "./components/GoalFormDialog";
