import { requireUser } from "@/data/require-user"
import { db } from "@/drizzle/db"
import { assetDatas, assetTransfers, branches, companies, outlets, rentAssetDetails, rentAssets, users } from "@/drizzle/schema"
import { authorizeAction } from "@/lib/auth/permission"
import { hasAnyActiveRole, isSuperAdmin } from "@/lib/auth/permission-query"
import { assetTransferSchema, type assetTransferSchemaType } from "@/lib/formSchemas/asset-transfer-schema"
import { and, desc, eq } from "drizzle-orm"
import { revalidatePath } from "next/cache"
import { AssetLeaseWorkflowError } from "./_helpers"

export async function assetTransferStore(values: assetTransferSchemaType) {
  const user = await requireUser()
  const permission = await authorizeAction("asset-lease:update")
  if (!permission.authorized) return permission.response

  const validation = assetTransferSchema.safeParse(values)
  if (!validation.success) {
    return {
      success: false,
      message: validation.error.issues[0]?.message ?? "Invalid transfer data",
    }
  }

  const data = validation.data

  try {
    const [superAdmin, canViewAll] = await Promise.all([
      isSuperAdmin(user.id),
      hasAnyActiveRole(user.id, ["Admin GA"]),
    ])

    const transferredAssetId = await db.transaction(async (tx) => {
      const [detail] = await tx
        .select({
          id: rentAssetDetails.id,
          assetId: rentAssetDetails.assetId,
          rentAssetId: rentAssetDetails.rentAssetId,
          companyId: rentAssets.companyId,
          createdBy: rentAssets.createdBy,
          status: rentAssets.status,
          receiveDate: rentAssets.receiveDate,
          dateEnd: rentAssetDetails.dateEnd,
        })
        .from(rentAssetDetails)
        .innerJoin(rentAssets, eq(rentAssetDetails.rentAssetId, rentAssets.id))
        .where(eq(rentAssetDetails.id, data.rentDetailId))
        .limit(1)

      if (!detail || detail.rentAssetId !== data.rentId) {
        throw new AssetLeaseWorkflowError("Leased asset not found")
      }
      if (detail.status !== "APPROVED" || detail.dateEnd) {
        throw new AssetLeaseWorkflowError(
          "Only active approved leased assets can be transferred"
        )
      }
      if (!superAdmin && !canViewAll && detail.createdBy !== user.id) {
        throw new AssetLeaseWorkflowError("Asset lease not found")
      }

      const [asset] = await tx
        .select({
          id: assetDatas.id,
          outletId: assetDatas.outletId,
          status: assetDatas.status,
        })
        .from(assetDatas)
        .where(eq(assetDatas.id, detail.assetId))
        .for("update")

      if (!asset || asset.status !== "DIGUNAKAN") {
        throw new AssetLeaseWorkflowError(
          "Only approved leased assets can be transferred"
        )
      }
      if (asset.outletId !== data.expectedOutletId) {
        throw new AssetLeaseWorkflowError(
          "Asset location changed. Refresh and try again."
        )
      }

      const [latestTransfer] = await tx
        .select({
          id: assetTransfers.id,
          transferDate: assetTransfers.transferDate,
          status: assetTransfers.status,
        })
        .from(assetTransfers)
        .where(eq(assetTransfers.rentDtlId, detail.id))
        .orderBy(desc(assetTransfers.createdAt), desc(assetTransfers.id))
        .limit(1)

      if ((latestTransfer?.id ?? null) !== data.expectedTransferId) {
        throw new AssetLeaseWorkflowError(
          "Asset was transferred by another user. Refresh and review the latest transfer."
        )
      }
      if (latestTransfer?.status === "PENDING") {
        throw new AssetLeaseWorkflowError(
          "Latest transfer must be received before another transfer"
        )
      }
      if (detail.receiveDate && data.transferDate < detail.receiveDate) {
        throw new AssetLeaseWorkflowError(
          "Transfer date cannot be before lease receive date"
        )
      }
      if (
        latestTransfer?.transferDate &&
        data.transferDate < latestTransfer.transferDate
      ) {
        throw new AssetLeaseWorkflowError(
          "Transfer date cannot be before latest transfer date"
        )
      }

      const [outlet] = await tx
        .select({
          id: outlets.id,
          outletId: outlets.outletId,
          branchId: branches.branchId,
          companyId: companies.id,
        })
        .from(outlets)
        .innerJoin(branches, eq(outlets.branchId, branches.branchId))
        .innerJoin(
          companies,
          eq(branches.companyId, companies.talentaCompanyId)
        )
        .where(
          and(
            eq(outlets.id, data.outletId),
            eq(outlets.isActive, true),
            eq(branches.isActive, true)
          )
        )
        .limit(1)

      if (!outlet || outlet.companyId !== detail.companyId) {
        throw new AssetLeaseWorkflowError(
          "Selected outlet must belong to the lease company"
        )
      }

      const selectedUser = await tx.query.users.findFirst({
        where: eq(users.id, data.userId),
        columns: { companyId: true, branchId: true },
      })

      if (
        !selectedUser ||
        selectedUser.companyId !== outlet.branchId ||
        selectedUser.branchId !== outlet.outletId
      ) {
        throw new AssetLeaseWorkflowError(
          "Selected user does not belong to the selected outlet"
        )
      }

      const [transfer] = await tx
        .insert(assetTransfers)
        .values({
          rentDtlId: detail.id,
          transferDate: data.transferDate,
          assetId: detail.assetId,
          condition: data.condition,
          outletId: data.outletId,
          userId: data.userId,
          status: "PENDING",
          createdBy: user.id,
        })
        .returning({ id: assetTransfers.id })
      if (!transfer) {
        throw new AssetLeaseWorkflowError("Failed to create asset transfer")
      }

      const [moved] = await tx
        .update(assetDatas)
        .set({ outletId: data.outletId, updatedBy: user.id })
        .where(
          and(
            eq(assetDatas.id, detail.assetId),
            eq(assetDatas.outletId, data.expectedOutletId),
            eq(assetDatas.status, "DIGUNAKAN")
          )
        )
        .returning({ id: assetDatas.id })
      if (!moved) {
        throw new AssetLeaseWorkflowError(
          "Asset location changed. Refresh and try again."
        )
      }

      return detail.assetId
    })

    revalidatePath(`/distribution/asset-lease/${data.rentId}`)
    revalidatePath("/distribution/asset-transfer-receipts")
    revalidatePath("/asset-transaction/received-asset")
    revalidatePath(`/asset-transaction/received-asset/${transferredAssetId}`)

    return { success: true, message: "Asset transferred successfully" }
  } catch (error) {
    if (error instanceof AssetLeaseWorkflowError) {
      return { success: false, message: error.message }
    }
    console.error("Failed to transfer asset", error)
    return { success: false, message: "Failed to transfer asset" }
  }
}
