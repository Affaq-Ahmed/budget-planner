import { z } from "zod";
import { DEBT_KINDS } from "@/types/enums";
import { isFutureDate } from "@/lib/dates";

const positiveCentsString = z
  .string()
  .regex(/^\d+$/, "Must be a positive integer (cents)")
  .refine((s) => BigInt(s) > 0n, "Amount must be greater than zero");

export const debtSchema = z.object({
  id: z.string().uuid().optional(),
  kind: z.enum(DEBT_KINDS),
  counterparty: z.string().trim().min(1, "Who?").max(80),
  principalCents: positiveCentsString,
  dueDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "YYYY-MM-DD")
    .nullable()
    .optional(),
  note: z.string().max(500).nullable().optional(),
});

export const updateDebtSchema = debtSchema.extend({
  id: z.string().uuid(),
});

export const deleteDebtSchema = z.object({
  id: z.string().uuid(),
});

export const markSettledSchema = z.object({
  id: z.string().uuid(),
  settled: z.boolean().default(true),
  // Settling a debt that still has a remaining balance requires an explicit
  // write-off — the action rejects otherwise so money can't silently vanish.
  writeOffRemainder: z.boolean().optional(),
});

export const debtPaymentSchema = z.object({
  debtId: z.string().uuid(),
  amountCents: positiveCentsString,
  paidOn: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "YYYY-MM-DD")
    .refine((d) => !isFutureDate(d), "Date can't be in the future"),
  note: z.string().max(500).nullable().optional(),
  // Optional account this payment moved money in/out of. The sign applied to
  // the account balance is derived from the debt's kind (see
  // getAccountsWithBalance), so the user never picks a direction.
  accountId: z.string().uuid().nullable().optional(),
});

export type DebtInput = z.infer<typeof debtSchema>;
export type UpdateDebtInput = z.infer<typeof updateDebtSchema>;
export type DebtPaymentInput = z.infer<typeof debtPaymentSchema>;
