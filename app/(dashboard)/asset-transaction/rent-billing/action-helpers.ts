import { headers } from "next/headers"
import { db } from "@/drizzle/db"
import {
  assetDatas,
  companies,
  rentAssetDetails,
  rentAssets,
  rentInvoiceEvents,
  rentInvoiceItems,
  rentInvoicePayments,
  rentInvoices,
} from "@/drizzle/schema"
import { authorizeAction } from "@/lib/auth/permission"
import {
  invoiceCancelSchema,
  invoiceDraftSchema,
  invoiceIdSchema,
  invoicePaymentSchema,
  invoicePeriodSchema,
  invoiceTotals,
} from "@/lib/formSchemas/rent-billing-schema"
export const listPath = "/asset-transaction/rent-billing"
export const editPermission = "rent-billing:edit"

export async function requestIp() {
  const requestHeaders = await headers()
  return (
    requestHeaders.get("x-real-ip") ??
    requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    null
  )
}

export async function logEvent(
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
  input: {
    invoiceId: string
    action: string
    userId: string
    ipAddress: string | null
    detail?: Record<string, unknown>
  }
) {
  await tx.insert(rentInvoiceEvents).values({
    invoiceId: input.invoiceId,
    action: input.action,
    detail: input.detail ?? {},
    ipAddress: input.ipAddress,
    createdBy: input.userId,
  })
}

export function resultMessage(error: unknown, fallback: string) {
  if (error instanceof Error && error.message.startsWith("Invoice ")) {
    return { success: false as const, message: error.message }
  }
  return { success: false as const, message: fallback }
}
