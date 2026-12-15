"use client"

import AssetLeasePhotoInput from "@/components/asset-lease-photo-input"
import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldLegend, FieldSet } from "@/components/ui/field"
import { type SearchableSelectOption } from "@/components/ui/searchable-select"
import type { assetLeaseSchemaType } from "@/lib/formSchemas/asset-lease-schema"
import { Trash2 } from "lucide-react"
import { useRef, useState, useTransition } from "react"
import {
  Controller,
  type Control,
  type FieldErrors,
  type UseFormSetValue,
  type UseFormTrigger,
} from "react-hook-form"
import { toast } from "sonner"
import { getAssetCodes, getAssets } from "../action"
import AssetLeaseDetailFields from "./AssetLeaseDetailFields"
import AssetLeaseSelectedAsset from "./AssetLeaseSelectedAsset"

interface Props {
  index: number
  control: Control<assetLeaseSchemaType>
  errors: FieldErrors<assetLeaseSchemaType>
  trigger: UseFormTrigger<assetLeaseSchemaType>
  setValue: UseFormSetValue<assetLeaseSchemaType>
  categoryItems: SearchableSelectOption[]
  removeDetail: () => void
  canRemove: boolean
}
type Asset = {
  id: string
  nomorAssets: string
  condition: string
  specifications: Array<{ name: string; value: string | null }>
}

export default function AssetLeaseDetailSection({
  index,
  control,
  errors,
  trigger,
  setValue,
  categoryItems,
  removeDetail,
  canRemove,
}: Props) {
  const detailErrors = errors.details?.[index]
  const [categoryId, setCategoryId] = useState("")
  const [codeId, setCodeId] = useState("")
  const [codeItems, setCodeItems] = useState<
    Array<SearchableSelectOption & { defaultAmount: number | null }>
  >([])
  const [assets, setAssets] = useState<Asset[]>([])
  const [selectedAsset, setSelectedAsset] = useState<Asset | null>(null)
  const [, startCodeTransition] = useTransition()
  const [, startAssetTransition] = useTransition()
  const [isLoadingCodes, setIsLoadingCodes] = useState(false)
  const [isLoadingAssets, setIsLoadingAssets] = useState(false)
  const codeRequestId = useRef(0)
  const assetRequestId = useRef(0)
  const assetItems = assets.map(({ id, nomorAssets }) => ({
    value: id,
    label: nomorAssets,
  }))

  function selectCategory(value: string, onChange: (value: string) => void) {
    setCategoryId(value)
    setCodeId("")
    setCodeItems([])
    setAssets([])
    setSelectedAsset(null)
    onChange("")
    const requestId = ++codeRequestId.current
    ++assetRequestId.current
    setIsLoadingCodes(true)
    setIsLoadingAssets(false)
    startCodeTransition(async () => {
      try {
        const result = await getAssetCodes(value)
        if (requestId !== codeRequestId.current) return
        if (!result.success) {
          toast.error(result.message)
          return
        }
        setCodeItems(
          result.data.map(({ id, code, name, defaultAmount }) => ({
            value: id,
            label: `${code} - ${name}`,
            defaultAmount,
          }))
        )
      } catch (error) {
        if (requestId === codeRequestId.current)
          toast.error(
            error instanceof Error ? error.message : "Something went wrong"
          )
      } finally {
        if (requestId === codeRequestId.current) setIsLoadingCodes(false)
      }
    })
  }
  function selectCode(value: string, onChange: (value: string) => void) {
    setCodeId(value)
    setValue(
      `details.${index}.amount`,
      codeItems.find((item) => item.value === value)?.defaultAmount ?? 0
    )
    setAssets([])
    setSelectedAsset(null)
    onChange("")
    const requestId = ++assetRequestId.current
    setIsLoadingAssets(true)
    startAssetTransition(async () => {
      try {
        const result = await getAssets(value)
        if (requestId !== assetRequestId.current) return
        if (!result.success) {
          toast.error(result.message)
          return
        }
        setAssets(result.data)
      } catch (error) {
        if (requestId === assetRequestId.current)
          toast.error(
            error instanceof Error ? error.message : "Something went wrong"
          )
      } finally {
        if (requestId === assetRequestId.current) setIsLoadingAssets(false)
      }
    })
  }

  return (
    <FieldSet className="relative rounded-md border p-4">
      <FieldLegend className="mb-3 text-sm">Item {index + 1}</FieldLegend>
      <Button
        type="button"
        variant="destructive"
        size="icon-sm"
        className="absolute top-4 right-4"
        onClick={removeDetail}
        disabled={!canRemove}
        aria-label={`Remove detail ${index + 1}`}
      >
        <Trash2 aria-hidden="true" />
      </Button>
      <Controller
        name={`details.${index}.assetId`}
        control={control}
        render={({ field, fieldState }) => (
          <AssetLeaseDetailFields
            index={index}
            control={control}
            categoryItems={categoryItems}
            categoryId={categoryId}
            codeId={codeId}
            codeItems={codeItems}
            assetItems={assetItems}
            isLoadingCodes={isLoadingCodes}
            isLoadingAssets={isLoadingAssets}
            field={field}
            fieldState={fieldState}
            amountError={detailErrors?.amount}
            assetError={detailErrors?.assetId}
            onCategoryChange={(value) => selectCategory(value, field.onChange)}
            onCodeChange={(value) => selectCode(value, field.onChange)}
            onAssetChange={(value) => {
              field.onChange(value)
              setSelectedAsset(
                assets.find((asset) => asset.id === value) ?? null
              )
              void trigger("details")
              void trigger(`details.${index}.assetId`)
            }}
          />
        )}
      />
      {selectedAsset && (
        <AssetLeaseSelectedAsset index={index} asset={selectedAsset} />
      )}
      <Controller
        name={`details.${index}.photos`}
        control={control}
        render={({ field, fieldState }) => (
          <Field className="mt-4" data-invalid={fieldState.invalid}>
            <label htmlFor={`photos-${index}`} className="text-sm font-medium">
              Before lease photos
            </label>
            <p
              id={`photos-${index}-description`}
              className="text-sm text-muted-foreground"
            >
              Required. Capture asset condition before this lease. Upload 1-10
              JPEG, PNG, or WebP files, maximum 1 MB each.
            </p>
            <AssetLeasePhotoInput
              id={`photos-${index}`}
              files={field.value}
              dropzoneRef={field.ref}
              describedBy={`photos-${index}-description photos-${index}-error`}
              onChange={(files) => {
                field.onChange(files)
                void trigger(`details.${index}.photos`)
              }}
            />
            <FieldError
              id={`photos-${index}-error`}
              errors={[detailErrors?.photos]}
            />
          </Field>
        )}
      />
    </FieldSet>
  )
}
