"use client";

import { useController, type Control } from "react-hook-form";
import { Alert } from "@/components/ui/alert";
import { Field } from "@/components/ui/field";
import { Select } from "@/components/ui/input";
import { LIMITS, WA_LANGUAGES, whatsappWarnings, type EditorValues } from "@/lib/editor";
import { whatsappMapping } from "@/lib/variables";
import { TemplateTextField } from "./TemplateTextField";

interface WhatsAppFormProps {
  control: Control<EditorValues>;
  body: string;
  waName: string | null;
  /** Template mode (Meta approval). False = plain text message with variables filled in (CR-01). */
  approval: boolean;
}

export function WhatsAppForm({ approval, ...props }: WhatsAppFormProps) {
  return approval ? <WhatsAppTemplateForm {...props} /> : <WhatsAppTextForm control={props.control} />;
}

/** Plain-text mode: just the message, like Email. */
function WhatsAppTextForm({ control }: { control: Control<EditorValues> }) {
  return (
    <div className="space-y-4">
      <Alert tone="info" title="Sent as a normal WhatsApp text message">
        Your variables are filled in before sending. The recipient must have messaged the business number in the last
        24 hours.
      </Alert>
      <TemplateTextField control={control} name="body" label="Message" rows={6} max={LIMITS.whatsappBody} />
    </div>
  );
}

function WhatsAppTemplateForm({ control, body, waName }: Omit<WhatsAppFormProps, "approval">) {
  const category = useController({ control, name: "wa_category" });
  const language = useController({ control, name: "wa_language" });
  const warnings = whatsappWarnings(body);
  const { mapping } = whatsappMapping(body);

  return (
    <div className="space-y-4">
      <TemplateTextField
        control={control}
        name="body"
        label="Message"
        rows={6}
        max={LIMITS.whatsappBody}
        hint="Can't start or end with a variable (Meta rule)."
      />
      {warnings.length > 0 && (
        <Alert tone="warning" title="Meta will reject this">
          <ul className="list-disc pl-4">
            {warnings.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        </Alert>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Category" htmlFor="wa-category" hint="Utility for login/logout/order; Marketing for “we miss you”.">
          <Select id="wa-category" {...category.field}>
            <option value="UTILITY">Utility</option>
            <option value="MARKETING">Marketing</option>
          </Select>
        </Field>
        <Field label="Language" htmlFor="wa-language">
          <Select id="wa-language" {...language.field}>
            {WA_LANGUAGES.map((l) => (
              <option key={l.value} value={l.value}>
                {l.label}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <div className="rounded-xl border border-border p-3 text-sm">
        <p>
          <span className="text-muted">Meta template name:</span>{" "}
          <code className="font-mono text-xs">{waName ?? "assigned when saved"}</code>
        </p>
        {Object.keys(mapping).length > 0 && (
          <table className="mt-2 text-xs">
            <caption className="sr-only">Variable mapping sent to Meta</caption>
            <tbody>
              {Object.entries(mapping).map(([position, name]) => (
                <tr key={position}>
                  <td className="pr-2 font-mono">{`{{${position}}}`}</td>
                  <td className="pr-2 text-muted">→</td>
                  <td className="font-mono">{name}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
