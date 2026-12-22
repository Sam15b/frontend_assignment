import type { ComponentProps } from "react";
import { cn } from "./cn";

const BASE =
  "w-full rounded-lg border border-border bg-card px-3 text-sm shadow-xs placeholder:text-muted disabled:opacity-60 aria-[invalid=true]:border-red-500";

// React 19: `ref` is a regular prop, so these pass it through to the DOM element.
export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn(BASE, "h-10", className)} {...props} />;
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return <textarea className={cn(BASE, "py-2 leading-relaxed", className)} {...props} />;
}

export function Select({ className, ...props }: ComponentProps<"select">) {
  return <select className={cn(BASE, "h-10", className)} {...props} />;
}
