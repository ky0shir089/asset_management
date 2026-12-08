import { db } from "@/drizzle/db"
import {
  assetDatas,
  assetTransfers,
  branches,
  companies,
  outlets,
  rentAssetDetails,
  rentAssets,
} from "@/drizzle/schema"
import { and, desc, eq } from "drizzle-orm"
import { AssetLeaseWorkflowError } from "./_helpers"

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0]

export async function lockLeaseAndDetailForReturn(
  tx: Tx,
  params: {
    rentId: string
    rentDetailId: string
    userId: string
    superAdmin: boolean
  }
) {
  const { rentId, rentDetailId, userId, superAdmin } = params
  const [lease] = await tx
    .select({
      id: rentAssets.id,
      status: rentAssets.status,
      createdBy: rentAssets.createdBy,
    })
    .from(rentAssets)
    .where(eq(rentAssets.id, rentId))
    .for("update")

  if (!lease) throw new AssetLeaseWorkflowError("Asset lease not found")
  if (lease.status !== "APPROVED") {
    throw new AssetLeaseWorkflowError(
      "Only approved asset leases can receive returns"
    )
  }
  if (!superAdmin && lease.createdBy !== userId) {
    throw new AssetLeaseWorkflowError("Asset lease not found")
  }

  const [detail] = await tx
    .select({
      id: rentAssetDetails.id,
      createdAt: rentAssetDetails.createdAt,
      assetId: rentAssetDetails.assetId,
      dateStart: rentAssetDetails.dateStart,
      dateEnd: rentAssetDetails.dateEnd,
    })
    .from(rentAssetDetails)
    .where(
      and(
        eq(rentAssetDetails.id, rentDetailId),
        eq(rentAssetDetails.rentAssetId, rentId)
      )
    )
    .for("update")

  if (!detail) throw new AssetLeaseWorkflowError("Leased asset not found")
  return detail
}

export async function verifyReturnEligibility(
  tx: Tx,
  params: {
    assetId: string
    dateStart: string | null
    dateEnd: string | null
    returnDate: string
    outletId: string
  }
) {
  const { assetId, dateStart, dateEnd, returnDate, outletId } = params
  if (dateEnd) {
    throw new AssetLeaseWorkflowError("Asset was already returned")
  }
  if (!dateStart) {
    throw new AssetLeaseWorkflowError("Asset lease has no start date")
  }
  if (returnDate < dateStart) {
    throw new AssetLeaseWorkflowError(
      "Return date cannot be before lease start date"
    )
  }

  const [asset] = await tx
    .select({ id: assetDatas.id, status: assetDatas.status })
    .from(assetDatas)
    .where(eq(assetDatas.id, assetId))
    .for("update")

  if (!asset || asset.status !== "DIGUNAKAN") {
    throw new AssetLeaseWorkflowError("Leased asset is no longer active")
  }

  const [latestTransfer] = await tx
    .select({
      transferDate: assetTransfers.transferDate,
      status: assetTransfers.status,
    })
    .from(assetTransfers)
    .where(eq(assetTransfers.assetId, assetId))
    .orderBy(desc(assetTransfers.createdAt), desc(assetTransfers.id))
    .limit(1)

  if (latestTransfer?.status === "PENDING") {
    throw new AssetLeaseWorkflowError(
      "Latest transfer must be received before return"
    )
  }
  if (
    latestTransfer?.transferDate &&
    returnDate < latestTransfer.transferDate
  ) {
    throw new AssetLeaseWorkflowError(
      "Return date cannot be before latest transfer date"
    )
  }

  const [outlet] = await tx
    .select({ id: outlets.id })
    .from(outlets)
    .innerJoin(branches, eq(outlets.branchId, branches.branchId))
    .innerJoin(companies, eq(branches.companyId, companies.talentaCompanyId))
    .where(
      and(
        eq(outlets.id, outletId),
        eq(outlets.isActive, true),
        eq(branches.isActive, true),
        eq(companies.isActive, true),
        eq(companies.code, "LSA")
      )
    )
    .limit(1)

  if (!outlet) {
    throw new AssetLeaseWorkflowError(
      "Receiving outlet must be an active LSA outlet"
    )
  }
}
