"use client"

import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import type { bankOptionType } from "@/data/select"
import type { supplierSchemaType } from "@/lib/formSchemas/supplier-schema"
import { Controller, type UseFormReturn } from "react-hook-form"
import { Trash2 } from "lucide-react"

export function SupplierAccountFields({ form, banks, index, onRemove, canRemove }: { form: UseFormReturn<supplierSchemaType>; banks: bankOptionType[]; index: number; onRemove: () => void; canRemove: boolean }) {
  return (
    <div className="grid gap-4 rounded-md border p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_auto] lg:items-start">
      <Controller name={`accounts.${index}.bankId`} control={form.control} render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid}><FieldLabel htmlFor={field.name}>Bank</FieldLabel>
          <Select items={banks.map((bank) => ({ label: bank.name, value: bank.id }))} name={field.name} value={field.value || null} onValueChange={(value) => field.onChange(value ?? "")} required disabled={!banks.length}>
            <SelectTrigger id={field.name} aria-invalid={fieldState.invalid} className="w-full"><SelectValue placeholder="Bank" /></SelectTrigger>
            <SelectContent><SelectGroup>{banks.map((bank) => <SelectItem key={bank.id} value={bank.id}>{bank.name}</SelectItem>)}</SelectGroup></SelectContent>
          </Select>
          {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
        </Field>
      )} />
      <Controller name={`accounts.${index}.accountNo`} control={form.control} render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid}><FieldLabel htmlFor={field.name}>Account No</FieldLabel><Input {...field} id={field.name} aria-invalid={fieldState.invalid} placeholder="Account No" autoComplete="off" required />{fieldState.invalid && <FieldError errors={[fieldState.error]} />}</Field>
      )} />
      <Controller name={`accounts.${index}.accountName`} control={form.control} render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid}><FieldLabel htmlFor={field.name}>Account Name</FieldLabel><Input {...field} id={field.name} aria-invalid={fieldState.invalid} placeholder="Account Name" autoComplete="off" required />{fieldState.invalid && <FieldError errors={[fieldState.error]} />}</Field>
      )} />
      <Button type="button" variant="destructive" size="icon" className="mt-0 lg:mt-7" onClick={onRemove} disabled={!canRemove} aria-label={`Remove bank account ${index + 1}`}><Trash2 /></Button>
    </div>
  )
}
