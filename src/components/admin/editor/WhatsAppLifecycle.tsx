"use client";

import { ArrowRight, RefreshCw, Upload } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ApiError, errorMessage } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { useSubmitWhatsApp, useSyncWhatsApp } from "@/lib/queries";
import type { Template } from "@/lib/types";
import { WhatsAppStatusBadge } from "../WhatsAppStatusBadge";

const AUTO_SYNC_MS = 15_000;
const AUTO_SYNC_FOR_MS = 5 * 60_000;

function problem(error: unknown): string[] {
  if (error instanceof ApiError) {
    const body = error.errors.body;
    return body?.length ? body : [error.message];
  }
  return [errorMessage(error)];
}

/**
 * DRAFT → Submit → PENDING → Sync → APPROVED / REJECTED, without opening Meta.
 * While PENDING it syncs every 15 s (for up to 5 minutes) while the sheet is open.
 */
export function WhatsAppLifecycle({
  template,
  dirty,
  blocked,
  onChange,
}: {
  template: Template | null;
  dirty: boolean;
  blocked: boolean;
  onChange(template: Template): void;
}) {
  const submit = useSubmitWhatsApp();
  const sync = useSyncWhatsApp();
  const [errors, setErrors] = useState<string[]>([]);
  const status = template?.wa_status ?? "DRAFT";
  const id = template?.id;
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  });

  // Auto-sync while waiting for Meta.
  const syncMutate = sync.mutateAsync;
  useEffect(() => {
    if (status !== "PENDING" || !id) return;
    const started = Date.now();
    const timer = window.setInterval(() => {
      if (Date.now() - started > AUTO_SYNC_FOR_MS) {
        window.clearInterval(timer);
        return;
      }
      syncMutate(id)
        .then((t) => onChangeRef.current(t))
        .catch(() => undefined);
    }, AUTO_SYNC_MS);
    return () => window.clearInterval(timer);
  }, [status, id, syncMutate]);

  async function run(kind: "submit" | "sync") {
    if (!template) return;
    setErrors([]);
    try {
      const result = kind === "submit" ? await submit.mutateAsync(template.id) : await sync.mutateAsync(template.id);
      onChange(result);
      if (result.wa_status === "APPROVED") toast.success("Approved by Meta — you can test it now.");
      else if (result.wa_status === "REJECTED") toast.error("Meta rejected the template. See the reason below.");
      else if (kind === "submit") toast.success("Submitted to Meta. Approval usually takes a few minutes.");
      else toast.info(`Still ${result.wa_status?.toLowerCase()}.`);
    } catch (error) {
      setErrors(problem(error));
    }
  }

  const canSubmit = Boolean(template) && (status === "DRAFT" || status === "REJECTED");
  const submitDisabledReason = !template
    ? "Save the template first."
    : dirty
      ? "Save your changes first."
      : blocked
        ? "Fix the warnings first."
        : null;

  return (
    <section aria-label="Meta approval" className="space-y-3 rounded-xl border border-border bg-slate-50 p-3 dark:bg-slate-900">
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
        {(["DRAFT", "PENDING", "APPROVED"] as const).map((step, i) => (
          <span key={step} className="flex items-center gap-2">
            {i > 0 && <ArrowRight className="h-3 w-3" aria-hidden />}
            <span className={status === step ? "font-semibold text-foreground" : undefined}>{step}</span>
          </span>
        ))}
        <span className="flex-1" />
        <WhatsAppStatusBadge status={template?.wa_status ?? null} reason={template?.wa_rejection_reason} />
      </div>

      {status === "REJECTED" && template?.wa_rejection_reason && (
        <Alert tone="error" title="Rejected by Meta">
          {template.wa_rejection_reason}. Edit the text and submit again — it goes in as a new version.
        </Alert>
      )}
      {errors.length > 0 && (
        <Alert tone="error" title="Couldn't complete that">
          <ul className="list-disc pl-4">
            {errors.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        </Alert>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {canSubmit || !template ? (
          <Button
            size="sm"
            onClick={() => run("submit")}
            loading={submit.isPending}
            disabled={Boolean(submitDisabledReason)}
            title={submitDisabledReason ?? undefined}
          >
            <Upload className="h-4 w-4" aria-hidden />
            {status === "REJECTED" ? "Resubmit for approval" : "Submit for approval"}
          </Button>
        ) : (
          <Button size="sm" variant="outline" onClick={() => run("sync")} loading={sync.isPending}>
            {!sync.isPending && <RefreshCw className="h-4 w-4" aria-hidden />}
            Sync status
          </Button>
        )}
        <span className="text-xs text-muted">
          {status === "PENDING" && "Checking every 15 s while this is open. "}
          {template?.wa_last_synced_at && `Last checked ${formatDateTime(template.wa_last_synced_at)}`}
          {submitDisabledReason && canSubmit && ` ${submitDisabledReason}`}
        </span>
      </div>
    </section>
  );
}
