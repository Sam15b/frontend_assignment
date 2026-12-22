"use client";

import { X } from "lucide-react";
import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import { cn } from "./cn";

interface DialogProps {
  open: boolean;
  onClose(): void;
  title: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  /** "center" = modal dialog, "right" = side sheet. */
  side?: "center" | "right";
  className?: string;
}

/**
 * Native <dialog> with showModal(): focus trap, Escape to close and an inert
 * background come from the browser.
 */
export function Dialog({ open, onClose, title, description, children, footer, side = "center", className }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  // Keep the dialog closed if the route is hidden by <Activity> while open.
  useEffect(() => () => ref.current?.close(), []);

  return (
    <dialog
      ref={ref}
      onCancel={(event) => {
        event.preventDefault(); // let the owner decide (unsaved-changes guard)
        onClose();
      }}
      onClick={(event) => {
        if (event.target === ref.current) onClose(); // backdrop click
      }}
      aria-labelledby="dialog-title"
      className={cn(
        "bg-card text-foreground shadow-2xl backdrop:bg-transparent",
        side === "right"
          ? "m-0 ml-auto h-dvh max-h-dvh w-full max-w-5xl rounded-none sm:rounded-l-2xl"
          : "m-auto w-[calc(100%-2rem)] max-w-lg rounded-2xl",
        className,
      )}
    >
      {open && (
        <div className={cn("flex flex-col", side === "right" ? "h-full" : "max-h-[85dvh]")}>
          <header className="flex items-start justify-between gap-4 border-b border-border px-5 py-4">
            <div>
              <h2 id="dialog-title" className="text-base font-semibold">
                {title}
              </h2>
              {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-md p-1 text-muted hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
          </header>
          <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
          {footer && (
            <footer className="flex flex-wrap items-center justify-end gap-2 border-t border-border px-5 py-3">
              {footer}
            </footer>
          )}
        </div>
      )}
    </dialog>
  );
}
