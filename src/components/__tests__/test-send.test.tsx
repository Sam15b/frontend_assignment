import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn(), loading: vi.fn(), dismiss: vi.fn() } }));
vi.mock("@/lib/auth", () => ({
  useAuth: () => ({ user: { id: 1, email: "admin@example.com", phone_number: "+919811111111", is_staff: true } }),
}));
const push = vi.hoisted(() => ({ state: { status: "ready", permission: "granted", optedIn: true, subscriptionId: "sub-123" } }));
vi.mock("@/components/site/OneSignalProvider", () => ({ usePushState: () => push.state }));

import { TestSendDialog, testSendError } from "@/components/admin/test-send/TestSendDialog";
import { ApiError } from "@/lib/api";
import { makeTemplate, makeTrigger } from "@/test/fixtures";
import { mockApi, polyfillDialog, queryWrapper } from "@/test/dom";
import type { WhatsAppMode } from "@/lib/types";

beforeAll(polyfillDialog);
afterEach(() => vi.unstubAllGlobals());

const sent = { log_id: 5, status: "sent", provider_message_id: "pm-1", error: null, recipient: "a***@example.com", rendered: {} };

function open(template = makeTemplate({ is_enabled: false }), whatsappMode: WhatsAppMode = "text") {
  render(<TestSendDialog trigger={makeTrigger()} template={template} onClose={vi.fn()} />, {
    wrapper: queryWrapper({ whatsappMode }),
  });
}

describe("TestSendDialog", () => {
  it("sends an email test and offers to turn the template on", async () => {
    const api = mockApi([
      ["POST", "/admin/templates/11/test/", 200, sent],
      ["POST", "/admin/templates/11/toggle/", 200, makeTemplate({ is_enabled: true })],
    ]);
    open();
    await userEvent.click(screen.getByRole("button", { name: "Send test" }));
    expect(await screen.findByText("Sent to a***@example.com")).toBeInTheDocument();
    expect(screen.getByText(/Check your inbox/)).toBeInTheDocument();
    expect(api.bodyOf("POST", "/test/")).toEqual({});
    await userEvent.click(screen.getByRole("button", { name: "Turn on now" }));
    await waitFor(() => expect(api.bodyOf("POST", "/toggle/")).toEqual({ is_enabled: true }));
  });

  it("passes the recipient override and sample overrides", async () => {
    const api = mockApi([["POST", "/admin/templates/11/test/", 200, sent]]);
    open();
    await userEvent.type(screen.getByLabelText("Send to"), "me@example.com");
    await userEvent.click(screen.getByText("Sample values (this send only)"));
    await userEvent.type(screen.getByLabelText("first_name"), "Ravi");
    await userEvent.click(screen.getByRole("button", { name: "Send test" }));
    await waitFor(() =>
      expect(api.bodyOf("POST", "/test/")).toEqual({ to: "me@example.com", context: { first_name: "Ravi" } }),
    );
  });

  it("shows provider failures in plain words", async () => {
    mockApi([["POST", "/admin/templates/11/test/", 200, { ...sent, status: "failed", error: "WhatsApp token expired — generate a new one." }]]);
    open();
    await userEvent.click(screen.getByRole("button", { name: "Send test" }));
    expect(await screen.findByText("WhatsApp token expired — generate a new one.")).toBeInTheDocument();
  });

  it("shows a recipient validation error under the field", async () => {
    mockApi([["POST", "/admin/templates/11/test/", 400, { detail: "Invalid", code: "invalid", errors: { to: ["Enter a valid email address."] } }]]);
    open();
    await userEvent.click(screen.getByRole("button", { name: "Send test" }));
    expect(await screen.findByText("Enter a valid email address.")).toBeInTheDocument();
  });

  it("sends web push to this browser's subscription", async () => {
    const api = mockApi([["POST", "/admin/templates/12/test/", 200, sent]]);
    open(makeTemplate({ id: 12, channel: "webpush", subject: null, title: "Hi" }));
    expect(screen.getByText("this browser")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Send test" }));
    await waitFor(() => expect(api.bodyOf("POST", "/test/")).toEqual({ to: "sub-123" }));
    expect(await screen.findByText(/browser pop-up/)).toBeInTheDocument();
  });

  it("blocks testing an unapproved WhatsApp template in template mode", () => {
    open(makeTemplate({ id: 13, channel: "whatsapp", subject: null, wa_status: "PENDING", is_ready: false }), "template");
    expect(screen.getByRole("button", { name: "Send test" })).toBeDisabled();
    expect(screen.getByText("Not approved yet")).toBeInTheDocument();
  });

  it("sends a WhatsApp test without approval in text mode", async () => {
    const api = mockApi([["POST", "/admin/templates/14/test/", 200, { ...sent, provider_message_id: "wamid.1" }]]);
    open(makeTemplate({ id: 14, channel: "whatsapp", subject: null, wa_status: "DRAFT", is_ready: true, is_enabled: true }));
    expect(screen.queryByText("Not approved yet")).not.toBeInTheDocument();
    const send = screen.getByRole("button", { name: "Send test" });
    expect(send).toBeEnabled();
    await userEvent.click(send);
    expect(await screen.findByText(/24-hour window/)).toBeInTheDocument();
    expect(api.bodyOf("POST", "/admin/templates/14/test/")).toBeDefined();
  });

  it("maps the text-mode 409 to a readable message", () => {
    expect(testSendError(new ApiError(409, { detail: "x", code: "whatsapp_text_mode" }))).toMatch(/plain text/);
  });

  it("maps 409 and 429 to actionable messages", () => {
    expect(testSendError(new ApiError(409, { detail: "x", code: "whatsapp_not_approved" }))).toMatch(/sync until APPROVED/);
    expect(testSendError(new ApiError(429, { detail: "Request was throttled." }))).toMatch(/wait a minute/);
  });
});
