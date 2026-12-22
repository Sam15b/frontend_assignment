import type { Matrix, Template, Trigger, WhatsAppMode } from "@/lib/types";

export function makeTrigger(overrides: Partial<Trigger> = {}): Trigger {
  return {
    id: 1,
    key: "login",
    name: "Login",
    description: "User signs in",
    kind: "event",
    inactivity_minutes: null,
    is_active: true,
    is_system: true,
    order: 10,
    ...overrides,
  };
}

export function makeTemplate(overrides: Partial<Template> = {}): Template {
  return {
    id: 11,
    trigger: 1,
    channel: "email",
    is_enabled: true,
    subject: "You logged in",
    title: null,
    body: "Hi {{first_name}}, welcome back.",
    body_html: null,
    url: null,
    sample_values: {},
    variables: ["first_name"],
    variable_mapping: {},
    wa_name: null,
    wa_language: "en_US",
    wa_category: "UTILITY",
    wa_status: null,
    wa_rejection_reason: null,
    wa_last_synced_at: null,
    wa_version: 1,
    is_ready: true,
    last_test: null,
    updated_at: "2026-01-01T00:00:00Z",
    ...overrides,
  };
}

export function makeMatrix(whatsapp_mode: WhatsAppMode = "text"): Matrix {
  const login = makeTrigger();
  const week = makeTrigger({
    id: 2,
    key: "inactive_1w",
    name: "Not logged in 1 week",
    kind: "inactivity",
    inactivity_minutes: 10080,
    is_active: false,
  });
  return {
    channels: ["whatsapp", "email", "webpush"],
    whatsapp_mode,
    rows: [
      {
        trigger: login,
        cells: {
          whatsapp: makeTemplate({ id: 10, channel: "whatsapp", subject: null, wa_status: "PENDING", is_ready: false }),
          email: makeTemplate(),
          webpush: null,
        },
      },
      { trigger: week, cells: { whatsapp: null, email: null, webpush: null } },
    ],
  };
}
