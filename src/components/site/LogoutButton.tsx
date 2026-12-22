"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";

/** Fires the `logout` trigger. Disabled while running so a double click sends one set. */
export function LogoutButton({ compact = false }: { compact?: boolean }) {
  const { logout } = useAuth();
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function onClick() {
    setPending(true);
    try {
      await logout();
      toast.success("Logged out — a goodbye notification was sent.");
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setPending(false);
      router.replace("/login");
    }
  }

  return (
    <Button variant="outline" size="sm" onClick={onClick} loading={pending} aria-label="Log out">
      {!pending && <LogOut className="h-4 w-4" aria-hidden />}
      {!compact && "Log out"}
    </Button>
  );
}
