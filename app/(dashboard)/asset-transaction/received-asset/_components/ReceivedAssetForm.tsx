"use client"

import type {
  outletOptionType,
  purchaseOrderDetailOptionForReceiveType,
} from "@/data/select"
import { useRouter } from "next/navigation"
import { useState, useTransition } from "react"
import { toast } from "sonner"
import type { PhotoGroup } from "./AssetItemFieldsSection"
import { useReceivedAssetSubmit } from "./useReceivedAssetSubmit"
import { ReceivedAssetFormActions } from "./ReceivedAssetFormActions"
import { ReceivedAssetFormFields } from "./ReceivedAssetFormFields"

const MAX_PHOTO_FILE_SIZE_MB = 1
const MAX_PHOTO_FILE_SIZE_BYTES = MAX_PHOTO_FILE_SIZE_MB * 1024 * 1024

function createEmptyPhotoGroups(count: number): PhotoGroup[] {
  return Array.from({ length: count }, () => ({
    files: [],
    oversizedFileNames: [],
  }))
}

function createEmptySerialNumbers(count: number): string[] {
  return Array.from({ length: count }, () => "")
}

interface ReceivedAssetFormProps {
  poDetails: purchaseOrderDetailOptionForReceiveType[]
  outlets: outletOptionType[]
}

export default function ReceivedAssetForm({
  poDetails,
  outlets,
}: ReceivedAssetFormProps) {
  const [isPending, startTransition] = useTransition()
  const router = useRouter()

  const [selectedPoId, setSelectedPoId] = useState("")
  const [selectedPoDetailId, setSelectedPoDetailId] = useState("")
  const [selectedOutletId, setSelectedOutletId] = useState("")
  const [condition, setCondition] = useState("BARU dan BAIK")
  const [receivedQuantity, setReceivedQuantity] = useState(1)
  const [photoGroups, setPhotoGroups] = useState<PhotoGroup[]>(
    createEmptyPhotoGroups(1)
  )
  const [serialNumbers, setSerialNumbers] = useState<string[]>(
    createEmptySerialNumbers(1)
  )
  const [aktivas, setAktivas] = useState<string[]>(createEmptySerialNumbers(1))

  const hasOversizedFiles = photoGroups.some(
    (group) => group.oversizedFileNames.length > 0
  )

  function resetAssetFields() {
    setReceivedQuantity(1)
    setPhotoGroups(createEmptyPhotoGroups(1))
    setSerialNumbers(createEmptySerialNumbers(1))
    setAktivas(createEmptySerialNumbers(1))
  }

  function handlePurchaseOrderChange(value: string) {
    setSelectedPoId(value)
    setSelectedPoDetailId("")
    setSelectedOutletId("")
    resetAssetFields()
  }

  function handlePoDetailChange(value: string) {
    setSelectedPoDetailId(value)
    setSelectedOutletId("")
    resetAssetFields()
  }

  function handleReceivedQuantityChange(
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const selectedPoDetail = poDetails.find(
      (detail) => detail.id === selectedPoDetailId
    )
    const maxReceivableQuantity = selectedPoDetail?.remainingQuantity ?? 1
    const parsedValue = Number(e.target.value)
    const nextQuantity = Number.isFinite(parsedValue)
      ? Math.min(Math.max(Math.trunc(parsedValue), 1), maxReceivableQuantity)
      : 1

    setReceivedQuantity(nextQuantity)
    setPhotoGroups((current) =>
      Array.from(
        { length: nextQuantity },
        (_, index) => current[index] ?? { files: [], oversizedFileNames: [] }
      )
    )
    setSerialNumbers((current) =>
      Array.from({ length: nextQuantity }, (_, index) => current[index] ?? "")
    )
    setAktivas((current) =>
      Array.from({ length: nextQuantity }, (_, index) => current[index] ?? "")
    )
  }

  const handleSubmit = useReceivedAssetSubmit({
    poDetails,
    outlets,
    selectedPoId,
    selectedPoDetailId,
    selectedOutletId,
    condition,
    receivedQuantity,
    serialNumbers,
    aktivas,
    photoGroups,
    hasOversizedFiles,
    startTransition,
    onSuccess: () => router.push("/asset-transaction/received-asset"),
  })

  function handleSerialNumberChange(index: number, value: string) {
    setSerialNumbers((current) =>
      current.map((item, i) => (i === index ? value : item))
    )
  }

  function handleAktivaChange(index: number, value: string) {
    setAktivas((current) =>
      current.map((item, i) => (i === index ? value : item))
    )
  }

  function handleFileChange(
    groupIndex: number,
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const files = Array.from(e.target.files ?? [])
    const oversizedFileNames = files
      .filter((file) => file.size > MAX_PHOTO_FILE_SIZE_BYTES)
      .map((file) => file.name)

    if (oversizedFileNames.length > 0) {
      toast.error(
        `File "${oversizedFileNames[0]}" exceeds ${MAX_PHOTO_FILE_SIZE_MB} MB limit`
      )
    }

    setPhotoGroups((current) =>
      current.map((group, index) =>
        index === groupIndex ? { files, oversizedFileNames } : group
      )
    )
  }

  return (
    <form id="form" onSubmit={handleSubmit} className="flex flex-col gap-8">
      <ReceivedAssetFormFields
        poDetails={poDetails}
        outlets={outlets}
        selectedPoId={selectedPoId}
        selectedPoDetailId={selectedPoDetailId}
        selectedOutletId={selectedOutletId}
        condition={condition}
        receivedQuantity={receivedQuantity}
        photoGroups={photoGroups}
        serialNumbers={serialNumbers}
        aktivas={aktivas}
        maxPhotoFileSizeMb={MAX_PHOTO_FILE_SIZE_MB}
        onPurchaseOrderChange={handlePurchaseOrderChange}
        onPoDetailChange={handlePoDetailChange}
        onOutletChange={setSelectedOutletId}
        onConditionChange={setCondition}
        onQuantityChange={handleReceivedQuantityChange}
        onSerialNumberChange={handleSerialNumberChange}
        onAktivaChange={handleAktivaChange}
        onFileChange={handleFileChange}
      />
      <ReceivedAssetFormActions
        isPending={isPending}
        hasOversizedFiles={hasOversizedFiles}
        onCancel={() => router.push("/asset-transaction/received-asset")}
      />
    </form>
  )
}
