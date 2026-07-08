import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(100),
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

export const reviewSchema = z.object({
  productId: z.string().min(1),
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().max(2000).optional(),
});

export const discountCodeSchema = z.object({
  code: z.string().trim().min(3).max(40).toUpperCase(),
  type: z.enum(["PERCENT", "AMOUNT"]),
  amount: z.number().int().positive(),
  maxUses: z.number().int().positive().optional().nullable(),
  expiresAt: z.string().optional().nullable(),
  active: z.boolean().optional(),
});

export const productSchema = z.object({
  title: z.string().trim().min(1).max(200),
  slug: z
    .string()
    .trim()
    .min(1)
    .max(200)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug must be lowercase, alphanumeric, hyphen-separated"),
  description: z.string().trim().min(1),
  level: z.enum(["GCSE", "A_LEVEL"]),
  examBoard: z.string().trim().min(1).max(50),
  tier: z.string().trim().max(50).optional().nullable(),
  priceCents: z.number().int().positive(),
  subjectId: z.string().min(1),
  published: z.boolean().optional(),
});
