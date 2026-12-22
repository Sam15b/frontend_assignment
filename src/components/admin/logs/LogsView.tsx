"use client";

import { ChevronLeft, ChevronRight, RefreshCw, X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useRef, useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import { Input, Select } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { errorMessage } from "@/lib/api";
import { CHANNELS, CHANNEL_META } from "@/lib/channels";
import { formatDateTime, timeAgo } from "@/lib/format";
import { SKIP_LABELS } from "@/lib/labels";
import { useLogs, useMatrix } from "@/lib/queries";
import type { LogEntry, LogFilters } from "@/lib/types";
import { LogDetailSheet } from "./LogDetailSheet";
import { LogStatusBadge } from "./LogStatusBadge";
import { LogSummaryTiles } from "./LogSummaryTiles";

const PAGE_SIZE = 25;
const FILTER_KEYS = ["trigger", "channel", "status", "is_test", "user"] as const;

export function filtersFromParams(params: URLSearchParams): LogFilters {
  const filters: LogFilters = {};
  for (const key of FILTER_KEYS) {
    const value = params.get(key);
    if (value) filters[key] = value;
  }
  const page = Number(params.get("page"));
  if (page > 1) filters.page = page;
  return filters;
}

export function LogsView() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const filters = filtersFromParams(new URLSearchParams(params.toString()));
  const logs = useLogs(filters);
  const triggers = useMatrix().data?.rows.map((r) => r.trigger) ?? [];
  const [selected, setSelected] = useState<LogEntry | null>(null);
  const [userQuery, setUserQuery] = useState(filters.user ?? "");
  const typing = useRef<number | undefined>(undefined);

  function setFilter(key: (typeof FILTER_KEYS)[number] | "page", value: string | number | undefined) {
    const next = new URLSearchParams(params.toString());
    if (value === undefined || value === "" || (key === "page" && Number(value) <= 1)) next.delete(key);
    else next.set(key, String(value));
    if (key !== "page") next.delete("page"); // new filter -> first page
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  function onUserChange(value: string) {
    setUserQuery(value);
    window.clearTimeout(typing.current);
    typing.current = window.setTimeout(() => setFilter("user", value.trim()), 400);
  }

  const page = filters.page ?? 1;
  const count = logs.data?.count ?? 0;
  const pages = Math.max(1, Math.ceil(count / PAGE_SIZE));
  const active = FILTER_KEYS.some((k) => filters[k]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Logs</h1>
          <p className="mt-1 text-sm text-muted">Every send attempt — proof a trigger fired, and why a channel was skipped or failed.</p>
        </div>
        <Button variant="outline" onClick={() => logs.refetch()} loading={logs.isFetching}>
          {!logs.isFetching && <RefreshCw className="h-4 w-4" aria-hidden />}
          Refresh
        </Button>
      </div>

      <LogSummaryTiles />

      <div role="search" aria-label="Filter logs" className="flex flex-wrap items-center gap-2">
        <Select aria-label="Trigger" className="w-48" value={filters.trigger ?? ""} onChange={(e) => setFilter("trigger", e.target.value)}>
          <option value="">All triggers</option>
          {triggers.map((t) => (
            <option key={t.key} value={t.key}>
              {t.name}
            </option>
          ))}
        </Select>
        <Select aria-label="Channel" className="w-36" value={filters.channel ?? ""} onChange={(e) => setFilter("channel", e.target.value)}>
          <option value="">All channels</option>
          {CHANNELS.map((c) => (
            <option key={c} value={c}>
              {CHANNEL_META[c].label}
            </option>
          ))}
        </Select>
        <Select aria-label="Status" className="w-36" value={filters.status ?? ""} onChange={(e) => setFilter("status", e.target.value)}>
          <option value="">All statuses</option>
          <option value="sent">Sent</option>
          <option value="failed">Failed</option>
          <option value="skipped">Skipped</option>
          <option value="queued">Queued</option>
        </Select>
        <div role="group" aria-label="Test sends" className="inline-flex overflow-hidden rounded-lg border border-border text-sm">
          {(
            [
              ["", "All"],
              ["false", "Real only"],
              ["true", "Tests only"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={label}
              type="button"
              aria-pressed={(filters.is_test ?? "") === value}
              onClick={() => setFilter("is_test", value)}
              className={cn(
                "px-3 py-2 hover:bg-slate-100 dark:hover:bg-slate-800",
                (filters.is_test ?? "") === value && "bg-slate-100 font-medium dark:bg-slate-800",
              )}
            >
              {label}
            </button>
          ))}
        </div>
        <Input
          type="search"
          aria-label="User email"
          placeholder="User email…"
          className="w-52"
          value={userQuery}
          onChange={(e) => onUserChange(e.target.value)}
        />
        {active && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setUserQuery("");
              router.replace(pathname, { scroll: false });
            }}
          >
            <X className="h-4 w-4" aria-hidden />
            Clear
          </Button>
        )}
      </div>

      {logs.isError && <Alert tone="error" title="Couldn't load logs">{errorMessage(logs.error)}</Alert>}

      <div className="overflow-x-auto rounded-2xl border border-border bg-card">
        <table className="w-full text-sm">
          <caption className="sr-only">Notification log entries, newest first</caption>
          <thead className="bg-slate-50 text-left dark:bg-slate-900">
            <tr>
              {["Time", "Trigger", "Channel", "User", "Recipient", "Status", "Source"].map((h) => (
                <th key={h} scope="col" className="px-3 py-2.5 font-medium whitespace-nowrap">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {logs.isPending &&
              Array.from({ length: 5 }, (_, i) => (
                <tr key={i} className="border-t border-border">
                  <td colSpan={7} className="px-3 py-2">
                    <Skeleton className="h-5 w-full" />
                  </td>
                </tr>
              ))}
            {logs.data?.results.map((log) => {
              const meta = log.channel ? CHANNEL_META[log.channel] : null;
              return (
                <tr
                  key={log.id}
                  onClick={() => setSelected(log)}
                  className="cursor-pointer border-t border-border hover:bg-slate-50 dark:hover:bg-slate-900"
                >
                  <td className="px-3 py-2 whitespace-nowrap">
                    <button
                      type="button"
                      className="text-left hover:underline"
                      title={formatDateTime(log.created_at)}
                      onClick={(event) => {
                        event.stopPropagation();
                        setSelected(log);
                      }}
                    >
                      {timeAgo(log.created_at)}
                    </button>
                  </td>
                  <td className="px-3 py-2">{log.trigger_name || log.trigger_key}</td>
                  <td className="px-3 py-2">
                    {meta ? (
                      <span className="inline-flex items-center gap-1.5" title={meta.label}>
                        <meta.icon className={`h-4 w-4 ${meta.accent}`} aria-hidden />
                        <span className="sr-only md:not-sr-only">{meta.label}</span>
                      </span>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="max-w-48 truncate px-3 py-2">{log.user_email ?? "—"}</td>
                  <td className="max-w-48 truncate px-3 py-2 text-muted">{log.recipient || "—"}</td>
                  <td className="px-3 py-2 whitespace-nowrap">
                    <LogStatusBadge status={log.status} />
                    {log.skip_reason && <span className="ml-1.5 text-xs text-muted">{SKIP_LABELS[log.skip_reason]}</span>}
                  </td>
                  <td className="px-3 py-2 text-muted">{log.is_test ? "test" : log.source}</td>
                </tr>
              );
            })}
            {logs.data?.results.length === 0 && (
              <tr>
                <td colSpan={7} className="px-3 py-10 text-center text-muted">
                  {active ? "No log entries match these filters." : "Nothing sent yet. Log in as a user or use Test send."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <nav aria-label="Pagination" className="flex items-center justify-between text-sm">
        <span className="text-muted">
          {count} entr{count === 1 ? "y" : "ies"} · page {page} of {pages}
        </span>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" disabled={!logs.data?.previous} onClick={() => setFilter("page", page - 1)}>
            <ChevronLeft className="h-4 w-4" aria-hidden />
            Previous
          </Button>
          <Button variant="outline" size="sm" disabled={!logs.data?.next} onClick={() => setFilter("page", page + 1)}>
            Next
            <ChevronRight className="h-4 w-4" aria-hidden />
          </Button>
        </div>
      </nav>

      <LogDetailSheet log={selected} onClose={() => setSelected(null)} />
    </div>
  );
}
