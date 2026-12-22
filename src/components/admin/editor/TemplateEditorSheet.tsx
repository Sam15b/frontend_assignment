"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Send } from "lucide-react";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { CHANNEL_META } from "@/lib/channels";
import { editorSchema, initialValues, SERVER_FIELDS, toPayload, type EditorValues } from "@/lib/editor";
import { applyServerErrors } from "@/lib/forms";
import { useCreateTemplate, useUpdateTemplate } from "@/lib/queries";
import type { Channel, Template, Trigger } from "@/lib/types";
import { extractVariables, fillVariables } from "@/lib/variables";
import { EmailForm } from "./EmailForm";

export interface TemplateEditorProps {
  trigger: Trigger;
  channel: Channel;
  template: Template | null;
  onClose(): void;
  /** Called after "Save & test" with the saved template. */
  onTest(template: Template): void;
}

/** Variables used by the fields that belong to this channel. */
export function usedVariables(channel: Channel, v: Pick<EditorValues, "subject" | "title" | "body" | "body_html" | "url">) {
  if (channel === "email") return extractVariables(v.subject, v.body, v.body_html);
  if (channel === "webpush") return extractVariables(v.title, v.body, v.url);
  return extractVariables(v.body);
}

/** Side sheet to create or edit the template of one cell (trigger × channel). */
export function TemplateEditorSheet({ trigger, channel, template, onClose, onTest }: TemplateEditorProps) {
  const [saved, setSaved] = useState<Template | null>(template);
  const create = useCreateTemplate();
  const update = useUpdateTemplate();
  const form = useForm<EditorValues>({
    resolver: zodResolver(editorSchema(channel)),
    defaultValues: initialValues(trigger.key, channel, template),
  });
  const { control, formState } = form;
  const values = useWatch({ control }) as EditorValues;
  const variables = usedVariables(channel, values);
  const { label } = CHANNEL_META[channel];

  function close() {
    if (formState.isDirty && !window.confirm("You have unsaved changes. Close without saving?")) return;
    onClose();
  }

  async function persist(data: EditorValues, andTest: boolean) {
    const payload = toPayload(channel, data, usedVariables(channel, data));
    try {
      const result = saved
        ? await update.mutateAsync({ id: saved.id, ...payload })
        : await create.mutateAsync({ trigger: trigger.id, channel, ...payload });
      setSaved(result);
      form.reset(initialValues(trigger.key, channel, result));
      toast.success(saved ? `${label} template saved.` : `${label} template created (off until you turn it on).`);
      onClose();
      if (andTest) onTest(result);
    } catch (error) {
      applyServerErrors(error, form.setError, SERVER_FIELDS);
    }
  }

  const busy = formState.isSubmitting;

  return (
    <Dialog
      open
      side="right"
      onClose={close}
      title={`${trigger.name} · ${label}`}
      description={saved ? "Edit this message." : "Create the message sent on this channel when the trigger fires."}
      footer={
        <>
          <Button variant="ghost" onClick={close}>
            Cancel
          </Button>
          <Button variant="outline" onClick={form.handleSubmit((d) => persist(d, true))} disabled={busy}>
            <Send className="h-4 w-4" aria-hidden />
            Save &amp; test
          </Button>
          <Button type="submit" form="template-form" loading={busy}>
            Save
          </Button>
        </>
      }
    >
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)]">
        <form id="template-form" noValidate onSubmit={form.handleSubmit((d) => persist(d, false))} className="space-y-4">
          {channel === "email" && <EmailForm control={control} hasHtml={Boolean(template?.body_html)} />}
        </form>
        <aside aria-label="Preview" className="space-y-2">
          <h3 className="text-sm font-medium">Preview</h3>
          <div className="rounded-xl border border-border bg-slate-50 p-4 text-sm whitespace-pre-wrap dark:bg-slate-900">
            {values.subject && <p className="mb-2 font-semibold">{fillVariables(values.subject, values.sample_values)}</p>}
            {fillVariables(values.body, values.sample_values)}
          </div>
          {variables.length > 0 && <p className="text-xs text-muted">Variables: {variables.join(", ")}</p>}
        </aside>
      </div>
    </Dialog>
  );
}
