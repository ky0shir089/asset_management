"use client"

import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { SearchableSelect } from "@/components/ui/searchable-select"
import type {
  assetCodeOptionType,
  assetSpecOptionType,
  assetSpecValueOptionType,
} from "@/data/select"
import type { purchaseRequestSchemaType } from "@/lib/formSchemas/purchase-request-schema"
import { Trash2 } from "lucide-react"
import {
  type Control,
  type FieldErrors,
  Controller,
  useFieldArray,
  useWatch,
} from "react-hook-form"
import { NumericFormat } from "react-number-format"
import PurchaseRequestSpecificationSection from "./PurchaseRequestSpecificationSection"

interface PurchaseRequestDetailSectionProps {
  index: number
  control: Control<purchaseRequestSchemaType>
  codes: assetCodeOptionType[]
  specs: assetSpecOptionType[]
  specValues: assetSpecValueOptionType[]
  codeItems: { label: string; value: string }[]
  selectedAssetCategoryId: string
  removeDetail: () => void
  canRemove: boolean
  errors: FieldErrors<purchaseRequestSchemaType>
}

export default function PurchaseRequestDetailSection({
  index,
  control,
  codes,
  specs,
  specValues,
  codeItems,
  selectedAssetCategoryId,
  removeDetail,
  canRemove,
  errors,
}: PurchaseRequestDetailSectionProps) {
  const { replace: replaceSpecs } = useFieldArray({
    control,
    name: `details.${index}.specifications`,
    keyName: "fieldId",
  })
  const quantity = useWatch({ control, name: `details.${index}.quantity` }) ?? 0
  const price = useWatch({ control, name: `details.${index}.price` }) ?? 0
  const total = Number(quantity) * Number(price)
  const assetCodePlaceholder = selectedAssetCategoryId
    ? codes.length
      ? "Asset Code"
      : "No asset codes available"
    : "Select category first"
  const detailErrors = errors.details?.[index]

  function loadAssetCodeSpecs(assetCodeId: string) {
    replaceSpecs(
      specs
        .filter((spec) => spec.codeId === assetCodeId)
        .map((spec) => ({ specId: spec.id, specValue: "" }))
    )
  }

  return (
    <div className="rounded-md border p-4">
      <div className="mb-3 flex items-center justify-between">
        <h4 className="text-sm font-medium">Item {index + 1}</h4>
        <Button
          type="button"
          variant="destructive"
          size="icon-sm"
          onClick={removeDetail}
          disabled={!canRemove}
        >
          <Trash2 />
        </Button>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Controller
          name={`details.${index}.assetCodeId`}
          control={control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor={field.name}>Asset Code</FieldLabel>
              <SearchableSelect
                id={field.name}
                name={field.name}
                options={codeItems}
                value={field.value}
                onValueChange={(value) => {
                  if (value !== field.value) {
                    field.onChange(value)
                    loadAssetCodeSpecs(value)
                  }
                }}
                placeholder={assetCodePlaceholder}
                searchPlaceholder="Search asset code..."
                emptyMessage="No asset code found"
                required
                disabled={!codes.length}
                aria-invalid={fieldState.invalid}
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
        <Controller
          name={`details.${index}.quantity`}
          control={control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor={field.name}>Quantity</FieldLabel>
              <Input
                {...field}
                id={field.name}
                type="number"
                min={1}
                aria-invalid={fieldState.invalid}
                placeholder="Quantity"
                onChange={(event) => field.onChange(Number(event.target.value))}
                required
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
        <Controller
          name={`details.${index}.price`}
          control={control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor={field.name}>Price</FieldLabel>
              <NumericFormat
                required
                value={Number(field.value)}
                customInput={Input}
                thousandSeparator
                onValueChange={(values) => field.onChange(values.floatValue ?? 0)}
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
        <Field>
          <FieldLabel>Total Amount</FieldLabel>
          <NumericFormat
            required
            value={total}
            customInput={Input}
            thousandSeparator
          />
        </Field>
      </div>
      <PurchaseRequestSpecificationSection
        index={index}
        control={control}
        specs={specs}
        specValues={specValues}
        errors={detailErrors}
      />
    </div>
  )
}
