"use server"

import { requestIp, logEvent, resultMessage, editPermission, listPath } from "./action-helpers"
import { eq, sql } from "drizzle-orm"
import { revalidatePath } from "next/cache"
import { cleanupRentPaymentProof, saveRentPaymentProof } from "@/lib/local-upload"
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

export async function rentInvoiceRecordPayment(input: FormData) {
  const user = await requireUser()
  const permission = await authorizeAction(editPermission)
  if (!permission.authorized) return permission.response
  const proofEntry = input.get("proof")
  const validation = invoicePaymentSchema.safeParse({
    invoiceId: input.get("invoiceId"),
    paidAt: input.get("paidAt"),
    method: input.get("method"),
    amount: input.get("amount"),
    reference: input.get("reference") ?? "",
    proof:
      proofEntry instanceof File && proofEntry.size > 0
        ? proofEntry
        : undefined,
  })
  if (!validation.success)
    return resultMessage(validation.error, "Invalid payment")
  const data = validation.data
  let proofPathToCleanup: string | null = null
  const ipAddress = await requestIp()
  try {
    await db.transaction(async (tx) => {
      const [invoice] = await tx
        .select({ status: rentInvoices.status, total: rentInvoices.total })
        .from(rentInvoices)
        .where(eq(rentInvoices.id, data.invoiceId))
        .for("update")
      if (!invoice || invoice.status !== "ISSUED")
        throw new Error("Only issued invoices can receive payments")
      const [payment] = await tx
        .select({
          paid: sql<number>`coalesce(sum(${rentInvoicePayments.amount}), 0)`.mapWith(
            Number
          ),
        })
        .from(rentInvoicePayments)
        .where(eq(rentInvoicePayments.invoiceId, data.invoiceId))
      const balance = invoice.total - Number(payment.paid)
      if (data.amount > balance)
        throw new Error("Payment exceeds outstanding balance")
      const [createdPayment] = await tx
        .insert(rentInvoicePayments)
        .values({
          invoiceId: data.invoiceId,
          paidAt: data.paidAt,
          method: data.method,
          amount: data.amount,
          reference: data.reference || null,
          createdBy: user.id,
        })
        .returning({
          id: rentInvoicePayments.id,
          createdAt: rentInvoicePayments.createdAt,
        })
      if (data.proof) {
        const proof = await saveRentPaymentProof(
          createdPayment.id,
          createdPayment.createdAt,
          data.proof
        )
        proofPathToCleanup = proof.path
        await tx
          .update(rentInvoicePayments)
          .set({ proofName: proof.name, proofPath: proof.path })
          .where(eq(rentInvoicePayments.id, createdPayment.id))
      }
      await logEvent(tx, {
        invoiceId: data.invoiceId,
        action: "RECORD_PAYMENT",
        userId: user.id,
        ipAddress,
        detail: {
          amount: data.amount,
          method: data.method,
          reference: data.reference ?? null,
        },
      })
    })
    revalidatePath(listPath)
    revalidatePath(`${listPath}/${data.invoiceId}`)
    revalidatePath("/asset/list-asset")
    return { success: true as const, message: "Payment recorded" }
  } catch (error) {
    if (proofPathToCleanup) {
      await cleanupRentPaymentProof(proofPathToCleanup).catch(() => {})
    }
    return resultMessage(error, "Failed to record payment")
  }
}
