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
  is_ready: boolean;
  last_test: { status: "sent" | "failed"; at: string; error: string | null } | null;
  updated_at: string;
}

export interface MatrixRow {
  trigger: Trigger;
  cells: Record<Channel, Template | null>;
}

export interface Matrix {
  channels: Channel[];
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
