/**
 * OneSignal Web SDK wrapper + a tiny store so React can read the push state with
 * useSyncExternalStore (no setState in effects, no hydration mismatch).
 *
 * The browser subscription is linked to our user with OneSignal.login(external id),
 * where the id comes from the backend ("user_<id>"; OneSignal blocks bare ids such
 * as "1"), so the backend targets users by external_id. We never call OneSignal.logout() on
 * site logout: the goodbye push and later "We miss you" pushes must still arrive.
 */
import OneSignal from "react-onesignal";
import { env } from "./env";

export type PushStatus = "loading" | "disabled" | "unsupported" | "ready" | "error";

export interface PushState {
  status: PushStatus;
  permission: NotificationPermission;
  optedIn: boolean;
  subscriptionId: string | null;
}

const SERVER_STATE: PushState = { status: "loading", permission: "default", optedIn: false, subscriptionId: null };

let state: PushState = SERVER_STATE;
const listeners = new Set<() => void>();

function setState(patch: Partial<PushState>) {
  const next = { ...state, ...patch };
  if (
    next.status === state.status &&
    next.permission === state.permission &&
    next.optedIn === state.optedIn &&
    next.subscriptionId === state.subscriptionId
  ) {
    return;
  }
  state = next;
  listeners.forEach((listener) => listener());
}

export const pushStore = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  getSnapshot: () => state,
  getServerSnapshot: () => SERVER_STATE,
};

function browserSupportsPush(): boolean {
  return typeof window !== "undefined" && "Notification" in window && "serviceWorker" in navigator;
}

function readSdkState() {
  setState({
    status: "ready",
    permission: OneSignal.Notifications.permissionNative ?? Notification.permission,
    optedIn: Boolean(OneSignal.User.PushSubscription.optedIn),
    subscriptionId: OneSignal.User.PushSubscription.id ?? null,
  });
}

let initPromise: Promise<void> | null = null;

/** Initialise once (guards React Strict Mode's double effects). */
export function initOneSignal(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (!env.oneSignalAppId) {
    setState({ status: "disabled" });
    return Promise.resolve();
  }
  if (!browserSupportsPush()) {
    setState({ status: "unsupported" });
    return Promise.resolve();
  }
  initPromise ??= OneSignal.init({
    appId: env.oneSignalAppId,
    allowLocalhostAsSecureOrigin: true,
    serviceWorkerPath: "OneSignalSDKWorker.js",
    // Never auto-show OneSignal's own slide-down: the dashboard's "Enable browser
    // notifications" button asks for permission when the user chooses to.
    promptOptions: { slidedown: { prompts: [{ type: "push", autoPrompt: false, delay: {} }] } },
  })
    .then(() => {
      OneSignal.User.PushSubscription.addEventListener("change", readSdkState);
      OneSignal.Notifications.addEventListener("permissionChange", readSdkState);
      readSdkState();
    })
    .catch((error: unknown) => {
      console.warn("OneSignal init failed", error);
      setState({ status: "error" });
    });
  return initPromise;
}

export async function linkUser(externalId: string): Promise<void> {
  await initOneSignal();
  if (state.status !== "ready" || !externalId) return;
  if (OneSignal.User.externalId !== externalId) await OneSignal.login(externalId);
  readSdkState();
}

/** Ask for permission (browser prompt) and opt this browser in. */
export async function subscribe(): Promise<void> {
  await initOneSignal();
  if (state.status !== "ready") return;
  const granted = await OneSignal.Notifications.requestPermission();
  if (granted && !OneSignal.User.PushSubscription.optedIn) await OneSignal.User.PushSubscription.optIn();
  readSdkState();
}

export function isSubscribed(s: PushState): boolean {
  return s.status === "ready" && s.optedIn && Boolean(s.subscriptionId);
}
