"use client"

import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { SearchableSelect } from "@/components/ui/searchable-select"
import type { purchaseRequestOptionType, supplierOptionType, supplierAccountOptionType } from "@/data/select"
import type { purchaseOrderSchemaType } from "@/lib/formSchemas/purchase-order-schema"
import { MapPin } from "lucide-react"
import { Controller, type UseFormReturn } from "react-hook-form"
import { NumericFormat } from "react-number-format"

interface Props {
  form: UseFormReturn<purchaseOrderSchemaType>
  suppliers: supplierOptionType[]
  purchaseRequests: purchaseRequestOptionType[]
  supplierAccounts: supplierAccountOptionType[]
  selectedSupplierId: string
  loadingAccounts: boolean
  supplierAddressText: string
  fetchSupplierAccounts: (supplierId: string) => void
  isEditing: boolean
}

export default function PurchaseOrderInfoSection({
  form, suppliers, purchaseRequests, supplierAccounts, selectedSupplierId,
  loadingAccounts, supplierAddressText, fetchSupplierAccounts, isEditing,
}: Props) {
  const supplierItems = suppliers.map((s) => ({ label: s.name, value: s.id }))
  const prItems = purchaseRequests.map((pr) => ({ label: pr.prNo, value: pr.id }))
  const accountItems = supplierAccounts.map((sa) => ({
    label: `${sa.bank?.name} - ${sa.accountNo} (${sa.accountName})`, value: sa.id,
  }))

  return (
    <div className="rounded-lg border p-4">
      <h3 className="mb-4 font-semibold">Order Info</h3>
      <FieldGroup>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Controller name="date" control={form.control} render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor={field.name}>Date</FieldLabel>
              <Input {...field} id={field.name} type="date" aria-invalid={fieldState.invalid} required />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )} />
          <Controller name="prId" control={form.control} render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor={field.name}>Purchase Request No</FieldLabel>
              <SearchableSelect id={field.name} name={field.name} options={prItems} value={field.value} onValueChange={field.onChange} placeholder="Select PR No" searchPlaceholder="Search PR No..." emptyMessage="No PR No found" disabled={!purchaseRequests.length || isEditing} required aria-invalid={fieldState.invalid} />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )} />
          <Controller name="pvNo" control={form.control} render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor={field.name}>PV No</FieldLabel>
              <Input {...field} id={field.name} aria-invalid={fieldState.invalid} placeholder="PV No" autoComplete="off" />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )} />
          <Controller name="supplierId" control={form.control} render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor={field.name}>Supplier</FieldLabel>
              <SearchableSelect id={field.name} name={field.name} options={supplierItems} value={field.value} onValueChange={(val) => {
                field.onChange(val)
                form.setValue("supplierAccountId", "")
                fetchSupplierAccounts(val)
              }} placeholder="Select Supplier" searchPlaceholder="Search supplier..." emptyMessage="No supplier found" disabled={!suppliers.length} required aria-invalid={fieldState.invalid} />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )} />
          <Controller name="supplierAccountId" control={form.control} render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor={field.name}>Supplier Account</FieldLabel>
              <SearchableSelect id={field.name} name={field.name} options={accountItems} value={field.value ?? ""} onValueChange={field.onChange} placeholder={loadingAccounts ? "Loading accounts..." : "Select Supplier Account"} searchPlaceholder="Search account..." emptyMessage="No supplier account found" disabled={!selectedSupplierId || loadingAccounts || accountItems.length === 0} aria-invalid={fieldState.invalid} />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )} />
        </div>
        {selectedSupplierId && <div className="flex items-start gap-2.5 rounded-md border border-border/60 bg-muted/40 p-3 text-xs text-muted-foreground transition-all">
          <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <div className="space-y-0.5"><span className="font-medium text-foreground">Supplier Address</span><p className="leading-relaxed">{supplierAddressText || "No address details recorded."}</p></div>
        </div>}
        <div className="grid gap-4 sm:grid-cols-2">
          <Controller name="description" control={form.control} render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor={field.name}>Description</FieldLabel>
              <Input {...field} id={field.name} aria-invalid={fieldState.invalid} placeholder="Description" autoComplete="off" required />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )} />
          <Controller name="shippingCost" control={form.control} render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor={field.name}>Shipping Cost</FieldLabel>
              <NumericFormat required value={Number(field.value)} customInput={Input} thousandSeparator onValueChange={(values) => field.onChange(values.floatValue ?? 0)} />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )} />
        </div>
      </FieldGroup>
    </div>
  )
}
