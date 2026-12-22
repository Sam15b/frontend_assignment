"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { HealthStatus } from "@/lib/types";

/** Shows whether the Django API is reachable (Render free tier may need ~50 s to wake up). */
export function BackendStatus() {
  const { data, isPending, isError } = useQuery({
    queryKey: ["health"],
    queryFn: () => api<HealthStatus>("/health/"),
    retry: 3,
  });

  const [dot, label] = isPending
    ? ["bg-amber-400 animate-pulse", "Connecting to API… (first load can take up to a minute)"]
    : isError || data?.status !== "ok"
      ? ["bg-red-500", "API unreachable"]
      : ["bg-emerald-500", `API online · version ${data.version}`];

  return (
    <p className="inline-flex items-center gap-2 rounded-full border border-black/10 px-3 py-1 text-sm dark:border-white/15">
      <span className={`h-2 w-2 rounded-full ${dot}`} aria-hidden />
      {label}
    </p>
  );
}
