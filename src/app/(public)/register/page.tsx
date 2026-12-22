import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard } from "@/components/site/AuthCard";
import { GuestOnly } from "@/components/site/GuestOnly";
import { RegisterForm } from "./RegisterForm";

export const metadata: Metadata = { title: "Create account" };

export default function RegisterPage() {
  return (
    <GuestOnly>
      <AuthCard
        title="Create your account"
        subtitle="Add a WhatsApp number to receive notifications on your phone too."
        footer={
          <>
            Already have an account?{" "}
            <Link href="/login" className="font-medium text-primary hover:underline">
              Log in
            </Link>
          </>
        }
      >
        <RegisterForm />
      </AuthCard>
    </GuestOnly>
  );
}
