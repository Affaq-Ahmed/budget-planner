export type { Database, Json, Tables } from "@/lib/supabase/types";
import type { Database } from "@/lib/supabase/types";

export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
export type Account = Database["public"]["Tables"]["accounts"]["Row"];
export type Category = Database["public"]["Tables"]["categories"]["Row"];
export type Budget = Database["public"]["Tables"]["budgets"]["Row"];
export type MonthlyPlan = Database["public"]["Tables"]["monthly_plans"]["Row"];
export type Transaction = Database["public"]["Tables"]["transactions"]["Row"];
export type SavingsGoal = Database["public"]["Tables"]["savings_goals"]["Row"];
export type Debt = Database["public"]["Tables"]["debts"]["Row"];
export type DebtPayment = Database["public"]["Tables"]["debt_payments"]["Row"];
