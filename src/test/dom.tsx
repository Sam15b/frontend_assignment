import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { vi } from "vitest";
import { keys } from "@/lib/queries";
import type { WhatsAppMode } from "@/lib/types";
import { makeMatrix } from "./fixtures";

/** jsdom has no <dialog> methods. */
export function polyfillDialog() {
  HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function () {
    this.removeAttribute("open");
  };
}

/**
 * QueryClient wrapper. The matrix cache is seeded so useWhatsAppMode() knows the mode
 * synchronously: "text" (CR-01 default) unless a test asks for "template".
 */
export function queryWrapper({ whatsappMode = "text" }: { whatsappMode?: WhatsAppMode } = {}) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  client.setQueryData(keys.matrix, makeMatrix(whatsappMode));
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  };
}

type Route = [method: string, pathPart: string, status: number, body: unknown];

/** fetch mock answering by method + URL substring; records calls. */
export function mockApi(routes: Route[]) {
  const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
    const method = (init?.method ?? "GET").toUpperCase();
    const route = routes.find(([m, part]) => m === method && url.includes(part));
    if (!route) return new Response(JSON.stringify({ detail: "not mocked" }), { status: 404 });
    const [, , status, body] = route;
    return new Response(status === 204 ? null : JSON.stringify(body), {
      status,
      headers: { "Content-Type": "application/json" },
    });
  });
  vi.stubGlobal("fetch", fetchMock);
  return {
    fetchMock,
    bodyOf(method: string, pathPart: string) {
      const call = fetchMock.mock.calls.find(
        ([url, init]) => (init?.method ?? "GET").toUpperCase() === method && url.includes(pathPart),
      );
      return call ? JSON.parse((call[1]?.body as string) ?? "null") : undefined;
    },
  };
}
