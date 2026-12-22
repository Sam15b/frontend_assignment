"use client";

import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { errorMessage } from "@/lib/api";
import { CHANNEL_META } from "@/lib/channels";
import { useToggleTemplate, useWhatsAppMode } from "@/lib/queries";
import type { Template, Trigger } from "@/lib/types";

/** One click turns a cell on/off. Optimistic; snaps back with a toast if the request fails. */
export function ChannelToggle({ trigger, template }: { trigger: Trigger; template: Template }) {
  const toggle = useToggleTemplate();
  const mode = useWhatsAppMode();
  const channel = CHANNEL_META[template.channel].label;

  function onChange(next: boolean) {
    toggle.mutate(
      { id: template.id, is_enabled: next },
      {
        onSuccess: (saved) => {
          if (!next) {
            toast.success(`${channel} for ${trigger.name} is now OFF — it won't be sent when ${trigger.name} fires.`);
          } else if (!saved.is_ready) {
            toast.warning(
              template.channel === "whatsapp" && mode === "template"
                ? `${channel} for ${trigger.name} is ON, but it won't send until Meta approves it.`
                : `${channel} for ${trigger.name} is ON, but it won't send until the template is complete.`,
            );
          } else {
            toast.success(`${channel} for ${trigger.name} is now ON.`);
          }
        },
        onError: (error) => toast.error(`Couldn't change ${channel} for ${trigger.name}: ${errorMessage(error)}`),
      },
    );
  }

  return (
    <span
      className={trigger.is_active ? "inline-flex items-center gap-1.5" : "inline-flex items-center gap-1.5 opacity-50"}
      title={trigger.is_active ? undefined : "Trigger is inactive — nothing is sent for this row"}
    >
      <Switch
        checked={template.is_enabled}
        onCheckedChange={onChange}
        disabled={toggle.isPending}
        label={`Turn ${trigger.name} ${channel} on/off`}
      />
      <span className="text-xs text-muted" aria-hidden>
        {template.is_enabled ? "On" : "Off"}
      </span>
    </span>
  );
}
