"use client";

import { useController, type Control } from "react-hook-form";
import { Input } from "@/components/ui/input";
import type { EditorValues } from "@/lib/editor";
import { useEditorVariables } from "./variables-context";

/** One input per used variable. Saved with the template; used by previews, tests and Meta examples. */
export function SampleValues({ control, used, whatsapp }: { control: Control<EditorValues>; used: string[]; whatsapp: boolean }) {
  const { field } = useController({ control, name: "sample_values" });
  const { available } = useEditorVariables();
  if (!used.length) return null;
  const values = field.value ?? {};

  return (
    <fieldset className="space-y-2 rounded-xl border border-border p-3">
      <legend className="px-1 text-sm font-medium">Sample values</legend>
      <p className="text-xs text-muted">
        Used for the preview and test sends
        {whatsapp ? " — and sent to Meta as examples for review (empty = the default sample)." : "."}
      </p>
      {used.map((name) => {
        const sample = available?.find((v) => v.key === name)?.sample ?? "";
        const id = `sample-${name}`;
        return (
          <div key={name} className="grid grid-cols-[minmax(0,9rem)_1fr] items-center gap-2">
            <label htmlFor={id} className="truncate font-mono text-xs">
              {name}
            </label>
            <Input
              id={id}
              className="h-8"
              placeholder={sample}
              value={values[name] ?? ""}
              onChange={(event) => field.onChange({ ...values, [name]: event.target.value })}
            />
          </div>
        );
      })}
    </fieldset>
  );
}
