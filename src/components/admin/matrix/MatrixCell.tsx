"use client";

import { Pencil, Plus, ScrollText, Send } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import { CHANNEL_META } from "@/lib/channels";
import { formatDateTime } from "@/lib/format";
import { useWhatsAppMode } from "@/lib/queries";
import type { Channel, Template, Trigger, WhatsAppMode } from "@/lib/types";
import { VarText } from "../VarText";
import { WhatsAppStatusBadge } from "../WhatsAppStatusBadge";
import { ChannelToggle } from "./ChannelToggle";

export interface CellActions {
  onCreate(trigger: Trigger, channel: Channel): void;
  onEdit(trigger: Trigger, template: Template): void;
  onTest(trigger: Trigger, template: Template): void;
}

/** Why a filled cell won't send even when switched on. */
export function notReadyReason(template: Template, mode: WhatsAppMode = "text"): string | null {
  if (template.is_ready) return null;
  if (mode === "template" && template.channel === "whatsapp" && template.wa_status !== "APPROVED") {
    return "Not approved yet";
  }
  return "Incomplete";
}

function LastTest({ test }: { test: Template["last_test"] }) {
  if (!test) return null;
  const ok = test.status === "sent";
  const label = `Last test ${ok ? "sent" : "failed"} · ${formatDateTime(test.at)}${test.error ? ` · ${test.error}` : ""}`;
  return (
    <span title={label} className="inline-flex items-center">
      <span aria-hidden className={cn("h-2 w-2 rounded-full", ok ? "bg-emerald-500" : "bg-red-500")} />
      <span className="sr-only">{label}</span>
    </span>
  );
}

export function MatrixCell({
  trigger,
  channel,
  template,
  actions,
}: {
  trigger: Trigger;
  channel: Channel;
  template: Template | null;
  actions: CellActions;
}) {
  const channelLabel = CHANNEL_META[channel].label;
  const whatsappMode = useWhatsAppMode();
  const approval = channel === "whatsapp" && whatsappMode === "template";

  if (!template) {
    return (
      <button
        type="button"
        onClick={() => actions.onCreate(trigger, channel)}
        className="flex h-full min-h-24 w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-border text-sm text-muted transition hover:border-primary hover:text-primary"
        aria-label={`Create ${channelLabel} template for ${trigger.name}`}
      >
        <Plus className="h-4 w-4" aria-hidden />
        Create template
      </button>
    );
  }

  const heading = template.subject || template.title;
  const reason = notReadyReason(template, approval ? "template" : "text");

  return (
    <div className="flex h-full min-h-24 flex-col gap-2 rounded-xl border border-border bg-card p-3">
      <button
        type="button"
        onClick={() => actions.onEdit(trigger, template)}
        className="text-left text-sm hover:opacity-80"
        aria-label={`Edit ${channelLabel} template for ${trigger.name}`}
      >
        {heading && (
          <span className="line-clamp-1 font-medium">
            <VarText text={heading} />
          </span>
        )}
        <span className={cn("text-muted", heading ? "line-clamp-1" : "line-clamp-2")}>
          <VarText text={template.body} />
        </span>
      </button>
      <div className="flex flex-wrap items-center gap-1.5">
        {approval && <WhatsAppStatusBadge status={template.wa_status} reason={template.wa_rejection_reason} />}
        {reason && !approval && <Badge tone="amber">{reason}</Badge>}
        {reason && approval && template.is_enabled && (
          <span className="text-xs text-amber-600">won&apos;t send until approved</span>
        )}
        <LastTest test={template.last_test} />
      </div>
      <div className="mt-auto flex items-center gap-1">
        <ChannelToggle trigger={trigger} template={template} />
        <span className="flex-1" />
        <Link
          href={`/admin/logs?trigger=${trigger.key}&channel=${channel}`}
          className="rounded-md p-1.5 text-muted hover:bg-slate-100 dark:hover:bg-slate-800"
          aria-label={`View ${channelLabel} logs for ${trigger.name}`}
          title="View logs"
        >
          <ScrollText className="h-4 w-4" />
        </Link>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => actions.onEdit(trigger, template)}
          aria-label={`Edit ${channelLabel} template for ${trigger.name}`}
          title="Edit"
        >
          <Pencil className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => actions.onTest(trigger, template)}
          aria-label={`Test send ${channelLabel} for ${trigger.name}`}
        >
          <Send className="h-3.5 w-3.5" aria-hidden />
          Test
        </Button>
      </div>
    </div>
  );
}
