"use client";

import { KeyRound, LogOut, ShoppingBag, Timer } from "lucide-react";
import Link from "next/link";
import { usePushState } from "@/components/site/OneSignalProvider";
import { PushSubscribeCard, pushSummary } from "@/components/site/PushSubscribeCard";
import { ReadinessCard } from "@/components/site/ReadinessCard";
import { Card } from "@/components/ui/card";
import { useAuth } from "@/lib/auth";
import { formatDateTime } from "@/lib/format";

const ACTIONS = [
  { icon: LogOut, title: "Log out", text: "Sends a goodbye message on every channel.", href: null },
  { icon: ShoppingBag, title: "Book an artist", text: "Order placed → confirmation with order number.", href: "/shop" },
  { icon: KeyRound, title: "Forgot password", text: "Password reset → email with a reset link.", href: "/forgot-password" },
  { icon: Timer, title: "Stay away", text: "1 day or 1 week without visiting → \"We miss you\".", href: null },
];

export function Dashboard() {
  const { user } = useAuth();
  const push = pushSummary(usePushState());
  if (!user) return null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Hi {user.first_name || "there"} 👋</h1>
        <p className="mt-1 text-sm text-muted">Last active: {formatDateTime(user.last_seen_at)}</p>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-3">
          <ReadinessCard user={user} push={{ ready: push.ready, detail: push.text }} />
          <PushSubscribeCard />
        </div>
        <Card className="p-5">
          <h2 className="font-semibold">Things that send notifications</h2>
          <p className="mt-0.5 text-sm text-muted">Each of these is a trigger the admin can configure.</p>
          <ul className="mt-4 space-y-3">
            {ACTIONS.map(({ icon: Icon, title, text, href }) => (
              <li key={title} className="flex gap-3 text-sm">
                <Icon className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
                <div>
                  {href ? (
                    <Link href={href} className="font-medium hover:underline">
                      {title}
                    </Link>
                  ) : (
                    <span className="font-medium">{title}</span>
                  )}
                  <p className="text-muted">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
