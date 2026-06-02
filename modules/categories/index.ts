export {
  categorySchema,
  updateCategorySchema,
  archiveCategorySchema,
} from "./schemas";
export type { CategoryInput, UpdateCategoryInput } from "./schemas";

export { createCategory, type CategoryActionResult } from "./actions/create";
export { updateCategory } from "./actions/update";
export { archiveCategory, type ArchiveResult } from "./actions/archive";

export {
  getCategoriesWithBudget,
  type CategoryWithBudget,
  type CategoryRow,
} from "./queries/list";
export {
  getCategoryDetail,
  type CategoryDetail,
  type CategoryHistoryRow,
  type CategoryBudgetStatus,
  type CategoryLifetimeStats,
} from "./queries/detail";

export { CategoriesView } from "./components/CategoriesView";
export { CategoryActions } from "./components/CategoryActions";
export { CategoryTrendChart } from "./components/CategoryTrendChart";
export { CategoryFormDialog } from "./components/CategoryFormDialog";
