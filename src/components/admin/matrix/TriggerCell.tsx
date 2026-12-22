"use client";

import { Pencil, Power, Trash2, Zap } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Menu } from "@/components/ui/menu";
import { formatMinutes } from "@/lib/format";
import type { Trigger } from "@/lib/types";

export interface TriggerActions {
  onEditTrigger(trigger: Trigger): void;
  onToggleTrigger(trigger: Trigger): void;
  onFireTrigger(trigger: Trigger): void;
  onDeleteTrigger(trigger: Trigger): void;
}

export function TriggerCell({ trigger, actions }: { trigger: Trigger; actions: TriggerActions }) {
  return (
    <div className="flex items-start gap-2">
      <div className="min-w-0 flex-1">
        <p className="font-medium">{trigger.name}</p>
        {trigger.description && <p className="mt-0.5 text-sm text-muted">{trigger.description}</p>}
        <div className="mt-2 flex flex-wrap gap-1.5">
          <Badge tone={trigger.kind === "event" ? "blue" : "violet"}>
            {trigger.kind === "event" ? "event" : `inactivity · ${formatMinutes(trigger.inactivity_minutes)}`}
          </Badge>
          {!trigger.is_active && <Badge tone="gray">inactive</Badge>}
          <code className="text-xs text-muted">{trigger.key}</code>
        </div>
      </div>
      <Menu
        label={`Actions for ${trigger.name}`}
        items={[
          { label: "Edit", icon: <Pencil className="h-4 w-4" />, onSelect: () => actions.onEditTrigger(trigger) },
          { label: "Fire now…", icon: <Zap className="h-4 w-4" />, onSelect: () => actions.onFireTrigger(trigger) },
          {
            label: trigger.is_active ? "Deactivate" : "Activate",
            icon: <Power className="h-4 w-4" />,
            onSelect: () => actions.onToggleTrigger(trigger),
          },
          {
            label: "Delete",
            icon: <Trash2 className="h-4 w-4" />,
            danger: true,
            hidden: trigger.is_system,
            onSelect: () => actions.onDeleteTrigger(trigger),
          },
        ]}
      />
    </div>
  );
}
