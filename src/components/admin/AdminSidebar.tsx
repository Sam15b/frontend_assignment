"use client";

import { ExternalLink, LayoutGrid, ScrollText } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/components/ui/cn";
import { env } from "@/lib/env";

const ITEMS = [
  { href: "/admin/notifications", label: "Notification Settings", icon: LayoutGrid },
  { href: "/admin/logs", label: "Logs", icon: ScrollText },
] as const;

export function AdminSidebar() {
  const pathname = usePathname();
  return (
    <aside className="border-b border-border bg-card md:sticky md:top-0 md:h-dvh md:w-56 md:shrink-0 md:border-r md:border-b-0">
      <div className="flex items-center gap-1 overflow-x-auto p-2 md:flex-col md:items-stretch md:p-4">
        <Link href="/admin/notifications" className="mr-2 px-2 py-1 font-semibold tracking-tight text-primary md:mb-4 md:mr-0">
          {env.siteName} <span className="text-xs font-normal text-muted">admin</span>
        </Link>
        <nav aria-label="Admin" className="flex gap-1 md:flex-col">
          {ITEMS.map(({ href, label, icon: Icon }) => {
            const active = pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-2 rounded-lg px-3 py-2 text-sm whitespace-nowrap hover:bg-slate-100 dark:hover:bg-slate-800",
                  active && "bg-slate-100 font-medium text-primary dark:bg-slate-800",
                )}
              >
                <Icon className="h-4 w-4" aria-hidden />
                {label}
              </Link>
            );
          })}
          <Link
            href="/dashboard"
            className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm whitespace-nowrap text-muted hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <ExternalLink className="h-4 w-4" aria-hidden />
            Website
          </Link>
        </nav>
      </div>
    </aside>
  );
}
