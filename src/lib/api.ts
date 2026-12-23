import { toast } from "sonner";
import { env } from "./env";
import { clearTokens, getAccessToken, getRefreshToken, setTokens } from "./tokens";
import type { ApiErrorBody } from "./types";

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly errors: Record<string, string[]>;

  constructor(status: number, body: Partial<ApiErrorBody>) {
    super(body.detail || `Request failed with status ${status}`);
    this.name = "ApiError";
    this.status = status;
    this.code = body.code || "error";
    this.errors = body.errors || {};
  }

  /** First message for a field, e.g. to show under an input. */
  field(name: string): string | undefined {
    return this.errors[name]?.[0];
  }
}

export interface ApiOptions extends Omit<RequestInit, "body"> {
  /** Attach the Bearer token and refresh on 401 (default true). */
  auth?: boolean;
  /**
   * JSON body (serialised for you). Pass a function to build it for each attempt:
   * the retry after a token refresh then sends fresh values (e.g. the rotated
   * refresh token on logout).
   */
  json?: unknown;
}

/** Called when the session can't be refreshed (AuthProvider resets its state). */
let onSessionExpired: (() => void) | null = null;
export function setSessionExpiredHandler(handler: (() => void) | null) {
  onSessionExpired = handler;
}

const SLOW_REQUEST_MS = 5_000;
const COLD_START_TOAST = "cold-start";

async function doFetch(path: string, options: ApiOptions): Promise<Response> {
  const { auth = true, json: jsonOption, headers: extra, ...init } = options;
  const json = typeof jsonOption === "function" ? (jsonOption as () => unknown)() : jsonOption;
  const headers = new Headers(extra);
  headers.set("Accept", "application/json");
  if (json !== undefined) headers.set("Content-Type", "application/json");
  const token = auth ? getAccessToken() : null;
  if (token) headers.set("Authorization", `Bearer ${token}`);

  // Render's free tier sleeps: tell the user why the first request is slow.
  const slow = setTimeout(() => {
    toast.loading("Waking up the server… the first request can take up to a minute.", {
      id: COLD_START_TOAST,
    });
  }, SLOW_REQUEST_MS);
  try {
    return await fetch(`${env.apiUrl}${path}`, {
      ...init,
      headers,
      body: json === undefined ? undefined : JSON.stringify(json),
    });
  } catch {
    throw new ApiError(0, {
      detail: "Cannot reach the server. Check your connection and try again.",
      code: "network",
    });
  } finally {
    clearTimeout(slow);
    toast.dismiss(COLD_START_TOAST);
  }
}

let refreshPromise: Promise<boolean> | null = null;

/** Single-flight: parallel 401s share one refresh request. */
export function tryRefresh(): Promise<boolean> {
  refreshPromise ??= (async () => {
    const refresh = getRefreshToken();
    if (!refresh) return false;
    try {
      const res = await doFetch("/auth/token/refresh/", {
        method: "POST",
        auth: false,
        json: { refresh },
      });
      if (!res.ok) return false;
      const data = (await res.json()) as { access: string; refresh?: string };
      setTokens(data);
      return true;
    } catch {
      return false;
    }
  })().finally(() => {
    refreshPromise = null;
  });
  return refreshPromise;
}

async function toApiError(res: Response): Promise<ApiError> {
  const body = (await res.json().catch(() => ({}))) as Partial<ApiErrorBody>;
  if (res.status >= 500 && !body.detail) {
    body.detail = "The server had a problem. Please try again in a moment.";
  }
  if (res.status === 429 && !body.detail) body.detail = "Too many requests, wait a minute.";
  return new ApiError(res.status, body);
}

/** JSON client for the Django API: Bearer auth, transparent refresh, normalised errors. */
export async function api<T>(path: string, options: ApiOptions = {}): Promise<T> {
  const auth = options.auth !== false;
  // No access token but a refresh token (new tab): refresh first instead of a wasted 401.
  if (auth && !getAccessToken() && getRefreshToken()) await tryRefresh();

  let res = await doFetch(path, options);
  if (res.status === 401 && auth && getRefreshToken()) {
    if (await tryRefresh()) {
      res = await doFetch(path, options);
    } else {
      clearTokens();
      onSessionExpired?.();
    }
  }
  if (!res.ok) throw await toApiError(res);
  return (res.status === 204 ? undefined : await res.json()) as T;
}

/** Message to show for any thrown error. */
export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 429) return "Too many requests — wait a minute and try again.";
    if (error.status >= 500 && /status \d+$/.test(error.message)) {
      return "The server had a problem. Try again in a moment.";
    }
    return error.message;
  }
  if (error instanceof TypeError) return "Can't reach the server. Check your connection and try again.";
  if (error instanceof Error) return error.message;
  return "Something went wrong.";
}
