import { CheckCircle2, Circle, Loader2, PauseCircle, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { WaStatus } from "@/lib/types";

const STYLE: Record<WaStatus, { tone: "gray" | "amber" | "green" | "red"; label: string; Icon: typeof Circle }> = {
  DRAFT: { tone: "gray", label: "Draft", Icon: Circle },
  PENDING: { tone: "amber", label: "Pending", Icon: Loader2 },
  APPROVED: { tone: "green", label: "Approved", Icon: CheckCircle2 },
  REJECTED: { tone: "red", label: "Rejected", Icon: XCircle },
  PAUSED: { tone: "amber", label: "Paused", Icon: PauseCircle },
  DISABLED: { tone: "red", label: "Disabled", Icon: XCircle },
};

export function WhatsAppStatusBadge({ status, reason }: { status: WaStatus | null; reason?: string | null }) {
  const { tone, label, Icon } = STYLE[status ?? "DRAFT"];
  return (
    <Badge tone={tone} title={reason ? `Rejected: ${reason}` : `Meta approval: ${label}`}>
      <Icon className={status === "PENDING" ? "h-3 w-3 animate-spin" : "h-3 w-3"} aria-hidden />
      {label}
    </Badge>
  );
}
