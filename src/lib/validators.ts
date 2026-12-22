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

export const TIME_UNITS = { minutes: 1, hours: 60, days: 1440 } as const;
export type TimeUnit = keyof typeof TIME_UNITS;

export const triggerSchema = z
  .object({
    name: z.string().trim().min(1, "Give the trigger a name.").max(100),
    key: z
      .string()
      .trim()
      .regex(TRIGGER_KEY_RE, "Lowercase letters, numbers and _ ; start with a letter (2–50 chars)."),
    description: z.string().trim().max(255),
    kind: z.enum(["event", "inactivity"]),
    amount: z.number({ error: "Enter a number." }).int().min(1, "At least 1.").optional(),
    unit: z.enum(["minutes", "hours", "days"]),
  })
  .refine((v) => v.kind === "event" || (v.amount ?? 0) >= 1, {
    message: "How long without activity before it fires?",
    path: ["amount"],
  });

export type TriggerValues = z.infer<typeof triggerSchema>;

/** "Not logged in 5 min (demo)" -> "not_logged_in_5_min_demo" */
export function slugify(name: string): string {
  const slug = name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 50);
  return /^[a-z]/.test(slug) ? slug : slug ? `t_${slug}`.slice(0, 50) : "";
}

/** 10080 -> { amount: 7, unit: "days" } (largest unit that divides evenly). */
export function splitMinutes(minutes: number | null | undefined): { amount: number; unit: TimeUnit } {
  if (!minutes) return { amount: 1, unit: "days" };
  if (minutes % 1440 === 0) return { amount: minutes / 1440, unit: "days" };
  if (minutes % 60 === 0) return { amount: minutes / 60, unit: "hours" };
  return { amount: minutes, unit: "minutes" };
}
