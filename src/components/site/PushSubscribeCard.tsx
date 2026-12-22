"use client";

import { Bell, BellOff, BellRing } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import { isSubscribed, subscribe, type PushState } from "@/lib/onesignal";
import { usePushState } from "./OneSignalProvider";

export function pushSummary(push: PushState): { ready: boolean; text: string } {
  if (isSubscribed(push)) return { ready: true, text: "Subscribed in this browser" };
  switch (push.status) {
    case "disabled":
      return { ready: false, text: "Web Push isn't configured on this site" };
    case "unsupported":
      return { ready: false, text: "This browser doesn't support push" };
    case "error":
      return { ready: false, text: "Couldn't load the push service" };
    case "loading":
      return { ready: false, text: "Checking…" };
  }
  return push.permission === "denied"
    ? { ready: false, text: "Notifications are blocked for this site" }
    : { ready: false, text: "Not subscribed in this browser" };
}

function useEnablePush() {
  const [pending, setPending] = useState(false);
  async function enable() {
    setPending(true);
    try {
      await subscribe();
    } catch {
      toast.error("Couldn't subscribe this browser. Try again.");
    } finally {
      setPending(false);
    }
  }
  return { pending, enable };
}

const BLOCKED_HELP = "Click the 🔒 icon in the address bar → Notifications → Allow, then reload the page.";

/** Dashboard / test-send version with explanations. */
export function PushSubscribeCard({ className }: { className?: string }) {
  const push = usePushState();
  const { pending, enable } = useEnablePush();
  const summary = pushSummary(push);

  if (summary.ready) {
    return (
      <Alert tone="success" title="Browser notifications are on ✅" className={className}>
        This browser will show a pop-up when a notification is sent to you.
      </Alert>
    );
  }
  if (push.status === "ready" && push.permission === "denied") {
    return (
      <Alert tone="warning" title="Notifications are blocked" className={className}>
        {BLOCKED_HELP}
      </Alert>
    );
  }
  if (push.status !== "ready") {
    return (
      <Alert tone={push.status === "loading" ? "info" : "warning"} title={summary.text} className={className}>
        {push.status === "unsupported" &&
          "Use Chrome, Edge or Firefox in a normal window (private windows block push)."}
        {push.status === "disabled" && "Set NEXT_PUBLIC_ONESIGNAL_APP_ID for this deployment."}
      </Alert>
    );
  }
  return (
    <div className={cn("flex flex-wrap items-center gap-3 rounded-xl border border-border p-3", className)}>
      <Bell className="h-5 w-5 text-violet-600" aria-hidden />
      <p className="flex-1 text-sm">Allow browser notifications to receive Web Push messages.</p>
      <Button size="sm" onClick={enable} loading={pending}>
        Enable browser notifications
      </Button>
    </div>
  );
}

/** Header bell: shows the state and subscribes on click. */
export function PushBell() {
  const push = usePushState();
  const { pending, enable } = useEnablePush();
  const subscribed = isSubscribed(push);
  const { text } = pushSummary(push);
  const blocked = push.status === "ready" && push.permission === "denied";
  const Icon = subscribed ? BellRing : blocked || push.status !== "ready" ? BellOff : Bell;

  return (
    <Button
      variant="ghost"
      size="icon"
      title={blocked ? `${text}. ${BLOCKED_HELP}` : subscribed ? text : `${text} — click to enable`}
      aria-label={subscribed ? "Browser notifications on" : "Enable browser notifications"}
      onClick={() => {
        if (blocked) toast.info(BLOCKED_HELP);
        else if (!subscribed && push.status === "ready") enable();
      }}
      loading={pending}
    >
      {!pending && <Icon className={cn("h-4 w-4", subscribed ? "text-emerald-600" : "text-muted")} />}
    </Button>
  );
}
