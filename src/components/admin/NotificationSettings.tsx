"use client";

import { Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { NotificationMatrix, type MatrixActions } from "./matrix/NotificationMatrix";

/** The Notification Settings screen: owns which dialog/sheet is open. */
export function NotificationSettings() {
  const soon = () => toast.info("Coming up next.");
  const actions: MatrixActions = {
    onCreate: soon,
    onEdit: soon,
    onTest: soon,
    onEditTrigger: soon,
    onToggleTrigger: soon,
    onFireTrigger: soon,
    onDeleteTrigger: soon,
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Notification Settings</h1>
          <p className="mt-1 text-sm text-muted">
            Rows are triggers (what happens), columns are channels (how we notify). Each cell is one message.
          </p>
        </div>
        <Button onClick={soon}>
          <Plus className="h-4 w-4" aria-hidden />
          Add trigger
        </Button>
      </div>
      <NotificationMatrix actions={actions} />
    </div>
  );
}
