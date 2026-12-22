import { CHANNEL_META } from "./channels";
import type { Channel, FireResult, LogStatus, SkipReason } from "./types";

export const SKIP_LABELS: Record<SkipReason, string> = {
  trigger_inactive: "trigger is inactive",
  no_template: "no template",
  template_disabled: "template is off",
  not_approved: "WhatsApp not approved",
  incomplete: "template incomplete",
  missing_recipient: "user has no address for this channel",
};

export const STATUS_LABELS: Record<LogStatus, string> = {
  queued: "queued",
  sent: "sent",
  failed: "failed",
  skipped: "skipped",
};

export function channelLabel(channel: Channel | ""): string {
  return channel ? CHANNEL_META[channel].label : "All channels";
}

/** "WhatsApp sent · Email queued · Web Push skipped (template is off)" */
export function describeFireResults(results: FireResult["results"]): string {
  if (!results.length) return "Nothing to send.";
  return results
    .map((r) => {
      const reason = r.skip_reason ? ` (${SKIP_LABELS[r.skip_reason as SkipReason] ?? r.skip_reason})` : "";
      const error = r.error ? ` (${r.error})` : "";
      return `${channelLabel(r.channel)} ${STATUS_LABELS[r.status]}${reason}${error}`;
    })
    .join(" · ");
}
