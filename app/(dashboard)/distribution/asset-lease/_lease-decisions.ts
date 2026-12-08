import { requireUser } from "@/data/require-user"
import { db } from "@/drizzle/db"
import { assetDatas, rentAssetDetails, rentAssets, rentPhotoAssets } from "@/drizzle/schema"
import { authorizeAction } from "@/lib/auth/permission"
import { assetLeaseApproveSchema } from "@/lib/formSchemas/asset-lease-schema"
import { cleanupRentPhotos, type SavedPhoto } from "@/lib/local-upload"
import { and, desc, eq, inArray } from "drizzle-orm"
import { revalidatePath } from "next/cache"
import { integerIdStringSchema } from "@/lib/formSchemas/id-schema"
import { AssetLeaseWorkflowError, collectDetailPhotos, prepareDetailPhotos, type PreparedRentDetail } from "./_helpers"

export async function assetLeaseApprove(formData: FormData) {
  const user = await requireUser()
  const permission = await authorizeAction("asset-lease:update")
  if (!permission.authorized) return permission.response

  const id = String(formData.get("id") ?? "")
  const receiveDate = String(formData.get("receiveDate") ?? "")
  if (!integerIdStringSchema.safeParse(id).success) {
    return { success: false, message: "Asset lease not found" }
  }

  let prepared: PreparedRentDetail[] = []
  try {
    const existing = await db.query.rentAssets.findFirst({
      where: eq(rentAssets.id, id),
      columns: { id: true, rentDate: true, status: true },
    })
    if (!existing) throw new AssetLeaseWorkflowError("Asset lease not found")
    if (existing.status !== "NEW") {
      throw new AssetLeaseWorkflowError("Only NEW asset leases can be approved")
    }

    const leasedAssets = await db
      .select({
        detailId: rentAssetDetails.id,
        detailCreatedAt: rentAssetDetails.createdAt,
        id: assetDatas.id,
        number: assetDatas.nomorAssets,
      })
      .from(rentAssetDetails)
      .innerJoin(assetDatas, eq(rentAssetDetails.assetId, assetDatas.id))
      .where(eq(rentAssetDetails.rentAssetId, id))
    const validation = assetLeaseApproveSchema.safeParse({
      id,
      rentDate: existing.rentDate,
      receiveDate,
      details: leasedAssets.map((detail) => ({
        rentDetailId: detail.detailId,
        photos: collectDetailPhotos(formData, detail.detailId),
      })),
    })
    if (!validation.success) {
      throw new AssetLeaseWorkflowError(
        validation.error.issues[0]?.message ?? "Invalid approval"
      )
    }

    prepared = await prepareDetailPhotos(
      validation.data.details.map((detail) => {
        const leasedAsset = leasedAssets.find(
          (asset) => asset.detailId === detail.rentDetailId
        )
        if (!leasedAsset) {
          throw new AssetLeaseWorkflowError("Leased asset not found")
        }
        return {
          id: detail.rentDetailId,
          createdAt: leasedAsset.detailCreatedAt,
          photos: detail.photos,
        }
      })
    )
    const assetIds = [...new Set(leasedAssets.map((asset) => asset.id))]

    await db.transaction(async (tx) => {
      const [decided] = await tx
        .update(rentAssets)
        .set({
          status: "APPROVED",
          receiveDate: validation.data.receiveDate,
          reason: null,
          updatedBy: user.id,
        })
        .where(and(eq(rentAssets.id, id), eq(rentAssets.status, "NEW")))
        .returning({ id: rentAssets.id })
      if (!decided) {
        throw new AssetLeaseWorkflowError("Asset lease was already decided")
      }

      await tx
        .update(rentAssetDetails)
        .set({
          dateStart: validation.data.receiveDate,
          updatedBy: user.id,
        })
        .where(eq(rentAssetDetails.rentAssetId, id))

      const claimed = await tx
        .update(assetDatas)
        .set({ status: "DIGUNAKAN", updatedBy: user.id })
        .where(
          and(inArray(assetDatas.id, assetIds), eq(assetDatas.status, "BOOKED"))
        )
        .returning({ id: assetDatas.id })
      if (claimed.length !== assetIds.length) {
        const claimedIds = new Set(claimed.map((asset) => asset.id))
        const unavailable = leasedAssets
          .filter((asset) => !claimedIds.has(asset.id))
          .map((asset) => asset.number)
          .join(", ")
        throw new AssetLeaseWorkflowError(
          `Assets no longer available: ${unavailable}`
        )
      }

      await tx.insert(rentPhotoAssets).values(
        prepared.flatMap((detail) =>
          detail.photos.map((photo) => ({
            rentDtlId: detail.id,
            name: photo.name,
            path: photo.path,
            type: "APPROVE" as const,
            createdBy: user.id,
          }))
        )
      )
    })

    revalidatePath("/distribution/asset-lease")
    revalidatePath(`/distribution/asset-lease/${id}`)
    return { success: true, message: "Asset lease approved successfully" }
  } catch (error) {
    await cleanupRentPhotos(prepared.flatMap((detail) => detail.photos)).catch(
      () => {}
    )
    if (error instanceof AssetLeaseWorkflowError) {
      return { success: false, message: error.message }
    }
    console.error("Failed to approve asset lease", error)
    return { success: false, message: "Failed to approve asset lease" }
  }
}
