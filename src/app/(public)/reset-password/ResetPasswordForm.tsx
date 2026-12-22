"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, fieldProps } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import { applyServerErrors } from "@/lib/forms";
import { resetPasswordSchema } from "@/lib/validators";

type Values = { new_password: string; confirm: string };

export function ResetPasswordForm() {
  const router = useRouter();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { new_password: "", confirm: "" },
  });

  async function onSubmit(values: Values) {
    // Only the submit handler needs the link's uid/token, so read the URL here.
    const params = new URLSearchParams(window.location.search);
    try {
      await api("/auth/password-reset/confirm/", {
        method: "POST",
        auth: false,
        json: { uid: params.get("uid") ?? "", token: params.get("token") ?? "", new_password: values.new_password },
      });
      toast.success("Password changed. Log in with your new password.");
      router.replace("/login");
    } catch (error) {
      applyServerErrors(error, setError, ["new_password"]);
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      <Field label="New password" htmlFor="new_password" error={errors.new_password?.message}>
        <Input
          type="password"
          autoComplete="new-password"
          {...fieldProps("new_password", errors.new_password?.message)}
          {...register("new_password")}
        />
      </Field>
      <Field label="Confirm new password" htmlFor="confirm" error={errors.confirm?.message}>
        <Input type="password" autoComplete="new-password" {...fieldProps("confirm", errors.confirm?.message)} {...register("confirm")} />
      </Field>
      <Button type="submit" className="w-full" loading={isSubmitting}>
        Set new password
      </Button>
    </form>
  );
}
