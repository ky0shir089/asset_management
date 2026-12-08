"use server"

import { requestIp, logEvent, resultMessage, editPermission, listPath } from "./action-helpers"
import { eq, sql } from "drizzle-orm"
import { revalidatePath } from "next/cache"
import { requireUser } from "@/data/require-user"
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

export async function rentInvoiceCancel(input: unknown) {
  const user = await requireUser()
  const permission = await authorizeAction(editPermission)
  if (!permission.authorized) return permission.response
  const validation = invoiceCancelSchema.safeParse(input)
  if (!validation.success)
    return resultMessage(validation.error, "Invalid cancellation")
  const { invoiceId, reason } = validation.data
  const ipAddress = await requestIp()
  try {
    await db.transaction(async (tx) => {
      const [invoice] = await tx
        .select({ status: rentInvoices.status, total: rentInvoices.total })
        .from(rentInvoices)
        .where(eq(rentInvoices.id, invoiceId))
        .for("update")
      if (
        !invoice ||
        (invoice.status !== "DRAFT" && invoice.status !== "ISSUED")
      )
        throw new Error("Invoice cannot be cancelled")
      const [payment] = await tx
        .select({
          paid: sql<number>`coalesce(sum(${rentInvoicePayments.amount}), 0)`.mapWith(
            Number
          ),
        })
        .from(rentInvoicePayments)
        .where(eq(rentInvoicePayments.invoiceId, invoiceId))
      if (Number(payment.paid) > 0)
        throw new Error("Invoices with recorded payments cannot be cancelled")
      await tx
        .update(rentInvoices)
        .set({
          status: "CANCELLED",
          cancelledAt: new Date(),
          cancelReason: reason,
          updatedBy: user.id,
        })
        .where(eq(rentInvoices.id, invoiceId))
      await logEvent(tx, {
        invoiceId,
        action: "CANCEL_INVOICE",
        userId: user.id,
        ipAddress,
        detail: { reason, total: invoice.total },
      })
    })
    revalidatePath(listPath)
    revalidatePath(`${listPath}/${invoiceId}`)
    return { success: true as const, message: "Invoice cancelled" }
  } catch (error) {
    return resultMessage(error, "Failed to cancel invoice")
  }
}
