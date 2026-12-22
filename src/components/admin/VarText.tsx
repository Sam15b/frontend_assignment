import { splitVariables } from "@/lib/variables";

/** Text with {{variables}} highlighted as chips. */
export function VarText({ text, unknown = [] }: { text: string; unknown?: string[] }) {
  return (
    <>
      {splitVariables(text).map((segment, i) =>
        segment.variable ? (
          <span
            key={i}
            className={unknown.includes(segment.variable) ? "var-chip !bg-red-100 !text-red-700" : "var-chip"}
          >
            {segment.text}
          </span>
        ) : (
          <span key={i}>{segment.text}</span>
        ),
      )}
    </>
  );
}
