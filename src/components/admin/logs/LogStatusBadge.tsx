import { Badge } from "@/components/ui/badge";
import type { LogStatus } from "@/lib/types";

const TONE = { sent: "green", failed: "red", skipped: "gray", queued: "blue" } as const;

export function LogStatusBadge({ status }: { status: LogStatus }) {
  return <Badge tone={TONE[status]}>{status}</Badge>;
}
