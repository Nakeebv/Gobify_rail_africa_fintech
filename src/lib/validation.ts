/**
 * Input validation. Every write path goes through one of these schemas, so a
 * malformed payload is rejected before it reaches the database.
 */
import { z } from "zod";

const email = z.string().trim().toLowerCase().email("Enter a valid email address.");

/** Nigerian mobile: 0803…, 803…, +234803… */
const ngPhone = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s-]/g, ""))
  .refine((v) => /^(\+?234|0)[789][01]\d{8}$/.test(v), "Use a Nigerian mobile number, for example 0803 555 0142.");

export const password = z
  .string()
  .min(8, "Use at least 8 characters.")
  .refine((v) => {
    let score = 0;
    if (v.length >= 8) score++;
    if (/[A-Z]/.test(v) && /[a-z]/.test(v)) score++;
    if (/\d/.test(v)) score++;
    if (/[^A-Za-z0-9]/.test(v)) score++;
    return score >= 3;
  }, "Mix upper and lower case with a number or a symbol.");

export const pin = z.string().regex(/^\d{4}$/, "Your PIN is 4 digits.");

export const registerSchema = z.object({
  firstName: z.string().trim().min(1, "Enter your first name.").max(80),
  lastName: z.string().trim().min(1, "Enter your last name.").max(80),
  email,
  phone: ngPhone,
  password,
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Enter your password."),
});

export const staffLoginSchema = z.object({
  email,
  password: z.string().min(1, "Enter your password."),
});

export const recipientBankSchema = z.object({
  label: z.string().trim().max(60).optional(),
  bankName: z.string().trim().min(1).max(120),
  accountNumber: z.string().trim().regex(/^\d{10}$/, "Account numbers are 10 digits."),
  accountName: z.string().trim().min(1).max(120),
});

export const recipientCryptoSchema = z.object({
  label: z.string().trim().max(60).optional(),
  blockchainSlug: z.string().trim().min(1).max(40),
  address: z.string().trim().min(8).max(128),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;

/** Flattens a ZodError into `{ field: message }` for form rendering. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "form";
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}
