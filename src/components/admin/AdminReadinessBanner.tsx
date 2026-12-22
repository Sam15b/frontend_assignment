"use client";

import { X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { usePushState } from "@/components/site/OneSignalProvider";
import { useAuth } from "@/lib/auth";
import { isSubscribed } from "@/lib/onesignal";

/** Test sends go to the admin, so nudge them to add a phone and subscribe this browser. */
export function AdminReadinessBanner() {
  const { user } = useAuth();
  const push = usePushState();
  const [dismissed, setDismissed] = useState(false);
  if (!user || dismissed) return null;

  const missing: string[] = [];
  if (!user.phone_number) missing.push("a WhatsApp number");
  // "loading" isn't a gap yet; only nag once we know.
  if (push.status === "ready" && !isSubscribed(push) && !user.push_subscription_id) missing.push("browser notifications");
  if (!missing.length) return null;

  return (
    <div role="status" className="flex items-start gap-3 border-b border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-900 md:px-6 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
      <p className="flex-1">
        Test sends go to you. Add {missing.join(" and ")} to try every channel.{" "}
        {!user.phone_number && (
          <Link href="/profile" className="font-medium underline">
            Add phone
          </Link>
        )}
        {!user.phone_number && missing.length > 1 && " · "}
        {missing.includes("browser notifications") && "Use the bell icon to subscribe."}
      </p>
      <button type="button" onClick={() => setDismissed(true)} aria-label="Dismiss" className="rounded p-0.5 hover:bg-amber-100 dark:hover:bg-amber-900">
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
