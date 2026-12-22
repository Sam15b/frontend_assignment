// Mirrors the backend API contract (docs/backend/00-overview-and-api-contract.md).

export type Channel = "whatsapp" | "email" | "webpush";
export type WaStatus = "DRAFT" | "PENDING" | "APPROVED" | "REJECTED" | "PAUSED" | "DISABLED";
export type LogStatus = "queued" | "sent" | "failed" | "skipped";

export interface User {
  id: number;
  email: string;
  first_name: string;
  last_name: string;
  phone_number: string;
  is_staff: boolean;
  last_seen_at: string | null;
  push_subscription_id: string;
  /** OneSignal external_id ("user_<id>"), passed to OneSignal.login(). */
  push_external_id: string;
}

export interface Trigger {
  id: number;
  key: string;
  name: string;
  description: string;
  kind: "event" | "inactivity";
  inactivity_minutes: number | null;
  is_active: boolean;
  is_system: boolean;
  order: number;
}

export interface Template {
  id: number;
  trigger: number;
  channel: Channel;
  is_enabled: boolean;
  subject: string | null;
  title: string | null;
  body: string;
  body_html: string | null;
  url: string | null;
  sample_values: Record<string, string>;
  variables: string[];
  variable_mapping: Record<string, string>;
  wa_name: string | null;
  wa_language: string;
  wa_category: "UTILITY" | "MARKETING";
  wa_status: WaStatus | null;
  wa_rejection_reason: string | null;
  wa_last_synced_at: string | null;
  wa_version: number;
  is_ready: boolean;
  last_test: { status: "sent" | "failed"; at: string; error: string | null } | null;
  updated_at: string;
}

export interface MatrixRow {
  trigger: Trigger;
  cells: Record<Channel, Template | null>;
}

/** "text": WhatsApp is sent as a plain text message (no Meta approval, CR-01). "template": Meta templates + approval. */
export type WhatsAppMode = "text" | "template";

export interface Matrix {
  channels: Channel[];
  whatsapp_mode: WhatsAppMode;
  rows: MatrixRow[];
}

export interface HealthStatus {
  status: "ok" | "degraded";
  db: "ok" | "error";
  version: string;
}

/** Error body returned by every backend endpoint. */
export interface ApiErrorBody {
  detail: string;
  code: string;
  errors: Record<string, string[]>;
}

export interface AuthResponse {
  user: User;
  access: string;
  refresh: string;
}

export interface RegisterInput {
  email: string;
  password: string;
  first_name: string;
  last_name?: string;
  phone_number?: string;
}

export interface VariableInfo {
  key: string;
  label: string;
  sample: string;
}

export interface Variables {
  common: VariableInfo[];
  by_trigger: Record<string, VariableInfo[]>;
}

export interface RenderedMessage {
  subject?: string;
  title?: string;
  body?: string;
  body_html?: string;
  url?: string;
  wa_name?: string;
  wa_language?: string;
  wa_parameters?: string[];
}

export interface PreviewResult {
  rendered: RenderedMessage;
  missing: string[];
  variable_mapping?: Record<string, string>;
  meta_body?: string;
}

export interface TestSendResult {
  log_id: number;
  status: LogStatus;
  provider_message_id: string | null;
  error: string | null;
  recipient: string;
  rendered: RenderedMessage;
}

export interface FireResult {
  trigger: string;
  user_id: number;
  log_ids: number[];
  results: {
    log_id: number;
    channel: Channel | "";
    status: LogStatus;
    skip_reason: string | null;
    error: string | null;
  }[];
}

export type SkipReason =
  | "trigger_inactive"
  | "no_template"
  | "template_disabled"
  | "not_approved"
  | "incomplete"
  | "missing_recipient";

export interface LogEntry {
  id: number;
  trigger_key: string;
  trigger_name: string;
  channel: Channel | "";
  user_email: string | null;
  recipient: string;
  status: LogStatus;
  skip_reason: SkipReason | null;
  error: string | null;
  provider_message_id: string;
  is_test: boolean;
  source: "event" | "cron" | "manual" | "test";
  rendered: RenderedMessage;
  created_at: string;
  sent_at: string | null;
}

export interface Paginated<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface LogSummary {
  window_hours: number;
  by_channel: Record<Channel, Record<LogStatus, number>>;
}

export interface LogFilters {
  trigger?: string;
  channel?: string;
  status?: string;
  is_test?: string;
  user?: string;
  page?: number;
}

export interface Order {
  id: number;
  item: string;
  amount: string;
  created_at: string;
}

export type TriggerInput = Pick<Trigger, "key" | "name" | "description" | "kind"> & {
  inactivity_minutes: number | null;
  is_active?: boolean;
};

export type TemplateInput = Partial<
  Pick<
    Template,
    "subject" | "title" | "body" | "body_html" | "url" | "sample_values" | "wa_category" | "wa_language"
  >
>;
