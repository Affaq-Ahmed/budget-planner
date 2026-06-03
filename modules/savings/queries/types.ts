import type { Tables } from "@/lib/supabase/types";

export type SavingsGoalRow = Tables<"savings_goals">;

export interface SavingsGoalWithProgress {
  id: string;
  name: string;
  target_amount_cents: number;
  target_date: string | null;
  category_id: string | null;
  category_name: string | null;
  category_color: string | null;
  archived: boolean;
  current_cents: number;
  // True iff current >= target (goal hit, even before archive).
  reached: boolean;
}

export interface SavingsSummary {
  // Sum of saving transactions in the current month (user TZ).
  thisMonthCents: number;
  // Sum of all-time saving transactions.
  allTimeCents: number;
}

export interface SavingCategoryOption {
  id: string;
  name: string;
  color: string;
}
