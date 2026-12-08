"use server"

import { requestIp, logEvent, resultMessage, editPermission, listPath } from "./action-helpers"
import { and, asc, eq, gte, isNull, lte, or, sql } from "drizzle-orm"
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

export async function rentInvoiceCreateDraft(formData: FormData) {
  const user = await requireUser()
  const permission = await authorizeAction(editPermission)
  if (!permission.authorized) return permission.response
  const validation = invoicePeriodSchema.safeParse({
    companyId: formData.get("companyId"),
    month: formData.get("month"),
    year: formData.get("year"),
  })
  if (!validation.success)
    return resultMessage(validation.error, "Select company and billing period")
  const { companyId, month, year } = validation.data
  const periodStart = `${year}-${String(month).padStart(2, "0")}-01`
  const periodEnd = new Date(Date.UTC(year, month, 0))
    .toISOString()
    .slice(0, 10)
  const dueDate = new Date(Date.UTC(year, month, 0) + 30 * 86_400_000)
    .toISOString()
    .slice(0, 10)
  const ipAddress = await requestIp()

  try {
    const invoiceId = await db.transaction(async (tx) => {
      const [company] = await tx
        .select({ id: companies.id, name: companies.name })
        .from(companies)
        .where(and(eq(companies.id, companyId), eq(companies.isActive, true)))
        .limit(1)
      if (!company) throw new Error("Company not found")

      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtext(${`rent-billing:${companyId}:${periodStart}`}))`
      )
      const rows = await tx
        .select({
          rentDetailId: rentAssetDetails.id,
          assetId: assetDatas.id,
          assetNumber: assetDatas.nomorAssets,
          rentNo: rentAssets.rentNo,
          dateStart: rentAssetDetails.dateStart,
          dateEnd: rentAssetDetails.dateEnd,
          amount: rentAssetDetails.amount,
        })
        .from(rentAssetDetails)
        .innerJoin(rentAssets, eq(rentAssetDetails.rentAssetId, rentAssets.id))
        .innerJoin(assetDatas, eq(rentAssetDetails.assetId, assetDatas.id))
        .where(
          and(
            eq(rentAssets.companyId, companyId),
            eq(rentAssets.status, "APPROVED"),
            lte(rentAssetDetails.dateStart, periodEnd),
            sql`not exists (
              select 1
              from ${rentInvoiceItems}
              inner join ${rentInvoices}
                on ${rentInvoiceItems.invoiceId} = ${rentInvoices.id}
              where ${rentInvoiceItems.rentDetailId} = ${rentAssetDetails.id}
                and ${rentInvoices.companyId} = ${companyId}
                and ${rentInvoices.periodStart} = ${periodStart}
                and ${rentInvoices.periodEnd} = ${periodEnd}
                and ${rentInvoices.status} <> 'CANCELLED'
            )`,
            or(
              isNull(rentAssetDetails.dateEnd),
              gte(rentAssetDetails.dateEnd, periodStart)
            )
          )
        )
        .orderBy(asc(assetDatas.nomorAssets), asc(rentAssetDetails.id))

      const items = rows.flatMap((row) => {
        if (!row.dateStart) return []
        const start = row.dateStart > periodStart ? row.dateStart : periodStart
        const end =
          row.dateEnd && row.dateEnd < periodEnd ? row.dateEnd : periodEnd
        const activeDays = Math.max(
          0,
          Math.round(
            (Date.parse(`${end}T00:00:00Z`) -
              Date.parse(`${start}T00:00:00Z`)) /
              86_400_000
          ) + 1
        )
        if (!activeDays) return []
        const amount = Math.round(
          (row.amount * activeDays) /
            new Date(Date.UTC(year, month, 0)).getUTCDate()
        )
        return [
          {
            rentDetailId: row.rentDetailId,
            assetId: row.assetId,
            assetNumber: row.assetNumber,
            description: `Lease · ${row.assetNumber}`.slice(0, 255),
            itemType: "RENT" as const,
            quantity: 1,
            unitAmount: amount,
            amount,
          },
        ]
      })
      if (!items.length)
        throw new Error("No active rented assets found for this period")
      const [invoice] = await tx
        .insert(rentInvoices)
        .values({
          companyId,
          companyName: company.name,
          periodStart,
          periodEnd,
          dueDate,
          createdBy: user.id,
        })
        .returning({ id: rentInvoices.id })
      await tx
        .insert(rentInvoiceItems)
        .values(items.map((item) => ({ invoiceId: invoice.id, ...item })))
      await logEvent(tx, {
        invoiceId: invoice.id,
        action: "CREATE_DRAFT",
        userId: user.id,
        ipAddress,
        detail: { periodStart, periodEnd, itemCount: items.length },
      })
      return invoice.id
    })
    revalidatePath(listPath)
    return {
      success: true as const,
      invoiceId,
      message: "Draft invoice created",
    }
  } catch (error) {
    return resultMessage(error, "Failed to create draft invoice")
  }
}
