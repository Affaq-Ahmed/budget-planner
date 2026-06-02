// Client-safe barrel. Server queries live in `./server`.

export type {
  MonthSummary,
  RecentTransaction,
  CategoryBreakdownRow,
  DailySpendPoint,
  MonthSummaryRangeRow,
  DashboardData,
  InsightSet,
  AnalyticsData,
} from "./queries/types";

export { DashboardView } from "./components/DashboardView";
export { AnalyticsViewer } from "./components/AnalyticsView";
export type { AnalyticsView } from "./components/AnalyticsView";
export { HistoryListView } from "./components/HistoryListView";
