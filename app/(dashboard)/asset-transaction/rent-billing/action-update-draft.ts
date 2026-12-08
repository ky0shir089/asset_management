"use server"

import { requireUser } from "@/data/require-user"
import { db } from "@/drizzle/db"
import { rentInvoiceItems, rentInvoices } from "@/drizzle/schema"
import { authorizeAction } from "@/lib/auth/permission"
import {
  invoiceDraftSchema,
  invoiceIdSchema,
  invoiceTotals,
} from "@/lib/formSchemas/rent-billing-schema"
import { eq } from "drizzle-orm"
import { revalidatePath } from "next/cache"
import {
  editPermission,
  listPath,
  logEvent,
  requestIp,
  resultMessage,
} from "./action-helpers"
import { validateAndBuildDraftItems } from "./action-update-draft-helpers"

export async function rentInvoiceUpdateDraft(
  invoiceId: string,
  input: unknown
) {
  const user = await requireUser()
  const permission = await authorizeAction(editPermission)
  if (!permission.authorized) return permission.response
  if (!invoiceIdSchema.safeParse(invoiceId).success)
    return { success: false as const, message: "Invoice not found" }
  const validation = invoiceDraftSchema.safeParse(input)
  if (!validation.success)
    return resultMessage(validation.error, "Invalid invoice data")
  const data = validation.data
  const ipAddress = await requestIp()

  try {
    await db.transaction(async (tx) => {
      const [invoice] = await tx
        .select({
          id: rentInvoices.id,
          companyId: rentInvoices.companyId,
          periodStart: rentInvoices.periodStart,
          periodEnd: rentInvoices.periodEnd,
          status: rentInvoices.status,
        })
        .from(rentInvoices)
        .where(eq(rentInvoices.id, invoiceId))
        .for("update")
      if (!invoice || invoice.status !== "DRAFT")
        throw new Error("Only draft invoices can be edited")

      const items = await validateAndBuildDraftItems(tx, invoice, data)
      const totals = invoiceTotals(
        items,
        data.vatRate,
        data.withholdingRate,
        data.depositDeduction
      )
      await tx
        .delete(rentInvoiceItems)
        .where(eq(rentInvoiceItems.invoiceId, invoiceId))
      await tx.insert(rentInvoiceItems).values(items)
      await tx
        .update(rentInvoices)
        .set({
          note: data.note || null,
          dueDate: data.dueDate,
          vatRate: data.vatRate,
          vatAmount: totals.vatAmount,
          withholdingRate: data.withholdingRate,
          withholdingAmount: totals.withholdingAmount,
          depositDeduction: totals.depositDeduction,
          subtotal: totals.subtotal,
          total: totals.total,
          updatedBy: user.id,
        })
        .where(eq(rentInvoices.id, invoiceId))
      await logEvent(tx, {
        invoiceId,
        action: "UPDATE_DRAFT",
        userId: user.id,
        ipAddress,
        detail: { itemCount: items.length, total: totals.total },
      })
    })
    revalidatePath(`${listPath}/${invoiceId}`)
    revalidatePath(listPath)
    return { success: true as const, message: "Draft invoice saved" }
  } catch (error) {
    return resultMessage(error, "Failed to save draft invoice")
  }
}
