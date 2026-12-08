import { requireUser } from "@/data/require-user"
import { db } from "@/drizzle/db"
import {
  assetDatas,
  branches,
  companies,
  outlets,
  rentAssetDetails,
  rentAssets,
  rentPhotoAssets,
} from "@/drizzle/schema"
import { authorizeAction } from "@/lib/auth/permission"
import { assetLeaseSchema } from "@/lib/formSchemas/asset-lease-schema"
import {
  cleanupRentFiles,
  saveRentPhotos,
  type SavedPhoto,
} from "@/lib/local-upload"
import { and, eq, inArray, ne } from "drizzle-orm"
import { revalidatePath } from "next/cache"
import {
  collectPhotoGroups,
  generateRentNumber,
  type PreparedRentDetail,
} from "./_helpers"

export { getAssetCodes, getAssets } from "./_lookup"

export async function assetLeaseStore(formData: FormData) {
  const user = await requireUser()

  try {
    const permission = await authorizeAction("asset-lease:create")
    if (!permission.authorized) return permission.response

    let details: unknown
    try {
      details = JSON.parse((formData.get("details") as string) || "[]")
    } catch {
      return { success: false, message: "Invalid form data" }
    }
    if (!Array.isArray(details) || details.length < 1) {
      return { success: false, message: "Add at least one asset" }
    }

    const photoGroups = collectPhotoGroups(formData, details.length)
    const validation = assetLeaseSchema.safeParse({
      companyId: formData.get("companyId"),
      dateStart: formData.get("dateStart"),
      note: formData.get("note") || undefined,
      details: details.map((detail, index) => ({
        ...(typeof detail === "object" && detail !== null ? detail : {}),
        photos: photoGroups[index],
      })),
    })
    if (!validation.success) {
      return {
        success: false,
        message: validation.error.issues[0]?.message ?? "Invalid form data",
      }
    }

    const data = validation.data
    const preparedDetails: PreparedRentDetail[] = []

    try {
      await db.transaction(async (tx) => {
        const [company] = await tx
          .select({ id: companies.id })
          .from(companies)
          .where(
            and(
              eq(companies.id, data.companyId),
              eq(companies.isActive, true),
              ne(companies.code, "LSA")
            )
          )
          .limit(1)
        if (!company) throw new Error("Company not found or unavailable")

        const assetIds = [...new Set(data.details.map((d) => d.assetId))]
        const lsaOutletIds = tx
          .select({ id: outlets.id })
          .from(outlets)
          .innerJoin(branches, eq(outlets.branchId, branches.branchId))
          .innerJoin(
            companies,
            eq(branches.companyId, companies.talentaCompanyId)
          )
          .where(eq(companies.code, "LSA"))

        const availableWhere = and(
          inArray(assetDatas.id, assetIds),
          eq(assetDatas.status, "TERSEDIA"),
          inArray(assetDatas.outletId, lsaOutletIds)
        )
        const eligibleAssets = await tx
          .select({ id: assetDatas.id })
          .from(assetDatas)
          .where(availableWhere)
        if (eligibleAssets.length !== assetIds.length) {
          throw new Error("One or more selected assets are no longer available")
        }

        const [rentAsset] = await tx
          .insert(rentAssets)
          .values({
            rentNo: await generateRentNumber(tx),
            rentDate: data.dateStart,
            companyId: data.companyId,
            note: data.note?.trim() || null,
            status: "NEW",
            createdBy: user.id,
          })
          .returning({ id: rentAssets.id })

        for (const [index, detail] of data.details.entries()) {
          const [createdDetail] = await tx
            .insert(rentAssetDetails)
            .values({
              rentAssetId: rentAsset.id,
              assetId: detail.assetId,
              dateStart: data.dateStart,
              amount: detail.amount,
              createdBy: user.id,
            })
            .returning({
              id: rentAssetDetails.id,
              createdAt: rentAssetDetails.createdAt,
            })
          const prepared = {
            id: createdDetail.id,
            createdAt: createdDetail.createdAt,
            photos: [] as SavedPhoto[],
          }
          preparedDetails.push(prepared)
          prepared.photos = await saveRentPhotos(
            createdDetail.id,
            createdDetail.createdAt,
            photoGroups[index] ?? []
          )
          if (prepared.photos.length > 0) {
            await tx.insert(rentPhotoAssets).values(
              prepared.photos.map((photo) => ({
                rentDtlId: createdDetail.id,
                name: photo.name,
                path: photo.path,
                type: "BEFORE" as const,
                createdBy: user.id,
              }))
            )
          }
        }

        const booked = await tx
          .update(assetDatas)
          .set({ status: "BOOKED", updatedBy: user.id })
          .where(availableWhere)
          .returning({ id: assetDatas.id })
        if (booked.length !== assetIds.length) {
          throw new Error("One or more selected assets are no longer available")
        }
      })
    } catch (err) {
      await Promise.all(
        preparedDetails.map((detail) =>
          cleanupRentFiles(detail.id, detail.createdAt).catch(() => {})
        )
      )
      return {
        success: false,
        message: err instanceof Error ? err.message : "Something went wrong",
      }
    }

    revalidatePath("/distribution/asset-lease")
    return { success: true, message: "Asset lease created successfully" }
  } catch (error) {
    return {
      success: false,
      message: error instanceof Error ? error.message : "Something went wrong",
    }
  }
}
