"use client"

import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { SearchableSelect } from "@/components/ui/searchable-select"
import type { purchaseRequestSchemaType } from "@/lib/formSchemas/purchase-request-schema"
import { Controller, type Control } from "react-hook-form"

interface PurchaseRequestRequestInfoProps {
  control: Control<purchaseRequestSchemaType>
  companies: { label: string; value: string }[]
  categories: { label: string; value: string }[]
  hasCompanies: boolean
  hasCategories: boolean
  onCategoryChange: () => void
}

export default function PurchaseRequestRequestInfo({
  control,
  companies,
  categories,
  hasCompanies,
  hasCategories,
  onCategoryChange,
}: PurchaseRequestRequestInfoProps) {
  return (
    <div className="rounded-lg border p-4">
      <h3 className="mb-4 font-semibold">Request Info</h3>
      <FieldGroup>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Controller
            name="date"
            control={control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor={field.name}>Date</FieldLabel>
                <Input
                  {...field}
                  id={field.name}
                  type="date"
                  aria-invalid={fieldState.invalid}
                  required
                />
                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              </Field>
            )}
          />
          <Controller
            name="companyId"
            control={control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor={field.name}>Company</FieldLabel>
                <SearchableSelect
                  id={field.name}
                  name={field.name}
                  options={companies}
                  value={field.value}
                  onValueChange={field.onChange}
                  placeholder="Company"
                  searchPlaceholder="Search company..."
                  emptyMessage="No company found"
                  disabled={!hasCompanies}
                  required
                  aria-invalid={fieldState.invalid}
                />
                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              </Field>
            )}
          />
          <Controller
            name="assetCategoryId"
            control={control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor={field.name}>Asset Category</FieldLabel>
                <SearchableSelect
                  id={field.name}
                  name={field.name}
                  options={categories}
                  value={field.value}
                  onValueChange={(value) => {
                    if (value !== field.value) {
                      field.onChange(value)
                      onCategoryChange()
                    }
                  }}
                  placeholder="Asset Category"
                  searchPlaceholder="Search asset category..."
                  emptyMessage="No category found"
                  disabled={!hasCategories}
                  required
                  aria-invalid={fieldState.invalid}
                />
                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              </Field>
            )}
          />
        </div>
        <Controller
          name="description"
          control={control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor={field.name}>Description</FieldLabel>
              <Input
                {...field}
                id={field.name}
                aria-invalid={fieldState.invalid}
                placeholder="Description"
                autoComplete="off"
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
      </FieldGroup>
    </div>
  )
}
