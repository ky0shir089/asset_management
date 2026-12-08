import { requireUser } from "@/data/require-user"
import { db } from "@/drizzle/db"
import { assetDatas, rentAssetDetails, rentAssets, rentPhotoAssets } from "@/drizzle/schema"
import { authorizeAction } from "@/lib/auth/permission"
import { assetLeaseRejectSchema } from "@/lib/formSchemas/asset-lease-schema"
import { cleanupRentPhotos } from "@/lib/local-upload"
import { and, eq, inArray } from "drizzle-orm"
import { revalidatePath } from "next/cache"
import { integerIdStringSchema } from "@/lib/formSchemas/id-schema"
import { AssetLeaseWorkflowError, collectDetailPhotos, prepareDetailPhotos, type PreparedRentDetail } from "./_helpers"

export async function assetLeaseReject(formData: FormData) {
  const user = await requireUser()
  const permission = await authorizeAction("asset-lease:update")
  if (!permission.authorized) return permission.response

  const id = String(formData.get("id") ?? "")
  const reason = String(formData.get("reason") ?? "")
  if (!integerIdStringSchema.safeParse(id).success) {
    return { success: false, message: "Asset lease not found" }
  }

  let prepared: PreparedRentDetail[] = []
  try {
    const existing = await db.query.rentAssets.findFirst({
      where: eq(rentAssets.id, id),
      columns: { status: true },
      with: { details: { columns: { id: true, createdAt: true } } },
    })
    if (!existing || existing.status !== "NEW") {
      throw new AssetLeaseWorkflowError(
        "Asset lease not found or already decided"
      )
    }

    const validation = assetLeaseRejectSchema.safeParse({
      id,
      reason,
      details: existing.details.map((detail) => ({
        rentDetailId: detail.id,
        createdAt: detail.createdAt,
        photos: collectDetailPhotos(formData, detail.id),
      })),
    })
    if (!validation.success) {
      throw new AssetLeaseWorkflowError(
        validation.error.issues[0]?.message ?? "Invalid rejection"
      )
    }

    prepared = await prepareDetailPhotos(
      validation.data.details.map((detail) => {
        const existingDetail = existing.details.find(
          (item) => item.id === detail.rentDetailId
        )
        if (!existingDetail) {
          throw new AssetLeaseWorkflowError("Leased asset not found")
        }
        return {
          id: detail.rentDetailId,
          createdAt: existingDetail.createdAt,
          photos: detail.photos,
        }
      })
    )

    await db.transaction(async (tx) => {
      const [rejected] = await tx
        .update(rentAssets)
        .set({
          status: "REJECTED",
          receiveDate: null,
          reason: validation.data.reason,
          updatedBy: user.id,
        })
        .where(and(eq(rentAssets.id, id), eq(rentAssets.status, "NEW")))
        .returning({ id: rentAssets.id })
      if (!rejected) {
        throw new AssetLeaseWorkflowError(
          "Asset lease not found or already decided"
        )
      }

      const assetIds = tx
        .select({ assetId: rentAssetDetails.assetId })
        .from(rentAssetDetails)
        .where(eq(rentAssetDetails.rentAssetId, id))
      await tx
        .update(assetDatas)
        .set({ status: "TERSEDIA", updatedBy: user.id })
        .where(
          and(inArray(assetDatas.id, assetIds), eq(assetDatas.status, "BOOKED"))
        )

      await tx.insert(rentPhotoAssets).values(
        prepared.flatMap((detail) =>
          detail.photos.map((photo) => ({
            rentDtlId: detail.id,
            name: photo.name,
            path: photo.path,
            type: "REJECT" as const,
            createdBy: user.id,
          }))
        )
      )
    })

    revalidatePath("/distribution/asset-lease")
    revalidatePath(`/distribution/asset-lease/${id}`)
    return { success: true, message: "Asset lease rejected successfully" }
  } catch (error) {
    await cleanupRentPhotos(prepared.flatMap((detail) => detail.photos)).catch(
      () => {}
    )
    if (error instanceof AssetLeaseWorkflowError) {
      return { success: false, message: error.message }
    }
    console.error("Failed to reject asset lease", error)
    return { success: false, message: "Failed to reject asset lease" }
  }
}
