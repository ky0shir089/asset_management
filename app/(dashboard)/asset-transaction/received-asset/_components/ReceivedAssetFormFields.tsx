"use client"

import type {
  outletOptionType,
  purchaseOrderDetailOptionForReceiveType,
} from "@/data/select"
import { useMemo } from "react"
import type { PhotoGroup } from "./AssetItemFieldsSection"
import { AssetItemFieldsSection } from "./AssetItemFieldsSection"
import { ReceiveInfoSection } from "./ReceiveInfoSection"
import { SelectedPoLineSummary } from "./SelectedPoLineSummary"

interface ReceivedAssetFormFieldsProps {
  poDetails: purchaseOrderDetailOptionForReceiveType[]
  outlets: outletOptionType[]
  selectedPoId: string
  selectedPoDetailId: string
  selectedOutletId: string
  condition: string
  receivedQuantity: number
  photoGroups: PhotoGroup[]
  serialNumbers: string[]
  aktivas: string[]
  maxPhotoFileSizeMb: number
  onPurchaseOrderChange: (value: string) => void
  onPoDetailChange: (value: string) => void
  onOutletChange: (value: string) => void
  onConditionChange: (value: string) => void
  onQuantityChange: (e: React.ChangeEvent<HTMLInputElement>) => void
  onSerialNumberChange: (index: number, value: string) => void
  onAktivaChange: (index: number, value: string) => void
  onFileChange: (index: number, e: React.ChangeEvent<HTMLInputElement>) => void
}

const conditionItems = [
  { label: "BARU dan BAIK", value: "BARU dan BAIK" },
  { label: "BARU dan RUSAK", value: "BARU dan RUSAK" },
  { label: "BEKAS dan BAIK", value: "BEKAS dan BAIK" },
  { label: "BEKAS dan RUSAK", value: "BEKAS dan RUSAK" },
]

export function ReceivedAssetFormFields({
  poDetails,
  outlets,
  selectedPoId,
  selectedPoDetailId,
  selectedOutletId,
  condition,
  receivedQuantity,
  photoGroups,
  serialNumbers,
  aktivas,
  maxPhotoFileSizeMb,
  onPurchaseOrderChange,
  onPoDetailChange,
  onOutletChange,
  onConditionChange,
  onQuantityChange,
  onSerialNumberChange,
  onAktivaChange,
  onFileChange,
}: ReceivedAssetFormFieldsProps) {
  const purchaseOrderItems = useMemo(() => {
    const purchaseOrders = new Map<string, { label: string; value: string }>()

    for (const detail of poDetails) {
      if (!purchaseOrders.has(detail.poId)) {
        purchaseOrders.set(detail.poId, {
          label: detail.poNo,
          value: detail.poId,
        })
      }
    }

    return [...purchaseOrders.values()]
  }, [poDetails])

  const filteredPoDetails = useMemo(
    () => poDetails.filter((detail) => detail.poId === selectedPoId),
    [poDetails, selectedPoId]
  )
  const selectedPoDetail = poDetails.find((detail) => detail.id === selectedPoDetailId)
  const filteredOutlets = useMemo(
    () =>
      selectedPoDetail
        ? outlets.filter((outlet) => outlet.branch.company.id === selectedPoDetail.company.id)
        : [],
    [selectedPoDetail, outlets]
  )

  return (
    <>
      <ReceiveInfoSection
        selectedPoId={selectedPoId}
        selectedPoDetailId={selectedPoDetailId}
        selectedOutletId={selectedOutletId}
        condition={condition}
        receivedQuantity={receivedQuantity}
        maxReceivableQuantity={selectedPoDetail?.remainingQuantity ?? 1}
        purchaseOrderItems={purchaseOrderItems}
        poDetailItems={filteredPoDetails.map((detail) => ({
          label: detail.assetCode?.name ?? "No asset name",
          value: detail.id,
        }))}
        outletItems={filteredOutlets.map((outlet) => ({
          label: `${outlet.name} (${outlet.outletId})`,
          value: outlet.id,
        }))}
        conditionItems={conditionItems}
        selectedPoDetail={selectedPoDetail}
        onPurchaseOrderChange={onPurchaseOrderChange}
        onPoDetailChange={onPoDetailChange}
        onOutletChange={onOutletChange}
        onConditionChange={onConditionChange}
        onQuantityChange={onQuantityChange}
      />

      {selectedPoDetail && <SelectedPoLineSummary selectedPoDetail={selectedPoDetail} />}

      <AssetItemFieldsSection
        selectedPoDetailId={selectedPoDetailId}
        photoGroups={photoGroups}
        serialNumbers={serialNumbers}
        aktivas={aktivas}
        maxPhotoFileSizeMb={maxPhotoFileSizeMb}
        hasSelectedPoDetail={!!selectedPoDetail}
        onSerialNumberChange={onSerialNumberChange}
        onAktivaChange={onAktivaChange}
        onFileChange={onFileChange}
      />
    </>
  )
}
