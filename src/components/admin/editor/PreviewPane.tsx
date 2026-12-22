"use client";

import { Bell, RefreshCw } from "lucide-react";
import { useDeferredValue } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { errorMessage } from "@/lib/api";
import { env } from "@/lib/env";
import type { EditorValues } from "@/lib/editor";
import { usePreviewTemplate } from "@/lib/queries";
import type { Channel, RenderedMessage, Template } from "@/lib/types";
import { fillVariables } from "@/lib/variables";

export interface PreviewMessage {
  subject?: string;
  title?: string;
  body?: string;
  body_html?: string;
  url?: string;
}

/** Instant client-side render (sample values ⊕ registry samples). The server preview is authoritative. */
export function renderLocally(channel: Channel, values: EditorValues, samples: Record<string, string>): PreviewMessage {
  const ctx = { ...samples, ...Object.fromEntries(Object.entries(values.sample_values).filter(([, v]) => v)) };
  const fill = (text: string) => fillVariables(text, ctx);
  if (channel === "email") {
    return { subject: fill(values.subject), body: fill(values.body), body_html: values.body_html ? fill(values.body_html) : undefined };
  }
  if (channel === "webpush") return { title: fill(values.title), body: fill(values.body), url: fill(values.url) };
  return { body: fill(values.body) };
}

function EmailSkin({ message }: { message: PreviewMessage }) {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-white text-slate-900 shadow-sm">
      <div className="border-b border-slate-200 px-4 py-3 text-xs text-slate-500">
        <p>
          From: <span className="font-medium text-slate-700">{env.siteName}</span>
        </p>
        <p className="mt-1 text-sm font-semibold text-slate-900">{message.subject || "(no subject)"}</p>
      </div>
      {message.body_html ? (
        // sandbox="" : no scripts, no forms, no same-origin access
        <iframe title="Email HTML preview" sandbox="" srcDoc={message.body_html} className="h-72 w-full bg-white" />
      ) : (
        <div className="px-4 py-4 text-sm whitespace-pre-wrap">{message.body}</div>
      )}
    </div>
  );
}

function WhatsAppSkin({ message }: { message: PreviewMessage }) {
  return (
    <div className="rounded-xl bg-[#e5ddd5] p-4 dark:bg-[#0b141a]">
      <div className="ml-auto max-w-[85%] rounded-lg rounded-tr-none bg-[#dcf8c6] px-3 py-2 text-sm whitespace-pre-wrap text-slate-900 shadow-sm dark:bg-[#005c4b] dark:text-slate-100">
        {message.body || "…"}
        <span className="mt-1 block text-right text-[10px] text-slate-500 dark:text-slate-300">12:00 ✓✓</span>
      </div>
    </div>
  );
}

function PushSkin({ message }: { message: PreviewMessage }) {
  return (
    <div className="flex gap-3 rounded-xl border border-border bg-card p-3 shadow-md">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
        <Bell className="h-5 w-5" aria-hidden />
      </div>
      <div className="min-w-0 text-sm">
        <p className="text-xs text-muted">{env.siteName}</p>
        <p className="font-semibold">{message.title || "(title)"}</p>
        <p className="text-muted">{message.body}</p>
        {message.url && <p className="mt-1 truncate text-xs text-primary">{message.url}</p>}
      </div>
    </div>
  );
}

export function MessageSkin({ channel, message }: { channel: Channel; message: PreviewMessage | RenderedMessage }) {
  if (channel === "email") return <EmailSkin message={message} />;
  if (channel === "whatsapp") return <WhatsAppSkin message={message} />;
  return <PushSkin message={message} />;
}

export function PreviewPane({
  channel,
  values,
  samples,
  saved,
  dirty,
}: {
  channel: Channel;
  values: EditorValues;
  samples: Record<string, string>;
  saved: Template | null;
  dirty: boolean;
}) {
  const deferred = useDeferredValue(values);
  const local = renderLocally(channel, deferred, samples);
  const server = usePreviewTemplate();
  const nonEmpty = Object.fromEntries(Object.entries(values.sample_values).filter(([, v]) => v));

  return (
    <aside aria-label="Preview" className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium">Preview</h3>
        {saved && (
          <Button
            variant="ghost"
            size="sm"
            loading={server.isPending}
            onClick={() => server.mutate({ id: saved.id, context: nonEmpty })}
            title={dirty ? "Renders the saved version" : undefined}
          >
            {!server.isPending && <RefreshCw className="h-3.5 w-3.5" aria-hidden />}
            Server preview
          </Button>
        )}
      </div>
      <MessageSkin channel={channel} message={local} />

      {server.isError && <Alert tone="error">{errorMessage(server.error)}</Alert>}
      {server.data && (
        <div className="space-y-2 rounded-xl border border-dashed border-border p-3">
          <p className="text-xs font-medium text-muted">
            Rendered by the server{dirty ? " (saved version)" : ""}
          </p>
          <MessageSkin channel={channel} message={server.data.rendered} />
          {server.data.missing.length > 0 && (
            <p className="text-xs text-amber-600">No value for: {server.data.missing.join(", ")} (left blank when sent)</p>
          )}
          {server.data.meta_body && (
            <p className="text-xs text-muted">
              Sent to Meta as: <code className="font-mono">{server.data.meta_body}</code>
            </p>
          )}
        </div>
      )}
    </aside>
  );
}
