import { requireUser } from "@/data/require-user"
import { db } from "@/drizzle/db"
import {
  assetCodes,
  assetDatas,
  assetTransfers,
  branches,
  companies,
  outlets,
  poDetails,
  prDetails,
  users,
} from "@/drizzle/schema"
import { authorizeAction } from "@/lib/auth/permission"
import { integerIdStringSchema } from "@/lib/formSchemas/id-schema"
import { and, asc, desc, eq, inArray, ne } from "drizzle-orm"

export async function getStandaloneTransferOptionsAction(companyId: string) {
  await requireUser()
  const permission = await authorizeAction("asset-transfer:create")
  if (!permission.authorized) return permission.response

  if (!integerIdStringSchema.safeParse(companyId).success) {
    return { success: false as const, message: "Invalid company" }
  }

  try {
    const company = await db.query.companies.findFirst({
      columns: { id: true },
      where: and(
        eq(companies.id, companyId),
        eq(companies.isActive, true),
        ne(companies.code, "LSA")
      ),
    })
    if (!company) {
      return { success: false as const, message: "Company not found" }
    }

    const [assetRows, eligibleUsers, categories] = await Promise.all([
      db
        .select({
          id: assetDatas.id,
          nomorAssets: assetDatas.nomorAssets,
          condition: assetDatas.condition,
          outletId: assetDatas.outletId,
          outletName: outlets.name,
          categoryId: assetCodes.categoryId,
          assetCodeId: assetCodes.id,
          assetCode: assetCodes.code,
          assetName: assetCodes.name,
        })
        .from(assetDatas)
        .innerJoin(poDetails, eq(assetDatas.poDetailId, poDetails.id))
        .innerJoin(prDetails, eq(poDetails.prDtlId, prDetails.id))
        .innerJoin(assetCodes, eq(prDetails.assetCodeId, assetCodes.id))
        .innerJoin(outlets, eq(assetDatas.outletId, outlets.id))
        .innerJoin(branches, eq(outlets.branchId, branches.branchId))
        .innerJoin(companies, eq(branches.companyId, companies.talentaCompanyId))
        .where(
          and(
            eq(companies.id, companyId),
            eq(assetDatas.status, "TERSEDIA"),
            eq(branches.isActive, true),
            eq(outlets.isActive, true)
          )
        )
        .orderBy(asc(assetDatas.nomorAssets)),
      db
        .select({
          id: users.id,
          name: users.name,
          outletId: outlets.id,
          outletName: outlets.name,
        })
        .from(users)
        .innerJoin(branches, eq(users.companyId, branches.branchId))
        .innerJoin(
          outlets,
          and(
            eq(users.branchId, outlets.outletId),
            eq(outlets.branchId, branches.branchId)
          )
        )
        .innerJoin(companies, eq(branches.companyId, companies.talentaCompanyId))
        .where(
          and(
            eq(companies.id, companyId),
            eq(branches.isActive, true),
            eq(outlets.isActive, true)
          )
        )
        .orderBy(asc(users.name)),
      db.query.assetCategories.findMany({
        columns: { id: true, name: true },
        orderBy: (assetCategories, { asc }) => [asc(assetCategories.createdAt)],
      }),
    ])

    const assetIds = assetRows.map((asset) => asset.id)
    const latestTransfers = assetIds.length
      ? await db
          .selectDistinctOn([assetTransfers.assetId], {
            id: assetTransfers.id,
            assetId: assetTransfers.assetId,
            status: assetTransfers.status,
          })
          .from(assetTransfers)
          .where(inArray(assetTransfers.assetId, assetIds))
          .orderBy(
            assetTransfers.assetId,
            desc(assetTransfers.createdAt),
            desc(assetTransfers.id)
          )
      : []
    const latestTransferByAsset = new Map(
      latestTransfers.map((transfer) => [transfer.assetId, transfer])
    )

    return {
      success: true as const,
      data: {
        assets: assetRows.flatMap((asset) => {
          const latestTransfer = latestTransferByAsset.get(asset.id)
          return latestTransfer?.status === "PENDING"
            ? []
            : [{ ...asset, expectedTransferId: latestTransfer?.id ?? null }]
        }),
        users: eligibleUsers,
        categories,
      },
    }
  } catch (error) {
    console.error("Failed to load standalone transfer options", error)
    return { success: false as const, message: "Failed to load transfer options" }
  }
}
