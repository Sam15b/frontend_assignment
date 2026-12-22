import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn(), loading: vi.fn(), dismiss: vi.fn() } }));

import { TemplateEditorSheet } from "@/components/admin/editor/TemplateEditorSheet";
import { whatsappWarnings } from "@/lib/editor";
import { makeTemplate, makeTrigger } from "@/test/fixtures";
import { mockApi, polyfillDialog, queryWrapper } from "@/test/dom";

beforeAll(polyfillDialog);
afterEach(() => vi.unstubAllGlobals());

const draft = makeTemplate({
  id: 20,
  channel: "whatsapp",
  subject: null,
  body: "Hi {{first_name}}, welcome back to {{site_name}}!  See you.",
  wa_status: "DRAFT",
  wa_name: "login_whatsapp_v1",
  is_ready: false,
});

function renderSheet(template = draft, onTest = vi.fn()) {
  render(
    <TemplateEditorSheet trigger={makeTrigger()} channel="whatsapp" template={template} onClose={vi.fn()} onTest={onTest} />,
    { wrapper: queryWrapper() },
  );
  return onTest;
}

describe("whatsappWarnings", () => {
  it("mirrors Meta's rules", () => {
    expect(whatsappWarnings("Hi {{first_name}}, welcome back. See you soon!")).toEqual([]);
    expect(whatsappWarnings("{{first_name}} logged in, see you soon")[0]).toMatch(/start with a variable/);
    expect(whatsappWarnings("Welcome back {{first_name}}.")[0]).toMatch(/end with a variable/);
  });
});

describe("TemplateEditorSheet · WhatsApp", () => {
  it("shows the Meta name and variable mapping", () => {
    renderSheet();
    expect(screen.getByText("login_whatsapp_v1")).toBeInTheDocument();
    const mapping = screen.getByRole("table", { name: "Variable mapping sent to Meta" });
    expect(mapping).toHaveTextContent("{{1}}→first_name");
    expect(mapping).toHaveTextContent("{{2}}→site_name");
  });

  it("submits for approval and shows PENDING", async () => {
    mockApi([["POST", "/admin/templates/20/whatsapp/submit/", 200, { ...draft, wa_status: "PENDING" }]]);
    renderSheet();
    await userEvent.click(screen.getByRole("button", { name: "Submit for approval" }));
    expect(await screen.findByText("Pending")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sync status" })).toBeInTheDocument();
  });

  it("blocks submitting a body that ends with a variable", async () => {
    renderSheet();
    const body = screen.getByLabelText("Message");
    await userEvent.clear(body);
    await userEvent.type(body, "Welcome back {{{{first_name}}");
    expect(screen.getByText("Meta will reject this")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Submit for approval" })).toBeDisabled();
  });

  it("shows Meta's rejection reason and offers resubmit", () => {
    renderSheet({ ...draft, wa_status: "REJECTED", wa_rejection_reason: "INVALID_FORMAT" });
    expect(screen.getByText(/INVALID_FORMAT/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Resubmit for approval" })).toBeEnabled();
  });

  it("enables Test send only once approved", async () => {
    renderSheet();
    expect(screen.getByRole("button", { name: "Test send" })).toBeDisabled();
  });

  it("asks before editing an approved template", async () => {
    const approved = { ...draft, wa_status: "APPROVED" as const, is_ready: true };
    const api = mockApi([["PATCH", "/admin/templates/20/", 200, { ...approved, wa_status: "DRAFT", wa_version: 2 }]]);
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    const onTest = renderSheet(approved);
    expect(screen.getByRole("button", { name: "Test send" })).toBeEnabled();
    await userEvent.type(screen.getByLabelText("Message"), " Thanks");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(confirm).toHaveBeenCalled();
    expect(api.bodyOf("PATCH", "/admin/templates/20/")).toBeUndefined();
    confirm.mockReturnValue(true);
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(api.bodyOf("PATCH", "/admin/templates/20/")).toBeTruthy());
    expect(await screen.findByText("Draft")).toBeInTheDocument();
    expect(onTest).not.toHaveBeenCalled();
    confirm.mockRestore();
  });
});
