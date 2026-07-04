import { z } from "zod";
import { TRANSACTION_TYPES } from "@/types/enums";
import { isFutureDate } from "@/lib/dates";

// All amounts on the wire are integer-cent strings; the form converts to
// bigint at the edge so React state stays JSON-safe.
const centsString = z
  .string()
  .regex(/^\d+$/, "Must be a positive integer in cents")
  .refine((s) => BigInt(s) > 0n, "Amount must be greater than zero");

export const transactionSchema = z.object({
  id: z.string().uuid().optional(),
  clientId: z.string().uuid().optional(),
  type: z.enum(TRANSACTION_TYPES),
  amountCents: centsString,
  categoryId: z.string().uuid().nullable().optional(),
  accountId: z.string().uuid().nullable().optional(),
  occurredOn: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "YYYY-MM-DD")
    .refine((d) => !isFutureDate(d), "Date can't be in the future"),
  note: z.string().max(500).optional().nullable(),
  paymentMethod: z.string().max(50).optional().nullable(),
});

export const updateTransactionSchema = transactionSchema.extend({
  id: z.string().uuid(),
});

export const deleteTransactionSchema = z.object({
  id: z.string().uuid(),
});

// Filter shape consumed by getTransactions + the FilterBar UI.
export const filterSchema = z.object({
  types: z.array(z.enum(TRANSACTION_TYPES)).optional(),
  categoryId: z.string().uuid().nullable().optional(),
  accountId: z.string().uuid().nullable().optional(),
  from: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "YYYY-MM-DD")
    .optional(),
  to: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "YYYY-MM-DD")
    .optional(),
  q: z.string().trim().max(120).optional(),
});

export type TransactionInput = z.infer<typeof transactionSchema>;
export type UpdateTransactionInput = z.infer<typeof updateTransactionSchema>;
export type TransactionFilter = z.infer<typeof filterSchema>;
