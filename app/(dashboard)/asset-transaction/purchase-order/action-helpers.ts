import {
  MAX_PO_ATTACHMENT_SIZE_BYTES,
  MAX_PO_ATTACHMENT_SIZE_MB,
} from "@/lib/upload-constants"

export {
  getPurchaseOrderPeriod,
  generatePurchaseOrderNumber,
  syncPrPoStatus,
  validatePurchaseOrderPayload,
} from "./purchase-order-validation"

export function getPurchaseOrderAttachments(formData: FormData) {
  const entries = formData.getAll("attachments")
  const files = entries.filter(
    (entry): entry is File => entry instanceof File && entry.size > 0
  )
  if (files.length !== entries.length) {
    return { success: false as const, message: "Invalid attachment" }
  }
  if (files.some((file) => file.name.length > 255)) {
    return {
      success: false as const,
      message: "Filename cannot exceed 255 characters",
    }
  }
  if (
    files.some(
      (file) =>
        file.type !== "application/pdf" ||
        !file.name.toLowerCase().endsWith(".pdf")
    )
  ) {
    return { success: false as const, message: "Attachment must be a PDF" }
  }
  if (files.some((file) => file.size > MAX_PO_ATTACHMENT_SIZE_BYTES)) {
    return {
      success: false as const,
      message: `Each attachment must be no larger than ${MAX_PO_ATTACHMENT_SIZE_MB} MB`,
    }
  }
  if (files.reduce((total, file) => total + file.size, 0) > 100 * 1024 * 1024) {
    return {
      success: false as const,
      message: "Combined attachments exceed 100 MB limit",
    }
  }

  return { success: true as const, files }
}
