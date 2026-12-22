import { z } from "zod";

export const PHONE_RE = /^\+[1-9]\d{7,14}$/;
export const TRIGGER_KEY_RE = /^[a-z][a-z0-9_]{1,49}$/;

/** "+91 98765-43210" / "919876543210" -> "+919876543210" ("" stays ""). */
export function normalisePhone(value: string): string {
  const compact = value.replace(/[\s\-().]/g, "");
  if (!compact) return "";
  return compact.startsWith("+") ? compact : `+${compact}`;
}

const phone = z
  .string()
  .trim()
  .refine((v) => v === "" || PHONE_RE.test(normalisePhone(v)), {
    message: "Use international format, e.g. +919876543210.",
  });

export const loginSchema = z.object({
  email: z.email("Enter a valid email address."),
  password: z.string().min(1, "Enter your password."),
});

export const registerSchema = z.object({
  first_name: z.string().trim().min(1, "Tell us your first name."),
  last_name: z.string().trim(),
  email: z.email("Enter a valid email address."),
  password: z.string().min(8, "Use at least 8 characters."),
  phone_number: phone,
});

export const forgotPasswordSchema = z.object({
  email: z.email("Enter a valid email address."),
});

export const resetPasswordSchema = z
  .object({
    new_password: z.string().min(8, "Use at least 8 characters."),
    confirm: z.string(),
  })
  .refine((v) => v.new_password === v.confirm, {
    message: "The passwords don't match.",
    path: ["confirm"],
  });

export const profileSchema = z.object({
  first_name: z.string().trim().min(1, "Tell us your first name."),
  last_name: z.string().trim(),
  phone_number: phone,
});

/** Where to go after login: a safe internal `next`, else by role. */
export function postLoginPath(next: string | null, isStaff: boolean): string {
  if (next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/login")) {
    return next;
  }
  return isStaff ? "/admin/notifications" : "/dashboard";
}

export type LoginValues = z.infer<typeof loginSchema>;
export type RegisterValues = z.infer<typeof registerSchema>;
export type ProfileValues = z.infer<typeof profileSchema>;
