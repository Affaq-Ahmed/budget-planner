import { z } from "zod";

// All cents go on the wire as integer strings — bigint isn't JSON-safe.
const centsString = z
  .string()
  .regex(/^-?\d+$/, "Cents must be an integer string");

const monthKey = z
  .string()
  .regex(/^\d{4}-\d{2}-01$/, "Month must be YYYY-MM-01");

// Single inline budget edit on /budgets.
export const updateBudgetSchema = z.object({
  categoryId: z.string().uuid(),
  month: monthKey,
  amountCents: centsString,
});

// Atomic plan save — input contract for the save_monthly_plan RPC.
export const savePlanSchema = z.object({
  month: monthKey,
  expectedIncomeCents: centsString,
  allocations: z.array(
    z.object({
      categoryId: z.string().uuid(),
      amountCents: centsString,
    }),
  ),
});

export type UpdateBudgetInput = z.infer<typeof updateBudgetSchema>;
export type SavePlanInput = z.infer<typeof savePlanSchema>;
