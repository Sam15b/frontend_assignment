"use client";

import { Check, X } from "lucide-react";
import type { Control } from "react-hook-form";
import { Badge } from "@/components/ui/badge";
import { LIMITS, type EditorValues } from "@/lib/editor";
import { TemplateTextField } from "./TemplateTextField";

export function WebPushForm({ control }: { control: Control<EditorValues> }) {
  return (
    <div className="space-y-4">
      <TemplateTextField control={control} name="title" label="Title" max={LIMITS.pushTitle} placeholder="Welcome back!" />
      <TemplateTextField control={control} name="body" label="Message" rows={3} max={LIMITS.pushBody} />
      <TemplateTextField
        control={control}
        name="url"
        label="Click URL (optional)"
        variables={false}
        placeholder="/dashboard"
        hint="Opened when the notification is clicked. A path like /shop or a full https:// URL. Default: the site."
      />
      <div className="space-y-1.5">
        <p className="text-sm font-medium">Platforms</p>
        <div className="flex flex-wrap gap-2" aria-label="Platforms">
          <Badge tone="green">
            <Check className="h-3 w-3" aria-hidden /> Web
          </Badge>
          <Badge tone="gray" className="line-through">
            <X className="h-3 w-3" aria-hidden /> iOS (off)
          </Badge>
          <Badge tone="gray" className="line-through">
            <X className="h-3 w-3" aria-hidden /> Android (off)
          </Badge>
        </div>
        <p className="text-xs text-muted">This system sends browser notifications only — iOS and Android apps are off by design.</p>
      </div>
    </div>
  );
}
