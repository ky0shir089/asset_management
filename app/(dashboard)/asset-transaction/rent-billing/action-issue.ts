"use server"

import { requestIp, logEvent, resultMessage, editPermission, listPath } from "./action-helpers"
import { and, eq, sql } from "drizzle-orm"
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

export async function rentInvoiceIssue(invoiceId: string) {
  const user = await requireUser()
  const permission = await authorizeAction(editPermission)
  if (!permission.authorized) return permission.response
  if (!invoiceIdSchema.safeParse(invoiceId).success)
    return { success: false as const, message: "Invoice not found" }
  const ipAddress = await requestIp()
  try {
    await db.transaction(async (tx) => {
      const [invoice] = await tx
        .select()
        .from(rentInvoices)
        .where(eq(rentInvoices.id, invoiceId))
        .for("update")
      if (!invoice || invoice.status !== "DRAFT")
        throw new Error("Only draft invoices can be issued")
      const items = await tx
        .select({
          quantity: rentInvoiceItems.quantity,
          unitAmount: rentInvoiceItems.unitAmount,
        })
        .from(rentInvoiceItems)
        .where(eq(rentInvoiceItems.invoiceId, invoiceId))
      if (!items.length) throw new Error("Cannot issue an empty invoice")
      const totals = invoiceTotals(
        items,
        invoice.vatRate,
        invoice.withholdingRate,
        invoice.depositDeduction
      )
      const issueYear = new Date().getFullYear()
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtext(${`rent-invoice-sequence:${issueYear}`}))`
      )
      const [sequenceRow] = await tx
        .select({
          sequence:
            sql<number>`coalesce(max(substring(${rentInvoices.invoiceNo} from '/([0-9]+)$')::integer), 0) + 1`.mapWith(
              Number
            ),
        })
        .from(rentInvoices)
        .where(sql`${rentInvoices.invoiceNo} like ${`INV/${issueYear}/%`}`)
      if (sequenceRow.sequence > 99_999)
        throw new Error("Invoice number capacity reached for this year")
      const invoiceNo = `INV/${issueYear}/${String(sequenceRow.sequence).padStart(5, "0")}`
      const [issued] = await tx
        .update(rentInvoices)
        .set({
          invoiceNo,
          status: "ISSUED",
          issuedAt: new Date(),
          subtotal: totals.subtotal,
          vatAmount: totals.vatAmount,
          withholdingAmount: totals.withholdingAmount,
          total: totals.total,
          updatedBy: user.id,
        })
        .where(
          and(eq(rentInvoices.id, invoiceId), eq(rentInvoices.status, "DRAFT"))
        )
        .returning({ id: rentInvoices.id })
      if (!issued) throw new Error("Invoice was already changed")
      await logEvent(tx, {
        invoiceId,
        action: "ISSUE_INVOICE",
        userId: user.id,
        ipAddress,
        detail: { invoiceNo, total: totals.total },
      })
    })
    revalidatePath(listPath)
    revalidatePath(`${listPath}/${invoiceId}`)
    return { success: true as const, message: "Invoice issued" }
  } catch (error) {
    return resultMessage(error, "Failed to issue invoice")
  }
}
