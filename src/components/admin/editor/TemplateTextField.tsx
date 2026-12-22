"use client";

import { useRef } from "react";
import { useController, type Control } from "react-hook-form";
import { Field, fieldProps } from "@/components/ui/field";
import { Input, Textarea } from "@/components/ui/input";
import type { EditorValues, TextFieldName } from "@/lib/editor";

interface Props {
  control: Control<EditorValues>;
  name: TextFieldName;
  label: string;
  hint?: string;
  rows?: number;
  max?: number;
  placeholder?: string;
  mono?: boolean;
}

/** A template text input/textarea with an optional character counter. */
export function TemplateTextField({ control, name, label, hint, rows, max, placeholder, mono }: Props) {
  const { field, fieldState } = useController({ control, name });
  const ref = useRef<HTMLInputElement & HTMLTextAreaElement>(null);
  const id = `tpl-${name}`;
  const error = fieldState.error?.message;
  const count = field.value.length;

  const common = {
    ...fieldProps(id, error),
    value: field.value,
    onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => field.onChange(event.target.value),
    onBlur: field.onBlur,
    name: field.name,
    placeholder,
    className: mono ? "font-mono text-xs" : undefined,
  };

  return (
    <Field
      label={label}
      htmlFor={id}
      error={error}
      hint={hint}
      action={
        max ? (
          <span className={count > max ? "text-xs font-medium text-red-600" : "text-xs text-muted"} aria-live="polite">
            {count}/{max}
          </span>
        ) : undefined
      }
    >
      {rows ? (
        <Textarea
          rows={rows}
          {...common}
          ref={(el) => {
            ref.current = el as HTMLInputElement & HTMLTextAreaElement;
            field.ref(el);
          }}
        />
      ) : (
        <Input
          {...common}
          ref={(el) => {
            ref.current = el as HTMLInputElement & HTMLTextAreaElement;
            field.ref(el);
          }}
        />
      )}
    </Field>
  );
}
