import { z } from "zod";

const optionalTrimmedString = z
  .string()
  .trim()
  .max(240)
  .optional()
  .transform((value) => (value ? value : undefined));

export const checkoutInputSchema = z.object({
  email: z.string().trim().email(),
  fullName: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(7).max(32),
  whatsappNumber: optionalTrimmedString,
  whatsappOptIn: z.coerce.boolean().default(false),
  deliveryMethod: z.enum(["standard", "express"]),
  addressLine1: z.string().trim().min(5).max(160),
  addressLine2: optionalTrimmedString,
  city: z.string().trim().min(2).max(80),
  region: z.string().trim().min(2).max(80),
  postalCode: optionalTrimmedString,
  country: z.string().trim().min(2).max(2).default("GH"),
  deliveryInstructions: optionalTrimmedString
});

export type CheckoutInput = z.infer<typeof checkoutInputSchema>;
