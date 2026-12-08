"use client"

import { Button } from "@/components/ui/button"
import type { assetCodeOptionType, assetSpecOptionType, assetSpecValueOptionType } from "@/data/select"
import type { purchaseRequestSchemaType } from "@/lib/formSchemas/purchase-request-schema"
import { Plus } from "lucide-react"
import type { Control, FieldErrors, UseFieldArrayAppend, UseFieldArrayRemove } from "react-hook-form"
import PurchaseRequestDetailSection from "./PurchaseRequestDetailSection"

interface PurchaseRequestAssetsSectionProps {
  control: Control<purchaseRequestSchemaType>
  codes: assetCodeOptionType[]
  specs: assetSpecOptionType[]
  specValues: assetSpecValueOptionType[]
  codeItems: { label: string; value: string }[]
  selectedAssetCategoryId: string
  fields: { fieldId: string }[]
  append: UseFieldArrayAppend<purchaseRequestSchemaType, "details">
  remove: UseFieldArrayRemove
  errors: FieldErrors<purchaseRequestSchemaType>
}

export default function PurchaseRequestAssetsSection({
  control, codes, specs, specValues, codeItems, selectedAssetCategoryId,
  fields, append, remove, errors,
}: PurchaseRequestAssetsSectionProps) {
  return (
    <div className="rounded-lg border p-4">
      <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="font-semibold">Asset Details</h3>
          <p className="text-sm text-muted-foreground">
            Add one or more asset codes for this purchase request.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => append({ assetCodeId: "", price: 0, quantity: 1, specifications: [] })}
        >
          <Plus data-icon="inline-start" />
          Add Asset Code
        </Button>
      </div>
      {errors.details?.root && (
        <p className="mb-2 text-sm text-destructive">{errors.details.root.message}</p>
      )}
      <div className="flex flex-col gap-4">
        {fields.map((item, index) => (
          <PurchaseRequestDetailSection
            key={item.fieldId}
            index={index}
            control={control}
            codes={codes}
            specs={specs}
            specValues={specValues}
            codeItems={codeItems}
            selectedAssetCategoryId={selectedAssetCategoryId}
            removeDetail={() => remove(index)}
            canRemove={fields.length > 1}
            errors={errors}
          />
        ))}
      </div>
    </div>
  )
}
