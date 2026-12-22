"use client";

import { useRef } from "react";
import { useController, type Control } from "react-hook-form";
import { Field, fieldProps } from "@/components/ui/field";
import { Input, Textarea } from "@/components/ui/input";
import type { EditorValues, TextFieldName } from "@/lib/editor";
import { extractVariables, insertAtCursor } from "@/lib/variables";
import { VariablePicker } from "./VariablePicker";
import { unknownVariables, useEditorVariables } from "./variables-context";

interface Props {
  control: Control<EditorValues>;
  name: TextFieldName;
  label: string;
  hint?: string;
  rows?: number;
  max?: number;
  placeholder?: string;
  mono?: boolean;
  /** Show the variable picker and used-variable chips (default true). */
  variables?: boolean;
}

/** A template text field: counter, variable picker (inserts at the caret) and variable chips. */
export function TemplateTextField({ control, name, label, hint, rows, max, placeholder, mono, variables = true }: Props) {
  const { field, fieldState } = useController({ control, name });
  const ref = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);
  const { available, triggerName } = useEditorVariables();
  const id = `tpl-${name}`;
  const error = fieldState.error?.message;
  const value = field.value ?? "";
  const used = variables ? extractVariables(value) : [];
  const unknown = unknownVariables(used, available);

  function insert(key: string) {
    const el = ref.current;
    const next = insertAtCursor(el, value, `{{${key}}}`);
    field.onChange(next.value);
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(next.caret, next.caret);
    });
  }

  const common = {
    ...fieldProps(id, error),
    value,
    onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => field.onChange(event.target.value),
    onBlur: field.onBlur,
    name: field.name,
    placeholder,
    className: mono ? "font-mono text-xs" : undefined,
  };
  const setRef = (el: HTMLInputElement | HTMLTextAreaElement | null) => {
    ref.current = el;
    field.ref(el);
  };

  return (
    <Field
      label={label}
      htmlFor={id}
      error={error}
      hint={hint}
      action={
        <span className="flex items-center gap-2">
          {max && (
            <span className={value.length > max ? "text-xs font-medium text-red-600" : "text-xs text-muted"} aria-live="polite">
              {value.length}/{max}
            </span>
          )}
          {variables && <VariablePicker onPick={insert} fieldLabel={label} />}
        </span>
      }
    >
      {rows ? <Textarea rows={rows} {...common} ref={setRef} /> : <Input {...common} ref={setRef} />}
      {used.length > 0 && (
        <ul className="flex flex-wrap gap-1" aria-label={`Variables used in ${label}`}>
          {used.map((name) => (
            <li
              key={name}
              title={unknown.includes(name) ? `Unknown variable — not available for ${triggerName}` : undefined}
              className={unknown.includes(name) ? "var-chip !bg-red-100 !text-red-700" : "var-chip"}
            >
              {name}
            </li>
          ))}
        </ul>
      )}
      {unknown.length > 0 && (
        <p className="text-xs text-red-600">
          Unknown variable{unknown.length > 1 ? "s" : ""} for {triggerName}: {unknown.join(", ")}
        </p>
      )}
    </Field>
  );
}
