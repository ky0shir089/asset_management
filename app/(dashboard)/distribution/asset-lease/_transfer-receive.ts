import { requireUser } from "@/data/require-user"
import { db } from "@/drizzle/db"
import { assetDatas, assetTransfers, rentAssetDetails, rentPhotoAssets } from "@/drizzle/schema"
import { hasAnyActiveRole, isSuperAdmin } from "@/lib/auth/permission-query"
import { assetTransferReceiptSchema } from "@/lib/formSchemas/asset-transfer-schema"
import { cleanupRentPhotos, saveRentPhotos, type SavedPhoto } from "@/lib/local-upload"
import { and, desc, eq } from "drizzle-orm"
import { revalidatePath } from "next/cache"
import { AssetLeaseWorkflowError } from "./_helpers"

export async function assetTransferReceive(formData: FormData) {
  const user = await requireUser()
  const transferId = String(formData.get("transferId") ?? "")
  const photos = formData
    .getAll("photos")
    .filter((entry): entry is File => entry instanceof File && entry.size > 0)
  const validation = assetTransferReceiptSchema.safeParse({
    transferId,
    photos,
  })
  if (!validation.success) {
    return {
      success: false,
      message: validation.error.issues[0]?.message ?? "Invalid receipt",
    }
  }

  let prepared: SavedPhoto[] = []
  try {
    const [superAdmin, canViewAll] = await Promise.all([
      isSuperAdmin(user.id),
      hasAnyActiveRole(user.id, ["Admin GA"]),
    ])
    const [transfer] = await db
      .select({
        id: assetTransfers.id,
        rentDtlId: assetTransfers.rentDtlId,
        assetId: assetTransfers.assetId,
        userId: assetTransfers.userId,
        status: assetTransfers.status,
        createdAt: assetTransfers.createdAt,
        detailCreatedAt: rentAssetDetails.createdAt,
      })
      .from(assetTransfers)
      .leftJoin(
        rentAssetDetails,
        eq(assetTransfers.rentDtlId, rentAssetDetails.id)
      )
      .where(eq(assetTransfers.id, validation.data.transferId))
      .limit(1)
    if (!transfer) {
      throw new AssetLeaseWorkflowError("Asset transfer not found")
    }
    if (!superAdmin && !canViewAll && transfer.userId !== user.id) {
      throw new AssetLeaseWorkflowError("Unauthorized")
    }
    if (transfer.status !== "PENDING") {
      throw new AssetLeaseWorkflowError("Asset transfer was already received")
    }

    prepared = await saveRentPhotos(
      transfer.rentDtlId ?? transfer.id,
      transfer.detailCreatedAt ?? transfer.createdAt,
      validation.data.photos
    )
    await db.transaction(async (tx) => {
      const [latestTransfer] = await tx
        .select({ id: assetTransfers.id })
        .from(assetTransfers)
        .where(eq(assetTransfers.assetId, transfer.assetId))
        .orderBy(desc(assetTransfers.createdAt), desc(assetTransfers.id))
        .limit(1)
      if (latestTransfer?.id !== transfer.id) {
        throw new AssetLeaseWorkflowError("Asset transfer is no longer current")
      }

      const [received] = await tx
        .update(assetTransfers)
        .set({
          status: "RECEIVED",
          receivedAt: new Date(),
          receivedBy: user.id,
          updatedBy: user.id,
        })
        .where(
          and(
            eq(assetTransfers.id, transfer.id),
            eq(assetTransfers.status, "PENDING")
          )
        )
        .returning({ id: assetTransfers.id })
      if (!received) {
        throw new AssetLeaseWorkflowError("Asset transfer was already received")
      }

      await tx.insert(rentPhotoAssets).values(
        prepared.map((photo) => ({
          rentDtlId: transfer.rentDtlId,
          transferId: transfer.id,
          name: photo.name,
          path: photo.path,
          type: "RECEIVE" as const,
          createdBy: user.id,
        }))
      )
    })

    revalidatePath("/distribution/asset-transfer-receipts")
    revalidatePath("/distribution/asset-lease")
    return { success: true, message: "Asset receipt confirmed successfully" }
  } catch (error) {
    await cleanupRentPhotos(prepared).catch(() => {})
    if (error instanceof AssetLeaseWorkflowError) {
      return { success: false, message: error.message }
    }
    console.error("Failed to receive asset transfer", error)
    return { success: false, message: "Failed to receive asset transfer" }
  }
}
