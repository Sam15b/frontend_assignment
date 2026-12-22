"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, fieldProps } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { applyServerErrors } from "@/lib/forms";
import type { User } from "@/lib/types";
import { normalisePhone, profileSchema, type ProfileValues } from "@/lib/validators";

export function ProfileForm() {
  const { user, setUser } = useAuth();
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    values: {
      first_name: user?.first_name ?? "",
      last_name: user?.last_name ?? "",
      phone_number: user?.phone_number ?? "",
    },
  });

  async function onSubmit(values: ProfileValues) {
    try {
      const updated = await api<User>("/auth/me/", {
        method: "PATCH",
        json: { ...values, phone_number: normalisePhone(values.phone_number) },
      });
      setUser(updated);
      reset({ first_name: updated.first_name, last_name: updated.last_name, phone_number: updated.phone_number });
      toast.success("Profile saved.");
    } catch (error) {
      applyServerErrors(error, setError, ["first_name", "last_name", "phone_number"]);
    }
  }

  if (!user) return null;
  return (
    <Card className="max-w-xl p-6">
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <Field label="Email" htmlFor="email" hint="Your login, and where emails are sent. It can't be changed.">
          <Input id="email" value={user.email} readOnly disabled />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="First name" htmlFor="first_name" error={errors.first_name?.message}>
            <Input {...fieldProps("first_name", errors.first_name?.message)} {...register("first_name")} />
          </Field>
          <Field label="Last name" htmlFor="last_name" error={errors.last_name?.message}>
            <Input {...fieldProps("last_name", errors.last_name?.message)} {...register("last_name")} />
          </Field>
        </div>
        <Field
          label="WhatsApp number"
          htmlFor="phone_number"
          error={errors.phone_number?.message}
          hint="International format, e.g. +919876543210. The number must be in Meta's test recipient list."
        >
          <Input
            type="tel"
            placeholder="+919876543210"
            {...fieldProps("phone_number", errors.phone_number?.message)}
            {...register("phone_number")}
          />
        </Field>
        <Button type="submit" loading={isSubmitting} disabled={!isDirty}>
          Save changes
        </Button>
      </form>
    </Card>
  );
}
