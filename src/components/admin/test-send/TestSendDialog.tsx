"use client";

import { CheckCircle2, XCircle } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { usePushState } from "@/components/site/OneSignalProvider";
import { PushSubscribeCard } from "@/components/site/PushSubscribeCard";
import { ApiError, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { CHANNEL_META } from "@/lib/channels";
import { initialValues } from "@/lib/editor";
import { isSubscribed } from "@/lib/onesignal";
import { useTestSend, useToggleTemplate, useVariables, useWhatsAppMode } from "@/lib/queries";
import type { Template, TestSendResult, Trigger } from "@/lib/types";
import { MessageSkin, renderLocally } from "../editor/PreviewPane";

const HINTS = {
  email: "Check your inbox (and the spam folder).",
  whatsapp:
    "Check WhatsApp on your phone. If nothing arrives, send \"hi\" from your phone to the business number (24-hour window) and try again.",
  webpush: "Look for the browser pop-up.",
} as const;

/** Friendly text for errors the test endpoint can return. */
export function testSendError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.code === "whatsapp_not_approved" || (error.status === 409 && error.message.includes("approv"))) {
      return "This WhatsApp template isn't approved yet — submit it and sync until APPROVED first.";
    }
    if (error.code === "whatsapp_text_mode") {
      return "Not needed: WhatsApp sends plain text messages, so there's nothing to approve.";
    }
    if (error.status === 429) return "Too many tests — wait a minute and try again.";
  }
  return errorMessage(error);
}

/** Send one cell's template to yourself now and show the outcome. */
export function TestSendDialog({ trigger, template, onClose }: { trigger: Trigger; template: Template; onClose(): void }) {
  const { user } = useAuth();
  const push = usePushState();
  const send = useTestSend();
  const toggle = useToggleTemplate();
  const variables = useVariables();
  const [to, setTo] = useState("");
  const [context, setContext] = useState<Record<string, string>>({});
  const [result, setResult] = useState<TestSendResult | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [toError, setToError] = useState<string | null>(null);
  const [enabled, setEnabled] = useState(template.is_enabled);

  const channel = template.channel;
  const { label, icon: Icon, accent } = CHANNEL_META[channel];
  const samples = Object.fromEntries(
    [...(variables.data?.common ?? []), ...(variables.data?.by_trigger[trigger.key] ?? [])].map((v) => [v.key, v.sample]),
  );
  const values = initialValues(trigger.key, channel, template);
  const preview = renderLocally(channel, { ...values, sample_values: { ...values.sample_values, ...context } }, samples);
  const browserSubscribed = isSubscribed(push);
  const whatsappMode = useWhatsAppMode();
  const notApproved = channel === "whatsapp" && whatsappMode === "template" && template.wa_status !== "APPROVED";

  async function onSend() {
    setProblem(null);
    setToError(null);
    setResult(null);
    const recipient = channel === "webpush" ? (browserSubscribed ? `${push.subscriptionId}` : "") : to.trim();
    const overrides = Object.fromEntries(Object.entries(context).filter(([, v]) => v.trim()));
    try {
      const data = await send.mutateAsync({
        id: template.id,
        ...(recipient ? { to: recipient } : {}),
        ...(Object.keys(overrides).length ? { context: overrides } : {}),
      });
      setResult(data);
    } catch (error) {
      const field = error instanceof ApiError ? error.field("to") : undefined;
      if (field) setToError(field);
      else setProblem(testSendError(error));
    }
  }

  function turnOn() {
    toggle.mutate(
      { id: template.id, is_enabled: true },
      {
        onSuccess: () => {
          setEnabled(true);
          toast.success(`${label} for ${trigger.name} is now ON.`);
        },
        onError: (error) => toast.error(errorMessage(error)),
      },
    );
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title={
        <span className="inline-flex items-center gap-2">
          <Icon className={`h-4 w-4 ${accent}`} aria-hidden />
          Test send · {trigger.name} · {label}
        </span>
      }
      description="Sends this template to you right now, even if it's switched off."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            {result ? "Done" : "Cancel"}
          </Button>
          {result?.status === "sent" && !enabled && (
            <Button variant="outline" onClick={turnOn} loading={toggle.isPending}>
              Turn on now
            </Button>
          )}
          <Button onClick={onSend} loading={send.isPending} disabled={notApproved}>
            {result ? "Send again" : "Send test"}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {notApproved && (
          <Alert tone="warning" title="Not approved yet">
            Submit this WhatsApp template and sync until it&apos;s APPROVED before testing.
          </Alert>
        )}

        {channel === "email" && (
          <Field label="Send to" htmlFor="test-to" error={toError ?? undefined} hint="Leave empty to use your account email.">
            <Input id="test-to" type="email" placeholder={user?.email} value={to} onChange={(e) => setTo(e.target.value)} />
          </Field>
        )}
        {channel === "whatsapp" && (
          <Field
            label="Send to"
            htmlFor="test-to"
            error={toError ?? undefined}
            hint="The number must be in Meta's test recipient list. Leave empty to use your profile phone."
          >
            <Input
              id="test-to"
              type="tel"
              placeholder={user?.phone_number || "+919876543210"}
              value={to}
              onChange={(e) => setTo(e.target.value)}
            />
          </Field>
        )}
        {channel === "webpush" && (
          <div className="space-y-2">
            <p className="text-sm">
              <span className="font-medium">Send to:</span> {browserSubscribed ? "this browser" : "browsers linked to your account"}
            </p>
            {!browserSubscribed && (
              <>
                <p className="text-sm text-amber-600">Enable notifications in this browser first to see the pop-up here.</p>
                <PushSubscribeCard />
              </>
            )}
          </div>
        )}

        <div>
          <p className="mb-2 text-sm font-medium">Preview</p>
          <MessageSkin channel={channel} message={preview} />
        </div>

        {template.variables.length > 0 && (
          <details className="rounded-xl border border-border p-3">
            <summary className="cursor-pointer text-sm font-medium">Sample values (this send only)</summary>
            <div className="mt-3 space-y-2">
              {template.variables.map((name) => (
                <div key={name} className="grid grid-cols-[minmax(0,9rem)_1fr] items-center gap-2">
                  <label htmlFor={`ctx-${name}`} className="truncate font-mono text-xs">
                    {name}
                  </label>
                  <Input
                    id={`ctx-${name}`}
                    className="h-8"
                    placeholder={template.sample_values[name] || samples[name] || ""}
                    value={context[name] ?? ""}
                    onChange={(e) => setContext({ ...context, [name]: e.target.value })}
                  />
                </div>
              ))}
            </div>
          </details>
        )}

        {problem && (
          <Alert tone="error" title="Couldn't send">
            {problem}
          </Alert>
        )}
        {result?.status === "sent" && (
          <div role="status" className="flex gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            <div>
              <p className="font-medium">Sent to {result.recipient}</p>
              {result.provider_message_id && <p className="text-xs opacity-80">Message id {result.provider_message_id}</p>}
              <p className="mt-1">{HINTS[channel]}</p>
              {!enabled && <p className="mt-1">This template is still OFF — turn it on so real events send it.</p>}
            </div>
          </div>
        )}
        {result && result.status !== "sent" && (
          <div role="alert" className="flex gap-3 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-900 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
            <XCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            <div>
              <p className="font-medium">Not delivered</p>
              <p>{result.error ?? `Status: ${result.status}`}</p>
            </div>
          </div>
        )}
      </div>
    </Dialog>
  );
}
