import { z } from "zod";
import { TRANSACTION_TYPES } from "@/types/enums";

export const categorySchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(1, "Name is required").max(40),
  type: z.enum(TRANSACTION_TYPES),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Pick a color"),
  icon: z.string().trim().min(1).max(40),
});

export const updateCategorySchema = categorySchema.extend({
  id: z.string().uuid(),
});

export const archiveCategorySchema = z.object({
  id: z.string().uuid(),
});

export type CategoryInput = z.infer<typeof categorySchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;
