import { z } from "zod";
import type { Channel, Template, TemplateInput } from "./types";

/** Field limits — mirror the backend's CONTENT_LIMITS. */
export const LIMITS = {
  subject: 200,
  whatsappBody: 1024,
  pushTitle: 64,
  pushBody: 240,
} as const;

export interface EditorValues {
  subject: string;
  title: string;
  body: string;
  body_html: string;
  url: string;
  wa_category: "UTILITY" | "MARKETING";
  wa_language: string;
  sample_values: Record<string, string>;
}

export type TextFieldName = "subject" | "title" | "body" | "body_html" | "url";

const required = (label: string) => z.string().trim().min(1, `${label} is required.`);
const max = (n: number) => (s: string) => s.length <= n;
const tooLong = (n: number) => `Keep this to ${n} characters or fewer.`;

/** Starting text so the Task A/B demo is quick; editable. */
const DEFAULTS: Record<string, Partial<Record<Channel, Partial<EditorValues>>>> = {
  login: {
    email: {
      subject: "You logged in successfully",
      body: "Hi {{first_name}},\n\nYou just signed in to {{site_name}} at {{event_time}}.\nIf this wasn't you, reset your password.",
    },
    whatsapp: { body: "Hi {{first_name}}, welcome back to {{site_name}}! You signed in at {{event_time}}.", wa_category: "UTILITY" },
    webpush: { title: "Welcome back!", body: "Hi {{first_name}}, good to see you again." },
  },
  logout: {
    email: { subject: "You have logged out", body: "Bye {{first_name}}, see you soon at {{site_name}}!" },
    whatsapp: { body: "Hi {{first_name}}, you have logged out of {{site_name}}. See you soon!", wa_category: "UTILITY" },
    webpush: { title: "See you soon 👋", body: "You've logged out of {{site_name}}." },
  },
  inactive_1w: {
    whatsapp: { body: "Hi {{first_name}}, we miss you! Come back to {{site_name}} and see what's new.", wa_category: "MARKETING" },
    webpush: { title: "Come visit us again", body: "It's been {{days_inactive}} days, {{first_name}}!" },
  },
};

export function initialValues(triggerKey: string, channel: Channel, template: Template | null): EditorValues {
  if (template) {
    return {
      subject: template.subject ?? "",
      title: template.title ?? "",
      body: template.body ?? "",
      body_html: template.body_html ?? "",
      url: template.url ?? "",
      wa_category: template.wa_category ?? "UTILITY",
      wa_language: template.wa_language || "en_US",
      sample_values: { ...template.sample_values },
    };
  }
  return {
    subject: "",
    title: "",
    body: "",
    body_html: "",
    url: "",
    wa_category: "UTILITY",
    wa_language: "en_US",
    sample_values: {},
    ...DEFAULTS[triggerKey]?.[channel],
  };
}

/** Client-side checks for quick feedback; the backend re-validates everything. */
export function editorSchema(channel: Channel) {
  const base = z.object({
    subject: z.string(),
    title: z.string(),
    body: z.string(),
    body_html: z.string(),
    url: z.string(),
    wa_category: z.enum(["UTILITY", "MARKETING"]),
    wa_language: z.string(),
    sample_values: z.record(z.string(), z.string()),
  });
  if (channel === "email") {
    return base.extend({
      subject: required("Subject").refine(max(LIMITS.subject), tooLong(LIMITS.subject)),
      body: required("Body"),
    });
  }
  if (channel === "whatsapp") {
    return base.extend({
      body: required("Message").refine(max(LIMITS.whatsappBody), tooLong(LIMITS.whatsappBody)),
    });
  }
  return base.extend({
    title: required("Title").refine(max(LIMITS.pushTitle), tooLong(LIMITS.pushTitle)),
    body: required("Message").refine(max(LIMITS.pushBody), tooLong(LIMITS.pushBody)),
    url: z
      .string()
      .trim()
      .refine((v) => !v || v.startsWith("/") || /^https?:\/\//.test(v), "Use a full URL (https://…) or a path like /shop."),
  });
}

/** Only the fields that belong to the channel (the backend clears the rest anyway). */
export function toPayload(channel: Channel, values: EditorValues, variables: string[]): TemplateInput {
  // keep sample values only for variables still in the text
  const sample_values = Object.fromEntries(
    Object.entries(values.sample_values).filter(([k, v]) => variables.includes(k) && v.trim() !== ""),
  );
  if (channel === "email") {
    return { subject: values.subject, body: values.body, body_html: values.body_html || null, sample_values };
  }
  if (channel === "whatsapp") {
    return { body: values.body, wa_category: values.wa_category, wa_language: values.wa_language, sample_values };
  }
  return { title: values.title, body: values.body, url: values.url || null, sample_values };
}

export const SERVER_FIELDS = [
  "subject",
  "title",
  "body",
  "body_html",
  "url",
  "wa_category",
  "wa_language",
] as const satisfies readonly (keyof EditorValues)[];

/** Same pre-checks the backend runs before submitting to Meta (backend: submit_errors). */
export function whatsappWarnings(body: string): string[] {
  const text = body.trim();
  if (!text) return [];
  const warnings: string[] = [];
  if (/^\s*\{\{/.test(text)) warnings.push("Meta rejects templates that start with a variable — add text before it.");
  if (/\}\}\s*[.!?]?\s*$/.test(text)) {
    warnings.push('Meta rejects templates that end with a variable — add text after it (e.g. "See you soon!").');
  }
  if (/\n\s*\n\s*\n/.test(text)) warnings.push("Use at most one empty line between paragraphs.");
  const variables = text.match(/\{\{\s*[a-z_][a-z0-9_]*\s*\}\}/g) ?? [];
  const words = text.replace(/\{\{\s*[a-z_][a-z0-9_]*\s*\}\}/g, " ").split(/\s+/).filter(Boolean).length;
  if (variables.length && words < 2 * new Set(variables).size) {
    warnings.push("Add more text around the variables — Meta rejects templates that are mostly variables.");
  }
  return warnings;
}

export const WA_LANGUAGES = [
  { value: "en_US", label: "English (US)" },
  { value: "en_GB", label: "English (UK)" },
  { value: "en", label: "English" },
  { value: "hi", label: "Hindi" },
] as const;

/** Changing these on a submitted template needs a new Meta approval. */
export function needsReapproval(template: Template | null, values: EditorValues): boolean {
  if (!template || template.channel !== "whatsapp" || !template.wa_status || template.wa_status === "DRAFT") return false;
  return (
    values.body.trim() !== template.body.trim() ||
    values.wa_category !== template.wa_category ||
    values.wa_language !== template.wa_language
  );
}
