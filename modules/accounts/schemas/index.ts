import { z } from "zod";
import { ACCOUNT_TYPES } from "@/types/enums";

export const accountSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(1, "Name is required").max(40),
  type: z.enum(ACCOUNT_TYPES),
  // Cents serialised as a string for transport (bigint isn't JSON-safe).
  openingBalanceCents: z
    .string()
    .regex(/^-?\d+$/, "Must be an integer (cents)"),
});

export const updateAccountSchema = accountSchema.extend({
  id: z.string().uuid(),
});

export const archiveAccountSchema = z.object({
  id: z.string().uuid(),
});

export type AccountInput = z.infer<typeof accountSchema>;
export type UpdateAccountInput = z.infer<typeof updateAccountSchema>;
