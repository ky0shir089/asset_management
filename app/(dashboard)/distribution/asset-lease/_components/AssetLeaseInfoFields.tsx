"use client"

import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { SearchableSelect } from "@/components/ui/searchable-select"
import type { assetLeaseCompanyOptionType } from "@/data/select"
import type { assetLeaseSchemaType } from "@/lib/formSchemas/asset-lease-schema"
import { Controller, type Control, type FieldErrors } from "react-hook-form"

type Props = { control: Control<assetLeaseSchemaType>; errors: FieldErrors<assetLeaseSchemaType>; companies: assetLeaseCompanyOptionType[] }
export default function AssetLeaseInfoFields({ control, errors, companies }: Props) {
  const companyItems = companies.map(({ id, code, name }) => ({ value: id, label: `${code} - ${name}` }))
  return <div className="rounded-lg border p-4"><h2 className="mb-4 font-semibold">Lease Info</h2><FieldGroup><div className="grid gap-4 sm:grid-cols-3">
    <Controller name="companyId" control={control} render={({ field, fieldState }) => <Field data-invalid={fieldState.invalid}><FieldLabel htmlFor={field.name}>Company</FieldLabel><SearchableSelect id={field.name} name={field.name} options={companyItems} value={field.value} onValueChange={field.onChange} placeholder="Select Company" searchPlaceholder="Search company..." emptyMessage="No company found" disabled={!companyItems.length} required aria-invalid={fieldState.invalid} />{fieldState.invalid && <FieldError errors={[fieldState.error]} />}</Field>} />
    <Controller name="dateStart" control={control} render={({ field, fieldState }) => <Field data-invalid={fieldState.invalid}><FieldLabel htmlFor={field.name}>Lease Date</FieldLabel><Input {...field} id={field.name} type="date" aria-invalid={fieldState.invalid} required />{fieldState.invalid && <FieldError errors={[fieldState.error]} />}</Field>} />
    <Controller name="note" control={control} render={({ field, fieldState }) => <Field data-invalid={fieldState.invalid}><FieldLabel htmlFor={field.name}>Note</FieldLabel><Input {...field} id={field.name} value={field.value ?? ""} aria-invalid={fieldState.invalid} placeholder="Note" autoComplete="off" maxLength={255} />{fieldState.invalid && <FieldError errors={[fieldState.error]} />}</Field>} />
  </div></FieldGroup></div>
}
