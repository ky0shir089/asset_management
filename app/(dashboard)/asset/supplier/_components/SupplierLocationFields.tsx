"use client"

import { Controller, type UseFormReturn } from "react-hook-form"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { SearchableSelect } from "@/components/ui/searchable-select"
import type { geographyOptionType } from "@/data/select"
import type { supplierSchemaType } from "@/lib/formSchemas/supplier-schema"

type LocationFieldProps = {
  form: UseFormReturn<supplierSchemaType>
  provinces: geographyOptionType[]
  regencies: geographyOptionType[]
  districts: geographyOptionType[]
  villages: geographyOptionType[]
  loadingField: "regency" | "district" | "village" | null
  provinceId: string
  regencyId: string
  districtId: string
  onProvinceChange: (value: string) => void
  onRegencyChange: (value: string) => void
  onDistrictChange: (value: string) => void
}

export function SupplierLocationFields({ form, provinces, regencies, districts, villages, loadingField, provinceId, regencyId, districtId, onProvinceChange, onRegencyChange, onDistrictChange }: LocationFieldProps) {
  return (
    <div className="rounded-lg border p-4">
      <div className="mb-4">
        <h3 className="font-semibold">Location</h3>
        <p className="text-sm text-muted-foreground">Select each area in order to narrow the next field.</p>
      </div>
      <FieldGroup><div className="grid gap-4 sm:grid-cols-2">
        <Controller name="provinceId" control={form.control} render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid}><FieldLabel htmlFor={field.name}>Province</FieldLabel>
            <SearchableSelect id={field.name} name={field.name} triggerRef={field.ref} options={provinces} value={field.value} onValueChange={(value) => { field.onChange(value); onProvinceChange(value) }} placeholder="Select province" searchPlaceholder="Search province..." emptyMessage="No province found" disabled={!provinces.length} required aria-invalid={fieldState.invalid} />
            {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
          </Field>
        )} />
        <Controller name="regencyId" control={form.control} render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid}><FieldLabel htmlFor={field.name}>Regency</FieldLabel>
            <SearchableSelect id={field.name} name={field.name} triggerRef={field.ref} options={regencies} value={field.value} onValueChange={(value) => { field.onChange(value); onRegencyChange(value) }} placeholder={loadingField === "regency" ? "Loading regencies..." : "Select regency"} searchPlaceholder="Search regency..." emptyMessage="No regency found" disabled={!provinceId || loadingField === "regency"} required aria-invalid={fieldState.invalid} />
            {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
          </Field>
        )} />
        <Controller name="districtId" control={form.control} render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid}><FieldLabel htmlFor={field.name}>District</FieldLabel>
            <SearchableSelect id={field.name} name={field.name} triggerRef={field.ref} options={districts} value={field.value} onValueChange={(value) => { field.onChange(value); onDistrictChange(value) }} placeholder={loadingField === "district" ? "Loading districts..." : "Select district"} searchPlaceholder="Search district..." emptyMessage="No district found" disabled={!regencyId || loadingField === "district"} required aria-invalid={fieldState.invalid} />
            {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
          </Field>
        )} />
        <Controller name="villageId" control={form.control} render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid}><FieldLabel htmlFor={field.name}>Village</FieldLabel>
            <SearchableSelect id={field.name} name={field.name} triggerRef={field.ref} options={villages} value={field.value ? String(field.value) : ""} onValueChange={(value) => field.onChange(Number(value))} placeholder={loadingField === "village" ? "Loading villages..." : "Select village"} searchPlaceholder="Search village or postal code..." emptyMessage="No village found" disabled={!districtId || loadingField === "village"} required aria-invalid={fieldState.invalid} />
            {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
          </Field>
        )} />
      </div></FieldGroup>
    </div>
  )
}
