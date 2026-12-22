"use client";

import Link from "next/link";
import { useAuth } from "@/lib/auth";

const PRIMARY = "inline-flex h-11 items-center rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground shadow-sm hover:opacity-90";
const SECONDARY = "inline-flex h-11 items-center rounded-lg border border-border bg-card px-5 text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-800";

export function HeroActions() {
  const { status, isAdmin } = useAuth();
  if (status === "authenticated") {
    return (
      <div className="flex flex-wrap gap-3">
        <Link href="/dashboard" className={PRIMARY}>
          Go to dashboard
        </Link>
        {isAdmin && (
          <Link href="/admin/notifications" className={SECONDARY}>
            Notification settings
          </Link>
        )}
      </div>
    );
  }
  return (
    <div className="flex flex-wrap gap-3">
      <Link href="/login" className={PRIMARY}>
        Log in
      </Link>
      <Link href="/register" className={SECONDARY}>
        Create an account
      </Link>
    </div>
  );
}
