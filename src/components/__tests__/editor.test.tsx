import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn(), loading: vi.fn(), dismiss: vi.fn() } }));

import { TemplateEditorSheet } from "@/components/admin/editor/TemplateEditorSheet";
import { makeTemplate, makeTrigger } from "@/test/fixtures";
import { mockApi, polyfillDialog, queryWrapper } from "@/test/dom";

beforeAll(polyfillDialog);
afterEach(() => vi.unstubAllGlobals());

describe("TemplateEditorSheet · email", () => {
  it("prefills Login defaults and creates the template", async () => {
    const api = mockApi([["POST", "/admin/templates/", 201, makeTemplate({ id: 99, is_enabled: false })]]);
    const onClose = vi.fn();
    render(
      <TemplateEditorSheet trigger={makeTrigger()} channel="email" template={null} onClose={onClose} onTest={vi.fn()} />,
      { wrapper: queryWrapper() },
    );
    expect(screen.getByLabelText("Subject")).toHaveValue("You logged in successfully");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(api.bodyOf("POST", "/admin/templates/")).toMatchObject({
      trigger: 1,
      channel: "email",
      subject: "You logged in successfully",
      body_html: null,
    });
  });

  it("shows an unknown-variable error from the backend under the field", async () => {
    mockApi([
      ["PATCH", "/admin/templates/11/", 400, { detail: "Invalid", code: "invalid", errors: { body: ["Unknown variable {{frist_name}}."] } }],
    ]);
    render(
      <TemplateEditorSheet trigger={makeTrigger()} channel="email" template={makeTemplate()} onClose={vi.fn()} onTest={vi.fn()} />,
      { wrapper: queryWrapper() },
    );
    const body = screen.getByLabelText("Body");
    await userEvent.clear(body);
    await userEvent.type(body, "Hi {{{{frist_name}}");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Unknown variable {{frist_name}}.")).toBeInTheDocument();
  });

  it("Save & test hands the saved template to the test dialog", async () => {
    const saved = makeTemplate({ subject: "Edited" });
    mockApi([["PATCH", "/admin/templates/11/", 200, saved]]);
    const onTest = vi.fn();
    render(
      <TemplateEditorSheet trigger={makeTrigger()} channel="email" template={makeTemplate()} onClose={vi.fn()} onTest={onTest} />,
      { wrapper: queryWrapper() },
    );
    await userEvent.click(screen.getByRole("button", { name: /Save & test/ }));
    await waitFor(() => expect(onTest).toHaveBeenCalledWith(saved));
  });

  it("requires a subject before calling the API", async () => {
    const api = mockApi([]);
    render(
      <TemplateEditorSheet trigger={makeTrigger({ key: "order_placed" })} channel="email" template={null} onClose={vi.fn()} onTest={vi.fn()} />,
      { wrapper: queryWrapper() },
    );
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Subject is required.")).toBeInTheDocument();
    expect(api.bodyOf("POST", "/admin/templates/")).toBeUndefined();
  });
});

describe("TemplateEditorSheet · web push", () => {
  it("prefills, enforces limits and sends title/body/url only", async () => {
    const api = mockApi([["POST", "/admin/templates/", 201, makeTemplate({ id: 30, channel: "webpush" })]]);
    const onClose = vi.fn();
    render(
      <TemplateEditorSheet trigger={makeTrigger()} channel="webpush" template={null} onClose={onClose} onTest={vi.fn()} />,
      { wrapper: queryWrapper() },
    );
    expect(screen.getByLabelText("Title")).toHaveValue("Welcome back!");
    expect(screen.getByText("Web")).toBeInTheDocument();
    expect(screen.getByText("13/64")).toBeInTheDocument();

    const url = screen.getByLabelText("Click URL (optional)");
    await userEvent.type(url, "shop");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText(/Use a full URL/)).toBeInTheDocument();

    await userEvent.clear(url);
    await userEvent.type(url, "/shop");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    const body = api.bodyOf("POST", "/admin/templates/");
    expect(body).toMatchObject({ channel: "webpush", title: "Welcome back!", url: "/shop" });
    expect(body).not.toHaveProperty("subject");
  });
});
