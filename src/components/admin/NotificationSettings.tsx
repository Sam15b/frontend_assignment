"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm";
import { errorMessage } from "@/lib/api";
import { useDeleteTrigger, useUpdateTrigger } from "@/lib/queries";
import type { Channel, Template, Trigger } from "@/lib/types";
import { TemplateEditorSheet } from "./editor/TemplateEditorSheet";
import { NotificationMatrix, type MatrixActions } from "./matrix/NotificationMatrix";
import { TestSendDialog } from "./test-send/TestSendDialog";
import { FireTriggerDialog } from "./triggers/FireTriggerDialog";
import { TriggerDialog } from "./triggers/TriggerDialog";

type EditorState = { trigger: Trigger; channel: Channel; template: Template | null };
type TriggerDialogState = { trigger: Trigger | null };

/** The Notification Settings screen: owns which dialog/sheet is open. */
export function NotificationSettings() {
  const [editor, setEditor] = useState<EditorState | null>(null);
  const [testing, setTesting] = useState<{ trigger: Trigger; template: Template } | null>(null);
  const [triggerDialog, setTriggerDialog] = useState<TriggerDialogState | null>(null);
  const [firing, setFiring] = useState<Trigger | null>(null);
  const [deleting, setDeleting] = useState<Trigger | null>(null);

  const updateTrigger = useUpdateTrigger();
  const deleteTrigger = useDeleteTrigger();

  const actions: MatrixActions = {
    onCreate: (trigger, channel) => setEditor({ trigger, channel, template: null }),
    onEdit: (trigger, template) => setEditor({ trigger, channel: template.channel, template }),
    onTest: (trigger, template) => setTesting({ trigger, template }),
    onEditTrigger: (trigger) => setTriggerDialog({ trigger }),
    onFireTrigger: setFiring,
    onDeleteTrigger: setDeleting,
    onToggleTrigger: (trigger) => {
      const next = !trigger.is_active;
      updateTrigger.mutate(
        { id: trigger.id, is_active: next },
        {
          onSuccess: () =>
            toast.success(
              next ? `${trigger.name} is active again.` : `${trigger.name} is inactive — nothing will be sent for it.`,
            ),
          onError: (error) => toast.error(errorMessage(error)),
        },
      );
    },
  };

  async function confirmDelete() {
    if (!deleting) return;
    try {
      await deleteTrigger.mutateAsync(deleting.id);
      toast.success(`Deleted “${deleting.name}”.`);
      setDeleting(null);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Notification Settings</h1>
          <p className="mt-1 text-sm text-muted">
            Rows are triggers (what happens), columns are channels (how we notify). Each cell is one message.
          </p>
        </div>
        <Button onClick={() => setTriggerDialog({ trigger: null })}>
          <Plus className="h-4 w-4" aria-hidden />
          Add trigger
        </Button>
      </div>

      <details className="rounded-xl border border-border bg-card p-3 text-sm">
        <summary className="cursor-pointer font-medium">How this works</summary>
        <dl className="mt-3 grid gap-3 sm:grid-cols-3">
          <div>
            <dt className="font-medium">Trigger (row)</dt>
            <dd className="text-muted">
              Something that happens: a login, a logout, an order, or a user staying away. Add as many as you need.
            </dd>
          </div>
          <div>
            <dt className="font-medium">Channel (column)</dt>
            <dd className="text-muted">How we notify: WhatsApp, Email or a browser push. Each has its own message.</dd>
          </div>
          <div>
            <dt className="font-medium">Template (cell)</dt>
            <dd className="text-muted">
              The message for one trigger on one channel. Create it, test it, then switch it on. Off cells send nothing.
            </dd>
          </div>
        </dl>
      </details>

      <NotificationMatrix actions={actions} />

      {editor && (
        <TemplateEditorSheet
          key={`${editor.trigger.id}-${editor.channel}`}
          trigger={editor.trigger}
          channel={editor.channel}
          template={editor.template}
          onClose={() => setEditor(null)}
          onTest={(template) => setTesting({ trigger: editor.trigger, template })}
        />
      )}
      {testing && (
        <TestSendDialog
          key={testing.template.id}
          trigger={testing.trigger}
          template={testing.template}
          onClose={() => setTesting(null)}
        />
      )}
      {triggerDialog && (
        <TriggerDialog
          key={triggerDialog.trigger?.id ?? "new"}
          open
          trigger={triggerDialog.trigger}
          onClose={() => setTriggerDialog(null)}
        />
      )}
      <FireTriggerDialog trigger={firing} onClose={() => setFiring(null)} />
      <ConfirmDialog
        open={Boolean(deleting)}
        title={`Delete “${deleting?.name ?? ""}”?`}
        confirmLabel="Delete trigger"
        danger
        loading={deleteTrigger.isPending}
        onConfirm={confirmDelete}
        onClose={() => setDeleting(null)}
      >
        The row and its templates are removed. Past log entries are kept.
      </ConfirmDialog>
    </div>
  );
}
