import { db } from "@/drizzle/db"
import { assetDatas, photoAssets, poDetails, purchaseOrders } from "@/drizzle/schema"
import {
  cleanupReceiveFiles,
  savePhotos,
  saveQRCode,
} from "@/lib/local-upload"
import { eq, like, sql } from "drizzle-orm"
import { receivedAssetSchema } from "@/lib/formSchemas/received-asset-schema"
import type { z } from "zod"

type CreatedReceiveAsset = { id: string; nomorAssets: string; createdAt: Date }
type AssetCode = { code: string; category?: { name: string } | null }

type Input = {
  poId: string
  poDetailId: string
  outletId: string
  condition: z.infer<typeof receivedAssetSchema>["condition"]
  receivedQuantity: number
  serialNumbers: (string | null)[]
  aktivas: (string | null)[]
  photoGroups: File[][]
  userId: string
  assetCode: AssetCode
}

function normalizeSlug(value: string): string {
  return value.trim().toUpperCase().replace(/\s+/g, "-").replace(/[^A-Z0-9\-]/g, "")
}

export async function createReceivedAssets(input: Input) {
  const {
    poId, poDetailId, outletId, condition, receivedQuantity,
    serialNumbers, aktivas, photoGroups, userId, assetCode,
  } = input
  const createdAssets: CreatedReceiveAsset[] = []
  const qrPaths: Array<string | null> = []

  try {
    await db.transaction(async (tx) => {
      const [lockedPo] = await tx
        .select({ pvNo: purchaseOrders.pvNo })
        .from(purchaseOrders)
        .where(eq(purchaseOrders.id, poId))
        .for("update")
      if (!lockedPo?.pvNo?.trim()) throw new Error("Update the PV No before receiving assets")

      const [lockedPod] = await tx
        .select({ id: poDetails.id, quantity: poDetails.quantity })
        .from(poDetails)
        .where(eq(poDetails.id, poDetailId))
        .for("update")
      if (!lockedPod) throw new Error("Purchase order detail not found")

      const [{ count: receivedCount }] = await tx
        .select({ count: sql<number>`count(*)` })
        .from(assetDatas)
        .where(eq(assetDatas.poDetailId, poDetailId))
      const orderedQty = lockedPod.quantity ?? 0
      const remainingQty = orderedQty - Number(receivedCount)
      if (remainingQty <= 0) throw new Error("No remaining quantity available for this purchase order detail")
      if (receivedQuantity > remainingQty) {
        throw new Error(`Only ${remainingQty} asset(s) remaining for this purchase order detail`)
      }

      const year = new Date().getFullYear()
      const categoryName = assetCode.category?.name ?? "UNKNOWN"
      const categorySlug = normalizeSlug(categoryName)
      const codeSlug = normalizeSlug(assetCode.code)
      const prefix = `${year}/${String(new Date().getMonth() + 1).padStart(2, "0")}/${categorySlug}/${codeSlug}/`
      const yearScope = `${year}/__/${categorySlug}/${codeSlug}/`
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${yearScope}))`)

      const [{ lastSequence }] = await tx
        .select({
          lastSequence: sql`coalesce(max(substring(${assetDatas.nomorAssets} from '/([0-9]+)$')::numeric), 0)`.mapWith(Number),
        })
        .from(assetDatas)
        .where(like(assetDatas.nomorAssets, `${year}/%/${categorySlug}/${codeSlug}/%`))

      const assetsToCreate = Array.from({ length: receivedQuantity }, (_, index) => ({
        nomorAssets: `${prefix}${String(lastSequence + index + 1).padStart(5, "0")}`,
        serialNumber: serialNumbers[index] ?? null,
        aktiva: aktivas[index] ?? null,
      }))
      const insertedAssets = await tx
        .insert(assetDatas)
        .values(assetsToCreate.map((asset) => ({
          ...asset, poDetailId, outletId, condition, status: "TERSEDIA", createdBy: userId,
        })))
        .returning({ id: assetDatas.id, nomorAssets: assetDatas.nomorAssets, createdAt: assetDatas.createdAt })
      const insertedByNumber = new Map(insertedAssets.map((asset) => [asset.nomorAssets, asset]))
      createdAssets.push(...assetsToCreate.map((asset) => {
        const inserted = insertedByNumber.get(asset.nomorAssets)
        if (!inserted) throw new Error("Failed to create received asset")
        return inserted
      }))

      const [{ totalOrdered }] = await tx
        .select({ totalOrdered: sql<number>`sum(${poDetails.quantity})` })
        .from(poDetails)
        .where(eq(poDetails.poId, poId))
      const [{ totalReceived }] = await tx
        .select({ totalReceived: sql<number>`count(*)` })
        .from(assetDatas)
        .innerJoin(poDetails, eq(assetDatas.poDetailId, poDetails.id))
        .where(eq(poDetails.poId, poId))
      if (Number(totalReceived) >= Number(totalOrdered)) {
        await tx.update(purchaseOrders).set({ status: "COMPLETED" }).where(eq(purchaseOrders.id, poId))
      }
    })

    for (const [index, asset] of createdAssets.entries()) {
      try {
        const savedPhotos = await savePhotos(asset.id, asset.createdAt, photoGroups[index] ?? [])
        if (savedPhotos.length > 0) {
          await db.insert(photoAssets).values(savedPhotos.map((p) => ({
            receiveId: asset.id, name: p.name, path: p.path, createdBy: userId,
          })))
        }
      } catch {
        await cleanupReceiveFiles(asset.id, asset.createdAt).catch(() => {})
      }

      try {
        const qrPath = await saveQRCode(asset.id, asset.createdAt, asset.nomorAssets)
        await db.update(assetDatas).set({ qrCodePath: qrPath }).where(eq(assetDatas.id, asset.id))
        qrPaths[index] = qrPath
      } catch {
        qrPaths[index] = null
      }
    }
    return { success: true as const, assets: createdAssets, qrPaths }
  } catch (err) {
    await Promise.all(createdAssets.map((asset) => cleanupReceiveFiles(asset.id, asset.createdAt).catch(() => {})))
    return { success: false as const, message: err instanceof Error ? err.message : "Something went wrong" }
  }
}
