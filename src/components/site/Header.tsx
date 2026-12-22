"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { cn } from "@/components/ui/cn";
import { useAuth } from "@/lib/auth";
import { env } from "@/lib/env";
import { LogoutButton } from "./LogoutButton";
import { PushBell } from "./PushSubscribeCard";

const SITE_LINKS = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/shop", label: "Shop" },
  { href: "/profile", label: "Profile" },
];

export function Header({ extra }: { extra?: ReactNode }) {
  const { user, isAdmin } = useAuth();
  const pathname = usePathname();
  const links = isAdmin ? [...SITE_LINKS, { href: "/admin/notifications", label: "Admin" }] : SITE_LINKS;

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-card/80 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-4 px-4">
        <Link href="/" className="font-semibold tracking-tight text-primary">
          {env.siteName}
        </Link>
        <nav aria-label="Main" className="flex flex-1 items-center gap-1 overflow-x-auto text-sm">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={pathname.startsWith(link.href) ? "page" : undefined}
              className={cn(
                "rounded-md px-2.5 py-1.5 whitespace-nowrap hover:bg-slate-100 dark:hover:bg-slate-800",
                pathname.startsWith(link.href) && "bg-slate-100 font-medium dark:bg-slate-800",
              )}
            >
              {link.label}
            </Link>
          ))}
        </nav>
        {extra}
        <PushBell />
        {user && <span className="hidden text-sm text-muted md:inline">{user.email}</span>}
        <LogoutButton compact />
      </div>
    </header>
  );
}
