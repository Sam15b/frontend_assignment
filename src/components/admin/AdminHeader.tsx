"use client";

import { LogoutButton } from "@/components/site/LogoutButton";
import { PushBell } from "@/components/site/PushSubscribeCard";
import { useAuth } from "@/lib/auth";

export function AdminHeader() {
  const { user } = useAuth();
  return (
    <div className="flex items-center justify-end gap-2 border-b border-border bg-card/80 px-4 py-2 backdrop-blur md:px-6">
      <PushBell />
      {user && <span className="hidden text-sm text-muted sm:inline">{user.email}</span>}
      <LogoutButton compact />
    </div>
  );
}
