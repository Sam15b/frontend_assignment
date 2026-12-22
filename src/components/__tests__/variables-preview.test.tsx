import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn(), loading: vi.fn(), dismiss: vi.fn() } }));

import { TemplateEditorSheet } from "@/components/admin/editor/TemplateEditorSheet";
import { makeTemplate, makeTrigger } from "@/test/fixtures";
import { mockApi, polyfillDialog, queryWrapper } from "@/test/dom";

beforeAll(polyfillDialog);
afterEach(() => vi.unstubAllGlobals());

const VARIABLES = {
  common: [
    { key: "first_name", label: "First name", sample: "Asha" },
    { key: "site_name", label: "Site name", sample: "StarClinch" },
  ],
  by_trigger: { login: [{ key: "event_time", label: "When", sample: "10:30 AM" }] },
};

function renderEmail(template = makeTemplate({ body: "Hello there", subject: "Hi" }), extra: Parameters<typeof mockApi>[0] = []) {
  const api = mockApi([["GET", "/admin/variables/", 200, VARIABLES], ...extra]);
  render(
    <TemplateEditorSheet trigger={makeTrigger()} channel="email" template={template} onClose={vi.fn()} onTest={vi.fn()} />,
    { wrapper: queryWrapper() },
  );
  return api;
}

describe("variable picker", () => {
  it("inserts the variable at the caret of the field", async () => {
    renderEmail();
    const body = screen.getByLabelText("Body") as HTMLTextAreaElement;
    body.focus();
    body.setSelectionRange(5, 5); // "Hello| there"
    await userEvent.click(screen.getByRole("button", { name: "Insert variable into Body" }));
    await userEvent.click(await screen.findByRole("option", { name: /first_name/ }));
    expect(body).toHaveValue("Hello{{first_name}} there");
  });

  it("lists trigger-specific variables", async () => {
    renderEmail();
    await userEvent.click(screen.getByRole("button", { name: "Insert variable into Subject" }));
    expect(await screen.findByRole("option", { name: /event_time/ })).toBeInTheDocument();
  });

  it("flags unknown variables before saving", async () => {
    renderEmail(makeTemplate({ body: "Hi {{frist_name}}, see you", subject: "Hi" }));
    expect(await screen.findByText("Unknown variable for Login: frist_name")).toBeInTheDocument();
  });
});

describe("preview", () => {
  it("renders with sample values and updates as you type", async () => {
    renderEmail(makeTemplate({ subject: "Hi {{first_name}}", body: "Welcome to {{site_name}}" }));
    expect(await screen.findByText("Hi Asha")).toBeInTheDocument();
    expect(screen.getByText("Welcome to StarClinch")).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText("first_name"), "Ravi");
    expect(await screen.findByText("Hi Ravi")).toBeInTheDocument();
  });

  it("sandboxes custom HTML in an iframe", async () => {
    renderEmail(makeTemplate({ body_html: "<p>Hi</p><script>alert(1)</script>" }));
    const frame = await screen.findByTitle("Email HTML preview");
    expect(frame).toHaveAttribute("sandbox", "");
  });

  it("saves sample values with the template", async () => {
    const api = renderEmail(makeTemplate({ subject: "Hi {{first_name}}", body: "Body" }), [
      ["PATCH", "/admin/templates/11/", 200, makeTemplate()],
    ]);
    await userEvent.type(await screen.findByLabelText("first_name"), "Ravi");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(api.bodyOf("PATCH", "/admin/templates/11/")).toBeTruthy());
    expect(api.bodyOf("PATCH", "/admin/templates/11/").sample_values).toEqual({ first_name: "Ravi" });
  });

  it("asks the server for the authoritative render", async () => {
    renderEmail(makeTemplate(), [
      ["POST", "/admin/templates/11/preview/", 200, { rendered: { subject: "Server subject", body: "Server body" }, missing: ["order_id"] }],
    ]);
    await userEvent.click(screen.getByRole("button", { name: "Server preview" }));
    expect(await screen.findByText("Server subject")).toBeInTheDocument();
    expect(screen.getByText(/No value for: order_id/)).toBeInTheDocument();
  });
});
