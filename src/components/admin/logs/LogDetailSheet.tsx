"use client";

import { Dialog } from "@/components/ui/dialog";
import { channelLabel, SKIP_EXPLAINED } from "@/lib/labels";
import { formatDateTime } from "@/lib/format";
import type { LogEntry } from "@/lib/types";
import { MessageSkin } from "../editor/PreviewPane";
import { LogStatusBadge } from "./LogStatusBadge";

export function LogDetailSheet({ log, onClose }: { log: LogEntry | null; onClose(): void }) {
  return (
    <Dialog
      open={Boolean(log)}
      side="right"
      onClose={onClose}
      title={log ? `${log.trigger_name || log.trigger_key} · ${channelLabel(log.channel)}` : ""}
      description={log ? formatDateTime(log.created_at) : undefined}
      className="max-w-xl"
    >
      {log && (
        <div className="space-y-4 text-sm">
          <dl className="grid grid-cols-[8rem_1fr] gap-x-3 gap-y-2">
            <dt className="text-muted">Status</dt>
            <dd>
              <LogStatusBadge status={log.status} />
            </dd>
            <dt className="text-muted">User</dt>
            <dd>{log.user_email ?? "—"}</dd>
            <dt className="text-muted">Recipient</dt>
            <dd className="break-all">{log.recipient || "—"}</dd>
            <dt className="text-muted">Source</dt>
            <dd>
              {log.source}
              {log.is_test && " (test send)"}
            </dd>
            <dt className="text-muted">Sent at</dt>
            <dd>{formatDateTime(log.sent_at)}</dd>
            <dt className="text-muted">Message id</dt>
            <dd className="font-mono text-xs break-all">{log.provider_message_id || "—"}</dd>
          </dl>
          {log.skip_reason && (
            <p className="rounded-xl bg-slate-100 p-3 dark:bg-slate-800">
              <span className="font-medium">Why it was skipped:</span> {SKIP_EXPLAINED[log.skip_reason] ?? log.skip_reason}
            </p>
          )}
          {log.error && (
            <p className="rounded-xl bg-red-50 p-3 text-red-900 dark:bg-red-950/40 dark:text-red-200">
              <span className="font-medium">Error:</span> {log.error}
            </p>
          )}
          {log.channel && Object.keys(log.rendered ?? {}).length > 0 && (
            <div>
              <p className="mb-2 font-medium">What was sent</p>
              <MessageSkin channel={log.channel} message={log.rendered} />
            </div>
          )}
        </div>
      )}
    </Dialog>
  );
}
