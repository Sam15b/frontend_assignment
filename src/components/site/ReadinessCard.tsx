"use client";

import { CheckCircle2, AlertTriangle } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";
import { CHANNEL_META } from "@/lib/channels";
import type { Channel, User } from "@/lib/types";

interface Row {
  channel: Channel;
  ready: boolean;
  detail: ReactNode;
}

/** Can this user receive each channel? Email: always. WhatsApp: phone. Push: this browser. */
export function ReadinessCard({ user, push }: { user: User; push: { ready: boolean; detail: ReactNode } }) {
  const rows: Row[] = [
    { channel: "email", ready: Boolean(user.email), detail: user.email },
    {
      channel: "whatsapp",
      ready: Boolean(user.phone_number),
      detail: user.phone_number ? (
        <>
          {user.phone_number} <span className="text-muted">· must be in the Meta test list</span>
        </>
      ) : (
        <Link href="/profile" className="text-primary hover:underline">
          Add your phone in Profile
        </Link>
      ),
    },
    { channel: "webpush", ...push },
  ];

  return (
    <Card className="p-5">
      <h2 className="font-semibold">Notification readiness</h2>
      <p className="mt-0.5 text-sm text-muted">Where you&apos;ll receive notifications when something happens.</p>
      <ul className="mt-4 divide-y divide-border">
        {rows.map(({ channel, ready, detail }) => {
          const { label, icon: Icon, accent } = CHANNEL_META[channel];
          return (
            <li key={channel} className="flex items-center gap-3 py-3 text-sm">
              <Icon className={`h-5 w-5 shrink-0 ${accent}`} aria-hidden />
              <span className="w-24 shrink-0 font-medium">{label}</span>
              <span className="min-w-0 flex-1 truncate">{detail}</span>
              {ready ? (
                <CheckCircle2 className="h-5 w-5 text-emerald-600" aria-label="Ready" />
              ) : (
                <AlertTriangle className="h-5 w-5 text-amber-500" aria-label="Needs setup" />
              )}
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
