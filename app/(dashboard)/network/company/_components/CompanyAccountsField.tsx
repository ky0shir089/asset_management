"use client"

import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { bankOptionType } from "@/data/select"
import type { companySchemaType } from "@/lib/formSchemas/company-schema"
import type { UseFieldArrayReturn, UseFormReturn } from "react-hook-form"
import { Controller } from "react-hook-form"
import { Plus, Trash2 } from "lucide-react"

type CompanyAccountArray = UseFieldArrayReturn<
  companySchemaType,
  "accounts",
  "fieldId"
>

type CompanyAccountsFieldProps = {
  banks: bankOptionType[]
  form: UseFormReturn<companySchemaType>
  fields: CompanyAccountArray["fields"]
  append: CompanyAccountArray["append"]
  remove: CompanyAccountArray["remove"]
}

export default function CompanyAccountsField({
  banks,
  form,
  fields,
  append,
  remove,
}: CompanyAccountsFieldProps) {
  return (
    <section className="rounded-lg border p-4">
      <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="font-semibold">Bank Accounts</h3>
          <p className="text-sm text-muted-foreground">
            Add one or more bank accounts for this company.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() =>
            append({ bankId: "", accountNumber: "", accountName: "" })
          }
        >
          <Plus data-icon="inline-start" />
          Add Account
        </Button>
      </div>
      <div className="flex flex-col gap-4">
        {fields.map((item, index) => (
          <div
            key={item.fieldId}
            className="grid gap-4 rounded-md border p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_auto] lg:items-start"
          >
            <Controller
              name={`accounts.${index}.bankId`}
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={field.name}>Bank</FieldLabel>
                  <Select
                    items={banks.map((bank) => ({
                      value: String(bank.id),
                      label: bank.name,
                    }))}
                    name={field.name}
                    value={field.value}
                    onValueChange={(value) => field.onChange(value ?? "")}
                    required
                    disabled={!banks.length}
                  >
                    <SelectTrigger
                      id={field.name}
                      aria-invalid={fieldState.invalid}
                      className="w-full"
                    >
                      <SelectValue placeholder="Select bank" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        {banks.map((bank) => (
                          <SelectItem key={bank.id} value={String(bank.id)}>
                            {bank.name}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                  {fieldState.invalid && (
                    <FieldError errors={[fieldState.error]} />
                  )}
                </Field>
              )}
            />
            <Controller
              name={`accounts.${index}.accountNumber`}
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={field.name}>Account Number</FieldLabel>
                  <Input
                    {...field}
                    id={field.name}
                    aria-invalid={fieldState.invalid}
                    placeholder="Account Number"
                    autoComplete="off"
                    required
                  />
                  {fieldState.invalid && (
                    <FieldError errors={[fieldState.error]} />
                  )}
                </Field>
              )}
            />
            <Controller
              name={`accounts.${index}.accountName`}
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={field.name}>Account Name</FieldLabel>
                  <Input
                    {...field}
                    id={field.name}
                    aria-invalid={fieldState.invalid}
                    placeholder="Account Name"
                    autoComplete="off"
                    required
                  />
                  {fieldState.invalid && (
                    <FieldError errors={[fieldState.error]} />
                  )}
                </Field>
              )}
            />
            <Button
              type="button"
              variant="destructive"
              size="icon"
              className="mt-0 lg:mt-7"
              onClick={() => remove(index)}
              aria-label={`Remove bank account ${index + 1}`}
            >
              <Trash2 />
            </Button>
          </div>
        ))}
      </div>
    </section>
  )
}
