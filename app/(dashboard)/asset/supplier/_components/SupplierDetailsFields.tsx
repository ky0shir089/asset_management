"use client"

import { Controller, type UseFormReturn } from "react-hook-form"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import type { supplierSchemaType } from "@/lib/formSchemas/supplier-schema"

export function SupplierDetailsFields({ form }: { form: UseFormReturn<supplierSchemaType> }) {
  return (
    <div className="rounded-lg border p-4">
      <div className="mb-4">
        <h3 className="font-semibold">Supplier Details</h3>
        <p className="text-sm text-muted-foreground">Enter supplier identity and street address.</p>
      </div>
      <FieldGroup>
        <div className="grid gap-4 sm:grid-cols-2">
          <Controller name="name" control={form.control} render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor={field.name}>Name</FieldLabel>
              <Input {...field} id={field.name} aria-invalid={fieldState.invalid} placeholder="Supplier name" autoComplete="organization" required />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )} />
          <Controller name="address" control={form.control} render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor={field.name}>Address</FieldLabel>
              <Textarea {...field} id={field.name} aria-invalid={fieldState.invalid} placeholder="Street address" autoComplete="street-address" maxLength={255} required />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )} />
        </div>
      </FieldGroup>
    </div>
  )
}
