"use client";

import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { CHANNELS, CHANNEL_META } from "@/lib/channels";
import { useLogSummary } from "@/lib/queries";

export function LogSummaryTiles() {
  const summary = useLogSummary();
  if (!summary.data) {
    return (
      <div className="grid gap-3 sm:grid-cols-3">
        {CHANNELS.map((c) => (
          <Skeleton key={c} className="h-24" />
        ))}
      </div>
    );
  }
  return (
    <section aria-label={`Last ${summary.data.window_hours} hours`} className="grid gap-3 sm:grid-cols-3">
      {CHANNELS.map((channel) => {
        const counts = summary.data.by_channel[channel] ?? { sent: 0, failed: 0, skipped: 0, queued: 0 };
        const { label, icon: Icon, accent } = CHANNEL_META[channel];
        return (
          <Card key={channel} className="p-4">
            <p className="flex items-center gap-2 text-sm font-medium">
              <Icon className={`h-4 w-4 ${accent}`} aria-hidden />
              {label}
              <span className="ml-auto text-xs font-normal text-muted">last {summary.data.window_hours} h</span>
            </p>
            <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
              {(
                [
                  ["Sent", counts.sent, "text-emerald-600"],
                  ["Failed", counts.failed, "text-red-600"],
                  ["Skipped", counts.skipped, "text-muted"],
                ] as const
              ).map(([name, value, color]) => (
                <div key={name}>
                  <dt className="text-xs text-muted">{name}</dt>
                  <dd className={`text-xl font-semibold ${color}`}>{value}</dd>
                </div>
              ))}
            </dl>
          </Card>
        );
      })}
    </section>
  );
}
