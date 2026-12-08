"use client"

import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import type { FieldErrors, UseFormRegister } from "react-hook-form"
import type { roleSchemaType } from "@/lib/formSchemas/role-schema"

export function RoleNameField({
  register,
  errors,
}: {
  register: UseFormRegister<roleSchemaType>
  errors: FieldErrors<roleSchemaType>
}) {
  return (
    <Field data-invalid={Boolean(errors.name)}>
      <FieldLabel htmlFor="name">Role</FieldLabel>
      <Input
        {...register("name")}
        id="name"
        aria-invalid={Boolean(errors.name)}
        placeholder="Role"
        autoComplete="off"
        required
      />
      {errors.name && <FieldError errors={[errors.name]} />}
    </Field>
  )
}
