import { z } from "zod";
import { TRANSACTION_TYPES, ACCOUNT_TYPES } from "@/types/enums";

const transactionTypeEnum = z.enum(TRANSACTION_TYPES);
const accountTypeEnum = z.enum(ACCOUNT_TYPES);

export const onboardingSchema = z.object({
  fullName: z.string().trim().min(1, "Enter your name").max(120),
  currency: z
    .string()
    .trim()
    .regex(/^[A-Z]{3}$/, "Use a 3-letter currency code"),
  locale: z.string().trim().min(2).max(20),
  timezone: z.string().trim().min(1),
  categories: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(40),
        type: transactionTypeEnum,
        color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
        icon: z.string().min(1).max(40),
      }),
    )
    .min(1, "Pick at least one category"),
  account: z.object({
    name: z.string().trim().min(1, "Name your first account").max(40),
    type: accountTypeEnum,
    openingBalanceCents: z
      .string()
      .regex(/^-?\d+$/, "Must be an integer (cents)")
      .default("0"),
  }),
});

export type OnboardingInput = z.infer<typeof onboardingSchema>;
