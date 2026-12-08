"use client"

import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import type { bankOptionType } from "@/data/select"
import type { companySchemaType } from "@/lib/formSchemas/company-schema"
import {
  Controller,
  type UseFieldArrayReturn,
  type UseFormReturn,
} from "react-hook-form"
import CompanyAccountsField from "./CompanyAccountsField"

type AccountArray = UseFieldArrayReturn<
  companySchemaType,
  "accounts",
  "fieldId"
>

interface CompanyFormFieldsProps {
  form: UseFormReturn<companySchemaType>
  banks: bankOptionType[]
  fields: AccountArray["fields"]
  append: AccountArray["append"]
  remove: AccountArray["remove"]
  isEditing: boolean
}

export function CompanyFormFields({
  form,
  banks,
  fields,
  append,
  remove,
  isEditing,
}: CompanyFormFieldsProps) {
  return (
    <>
      {(["talentaCompanyId", "name", "code", "address", "npwp"] as const).map(
        (name) => (
          <Controller
            key={name}
            name={name}
            control={form.control}
            render={({ field, fieldState }) => {
              const label =
                name === "talentaCompanyId"
                  ? "Talenta Company ID"
                  : name === "npwp"
                    ? "NPWP"
                    : name[0].toUpperCase() + name.slice(1)
              return (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={field.name}>{label}</FieldLabel>
                  <Input
                    {...field}
                    type={name === "talentaCompanyId" ? "number" : "text"}
                    min={name === "talentaCompanyId" ? 1 : undefined}
                    step={name === "talentaCompanyId" ? 1 : undefined}
                    id={field.name}
                    onChange={
                      name === "talentaCompanyId"
                        ? (event) => field.onChange(event.target.valueAsNumber)
                        : field.onChange
                    }
                    aria-invalid={fieldState.invalid}
                    placeholder={label}
                    autoComplete={name === "address" ? "street-address" : "off"}
                    required={name !== "address" && name !== "npwp"}
                    readOnly={name === "talentaCompanyId" && isEditing}
                  />
                  {fieldState.invalid && (
                    <FieldError errors={[fieldState.error]} />
                  )}
                </Field>
              )
            }}
          />
        )
      )}

      <CompanyAccountsField
        form={form}
        banks={banks}
        fields={fields}
        append={append}
        remove={remove}
      />
    </>
  )
}
