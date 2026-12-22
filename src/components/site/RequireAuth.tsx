"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import type { ReactNode } from "react";
import { PageSpinner } from "@/components/ui/skeleton";
import { useAuth } from "@/lib/auth";

/** Signed-in users only; guests go to /login?next=<this page>. UX only — the API enforces it. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { status } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (status === "guest") {
      const here = window.location.pathname + window.location.search;
      router.replace(`/login?next=${encodeURIComponent(here)}`);
    }
  }, [status, router]);

  if (status !== "authenticated") return <PageSpinner label={status === "guest" ? "Redirecting to log in…" : "Loading…"} />;
  return <>{children}</>;
}
