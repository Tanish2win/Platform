import { z } from "zod";

const email = z.string().trim().toLowerCase().email("Enter a valid email address").max(254);
const password = z
  .string()
  .min(8, "Use at least 8 characters")
  .max(72, "Use 72 characters or fewer")
  .regex(/[A-Za-z]/, "Include at least one letter")
  .regex(/[0-9]/, "Include at least one number");

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name").max(80),
  email,
  password,
});
export const loginSchema = z.object({ email, password: z.string().min(1, "Enter your password").max(72) });
export const forgotSchema = z.object({ email });
export const resetSchema = z.object({ password });

export type ActionState = { error?: string; success?: string; fieldErrors?: Record<string, string[]> };
