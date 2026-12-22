import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, onTestFinished, vi } from "vitest";

const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn(), warning: vi.fn(), info: vi.fn(), loading: vi.fn(), dismiss: vi.fn() }));
vi.mock("sonner", () => ({ toast }));

import { MatrixView } from "@/components/admin/matrix/NotificationMatrix";
import { keys } from "@/lib/queries";
import type { Matrix } from "@/lib/types";
import { makeMatrix } from "@/test/fixtures";

afterEach(() => {
  vi.unstubAllGlobals();
  Object.values(toast).forEach((fn) => fn.mockReset());
});

const noop = () => undefined;
const actions = { onCreate: noop, onEdit: noop, onTest: noop, onEditTrigger: noop, onToggleTrigger: noop, onFireTrigger: noop, onDeleteTrigger: noop };

/** Renders the matrix from the query cache, like the real screen. */
function setup(fetchImpl: (url: string, init?: RequestInit) => Promise<Response>) {
  vi.stubGlobal("fetch", vi.fn(fetchImpl));
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } });
  client.setQueryData(keys.matrix, makeMatrix());
  function Screen() {
    const matrix = client.getQueryData<Matrix>(keys.matrix)!;
    return <MatrixView matrix={matrix} actions={actions} />;
  }
  const view = render(
    <QueryClientProvider client={client}>
      <Screen />
    </QueryClientProvider>,
  );
  const rerender = () =>
    view.rerender(
      <QueryClientProvider client={client}>
        <Screen />
      </QueryClientProvider>,
    );
  // Re-render on data changes only (not observer add/remove), and stop when the test ends
  // so nothing renders into the unmounted root.
  const unsubscribe = client.getQueryCache().subscribe((event) => {
    if (event.type === "updated") rerender();
  });
  onTestFinished(unsubscribe);
  return client;
}

const emailSwitch = () => screen.getAllByRole("switch", { name: "Turn Login Email on/off" })[0];

describe("ChannelToggle", () => {
  it("turns a cell off optimistically and confirms", async () => {
    let resolve!: (r: Response) => void;
    const client = setup((url) =>
      url.includes("/toggle/")
        ? new Promise<Response>((r) => (resolve = r))
        : Promise.resolve(new Response(JSON.stringify(client.getQueryData(keys.matrix)), { status: 200 })),
    );
    await userEvent.click(emailSwitch());
    await waitFor(() => expect(emailSwitch()).not.toBeChecked()); // optimistic
    expect(emailSwitch()).toBeDisabled(); // no double click while pending
    resolve(new Response(JSON.stringify({ id: 11, is_enabled: false, is_ready: true }), { status: 200 }));
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith(expect.stringContaining("is now OFF")));
  });

  it("snaps back with an error toast when the request fails", async () => {
    setup((url) =>
      url.includes("/toggle/")
        ? Promise.reject(new TypeError("Failed to fetch"))
        : Promise.resolve(new Response(JSON.stringify(makeMatrix()), { status: 200 })),
    );
    await userEvent.click(emailSwitch());
    await waitFor(() => expect(toast.error).toHaveBeenCalled());
    await waitFor(() => expect(emailSwitch()).toBeChecked());
  });
});
