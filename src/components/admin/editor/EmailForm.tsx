"use client";

import type { Control } from "react-hook-form";
import { LIMITS, type EditorValues } from "@/lib/editor";
import { TemplateTextField } from "./TemplateTextField";

export function EmailForm({ control, hasHtml }: { control: Control<EditorValues>; hasHtml: boolean }) {
  return (
    <div className="space-y-4">
      <TemplateTextField control={control} name="subject" label="Subject" max={LIMITS.subject} placeholder="You logged in successfully" />
      <TemplateTextField control={control} name="body" label="Body" rows={8} hint="Plain text. Blank lines become paragraphs." />
      <details open={hasHtml} className="rounded-xl border border-border p-3">
        <summary className="cursor-pointer text-sm font-medium">Advanced: custom HTML</summary>
        <div className="mt-3">
          <TemplateTextField
            control={control}
            name="body_html"
            label="HTML body"
            rows={8}
            mono
            hint="Optional. If empty, a clean HTML email is generated from the text above."
          />
        </div>
      </details>
    </div>
  );
}
