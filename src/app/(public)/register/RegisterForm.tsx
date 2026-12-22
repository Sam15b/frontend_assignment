"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, fieldProps } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/lib/auth";
import { applyServerErrors } from "@/lib/forms";
import { normalisePhone, registerSchema, type RegisterValues } from "@/lib/validators";

const FIELDS = ["first_name", "last_name", "email", "password", "phone_number"] as const;

export function RegisterForm() {
  const auth = useAuth();
  const router = useRouter();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { first_name: "", last_name: "", email: "", password: "", phone_number: "" },
  });

  async function onSubmit(values: RegisterValues) {
    try {
      await auth.register({ ...values, phone_number: normalisePhone(values.phone_number) });
      toast.success("Account created — welcome!");
      router.replace("/dashboard");
    } catch (error) {
      applyServerErrors(error, setError, FIELDS);
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="First name" htmlFor="first_name" error={errors.first_name?.message}>
          <Input autoComplete="given-name" {...fieldProps("first_name", errors.first_name?.message)} {...register("first_name")} />
        </Field>
        <Field label="Last name" htmlFor="last_name" error={errors.last_name?.message}>
          <Input autoComplete="family-name" {...fieldProps("last_name", errors.last_name?.message)} {...register("last_name")} />
        </Field>
      </div>
      <Field label="Email" htmlFor="email" error={errors.email?.message}>
        <Input type="email" autoComplete="email" {...fieldProps("email", errors.email?.message)} {...register("email")} />
      </Field>
      <Field label="Password" htmlFor="password" error={errors.password?.message} hint="At least 8 characters.">
        <Input
          type="password"
          autoComplete="new-password"
          {...fieldProps("password", errors.password?.message)}
          {...register("password")}
        />
      </Field>
      <Field
        label="WhatsApp number (optional)"
        htmlFor="phone_number"
        error={errors.phone_number?.message}
        hint="+91…, must be in the WhatsApp test recipient list to receive messages."
      >
        <Input
          type="tel"
          autoComplete="tel"
          placeholder="+919876543210"
          {...fieldProps("phone_number", errors.phone_number?.message)}
          {...register("phone_number")}
        />
      </Field>
      <Button type="submit" className="w-full" loading={isSubmitting}>
        Create account
      </Button>
    </form>
  );
}
