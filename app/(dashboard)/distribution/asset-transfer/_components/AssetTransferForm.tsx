"use client"

import { Button } from "@/components/ui/button"
import { Field, FieldGroup } from "@/components/ui/field"
import { LoadingSwap } from "@/components/ui/loading-swap"
import type { assetLeaseCompanyOptionType } from "@/data/select"
import {
  standaloneAssetTransferSchema,
  type standaloneAssetTransferSchemaType,
} from "@/lib/formSchemas/asset-transfer-schema"
import { zodResolver } from "@hookform/resolvers/zod"
import { useRouter } from "next/navigation"
import { useRef, useState, useTransition } from "react"
import { useForm, useWatch } from "react-hook-form"
import { toast } from "sonner"
import {
  getStandaloneTransferOptions,
  standaloneAssetTransferStore,
} from "../action"
import { TransferFields } from "./TransferFields"

type TransferOptions = Extract<
  Awaited<ReturnType<typeof getStandaloneTransferOptions>>,
  { success: true }
>["data"]

function jakartaToday(): string {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  })
  const parts = Object.fromEntries(
    formatter
      .formatToParts(new Date())
      .filter((part) => part.type !== "literal")
      .map((part) => [part.type, part.value])
  )
  return `${parts.year}-${parts.month}-${parts.day}`
}

export default function AssetTransferForm({
  companies,
}: {
  companies: assetLeaseCompanyOptionType[]
}) {
  const router = useRouter()
  const requestId = useRef(0)
  const [options, setOptions] = useState<TransferOptions>({
    assets: [],
    users: [],
    categories: [],
  })
  const [isLoadingOptions, setIsLoadingOptions] = useState(false)
  const [isPending, startTransition] = useTransition()
  const [selectedCategoryId, setSelectedCategoryId] = useState("")
  const [selectedCodeId, setSelectedCodeId] = useState("")
  const form = useForm<standaloneAssetTransferSchemaType>({
    resolver: zodResolver(standaloneAssetTransferSchema),
    defaultValues: {
      companyId: "",
      assetId: "",
      transferDate: jakartaToday(),
      userId: "",
      expectedOutletId: "",
      expectedTransferId: null,
    },
  })
  const companyId = useWatch({ control: form.control, name: "companyId" })

  async function loadOptions(companyId: string) {
    const currentRequest = ++requestId.current
    setOptions({ assets: [], users: [], categories: [] })
    setSelectedCategoryId("")
    setSelectedCodeId("")
    form.setValue("assetId", "")
    form.setValue("userId", "")
    form.setValue("expectedOutletId", "")
    form.setValue("expectedTransferId", null)
    if (!companyId) return

    setIsLoadingOptions(true)
    try {
      const result = await getStandaloneTransferOptions(companyId)
      if (currentRequest !== requestId.current) return
      if (!result.success) {
        toast.error(result.message)
        return
      }
      setOptions(result.data)
    } catch (error) {
      if (currentRequest === requestId.current) {
        toast.error(
          error instanceof Error ? error.message : "Something went wrong"
        )
      }
    } finally {
      if (currentRequest === requestId.current) setIsLoadingOptions(false)
    }
  }

  function onSubmit(values: standaloneAssetTransferSchemaType) {
    startTransition(async () => {
      try {
        const result = await standaloneAssetTransferStore(values)
        if (!result.success) {
          toast.error(result.message)
          return
        }
        toast.success(result.message)
        router.push("/distribution/asset-transfer")
        router.refresh()
      } catch (error) {
        toast.error(
          error instanceof Error ? error.message : "Something went wrong"
        )
      }
    })
  }

  return (
    <form
      onSubmit={form.handleSubmit(onSubmit)}
      className="flex flex-col gap-6"
    >
      <FieldGroup>
        <TransferFields
          control={form.control}
          setValue={form.setValue}
          companies={companies}
          options={options}
          companyId={companyId}
          selectedCategoryId={selectedCategoryId}
          setSelectedCategoryId={setSelectedCategoryId}
          selectedCodeId={selectedCodeId}
          setSelectedCodeId={setSelectedCodeId}
          isLoadingOptions={isLoadingOptions}
          isPending={isPending}
          loadOptions={loadOptions}
        />
      </FieldGroup>
      <Field>
        <Button type="submit" disabled={isPending || isLoadingOptions}>
          <LoadingSwap isLoading={isPending}>Transfer Asset</LoadingSwap>
        </Button>
      </Field>
    </form>
  )
}
