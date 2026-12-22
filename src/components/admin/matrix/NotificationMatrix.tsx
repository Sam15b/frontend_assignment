"use client";

import { RefreshCw, WifiOff } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import { Skeleton } from "@/components/ui/skeleton";
import { errorMessage } from "@/lib/api";
import { CHANNEL_META } from "@/lib/channels";
import { useMatrix } from "@/lib/queries";
import type { Matrix } from "@/lib/types";
import { MatrixCell, type CellActions } from "./MatrixCell";
import { TriggerCell, type TriggerActions } from "./TriggerCell";

export type MatrixActions = CellActions & TriggerActions;

export function matrixSummary(matrix: Matrix) {
  const cells = matrix.rows.flatMap((row) => matrix.channels.map((c) => row.cells[c]));
  return {
    triggers: matrix.rows.length,
    total: cells.length,
    configured: cells.filter(Boolean).length,
    enabled: cells.filter((t) => t?.is_enabled).length,
  };
}

export function MatrixView({ matrix, actions }: { matrix: Matrix; actions: MatrixActions }) {
  const s = matrixSummary(matrix);
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted">
        {s.triggers} triggers · {s.configured}/{s.total} cells configured · {s.enabled} enabled
      </p>

      {/* Desktop: the table from the brief — rows = triggers, columns = channels. */}
      <div className="hidden overflow-x-auto rounded-2xl border border-border bg-card md:block">
        <table className="w-full table-fixed border-collapse text-sm">
          <caption className="sr-only">Notification templates: rows are triggers, columns are channels</caption>
          <thead className="sticky top-0 z-10 bg-slate-50 dark:bg-slate-900">
            <tr>
              <th scope="col" className="w-[28%] px-4 py-3 text-left font-medium">
                Trigger
              </th>
              {matrix.channels.map((channel) => {
                const { label, icon: Icon, accent } = CHANNEL_META[channel];
                return (
                  <th key={channel} scope="col" className="px-3 py-3 text-left font-medium">
                    <span className="inline-flex items-center gap-1.5">
                      <Icon className={cn("h-4 w-4", accent)} aria-hidden />
                      {label}
                    </span>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {matrix.rows.map(({ trigger, cells }) => (
              <tr
                key={trigger.id}
                className={cn("border-t border-border align-top", !trigger.is_active && "bg-slate-50/60 opacity-60 dark:bg-slate-900/40")}
              >
                <th scope="row" className="px-4 py-3 text-left font-normal">
                  <TriggerCell trigger={trigger} actions={actions} />
                </th>
                {matrix.channels.map((channel) => (
                  <td key={channel} className="h-px px-3 py-3">
                    <MatrixCell trigger={trigger} channel={channel} template={cells[channel]} actions={actions} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile: one card per trigger with the three channels stacked. */}
      <ul className="space-y-4 md:hidden">
        {matrix.rows.map(({ trigger, cells }) => (
          <li
            key={trigger.id}
            className={cn("rounded-2xl border border-border bg-card p-4", !trigger.is_active && "opacity-60")}
          >
            <TriggerCell trigger={trigger} actions={actions} />
            <div className="mt-4 space-y-3">
              {matrix.channels.map((channel) => (
                <section key={channel} aria-label={CHANNEL_META[channel].label}>
                  <h3 className="mb-1 text-xs font-medium tracking-wide text-muted uppercase">
                    {CHANNEL_META[channel].label}
                  </h3>
                  <MatrixCell trigger={trigger} channel={channel} template={cells[channel]} actions={actions} />
                </section>
              ))}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function NotificationMatrix({ actions }: { actions: MatrixActions }) {
  const matrix = useMatrix();

  if (matrix.data) return <MatrixView matrix={matrix.data} actions={actions} />;

  if (matrix.isError) {
    return (
      <Alert tone="error" title="Couldn't load notification settings">
        <p>{errorMessage(matrix.error)}</p>
        <Button variant="outline" size="sm" className="mt-2" onClick={() => matrix.refetch()}>
          <RefreshCw className="h-4 w-4" aria-hidden />
          Try again
        </Button>
      </Alert>
    );
  }

  return (
    <div className="space-y-3" aria-busy>
      {matrix.fetchStatus === "paused" && (
        <Alert tone="warning" title={"You're offline"}>
          <span className="inline-flex items-center gap-1.5">
            <WifiOff className="h-4 w-4" aria-hidden />
            The table will load when you&apos;re back online.
          </span>
        </Alert>
      )}
      <Skeleton className="h-4 w-72" />
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className="grid grid-cols-4 gap-3">
          {Array.from({ length: 4 }, (_, j) => (
            <Skeleton key={j} className="h-24" />
          ))}
        </div>
      ))}
    </div>
  );
}
