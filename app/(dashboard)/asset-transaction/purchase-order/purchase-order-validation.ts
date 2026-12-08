import { db } from "@/drizzle/db"
import {
  purchaseOrders,
  poDetails,
  purchaseRequests,
  prDetails,
  suppliers,
  companies,
  supplierAccounts,
} from "@/drizzle/schema"
import { and, eq, ilike, inArray, sql } from "drizzle-orm"
import type { purchaseOrderSchemaType } from "@/lib/formSchemas/purchase-order-schema"

export function getPurchaseOrderPeriod(date: string | Date) {
  if (date instanceof Date) {
    const year = date.getFullYear()
    const month = date.getMonth() + 1
    return {
      year,
      yearText: String(year).slice(-2),
      month,
      monthText: String(month).padStart(2, "0"),
    }
  }
  const [yearText, monthText] = date.split("-")
  const year = Number(yearText)
  const month = Number(monthText)
  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    yearText.length !== 4 ||
    month < 1 ||
    month > 12
  )
    throw new Error("Invalid purchase order date")
  return {
    year,
    yearText: yearText.slice(-2),
    month,
    monthText: String(month).padStart(2, "0"),
  }
}

export async function generatePurchaseOrderNumber(
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
  input: { prId: string; date: string | Date }
) {
  const [pr] = await tx
    .select({ companyCode: companies.code })
    .from(purchaseRequests)
    .innerJoin(companies, eq(companies.id, purchaseRequests.companyId))
    .where(eq(purchaseRequests.id, input.prId))
  if (!pr?.companyCode?.trim())
    throw new Error("Purchase request company not found")
  const { yearText, monthText } = getPurchaseOrderPeriod(input.date)
  const prefix = `PO/${pr.companyCode.trim()}/${yearText}/${monthText}/`
  const yearScope = `PO/${pr.companyCode.trim()}/${yearText}/`
  await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${yearScope}))`)
  const [{ lastSequence }] = await tx
    .select({
      lastSequence:
        sql`coalesce(max(substring(${purchaseOrders.poNo} from '/([0-9]+)$')::numeric), 0)`.mapWith(
          Number
        ),
    })
    .from(purchaseOrders)
    .where(ilike(purchaseOrders.poNo, `${yearScope}%`))
  return `${prefix}${String(lastSequence + 1).padStart(3, "0")}`
}

export async function syncPrPoStatus(
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
  prId: string
) {
  const prDtls = await tx
    .select({ id: prDetails.id, quantity: prDetails.quantity })
    .from(prDetails)
    .where(eq(prDetails.prId, prId))
  const totalPrQty = prDtls.reduce((sum, d) => sum + (d.quantity ?? 0), 0)
  const prDtlIds = prDtls.map((d) => d.id)
  const poDtls = prDtlIds.length
    ? await tx
        .select({ quantity: poDetails.quantity })
        .from(poDetails)
        .where(inArray(poDetails.prDtlId, prDtlIds))
    : []
  const totalPoQty = poDtls.reduce((sum, d) => sum + (d.quantity ?? 0), 0)
  const poStatus =
    totalPoQty >= totalPrQty
      ? "CLOSED"
      : totalPoQty > 0
        ? "PROCESSED"
        : "PENDING"
  await tx
    .update(purchaseRequests)
    .set({ poStatus })
    .where(eq(purchaseRequests.id, prId))
}

export async function validatePurchaseOrderPayload(
  values: purchaseOrderSchemaType,
  excludePoId?: string
) {
  const pr = await db.query.purchaseRequests.findFirst({
    where: eq(purchaseRequests.id, values.prId),
    columns: { id: true, status: true, createdBy: true },
  })
  if (!pr) return { success: false, message: "Purchase request not found" }
  if (pr.status !== "APPROVED")
    return {
      success: false,
      message: "Selected purchase request status must be APPROVED",
    }
  const supplier = await db.query.suppliers.findFirst({
    where: eq(suppliers.id, values.supplierId),
    columns: { id: true },
  })
  if (!supplier) return { success: false, message: "Supplier not found" }
  if (values.supplierAccountId && values.supplierAccountId !== "") {
    const account = await db.query.supplierAccounts.findFirst({
      where: and(
        eq(supplierAccounts.id, values.supplierAccountId),
        eq(supplierAccounts.supplierId, values.supplierId)
      ),
      columns: { id: true },
    })
    if (!account)
      return {
        success: false,
        message:
          "Supplier account not found or does not belong to selected supplier",
      }
  }
  const prDtlIds = values.details.map((d) => d.prDtlId)
  if (new Set(prDtlIds).size !== prDtlIds.length)
    return {
      success: false,
      message: "Duplicate purchase request lines are not allowed",
    }
  const actualPrDetails = await db.query.prDetails.findMany({
    where: inArray(prDetails.id, prDtlIds),
    columns: { id: true, prId: true, quantity: true },
  })
  const actualPrDetailsMap = new Map(actualPrDetails.map((d) => [d.id, d]))
  for (const detail of values.details) {
    const prDtl = actualPrDetailsMap.get(detail.prDtlId)
    if (!prDtl || prDtl.prId !== values.prId)
      return {
        success: false,
        message: "Selected item does not belong to the purchase request",
      }
  }
  const existingPoDetails = await db.query.poDetails.findMany({
    where: inArray(poDetails.prDtlId, prDtlIds),
    columns: { id: true, poId: true, prDtlId: true, quantity: true },
    with: { purchaseOrder: { columns: { id: true, status: true } } },
  })
  const orderedQtyMap = new Map<string, number>()
  for (const pod of existingPoDetails) {
    if (excludePoId && pod.poId === excludePoId) continue
    orderedQtyMap.set(
      pod.prDtlId,
      (orderedQtyMap.get(pod.prDtlId) ?? 0) + (pod.quantity ?? 0)
    )
  }
  for (const detail of values.details) {
    const requestedQuantity =
      actualPrDetailsMap.get(detail.prDtlId)!.quantity ?? 0
    const alreadyOrdered = orderedQtyMap.get(detail.prDtlId) ?? 0
    if (alreadyOrdered + detail.quantity > requestedQuantity)
      return {
        success: false,
        message: `Ordered quantity exceeds purchase request quantity limit. Requested: ${requestedQuantity}, Already ordered: ${alreadyOrdered}, Input: ${detail.quantity}`,
      }
  }
  return { success: true }
}
