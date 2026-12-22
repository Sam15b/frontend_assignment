import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("sonner", () => ({ toast: { loading: vi.fn(), dismiss: vi.fn() } }));

import { api, ApiError, setSessionExpiredHandler } from "../api";
import { clearTokens, getAccessToken, getRefreshToken, setTokens } from "../tokens";

function json(status: number, body: unknown) {
  return new Response(status === 204 ? null : JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

const fetchMock = vi.fn();

beforeEach(() => {
  clearTokens();
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

describe("api", () => {
  it("sends the bearer token and parses JSON", async () => {
    setTokens({ access: "a1", refresh: "r1" });
    fetchMock.mockResolvedValueOnce(json(200, { ok: true }));
    await expect(api("/auth/me/")).resolves.toEqual({ ok: true });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("http://api.test/api/auth/me/");
    expect(new Headers(init.headers).get("Authorization")).toBe("Bearer a1");
  });

  it("returns undefined for 204", async () => {
    fetchMock.mockResolvedValueOnce(json(204, null));
    await expect(api("/x/", { auth: false })).resolves.toBeUndefined();
  });

  it("normalises errors with field messages", async () => {
    fetchMock.mockResolvedValueOnce(
      json(400, { detail: "Validation failed.", code: "invalid", errors: { email: ["Taken."] } }),
    );
    const error = (await api("/auth/register/", { auth: false }).catch((e) => e)) as ApiError;
    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(400);
    expect(error.code).toBe("invalid");
    expect(error.field("email")).toBe("Taken.");
  });

  it("maps network failures to a friendly ApiError", async () => {
    fetchMock.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    const error = (await api("/health/", { auth: false }).catch((e) => e)) as ApiError;
    expect(error.code).toBe("network");
  });

  it("refreshes once for parallel 401s and retries", async () => {
    setTokens({ access: "old", refresh: "r1" });
    fetchMock.mockImplementation(async (url: string, init: RequestInit) => {
      if (url.endsWith("/auth/token/refresh/")) return json(200, { access: "new", refresh: "r2" });
      const auth = new Headers(init.headers).get("Authorization");
      return auth === "Bearer new" ? json(200, { url }) : json(401, { detail: "expired" });
    });

    const results = await Promise.all([api("/a/"), api("/b/"), api("/c/")]);
    expect(results).toHaveLength(3);
    const refreshCalls = fetchMock.mock.calls.filter(([u]) => u.endsWith("/token/refresh/"));
    expect(refreshCalls).toHaveLength(1);
    expect(getAccessToken()).toBe("new");
    expect(getRefreshToken()).toBe("r2");
  });

  it("clears the session when the refresh fails", async () => {
    setTokens({ access: "old", refresh: "bad" });
    const expired = vi.fn();
    setSessionExpiredHandler(expired);
    fetchMock.mockImplementation(async (url: string) =>
      url.endsWith("/token/refresh/") ? json(401, {}) : json(401, { detail: "expired" }),
    );
    await expect(api("/auth/me/")).rejects.toBeInstanceOf(ApiError);
    expect(expired).toHaveBeenCalledOnce();
    expect(getRefreshToken()).toBeNull();
    setSessionExpiredHandler(null);
  });
});

describe("errorMessage", () => {
  it("never shows raw status codes or fetch errors", async () => {
    const { ApiError, errorMessage } = await import("../api");
    expect(errorMessage(new ApiError(500, {}))).toBe("The server had a problem. Try again in a moment.");
    expect(errorMessage(new ApiError(429, { detail: "Request was throttled." }))).toMatch(/Too many requests/);
    expect(errorMessage(new ApiError(409, { detail: "Submit first." }))).toBe("Submit first.");
    expect(errorMessage(new TypeError("Failed to fetch"))).toMatch(/Can't reach the server/);
  });
});
