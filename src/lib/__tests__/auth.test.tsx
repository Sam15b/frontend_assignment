import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen, waitFor } from "@testing-library/react";
import { useEffect } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("sonner", () => ({ toast: { loading: vi.fn(), dismiss: vi.fn() } }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn(), push: vi.fn() }) }));

import { AuthProvider, useAuth, type AuthContextValue } from "../auth";
import { getRefreshToken, setTokens } from "../tokens";

const user = {
  id: 7,
  email: "asha@example.com",
  first_name: "Asha",
  last_name: "",
  phone_number: "",
  is_staff: false,
  last_seen_at: null,
  push_subscription_id: "",
  push_external_id: "user_1",
};

const probe: { ctx: AuthContextValue | null } = { ctx: null };
function Probe() {
  const auth = useAuth();
  useEffect(() => {
    probe.ctx = auth;
  });
  return <p>status:{auth.status}</p>;
}

function renderAuth() {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <AuthProvider>
        <Probe />
      </AuthProvider>
    </QueryClientProvider>,
  );
}

const fetchMock = vi.fn();
beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

describe("AuthProvider", () => {
  it("is a guest without a stored session", async () => {
    renderAuth();
    await waitFor(() => expect(screen.getByText("status:guest")).toBeInTheDocument());
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("restores the session from storage", async () => {
    setTokens({ access: "a", refresh: "r" });
    fetchMock.mockResolvedValue(new Response(JSON.stringify(user), { status: 200 }));
    renderAuth();
    await waitFor(() => expect(screen.getByText("status:authenticated")).toBeInTheDocument());
    expect(probe.ctx?.user?.email).toBe("asha@example.com");
  });

  it("logout calls the API before clearing tokens", async () => {
    setTokens({ access: "a", refresh: "r" });
    const refreshAtLogout: (string | null)[] = [];
    fetchMock.mockImplementation(async (url: string) => {
      if (url.endsWith("/auth/logout/")) {
        refreshAtLogout.push(getRefreshToken());
        return new Response(null, { status: 204 });
      }
      return new Response(JSON.stringify(user), { status: 200 });
    });
    renderAuth();
    await waitFor(() => expect(screen.getByText("status:authenticated")).toBeInTheDocument());

    await act(() => probe.ctx!.logout());
    expect(refreshAtLogout).toEqual(["r"]);
    expect(getRefreshToken()).toBeNull();
    expect(screen.getByText("status:guest")).toBeInTheDocument();
  });

  it("logout after the access token expired sends the rotated refresh token", async () => {
    setTokens({ access: "a", refresh: "r" });
    const logoutBodies: unknown[] = [];
    fetchMock.mockImplementation(async (url: string, init?: RequestInit) => {
      const authHeader = new Headers(init?.headers).get("Authorization");
      if (url.endsWith("/auth/token/refresh/")) {
        return new Response(JSON.stringify({ access: "a2", refresh: "r2" }), { status: 200 });
      }
      if (url.endsWith("/auth/logout/")) {
        if (authHeader !== "Bearer a2") return new Response(JSON.stringify({ detail: "expired" }), { status: 401 });
        logoutBodies.push(JSON.parse(String(init?.body)));
        return new Response(null, { status: 204 });
      }
      return new Response(JSON.stringify(user), { status: 200 });
    });
    renderAuth();
    await waitFor(() => expect(screen.getByText("status:authenticated")).toBeInTheDocument());

    await act(() => probe.ctx!.logout());
    expect(logoutBodies).toEqual([{ refresh: "r2" }]);
    expect(getRefreshToken()).toBeNull();
  });
});
