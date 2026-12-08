"use client"

import { Field, FieldLabel } from "@/components/ui/field"
import { SearchableSelect } from "@/components/ui/searchable-select"

type AssetOption = {
  categoryId: string
  assetCodeId: string
  assetCode: string
  assetName: string
}

export function TransferAssetFilters({
  categories,
  assets,
  selectedCategoryId,
  setSelectedCategoryId,
  selectedCodeId,
  setSelectedCodeId,
  setAssetId,
  companyId,
  isLoadingOptions,
  isPending,
}: {
  categories: { id: string; name: string }[]
  assets: AssetOption[]
  selectedCategoryId: string
  setSelectedCategoryId: (value: string) => void
  selectedCodeId: string
  setSelectedCodeId: (value: string) => void
  setAssetId: (value: string) => void
  companyId: string
  isLoadingOptions: boolean
  isPending: boolean
}) {
  const categoryItems = categories.map(({ id, name }) => ({ value: id, label: name }))
  const codeItems = Array.from(new Map(assets
    .filter((asset) => !selectedCategoryId || asset.categoryId === selectedCategoryId)
    .map((asset) => [asset.assetCodeId, {
      value: asset.assetCodeId,
      label: `${asset.assetCode} - ${asset.assetName}`,
    }])).values())

  return (
    <>
      <Field>
        <FieldLabel>Asset Category</FieldLabel>
        <SearchableSelect
          options={categoryItems}
          value={selectedCategoryId}
          onValueChange={(value) => {
            setSelectedCategoryId(value)
            setSelectedCodeId("")
            setAssetId("")
          }}
          placeholder={isLoadingOptions ? "Loading categories..." : "Filter by category"}
          searchPlaceholder="Search category..."
          emptyMessage="No category found"
          disabled={isPending || isLoadingOptions || !companyId}
        />
      </Field>
      <Field>
        <FieldLabel>Asset Code</FieldLabel>
        <SearchableSelect
          options={codeItems}
          value={selectedCodeId}
          onValueChange={(value) => {
            setSelectedCodeId(value)
            setAssetId("")
          }}
          placeholder={isLoadingOptions ? "Loading codes..." : "Filter by code"}
          searchPlaceholder="Search code..."
          emptyMessage="No code found"
          disabled={isPending || isLoadingOptions || !companyId}
        />
      </Field>
    </>
  )
}
