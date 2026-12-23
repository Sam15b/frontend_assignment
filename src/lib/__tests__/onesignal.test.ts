import { beforeEach, describe, expect, it, vi } from "vitest";

const sdk = vi.hoisted(() => ({
  init: vi.fn(async () => undefined),
  login: vi.fn(async () => undefined),
  Notifications: {
    permissionNative: "default" as NotificationPermission,
    requestPermission: vi.fn(async () => true),
    addEventListener: vi.fn(),
  },
  User: {
    externalId: undefined as string | undefined,
    PushSubscription: {
      id: null as string | null,
      optedIn: false,
      optIn: vi.fn(async () => {
        sdk.User.PushSubscription.optedIn = true;
        sdk.User.PushSubscription.id = "sub-1";
      }),
      addEventListener: vi.fn(),
    },
  },
}));
vi.mock("react-onesignal", () => ({ default: sdk }));
vi.mock("@/lib/env", () => ({ env: { oneSignalAppId: "app-1", apiUrl: "http://api.test/api", siteName: "S" } }));

beforeEach(() => {
  vi.stubGlobal("Notification", { permission: "default" });
  Object.defineProperty(navigator, "serviceWorker", { value: {}, configurable: true });
});

describe("onesignal", () => {
  it("inits once, links the user and subscribes", async () => {
    const mod = await import("../onesignal");
    await Promise.all([mod.initOneSignal(), mod.initOneSignal()]);
    expect(sdk.init).toHaveBeenCalledTimes(1);
    expect(sdk.init.mock.calls[0]).toEqual([expect.objectContaining({ appId: "app-1", serviceWorkerPath: "OneSignalSDKWorker.js" })]);
    // OneSignal's own slide-down never shows by itself (the app has its own button).
    expect(sdk.init).toHaveBeenCalledWith(
      expect.objectContaining({
        promptOptions: { slidedown: { prompts: [expect.objectContaining({ autoPrompt: false })] } },
      }),
    );

    await mod.linkUser("user_42");
    expect(sdk.login).toHaveBeenCalledWith("user_42");

    expect(mod.isSubscribed(mod.pushStore.getSnapshot())).toBe(false);
    await mod.subscribe();
    expect(sdk.User.PushSubscription.optIn).toHaveBeenCalled();
    expect(mod.pushStore.getSnapshot().subscriptionId).toBe("sub-1");
    expect(mod.isSubscribed(mod.pushStore.getSnapshot())).toBe(true);
  });
});
