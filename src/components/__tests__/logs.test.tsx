import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

const nav = vi.hoisted(() => ({ search: "", replace: vi.fn() }));
vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(nav.search),
  usePathname: () => "/admin/logs",
  useRouter: () => ({ replace: nav.replace, push: vi.fn() }),
}));

import { filtersFromParams, LogsView } from "@/components/admin/logs/LogsView";
import type { LogEntry } from "@/lib/types";
import { makeMatrix } from "@/test/fixtures";
import { mockApi, polyfillDialog, queryWrapper } from "@/test/dom";

beforeAll(polyfillDialog);
afterEach(() => {
  vi.unstubAllGlobals();
  nav.replace.mockReset();
  nav.search = "";
});

function log(overrides: Partial<LogEntry>): LogEntry {
  return {
    id: 1,
    trigger_key: "login",
    trigger_name: "Login",
    channel: "email",
    user_email: "user@example.com",
    recipient: "u***@example.com",
    status: "sent",
    skip_reason: null,
    error: null,
    provider_message_id: "pm-1",
    is_test: false,
    source: "event",
    rendered: { subject: "You logged in", body: "Hi Asha" },
    created_at: "2026-12-22T10:00:00Z",
    sent_at: "2026-12-22T10:00:01Z",
    ...overrides,
  };
}

const SUMMARY = {
  window_hours: 24,
  by_channel: {
    whatsapp: { sent: 1, failed: 0, skipped: 2, queued: 0 },
    email: { sent: 3, failed: 1, skipped: 0, queued: 0 },
    webpush: { sent: 0, failed: 0, skipped: 0, queued: 0 },
  },
};

function setup(results: LogEntry[], extra: { count?: number; next?: string | null } = {}) {
  return mockApi([
    ["GET", "/admin/logs/summary/", 200, SUMMARY],
    ["GET", "/admin/logs/", 200, { count: extra.count ?? results.length, next: extra.next ?? null, previous: null, results }],
    ["GET", "/admin/notification-matrix/", 200, makeMatrix()],
  ]);
}

describe("filtersFromParams", () => {
  it("reads filters and page from the URL", () => {
    expect(filtersFromParams(new URLSearchParams("trigger=login&channel=email&page=2&junk=1"))).toEqual({
      trigger: "login",
      channel: "email",
      page: 2,
    });
  });
});

describe("LogsView", () => {
  it("passes URL filters to the API and shows rows + summary", async () => {
    nav.search = "trigger=login&channel=email";
    const api = setup([log({})]);
    render(<LogsView />, { wrapper: queryWrapper() });
    expect(await screen.findByText("user@example.com")).toBeInTheDocument();
    const listCall = api.fetchMock.mock.calls.find(([url]) => String(url).includes("/admin/logs/?"));
    expect(String(listCall?.[0])).toContain("trigger=login");
    expect(String(listCall?.[0])).toContain("channel=email");
    const tiles = await screen.findByRole("region", { name: "Last 24 hours" });
    expect(within(tiles).getByText("Email")).toBeInTheDocument();
  });

  it("writes filter changes to the URL and resets the page", async () => {
    nav.search = "page=3";
    setup([log({})]);
    render(<LogsView />, { wrapper: queryWrapper() });
    await userEvent.selectOptions(screen.getByLabelText("Status"), "skipped");
    expect(nav.replace).toHaveBeenCalledWith("/admin/logs?status=skipped", { scroll: false });
    await userEvent.click(screen.getByRole("button", { name: "Tests only" }));
    expect(nav.replace).toHaveBeenLastCalledWith("/admin/logs?is_test=true", { scroll: false });
  });

  it("explains a skipped row in plain words", async () => {
    setup([log({ id: 2, status: "skipped", skip_reason: "template_disabled", provider_message_id: "", sent_at: null })]);
    render(<LogsView />, { wrapper: queryWrapper() });
    const table = screen.getByRole("table");
    await userEvent.click(await within(table).findByText("Login"));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText("The toggle for this channel was off.")).toBeInTheDocument();
  });

  it("paginates with next", async () => {
    setup([log({})], { count: 60, next: "http://api.test/api/admin/logs/?page=2" });
    render(<LogsView />, { wrapper: queryWrapper() });
    expect(await screen.findByText(/60 entries · page 1 of 3/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Next" }));
    await waitFor(() => expect(nav.replace).toHaveBeenCalledWith("/admin/logs?page=2", { scroll: false }));
  });
});
