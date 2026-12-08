import { db } from "@/drizzle/db"
import { assetDatas, rentAssetDetails, rentAssets } from "@/drizzle/schema"
import type { invoiceDraftSchema } from "@/lib/formSchemas/rent-billing-schema"
import { and, eq, inArray } from "drizzle-orm"
import type { z } from "zod"

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0]
type DraftData = z.infer<typeof invoiceDraftSchema>

export async function validateAndBuildDraftItems(
  tx: Tx,
  invoice: {
    id: string
    companyId: string
    periodStart: string
    periodEnd: string
  },
  data: DraftData
) {
  if (
    data.items.some(
      (item) => item.rentDetailId === null && item.itemType === "RENT"
    )
  ) {
    throw new Error("Rental items must reference a lease detail")
  }

  const detailIds = [
    ...new Set(
      data.items.flatMap((item) =>
        item.rentDetailId ? [item.rentDetailId] : []
      )
    ),
  ]
  if (detailIds.length) {
    const validDetails = await tx
      .select({
        id: rentAssetDetails.id,
        assetId: rentAssetDetails.assetId,
        dateStart: rentAssetDetails.dateStart,
        dateEnd: rentAssetDetails.dateEnd,
        leaseStatus: rentAssets.status,
        amount: rentAssetDetails.amount,
      })
      .from(rentAssetDetails)
      .innerJoin(rentAssets, eq(rentAssetDetails.rentAssetId, rentAssets.id))
      .where(
        and(
          inArray(rentAssetDetails.id, detailIds),
          eq(rentAssets.companyId, invoice.companyId)
        )
      )
    const detailsById = new Map(
      validDetails.map((detail) => [detail.id, detail])
    )
    if (detailIds.some((id) => !detailsById.has(id))) {
      throw new Error("Rental item does not belong to this company")
    }
    for (const item of data.items) {
      if (!item.rentDetailId || item.itemType !== "RENT") continue
      const detail = detailsById.get(item.rentDetailId)!
      if (item.assetId !== detail.assetId) {
        throw new Error("Rental item asset does not match lease")
      }
      if (
        detail.leaseStatus !== "APPROVED" ||
        !detail.dateStart ||
        detail.dateStart > invoice.periodEnd ||
        (detail.dateEnd && detail.dateEnd < invoice.periodStart)
      ) {
        throw new Error("Rental item lease is not active for invoice period")
      }
    }
  }

  const assetIds = [
    ...new Set(
      data.items.flatMap((item) => (item.assetId ? [item.assetId] : []))
    ),
  ]
  if (assetIds.length) {
    const validAssets = await tx
      .select({ id: assetDatas.id })
      .from(assetDatas)
      .innerJoin(rentAssetDetails, eq(rentAssetDetails.assetId, assetDatas.id))
      .innerJoin(rentAssets, eq(rentAssetDetails.rentAssetId, rentAssets.id))
      .where(
        and(
          inArray(assetDatas.id, assetIds),
          eq(rentAssets.companyId, invoice.companyId)
        )
      )
    if (assetIds.some((id) => !validAssets.some((asset) => asset.id === id))) {
      throw new Error("Asset does not belong to this company")
    }
  }

  const assetNumbers = assetIds.length
    ? new Map(
        (
          await tx
            .select({ id: assetDatas.id, number: assetDatas.nomorAssets })
            .from(assetDatas)
            .where(inArray(assetDatas.id, assetIds))
        ).map((asset) => [asset.id, asset.number])
      )
    : new Map<string, string>()

  const items = data.items.map((item) => ({
    invoiceId: invoice.id,
    rentDetailId: item.rentDetailId,
    assetId: item.assetId,
    assetNumber: item.assetId
      ? (assetNumbers.get(item.assetId) ?? null)
      : null,
    description: item.description,
    itemType: item.itemType,
    quantity: item.quantity,
    unitAmount: item.unitAmount,
    amount: item.quantity * item.unitAmount,
  }))

  if (
    items.some(
      (item) =>
        !Number.isSafeInteger(item.amount) || item.amount > 2_000_000_000
    )
  ) {
    throw new Error("Invoice item exceeds supported amount")
  }

  return items
}
