import type {
  outletOptionType,
  purchaseOrderDetailOptionForReceiveType,
} from "@/data/select"
import { toast } from "sonner"
import { receivedAssetStore } from "../action"
import type { PhotoGroup } from "./AssetItemFieldsSection"

interface ReceivedAssetSubmitOptions {
  poDetails: purchaseOrderDetailOptionForReceiveType[]
  outlets: outletOptionType[]
  selectedPoId: string
  selectedPoDetailId: string
  selectedOutletId: string
  condition: string
  receivedQuantity: number
  serialNumbers: string[]
  aktivas: string[]
  photoGroups: PhotoGroup[]
  hasOversizedFiles: boolean
  startTransition: (callback: () => void) => void
  onSuccess: () => void
}

export function useReceivedAssetSubmit({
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
  onSuccess,
}: ReceivedAssetSubmitOptions) {
  return async function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault()

    const selectedPoDetail = poDetails.find(
      (detail) => detail.id === selectedPoDetailId
    )
    const selectedOutletIsValid = selectedOutletId
      ? outlets.some(
          (outlet) =>
            outlet.id === selectedOutletId &&
            outlet.branch.company.id === selectedPoDetail?.company.id
        )
      : false
    const maxReceivableQuantity = selectedPoDetail?.remainingQuantity ?? 1

    if (!selectedPoDetailId) {
      toast.error("Please select a purchase order detail")
      return
    }
    if (!selectedOutletId || !selectedOutletIsValid) {
      toast.error("Please select an outlet")
      return
    }
    if (!Number.isInteger(receivedQuantity) || receivedQuantity < 1) {
      toast.error("Received quantity must be at least 1")
      return
    }
    if (receivedQuantity > maxReceivableQuantity) {
      toast.error(`Only ${maxReceivableQuantity} asset(s) remaining`)
      return
    }
    if (hasOversizedFiles) {
      toast.error("Replace photos over 1 MB before submitting")
      return
    }

    const formData = new FormData()
    formData.set("poId", selectedPoId)
    formData.set("poDetailId", selectedPoDetailId)
    formData.set("outletId", selectedOutletId)
    formData.set("condition", condition)
    formData.set("receivedQuantity", String(receivedQuantity))
    serialNumbers.forEach((sn, index) => {
      if (sn.trim()) formData.set(`serialNumber-${index}`, sn.trim())
    })
    aktivas.forEach((aktiva, index) => {
      if (aktiva.trim()) formData.set(`aktiva-${index}`, aktiva.trim())
    })
    photoGroups.forEach((group, groupIndex) => {
      for (const file of group.files) {
        formData.append(`photos-${groupIndex}`, file)
      }
    })

    startTransition(async () => {
      const result = await receivedAssetStore(formData)
      if (result.success) {
        toast.success(result.message)
        onSuccess()
      } else {
        toast.error(result.message)
      }
    })
  }
}
