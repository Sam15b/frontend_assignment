"use client";

import { useEffect, useSyncExternalStore } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { initOneSignal, linkUser, pushStore } from "@/lib/onesignal";

export function usePushState() {
  return useSyncExternalStore(pushStore.subscribe, pushStore.getSnapshot, pushStore.getServerSnapshot);
}

/**
 * Initialises OneSignal once, links the browser to the signed-in user, and tells
 * the backend this browser's subscription id (used for admin test sends).
 */
export function OneSignalProvider() {
  const { user, setUser } = useAuth();
  const push = usePushState();

  useEffect(() => {
    initOneSignal();
  }, []);

  const externalId = user?.push_external_id;
  useEffect(() => {
    if (externalId) linkUser(externalId).catch(() => undefined);
  }, [externalId]);

  const storedId = user?.push_subscription_id;
  useEffect(() => {
    const current = push.optedIn ? push.subscriptionId : null;
    if (!user || !current || current === storedId) return;
    api<void>("/push/subscription/", { method: "POST", json: { subscription_id: current } })
      .then(() => setUser({ ...user, push_subscription_id: current }))
      .catch(() => undefined);
  }, [push.optedIn, push.subscriptionId, storedId, user, setUser]);

  return null;
}
