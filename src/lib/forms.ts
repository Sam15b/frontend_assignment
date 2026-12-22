import type { FieldValues, Path, UseFormSetError } from "react-hook-form";
import { toast } from "sonner";
import { ApiError, errorMessage } from "./api";

/**
 * Put backend field errors under the matching inputs; anything else becomes a toast.
 * Returns true if at least one field error was shown.
 */
export function applyServerErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  fields: readonly Path<T>[],
): boolean {
  let shown = false;
  if (error instanceof ApiError) {
    for (const [name, messages] of Object.entries(error.errors)) {
      if ((fields as readonly string[]).includes(name) && messages?.[0]) {
        setError(name as Path<T>, { type: "server", message: messages[0] });
        shown = true;
      }
    }
    const rest = Object.entries(error.errors).filter(
      ([name]) => !(fields as readonly string[]).includes(name),
    );
    if (!shown || rest.length) {
      toast.error(rest[0]?.[1]?.[0] ?? error.message);
    }
    return shown;
  }
  toast.error(errorMessage(error));
  return false;
}
