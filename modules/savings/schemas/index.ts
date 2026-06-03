import { z } from "zod";

const centsString = z
  .string()
  .regex(/^\d+$/, "Must be a positive integer (cents)")
  .refine((s) => BigInt(s) > 0n, "Target must be greater than zero");

export const savingsGoalSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(1, "Name is required").max(60),
  targetAmountCents: centsString,
  targetDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "YYYY-MM-DD")
    .nullable()
    .optional(),
  categoryId: z.string().uuid().nullable().optional(),
});

export const updateSavingsGoalSchema = savingsGoalSchema.extend({
  id: z.string().uuid(),
});

export const archiveSavingsGoalSchema = z.object({
  id: z.string().uuid(),
});

export type SavingsGoalInput = z.infer<typeof savingsGoalSchema>;
export type UpdateSavingsGoalInput = z.infer<typeof updateSavingsGoalSchema>;
