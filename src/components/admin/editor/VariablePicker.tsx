"use client";

import { Braces } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useEditorVariables } from "./variables-context";

/** "{ }" button listing this trigger's variables; picking one inserts {{key}} at the caret. */
export function VariablePicker({ onPick, fieldLabel }: { onPick(key: string): void; fieldLabel: string }) {
  const { available, triggerName } = useEditorVariables();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        setOpen(false);
      }
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey, true);
    };
  }, [open]);

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        // keep focus (and the caret) in the field while clicking the button
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Insert variable into ${fieldLabel}`}
        className="inline-flex items-center gap-1 rounded-md border border-border px-1.5 py-0.5 text-xs text-muted hover:text-primary"
      >
        <Braces className="h-3.5 w-3.5" aria-hidden />
        Variables
      </button>
      {open && (
        <div
          role="listbox"
          aria-label={`Variables for ${triggerName}`}
          className="absolute right-0 z-50 mt-1 max-h-72 w-72 overflow-y-auto rounded-xl border border-border bg-card p-1 shadow-lg"
        >
          {!available && <p className="p-2 text-sm text-muted">Loading…</p>}
          {available?.map((v) => (
            <button
              key={v.key}
              type="button"
              role="option"
              aria-selected={false}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => {
                onPick(v.key);
                setOpen(false);
              }}
              className="flex w-full flex-col items-start rounded-lg px-3 py-2 text-left hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <span className="font-mono text-xs text-primary">{`{{${v.key}}}`}</span>
              <span className="text-xs text-muted">
                {v.label} · e.g. {v.sample}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
