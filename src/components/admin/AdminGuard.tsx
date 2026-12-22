"use client";

import { ShieldAlert } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/lib/auth";

/** Staff only. UX guard: every /api/admin/ endpoint also returns 403 for non-staff. */
export function AdminGuard({ children }: { children: ReactNode }) {
  const { status, user } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (status === "guest") {
      const here = window.location.pathname + window.location.search;
      router.replace(`/login?next=${encodeURIComponent(here)}`);
    }
  }, [status, router]);

  if (status !== "authenticated" || !user) {
    return (
      <div className="flex flex-1" aria-busy>
        <div className="hidden w-56 border-r border-border p-4 md:block">
          <Skeleton className="h-6 w-32" />
          <Skeleton className="mt-6 h-8 w-full" />
          <Skeleton className="mt-2 h-8 w-full" />
        </div>
        <div className="flex-1 space-y-4 p-6">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-64 w-full" />
        </div>
      </div>
    );
  }

  if (!user.is_staff) {
    return (
      <main className="flex flex-1 items-center justify-center p-6">
        <Card className="max-w-md p-8 text-center">
          <ShieldAlert className="mx-auto h-10 w-10 text-amber-500" aria-hidden />
          <h1 className="mt-4 text-xl font-semibold">Admins only</h1>
          <p className="mt-2 text-sm text-muted">Notification settings are only available to admin accounts.</p>
          <Link href="/dashboard" className="mt-6 inline-block text-sm font-medium text-primary hover:underline">
            Go to your dashboard
          </Link>
        </Card>
      </main>
    );
  }

  return <>{children}</>;
}
