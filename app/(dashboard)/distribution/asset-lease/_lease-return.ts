import { requireUser } from "@/data/require-user"
import { db } from "@/drizzle/db"
import {
  assetDatas,
  rentAssetDetails,
  rentAssets,
  rentPhotoAssets,
} from "@/drizzle/schema"
import { authorizeAction } from "@/lib/auth/permission"
import { isSuperAdmin } from "@/lib/auth/permission-query"
import { assetLeaseReturnSchema } from "@/lib/formSchemas/asset-lease-schema"
import { cleanupRentPhotos } from "@/lib/local-upload"
import { and, eq, isNull } from "drizzle-orm"
import { revalidatePath } from "next/cache"
import {
  AssetLeaseWorkflowError,
  collectDetailPhotos,
  prepareDetailPhotos,
  type PreparedRentDetail,
} from "./_helpers"
import {
  lockLeaseAndDetailForReturn,
  verifyReturnEligibility,
} from "./_lease-return-helpers"

export async function assetLeaseReturn(formData: FormData) {
  const user = await requireUser()
  const permission = await authorizeAction("asset-lease:update")
  if (!permission.authorized) return permission.response

  const rentId = String(formData.get("rentId") ?? "")
  const rentDetailId = String(formData.get("rentDetailId") ?? "")
  const validation = assetLeaseReturnSchema.safeParse({
    rentId,
    rentDetailId,
    dateEnd: String(formData.get("dateEnd") ?? ""),
    outletId: String(formData.get("outletId") ?? ""),
    photos: collectDetailPhotos(formData, rentDetailId),
  })
  if (!validation.success) {
    return {
      success: false,
      message: validation.error.issues[0]?.message ?? "Invalid return data",
    }
  }

  const data = validation.data
  let prepared: PreparedRentDetail[] = []
  try {
    const superAdmin = await isSuperAdmin(user.id)

    const assetId = await db.transaction(async (tx) => {
      const detail = await lockLeaseAndDetailForReturn(tx, {
        rentId: data.rentId,
        rentDetailId: data.rentDetailId,
        userId: user.id,
        superAdmin,
      })

      prepared = await prepareDetailPhotos([
        { id: detail.id, createdAt: detail.createdAt, photos: data.photos },
      ])

      await verifyReturnEligibility(tx, {
        assetId: detail.assetId,
        dateStart: detail.dateStart,
        dateEnd: detail.dateEnd,
        returnDate: data.dateEnd,
        outletId: data.outletId,
      })

      const [returned] = await tx
        .update(rentAssetDetails)
        .set({ dateEnd: data.dateEnd, updatedBy: user.id })
        .where(
          and(
            eq(rentAssetDetails.id, detail.id),
            eq(rentAssetDetails.rentAssetId, data.rentId),
            isNull(rentAssetDetails.dateEnd)
          )
        )
        .returning({ id: rentAssetDetails.id })
      if (!returned) {
        throw new AssetLeaseWorkflowError("Asset was already returned")
      }

      const [released] = await tx
        .update(assetDatas)
        .set({
          outletId: data.outletId,
          status: "TERSEDIA",
          updatedBy: user.id,
        })
        .where(
          and(
            eq(assetDatas.id, detail.assetId),
            eq(assetDatas.status, "DIGUNAKAN")
          )
        )
        .returning({ id: assetDatas.id })
      if (!released) {
        throw new AssetLeaseWorkflowError("Leased asset is no longer active")
      }

      await tx.insert(rentPhotoAssets).values(
        prepared[0]!.photos.map((photo) => ({
          rentDtlId: detail.id,
          name: photo.name,
          path: photo.path,
          type: "RETURN" as const,
          createdBy: user.id,
        }))
      )

      const [openDetail] = await tx
        .select({ id: rentAssetDetails.id })
        .from(rentAssetDetails)
        .where(
          and(
            eq(rentAssetDetails.rentAssetId, data.rentId),
            isNull(rentAssetDetails.dateEnd)
          )
        )
        .limit(1)

      if (!openDetail) {
        await tx
          .update(rentAssets)
          .set({ status: "RETURNED", updatedBy: user.id })
          .where(
            and(
              eq(rentAssets.id, data.rentId),
              eq(rentAssets.status, "APPROVED")
            )
          )
      }

      return detail.assetId
    })

    revalidatePath("/distribution/asset-lease")
    revalidatePath(`/distribution/asset-lease/${data.rentId}`)
    revalidatePath("/asset/list-asset")
    revalidatePath(`/asset/list-asset/${assetId}`)

    return { success: true, message: "Asset returned successfully" }
  } catch (error) {
    await cleanupRentPhotos(prepared.flatMap((detail) => detail.photos)).catch(
      () => {}
    )
    if (error instanceof AssetLeaseWorkflowError) {
      return { success: false, message: error.message }
    }
    console.error("Failed to return asset", error)
    return { success: false, message: "Failed to return asset" }
  }
}
