"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Send } from "lucide-react";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { CHANNEL_META } from "@/lib/channels";
import {
  editorSchema,
  initialValues,
  needsReapproval,
  SERVER_FIELDS,
  toPayload,
  whatsappWarnings,
  type EditorValues,
} from "@/lib/editor";
import { applyServerErrors } from "@/lib/forms";
import { useCreateTemplate, useUpdateTemplate, useVariables, useWhatsAppMode } from "@/lib/queries";
import type { Channel, Template, Trigger } from "@/lib/types";
import { extractVariables } from "@/lib/variables";
import { EmailForm } from "./EmailForm";
import { PreviewPane } from "./PreviewPane";
import { SampleValues } from "./SampleValues";
import { sampleMap, VariablesContext } from "./variables-context";
import { WebPushForm } from "./WebPushForm";
import { WhatsAppForm } from "./WhatsAppForm";
import { WhatsAppLifecycle } from "./WhatsAppLifecycle";

const REAPPROVAL_CONFIRM =
  "Changing the text needs re-approval by Meta. The old version stops being used until the new one is approved. Save anyway?";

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
  const catalogue = useVariables();
  const available = catalogue.data
    ? [...catalogue.data.common, ...(catalogue.data.by_trigger[trigger.key] ?? [])]
    : null;
  const samples = sampleMap(available);
  // CR-01: in text mode WhatsApp works like Email (no Meta template, submit or approval).
  const whatsappMode = useWhatsAppMode();
  const approval = channel === "whatsapp" && whatsappMode === "template";

  function close() {
    if (formState.isDirty && !window.confirm("You have unsaved changes. Close without saving?")) return;
    onClose();
  }

  async function persist(data: EditorValues, andTest: boolean) {
    if (approval && needsReapproval(saved, data) && !window.confirm(REAPPROVAL_CONFIRM)) return;
    const used = usedVariables(channel, data);
    if (approval) {
      // Meta needs an example for every variable: fall back to the default samples.
      const filled = Object.fromEntries(used.map((k) => [k, data.sample_values[k]?.trim() || samples[k] || k]));
      data = { ...data, sample_values: filled };
    }
    const payload = toPayload(channel, data, used);
    try {
      const result = saved
        ? await update.mutateAsync({ id: saved.id, ...payload })
        : await create.mutateAsync({ trigger: trigger.id, channel, ...payload });
      setSaved(result);
      form.reset(initialValues(trigger.key, channel, result));
      toast.success(saved ? `${label} template saved.` : `${label} template created (off until you turn it on).`);
      // Template mode: WhatsApp stays open after Save, the next step is Submit for approval.
      if (approval && !andTest) return;
      onClose();
      if (andTest) onTest(result);
    } catch (error) {
      applyServerErrors(error, form.setError, SERVER_FIELDS);
    }
  }

  const busy = formState.isSubmitting;
  const isWhatsApp = channel === "whatsapp";
  const testBlocked = approval && (saved?.wa_status !== "APPROVED" || formState.isDirty);
  const testHint = !approval
    ? undefined
    : saved?.wa_status !== "APPROVED"
      ? "WhatsApp templates can be tested once Meta approves them."
      : formState.isDirty
        ? "Save first — changing the text needs a new approval."
        : undefined;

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
          {approval ? (
            <Button
              variant="outline"
              onClick={() => saved && onTest(saved)}
              disabled={testBlocked}
              title={testHint}
            >
              <Send className="h-4 w-4" aria-hidden />
              Test send
            </Button>
          ) : (
            <Button variant="outline" onClick={form.handleSubmit((d) => persist(d, true))} disabled={busy}>
              <Send className="h-4 w-4" aria-hidden />
              Save &amp; test
            </Button>
          )}
          <Button type="submit" form="template-form" loading={busy}>
            Save
          </Button>
        </>
      }
    >
      <VariablesContext value={{ triggerName: trigger.name, available }}>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)]">
        <form id="template-form" noValidate onSubmit={form.handleSubmit((d) => persist(d, false))} className="space-y-4">
          {approval && (
            <WhatsAppLifecycle
              template={saved}
              dirty={formState.isDirty}
              blocked={whatsappWarnings(values.body).length > 0}
              onChange={(t) => {
                setSaved(t);
                form.reset(initialValues(trigger.key, channel, t), { keepValues: true });
              }}
            />
          )}
          {channel === "email" && <EmailForm control={control} hasHtml={Boolean(template?.body_html)} />}
          {channel === "webpush" && <WebPushForm control={control} />}
          {isWhatsApp && (
            <WhatsAppForm control={control} body={values.body} waName={saved?.wa_name ?? null} approval={approval} />
          )}
          <SampleValues control={control} used={variables} whatsapp={approval} />
        </form>
        <PreviewPane channel={channel} values={values} samples={samples} saved={saved} dirty={formState.isDirty} />
      </div>
      </VariablesContext>
    </Dialog>
  );
}
