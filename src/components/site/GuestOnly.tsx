"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import type { ReactNode } from "react";
import { useAuth } from "@/lib/auth";
import { postLoginPath } from "@/lib/validators";

/** Logged-in users visiting /login, /register… go to their home page instead. */
export function GuestOnly({ children }: { children: ReactNode }) {
  const { status, user } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (status === "authenticated" && user) {
      const next = new URLSearchParams(window.location.search).get("next");
      router.replace(postLoginPath(next, user.is_staff));
    }
  }, [status, user, router]);

  return <>{children}</>;
}
