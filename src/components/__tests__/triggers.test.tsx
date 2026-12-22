import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn(), loading: vi.fn(), dismiss: vi.fn() } }));

import { TriggerDialog } from "@/components/admin/triggers/TriggerDialog";
import { describeFireResults } from "@/lib/labels";
import { slugify, splitMinutes } from "@/lib/validators";
import { makeTrigger } from "@/test/fixtures";

beforeAll(() => {
  // jsdom has no <dialog> methods
  HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function () {
    this.removeAttribute("open");
  };
});
afterEach(() => vi.unstubAllGlobals());

function wrapper({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>;
}

function mockFetch(status: number, body: unknown) {
  const fetchMock = vi.fn(async () => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } }));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

describe("trigger helpers", () => {
  it("slugifies names into keys", () => {
    expect(slugify("Not logged in 5 min (demo)")).toBe("not_logged_in_5_min_demo");
    expect(slugify("5 min")).toBe("t_5_min");
  });
  it("splits minutes into the largest unit", () => {
    expect(splitMinutes(10080)).toEqual({ amount: 7, unit: "days" });
    expect(splitMinutes(120)).toEqual({ amount: 2, unit: "hours" });
    expect(splitMinutes(5)).toEqual({ amount: 5, unit: "minutes" });
  });
  it("describes fire results", () => {
    expect(
      describeFireResults([
        { log_id: 1, channel: "whatsapp", status: "queued", skip_reason: null, error: null },
        { log_id: 2, channel: "webpush", status: "skipped", skip_reason: "template_disabled", error: null },
      ]),
    ).toBe("WhatsApp queued · Web Push skipped (template is off)");
  });
});

describe("TriggerDialog", () => {
  it("creates an inactivity trigger with an auto key and minutes", async () => {
    const fetchMock = mockFetch(201, makeTrigger({ id: 9, is_system: false }));
    const onClose = vi.fn();
    render(<TriggerDialog open trigger={null} onClose={onClose} />, { wrapper });
    await userEvent.type(screen.getByLabelText("Name"), "Not logged in 5 min (demo)");
    expect(screen.getByLabelText("Key")).toHaveValue("not_logged_in_5_min_demo");
    await userEvent.click(screen.getByLabelText(/Inactivity/));
    await userEvent.click(screen.getByRole("button", { name: "Add trigger" }));
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(JSON.parse(init.body as string)).toEqual({
      name: "Not logged in 5 min (demo)",
      key: "not_logged_in_5_min_demo",
      description: "",
      kind: "inactivity",
      inactivity_minutes: 5,
    });
  });

  it("shows a duplicate key error from the backend under the field", async () => {
    mockFetch(400, { detail: "Invalid", code: "invalid", errors: { key: ["A trigger with this key already exists."] } });
    render(<TriggerDialog open trigger={null} onClose={vi.fn()} />, { wrapper });
    await userEvent.type(screen.getByLabelText("Name"), "Login");
    await userEvent.click(screen.getByRole("button", { name: "Add trigger" }));
    expect(await screen.findByText("A trigger with this key already exists.")).toBeInTheDocument();
  });

  it("locks key and kind for built-in triggers but still saves other fields", async () => {
    const trigger = makeTrigger({ id: 5, key: "inactive_1d", kind: "inactivity", inactivity_minutes: 1440 });
    const fetchMock = mockFetch(200, trigger);
    const onClose = vi.fn();
    render(<TriggerDialog open trigger={trigger} onClose={onClose} />, { wrapper });
    expect(screen.getByLabelText("Key")).toHaveAttribute("readonly");
    expect(screen.queryByLabelText(/^Event/)).not.toBeInTheDocument();
    const amount = screen.getByLabelText("Fire after");
    await userEvent.clear(amount);
    await userEvent.type(amount, "2");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toContain("/admin/triggers/5/");
    expect(JSON.parse(init.body as string)).toEqual({ name: "Login", description: "User signs in", inactivity_minutes: 2880 });
  });
});
