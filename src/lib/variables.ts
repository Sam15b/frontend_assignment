/** Same pattern as the backend renderer: {{ first_name }}. The backend stays the authority. */
export const VAR_PATTERN = /\{\{\s*([a-z_][a-z0-9_]*)\s*\}\}/g;

/** Unique variable names in order of first appearance. */
export function extractVariables(...texts: (string | null | undefined)[]): string[] {
  const seen = new Set<string>();
  for (const text of texts) {
    for (const match of (text ?? "").matchAll(VAR_PATTERN)) seen.add(match[1]);
  }
  return [...seen];
}

export type Segment = { text: string; variable?: string };

/** Split text into plain parts and {{variable}} parts for highlighting. */
export function splitVariables(text: string): Segment[] {
  const segments: Segment[] = [];
  let last = 0;
  for (const match of text.matchAll(VAR_PATTERN)) {
    const index = match.index ?? 0;
    if (index > last) segments.push({ text: text.slice(last, index) });
    segments.push({ text: match[0], variable: match[1] });
    last = index + match[0].length;
  }
  if (last < text.length) segments.push({ text: text.slice(last) });
  return segments;
}

/** Fill variables with sample values; unknown ones are left as {{name}} so they stand out. */
export function fillVariables(text: string | null | undefined, values: Record<string, string>): string {
  return (text ?? "").replace(VAR_PATTERN, (whole, name: string) => values[name] ?? whole);
}

/** Meta's positional form: first_name -> {{1}}, in order of first appearance. */
export function whatsappMapping(body: string): { mapping: Record<string, string>; metaBody: string } {
  const names = extractVariables(body);
  const mapping = Object.fromEntries(names.map((name, i) => [String(i + 1), name]));
  const metaBody = body.replace(VAR_PATTERN, (_w, name: string) => `{{${names.indexOf(name) + 1}}}`);
  return { mapping, metaBody };
}

/** Insert text at the caret of an input/textarea and return the new value + caret. */
export function insertAtCursor(
  el: HTMLInputElement | HTMLTextAreaElement | null,
  current: string,
  insert: string,
): { value: string; caret: number } {
  const start = el?.selectionStart ?? current.length;
  const end = el?.selectionEnd ?? current.length;
  return { value: current.slice(0, start) + insert + current.slice(end), caret: start + insert.length };
}
