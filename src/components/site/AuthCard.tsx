import Link from "next/link";
import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";
import { env } from "@/lib/env";

export function AuthCard({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <Link href="/" className="block text-center text-sm font-semibold tracking-tight text-primary">
          {env.siteName}
        </Link>
        <Card className="p-6 sm:p-8">
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
          <div className="mt-6">{children}</div>
        </Card>
        {footer && <div className="text-center text-sm text-muted">{footer}</div>}
      </div>
    </main>
  );
}
