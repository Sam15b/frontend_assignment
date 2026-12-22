"use client";

import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { describeFireResults } from "@/lib/labels";
import { useFireTrigger } from "@/lib/queries";
import type { FireResult, Trigger } from "@/lib/types";

/** Run a trigger now for a user (default: me) — same path as the real event. */
export function FireTriggerDialog({ trigger, onClose }: { trigger: Trigger | null; onClose(): void }) {
  const { user } = useAuth();
  const fire = useFireTrigger();
  const [target, setTarget] = useState<"me" | "other">("me");
  const [userId, setUserId] = useState("");
  const [result, setResult] = useState<FireResult | null>(null);

  function close() {
    setResult(null);
    setTarget("me");
    setUserId("");
    onClose();
  }

  async function onFire() {
    if (!trigger) return;
    const id = target === "other" ? Number(userId) : undefined;
    if (target === "other" && !(id && id > 0)) {
      toast.error("Enter a user ID.");
      return;
    }
    try {
      const data = await fire.mutateAsync({ id: trigger.id, user_id: id });
      setResult(data);
      toast.success(`${trigger.name} fired`, { description: describeFireResults(data.results) });
    } catch (error) {
      toast.error(errorMessage(error));
    }
  }

  return (
    <Dialog
      open={Boolean(trigger)}
      onClose={close}
      title={`Fire now · ${trigger?.name ?? ""}`}
      description="Runs the trigger exactly as if it happened on the website."
      footer={
        <>
          <Button variant="ghost" onClick={close}>
            {result ? "Done" : "Cancel"}
          </Button>
          <Button onClick={onFire} loading={fire.isPending}>
            {result ? "Fire again" : "Fire now"}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {trigger && !trigger.is_active && (
          <Alert tone="warning" title="This trigger is inactive">
            Nothing will be sent — every channel is logged as skipped.
          </Alert>
        )}
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">Send to</legend>
          <label className="flex items-center gap-2 text-sm">
            <input type="radio" checked={target === "me"} onChange={() => setTarget("me")} />
            Me ({user?.email})
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="radio" checked={target === "other"} onChange={() => setTarget("other")} />
            Another user
          </label>
        </fieldset>
        {target === "other" && (
          <Field label="User ID" htmlFor="fire-user" hint="Find IDs in the Logs or the Django admin.">
            <Input id="fire-user" type="number" min={1} value={userId} onChange={(e) => setUserId(e.target.value)} />
          </Field>
        )}
        {result && (
          <Alert tone="success" title="Fired">
            <p>{describeFireResults(result.results)}</p>
            <Link href={`/admin/logs?trigger=${trigger?.key ?? ""}`} className="mt-1 inline-block font-medium underline">
              See it in the logs
            </Link>
          </Alert>
        )}
      </div>
    </Dialog>
  );
}
