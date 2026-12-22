import type { Metadata } from "next";
import { Suspense } from "react";
import { LogsView } from "@/components/admin/logs/LogsView";
import { PageSpinner } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Logs" };

export default function LogsPage() {
  // useSearchParams (URL-synced filters) must sit inside Suspense under Cache Components.
  return (
    <Suspense fallback={<PageSpinner label="Loading logs…" />}>
      <LogsView />
    </Suspense>
  );
}
