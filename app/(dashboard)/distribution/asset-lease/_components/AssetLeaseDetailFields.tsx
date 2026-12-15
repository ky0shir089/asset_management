"use client"

import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  SearchableSelect,
  type SearchableSelectOption,
} from "@/components/ui/searchable-select"
import type { assetLeaseSchemaType } from "@/lib/formSchemas/asset-lease-schema"
import {
  Controller,
  type Control,
  type ControllerFieldState,
  type ControllerRenderProps,
} from "react-hook-form"
import { NumericFormat } from "react-number-format"

type Item = SearchableSelectOption & { defaultAmount: number | null }
type Props = {
  index: number
  control: Control<assetLeaseSchemaType>
  categoryItems: SearchableSelectOption[]
  categoryId: string
  codeId: string
  codeItems: Item[]
  assetItems: SearchableSelectOption[]
  isLoadingCodes: boolean
  isLoadingAssets: boolean
  field: ControllerRenderProps<
    assetLeaseSchemaType,
    `details.${number}.assetId`
  >
  fieldState: ControllerFieldState
  assetError?: import("react-hook-form").FieldError
  amountError?: import("react-hook-form").FieldError
  onCategoryChange: (value: string) => void
  onCodeChange: (value: string) => void
  onAssetChange: (value: string) => void
}

export default function AssetLeaseDetailFields({
  index,
  control,
  categoryItems,
  categoryId,
  codeId,
  codeItems,
  assetItems,
  isLoadingCodes,
  isLoadingAssets,
  field,
  fieldState,
  assetError,
  amountError,
  onCategoryChange,
  onCodeChange,
  onAssetChange,
}: Props) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <Field>
        <FieldLabel htmlFor={`asset-category-${index}`}>
          Asset Category
        </FieldLabel>
        <SearchableSelect
          id={`asset-category-${index}`}
          name={`asset-category-${index}`}
          options={categoryItems}
          value={categoryId}
          onValueChange={onCategoryChange}
          placeholder="Select Asset Category"
          searchPlaceholder="Search category..."
          emptyMessage="No category found"
          disabled={!categoryItems.length}
        />
      </Field>
      <Field>
        <FieldLabel htmlFor={`asset-code-${index}`}>Asset Code</FieldLabel>
        <SearchableSelect
          id={`asset-code-${index}`}
          name={`asset-code-${index}`}
          options={codeItems}
          value={codeId}
          onValueChange={onCodeChange}
          placeholder={
            isLoadingCodes ? "Loading codes..." : "Select Asset Code"
          }
          searchPlaceholder="Search asset code..."
          emptyMessage="No asset code found"
          disabled={!categoryId || isLoadingCodes}
        />
      </Field>
      <Field data-invalid={fieldState.invalid}>
        <FieldLabel htmlFor={field.name}>Asset Number</FieldLabel>
        <SearchableSelect
          id={field.name}
          name={field.name}
          options={assetItems}
          value={field.value}
          onValueChange={onAssetChange}
          placeholder={
            isLoadingAssets ? "Loading assets..." : "Select Asset Number"
          }
          searchPlaceholder="Search asset number..."
          emptyMessage="No asset found"
          disabled={!codeId || isLoadingAssets}
          required
          aria-invalid={fieldState.invalid}
        />
        <FieldError errors={[assetError]} />
      </Field>
      <ControllerAmount control={control} index={index} error={amountError} />
    </div>
  )
}

function ControllerAmount({
  control,
  index,
  error,
}: {
  control: Control<assetLeaseSchemaType>
  index: number
  error?: import("react-hook-form").FieldError
}) {
  return <AmountInput control={control} index={index} error={error} />
}
function AmountInput({
  control,
  index,
  error,
}: {
  control: Control<assetLeaseSchemaType>
  index: number
  error?: import("react-hook-form").FieldError
}) {
  return (
    <Controller
      control={control}
      name={`details.${index}.amount`}
      render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid}>
          <FieldLabel htmlFor={field.name}>Amount</FieldLabel>
          <NumericFormat
            id={field.name}
            name={field.name}
            value={Number(field.value)}
            customInput={Input}
            getInputRef={field.ref}
            thousandSeparator
            decimalScale={0}
            allowNegative={false}
            onBlur={field.onBlur}
            onValueChange={({ floatValue }) => field.onChange(floatValue ?? 0)}
            aria-invalid={fieldState.invalid}
            required
          />
          <FieldError errors={[error ?? fieldState.error]} />
        </Field>
      )}
    />
  )
}
