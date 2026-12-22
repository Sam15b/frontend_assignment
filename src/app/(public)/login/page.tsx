import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard } from "@/components/site/AuthCard";
import { GuestOnly } from "@/components/site/GuestOnly";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Log in" };

export default function LoginPage() {
  return (
    <GuestOnly>
      <AuthCard
        title="Log in"
        subtitle="Logging in fires the Login trigger: you'll get a WhatsApp, an email and a browser push."
        footer={
          <>
            New here?{" "}
            <Link href="/register" className="font-medium text-primary hover:underline">
              Create an account
            </Link>
          </>
        }
      >
        <LoginForm />
      </AuthCard>
    </GuestOnly>
  );
}
