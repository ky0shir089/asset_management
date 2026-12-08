"use client"

import { Button } from "@/components/ui/button"
import { Field } from "@/components/ui/field"
import { LoadingSwap } from "@/components/ui/loading-swap"
import type { purchaseRequestShowType } from "@/data/purchase-request"
import type {
  assetCategoryOptionType,
  assetCodeOptionType,
  assetSpecOptionType,
  assetSpecValueOptionType,
  companyOptionType,
} from "@/data/select"
import {
  purchaseRequestSchema,
  purchaseRequestSchemaType,
} from "@/lib/formSchemas/purchase-request-schema"
import { zodResolver } from "@hookform/resolvers/zod"
import { useRouter } from "next/navigation"
import { useTransition } from "react"
import { useFieldArray, useForm, useWatch } from "react-hook-form"
import { toast } from "sonner"
import { purchaseRequestStore, purchaseRequestUpdate } from "../action"
import PurchaseRequestAssetsSection from "./PurchaseRequestAssetsSection"
import PurchaseRequestRequestInfo from "./PurchaseRequestRequestInfo"

interface PurchaseRequestFormProps {
  data?: purchaseRequestShowType
  companies: companyOptionType[]
  categories: assetCategoryOptionType[]
  codes: assetCodeOptionType[]
  specs: assetSpecOptionType[]
  specValues: assetSpecValueOptionType[]
}

function getToday() {
  return new Date().toISOString().split("T")[0]
}

export default function PurchaseRequestForm({
  data,
  companies,
  categories,
  codes,
  specs,
  specValues,
}: PurchaseRequestFormProps) {
  const [isPending, startTransition] = useTransition()
  const router = useRouter()
  const companyItems = companies.map((company) => ({
    label: company.code,
    value: company.id,
  }))
  const categoryItems = categories.map((category) => ({
    label: category.name,
    value: category.id,
  }))

  function buildDetailSpecifications(
    assetCodeId: string,
    existingSpecifications: {
      id?: string
      specId: string
      specValue: string | null
    }[] = []
  ) {
    const existingBySpecId = new Map(
      existingSpecifications.map((spec) => [spec.specId, spec])
    )

    return specs
      .filter((spec) => spec.codeId === assetCodeId)
      .map((spec) => {
        const existing = existingBySpecId.get(spec.id)
        return {
          id: existing?.id,
          specId: spec.id,
          specValue: existing?.specValue ?? "",
        }
      })
  }

  const form = useForm<purchaseRequestSchemaType>({
    resolver: zodResolver(purchaseRequestSchema),
    defaultValues: {
      date: data?.date ?? getToday(),
      companyId: data?.companyId ?? "",
      assetCategoryId: data?.assetCategoryId ?? "",
      description: data?.description ?? "",
      details: data?.details?.length
        ? data.details.map((detail) => ({
            id: detail.id,
            assetCodeId: detail.assetCodeId,
            price: detail.price ?? 0,
            quantity: detail.quantity ?? 0,
            specifications: buildDetailSpecifications(
              detail.assetCodeId,
              detail.specifications ?? []
            ),
          }))
        : [{ assetCodeId: "", price: 0, quantity: 1, specifications: [] }],
    },
  })

  const selectedAssetCategoryId = useWatch({
    control: form.control,
    name: "assetCategoryId",
  })
  const filteredCodes = selectedAssetCategoryId
    ? codes.filter((code) => code.categoryId === selectedAssetCategoryId)
    : []
  const codeItems = filteredCodes.map((code) => ({
    label: `${code.code} - ${code.name}`,
    value: code.id,
  }))
  const filteredSpecs = specs.filter((spec) =>
    filteredCodes.some((code) => code.id === spec.codeId)
  )
  const {
    fields: detailFields,
    append: appendDetail,
    remove: removeDetail,
  } = useFieldArray({
    control: form.control,
    name: "details",
    keyName: "fieldId",
  })

  function clearDetailAssetCodes() {
    const details = form.getValues("details")
    form.setValue(
      "details",
      details.map((detail) => ({ ...detail, assetCodeId: "", specifications: [] })),
      { shouldDirty: true, shouldValidate: true }
    )
  }

  function onSubmit(values: purchaseRequestSchemaType) {
    startTransition(async () => {
      const result = data?.id
        ? await purchaseRequestUpdate(data.id, values)
        : await purchaseRequestStore(values)

      if (result.success) {
        toast.success(result.message)
        router.push("/asset-transaction/purchase-request")
      } else {
        toast.error(result.message)
      }
    })
  }

  return (
    <form
      id="form"
      onSubmit={form.handleSubmit(onSubmit)}
      className="flex flex-col gap-8"
    >
      <PurchaseRequestRequestInfo
        control={form.control}
        companies={companyItems}
        categories={categoryItems}
        hasCompanies={Boolean(companies.length)}
        hasCategories={Boolean(categories.length)}
        onCategoryChange={clearDetailAssetCodes}
      />

      <PurchaseRequestAssetsSection
        control={form.control}
        codes={filteredCodes}
        specs={filteredSpecs}
        specValues={specValues}
        codeItems={codeItems}
        selectedAssetCategoryId={selectedAssetCategoryId}
        fields={detailFields}
        append={appendDetail}
        remove={removeDetail}
        errors={form.formState.errors}
      />
      <Field>
        <Button type="submit" id="form" disabled={isPending}>
          <LoadingSwap isLoading={isPending}>
            {data?.id ? "Update" : "Create"}
          </LoadingSwap>
        </Button>
      </Field>
    </form>
  )
}
