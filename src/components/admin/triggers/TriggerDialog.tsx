"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, fieldProps } from "@/components/ui/field";
import { Input, Select, Textarea } from "@/components/ui/input";
import { applyServerErrors } from "@/lib/forms";
import { useCreateTrigger, useUpdateTrigger } from "@/lib/queries";
import type { Trigger } from "@/lib/types";
import { slugify, splitMinutes, TIME_UNITS, triggerSchema, type TriggerValues } from "@/lib/validators";

function defaults(trigger: Trigger | null): TriggerValues {
  const { amount, unit } = splitMinutes(trigger?.inactivity_minutes);
  return {
    name: trigger?.name ?? "",
    key: trigger?.key ?? "",
    description: trigger?.description ?? "",
    kind: trigger?.kind ?? "event",
    amount: trigger?.kind === "inactivity" ? amount : 5,
    unit: trigger?.kind === "inactivity" ? unit : "minutes",
  };
}

/** Add a row (trigger) or edit one. Key and kind are locked for built-in triggers. */
export function TriggerDialog({
  open,
  trigger,
  onClose,
}: {
  open: boolean;
  trigger: Trigger | null;
  onClose(): void;
}) {
  const create = useCreateTrigger();
  const update = useUpdateTrigger();
  const [keyTouched, setKeyTouched] = useState(Boolean(trigger));
  const locked = Boolean(trigger?.is_system);
  const {
    register,
    handleSubmit,
    setError,
    setValue,
    control,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<TriggerValues>({ resolver: zodResolver(triggerSchema), defaultValues: defaults(trigger) });
  const kind = useWatch({ control, name: "kind" });
  const key = useWatch({ control, name: "key" });

  function close() {
    if (isDirty && !window.confirm("Discard your changes?")) return;
    onClose();
  }

  async function onSubmit(values: TriggerValues) {
    const editable = {
      name: values.name,
      description: values.description,
      inactivity_minutes: values.kind === "inactivity" ? (values.amount ?? 1) * TIME_UNITS[values.unit] : null,
    };
    const payload = { ...editable, key: values.key, kind: values.kind };
    try {
      if (trigger) {
        // Built-in triggers: key and kind are fixed, send only what may change.
        await update.mutateAsync({ id: trigger.id, ...(locked ? editable : payload) });
        toast.success(`Saved “${values.name}”.`);
      } else {
        await create.mutateAsync(payload);
        toast.success(`Added “${values.name}” — now create its templates.`);
      }
      onClose();
    } catch (error) {
      applyServerErrors(error, setError, ["name", "key", "description", "kind"], {
        inactivity_minutes: "amount",
      });
    }
  }

  return (
    <Dialog
      open={open}
      onClose={close}
      title={trigger ? `Edit trigger · ${trigger.name}` : "Add trigger"}
      description="A trigger is a row: something that happens on the website."
      footer={
        <>
          <Button variant="ghost" onClick={close}>
            Cancel
          </Button>
          <Button type="submit" form="trigger-form" loading={isSubmitting}>
            {trigger ? "Save" : "Add trigger"}
          </Button>
        </>
      }
    >
      <form id="trigger-form" onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <Field label="Name" htmlFor="name" error={errors.name?.message}>
          <Input
            placeholder="Not logged in 5 min (demo)"
            {...fieldProps("name", errors.name?.message)}
            {...register("name", {
              onChange: (event) => {
                if (!keyTouched && !locked) setValue("key", slugify(event.target.value), { shouldDirty: true });
              },
            })}
          />
        </Field>
        <Field
          label="Key"
          htmlFor="key"
          error={errors.key?.message}
          hint={locked ? "Built-in trigger: the key is used by the website code and can't change." : "Used in code: fire_trigger(\"key\")."}
        >
          <Input
            className="font-mono read-only:bg-slate-50 read-only:text-muted dark:read-only:bg-slate-900"
            readOnly={locked}
            {...fieldProps("key", errors.key?.message)}
            {...register("key", { onChange: () => setKeyTouched(true) })}
          />
        </Field>
        <Field label="When it fires" htmlFor="description" error={errors.description?.message}>
          <Textarea rows={2} placeholder="User hasn't visited for 5 minutes" {...fieldProps("description", errors.description?.message)} {...register("description")} />
        </Field>
        {locked ? (
          <p className="text-sm">
            <span className="font-medium">Type:</span>{" "}
            {kind === "event" ? "Event — fired by website code" : "Inactivity — fired automatically"}
          </p>
        ) : (
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">Type</legend>
            <label className="flex items-start gap-2 text-sm">
              <input type="radio" value="event" className="mt-1" {...register("kind")} />
              <span>
                <span className="font-medium">Event</span> — fired by website code
              </span>
            </label>
            <label className="flex items-start gap-2 text-sm">
              <input type="radio" value="inactivity" className="mt-1" {...register("kind")} />
              <span>
                <span className="font-medium">Inactivity</span> — fired automatically when a user stays away
              </span>
            </label>
          </fieldset>
        )}
        {kind === "inactivity" ? (
          <Field label="Fire after" htmlFor="amount" error={errors.amount?.message} hint="The cron job checks every few minutes.">
            <div className="flex gap-2">
              <Input
                type="number"
                min={1}
                className="w-28"
                {...fieldProps("amount", errors.amount?.message)}
                {...register("amount", { valueAsNumber: true })}
              />
              <Select className="w-36" aria-label="Unit" {...register("unit")}>
                <option value="minutes">minutes</option>
                <option value="hours">hours</option>
                <option value="days">days</option>
              </Select>
            </div>
          </Field>
        ) : (
          <p className="rounded-lg bg-slate-50 p-3 text-xs text-muted dark:bg-slate-900">
            Developers call <code>fire_trigger(&quot;{key || "your_key"}&quot;, user)</code> where this happens. You can
            test it any time with <span className="font-medium">Fire now</span>.
          </p>
        )}
      </form>
    </Dialog>
  );
}
