"use client"

import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { SearchableSelect } from "@/components/ui/searchable-select"
import { TransferAssetFilters } from "./TransferAssetFilters"
import type { assetLeaseCompanyOptionType } from "@/data/select"
import type { Control, UseFormSetValue } from "react-hook-form"
import { Controller } from "react-hook-form"
import type { standaloneAssetTransferSchemaType } from "@/lib/formSchemas/asset-transfer-schema"

type TransferFieldsProps = {
  control: Control<standaloneAssetTransferSchemaType>
  setValue: UseFormSetValue<standaloneAssetTransferSchemaType>
  companies: assetLeaseCompanyOptionType[]
  options: {
    assets: {
      id: string
      nomorAssets: string
      outletId: string
      categoryId: string
      assetCodeId: string
      assetCode: string
      assetName: string
      expectedTransferId: string | null
    }[]
    users: { id: string; name: string; outletName: string }[]
    categories: { id: string; name: string }[]
  }
  companyId: string
  selectedCategoryId: string
  setSelectedCategoryId: (value: string) => void
  selectedCodeId: string
  setSelectedCodeId: (value: string) => void
  isLoadingOptions: boolean
  isPending: boolean
  loadOptions: (companyId: string) => void
}

export function TransferFields({
  control,
  setValue,
  companies,
  options,
  companyId,
  selectedCategoryId,
  setSelectedCategoryId,
  selectedCodeId,
  setSelectedCodeId,
  isLoadingOptions,
  isPending,
  loadOptions,
}: TransferFieldsProps) {
  const companyItems = companies.map(({ id, code, name }) => ({
    value: id,
    label: `${code} - ${name}`,
  }))
  const assetItems = options.assets
    .filter((asset) => {
      if (selectedCategoryId && asset.categoryId !== selectedCategoryId)
        return false
      if (selectedCodeId && asset.assetCodeId !== selectedCodeId) return false
      return true
    })
    .map((asset) => ({ value: asset.id, label: asset.nomorAssets }))
  const userItems = options.users.map((user) => ({
    value: user.id,
    label: `${user.name} - ${user.outletName}`,
  }))

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Controller
        name="companyId"
        control={control}
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid}>
            <FieldLabel htmlFor={field.name}>Company</FieldLabel>
            <SearchableSelect
              id={field.name}
              name={field.name}
              triggerRef={field.ref}
              options={companyItems}
              value={field.value}
              onValueChange={(value) => {
                field.onChange(value)
                loadOptions(value)
              }}
              placeholder="Select company"
              searchPlaceholder="Search company..."
              emptyMessage="No non-LSA company found"
              disabled={isPending || !companyItems.length}
              required
              aria-invalid={fieldState.invalid}
            />
            <FieldDescription>
              Only active companies outside LSA appear.
            </FieldDescription>
            {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
          </Field>
        )}
      />

      <Controller
        name="transferDate"
        control={control}
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid}>
            <FieldLabel htmlFor={field.name}>Transfer Date</FieldLabel>
            <Input
              {...field}
              id={field.name}
              type="date"
              disabled={isPending}
              aria-invalid={fieldState.invalid}
              required
            />
            {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
          </Field>
        )}
      />

      <TransferAssetFilters
        categories={options.categories}
        assets={options.assets}
        selectedCategoryId={selectedCategoryId}
        setSelectedCategoryId={setSelectedCategoryId}
        selectedCodeId={selectedCodeId}
        setSelectedCodeId={setSelectedCodeId}
        setAssetId={(value) => setValue("assetId", value)}
        companyId={companyId}
        isLoadingOptions={isLoadingOptions}
        isPending={isPending}
      />

      <Controller
        name="assetId"
        control={control}
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid}>
            <FieldLabel htmlFor={field.name}>Asset</FieldLabel>
            <SearchableSelect
              id={field.name}
              name={field.name}
              triggerRef={field.ref}
              options={assetItems}
              value={field.value}
              onValueChange={(value) => {
                field.onChange(value)
                const asset = options.assets.find((item) => item.id === value)
                setValue("expectedOutletId", asset?.outletId ?? "")
                setValue(
                  "expectedTransferId",
                  asset?.expectedTransferId ?? null
                )
              }}
              placeholder={
                isLoadingOptions ? "Loading assets..." : "Select asset"
              }
              searchPlaceholder="Search asset..."
              emptyMessage="No available asset found for this company"
              disabled={isPending || isLoadingOptions || !companyId}
              required
              aria-invalid={fieldState.invalid}
            />
            <FieldDescription>
              Only TERSEDIA assets currently located in selected company appear.
            </FieldDescription>
            {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
          </Field>
        )}
      />

      <Controller
        name="userId"
        control={control}
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid}>
            <FieldLabel htmlFor={field.name}>Assigned User</FieldLabel>
            <SearchableSelect
              id={field.name}
              name={field.name}
              triggerRef={field.ref}
              options={userItems}
              value={field.value}
              onValueChange={field.onChange}
              placeholder={
                isLoadingOptions ? "Loading users..." : "Select user"
              }
              searchPlaceholder="Search user..."
              emptyMessage="No assigned user found for this company"
              disabled={isPending || isLoadingOptions || !companyId}
              required
              aria-invalid={fieldState.invalid}
            />
            <FieldDescription>
              Asset moves to selected user&apos;s current outlet.
            </FieldDescription>
            {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
          </Field>
        )}
      />
    </div>
  )
}
