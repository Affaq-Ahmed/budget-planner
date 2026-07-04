import { z } from "zod";
import { isFutureDate } from "@/lib/dates";

// Cent amounts travel as integer-cent strings (JSON-safe), same as
// transactions. Converted to bigint/Number at the edge.
const centsString = z
  .string()
  .regex(/^\d+$/, "Must be a positive integer in cents")
  .refine((s) => BigInt(s) > 0n, "Amount must be greater than zero");

export const transferSchema = z
  .object({
    id: z.string().uuid().optional(),
    clientId: z.string().uuid().optional(),
    fromAccountId: z.string().uuid("Pick a source account"),
    toAccountId: z.string().uuid("Pick a destination account"),
    amountCents: centsString,
    occurredOn: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "YYYY-MM-DD")
      .refine((d) => !isFutureDate(d), "Date can't be in the future"),
    note: z.string().max(500).optional().nullable(),
  })
  .refine((v) => v.fromAccountId !== v.toAccountId, {
    message: "Choose two different accounts",
    path: ["toAccountId"],
  });

export const deleteTransferSchema = z.object({
  id: z.string().uuid(),
});

export type TransferInput = z.infer<typeof transferSchema>;
