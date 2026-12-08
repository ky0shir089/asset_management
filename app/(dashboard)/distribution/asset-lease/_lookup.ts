import { requireUser } from "@/data/require-user"
import { db } from "@/drizzle/db"
import {
  assetCodes,
  assetDatas,
  assetSpecs,
  branches,
  companies,
  outlets,
  poDetails,
  prDetails,
  prSpecifications,
} from "@/drizzle/schema"
import { authorizeAction } from "@/lib/auth/permission"
import { integerIdStringSchema } from "@/lib/formSchemas/id-schema"
import { and, asc, eq } from "drizzle-orm"

export async function getAssetCodes(categoryId: string) {
  await requireUser()
  const permission = await authorizeAction("asset-lease:create")
  if (!permission.authorized) return permission.response

  if (!integerIdStringSchema.safeParse(categoryId).success) {
    return { success: false as const, message: "Invalid asset category" }
  }

  try {
    const data = await db
      .selectDistinct({
        id: assetCodes.id,
        code: assetCodes.code,
        name: assetCodes.name,
        defaultAmount: assetCodes.defaultAmount,
      })
      .from(assetCodes)
      .innerJoin(prDetails, eq(prDetails.assetCodeId, assetCodes.id))
      .innerJoin(poDetails, eq(poDetails.prDtlId, prDetails.id))
      .innerJoin(assetDatas, eq(assetDatas.poDetailId, poDetails.id))
      .innerJoin(outlets, eq(assetDatas.outletId, outlets.id))
      .innerJoin(branches, eq(outlets.branchId, branches.branchId))
      .innerJoin(companies, eq(branches.companyId, companies.talentaCompanyId))
      .where(
        and(
          eq(assetCodes.categoryId, categoryId),
          eq(assetDatas.status, "TERSEDIA"),
          eq(companies.code, "LSA")
        )
      )
      .orderBy(asc(assetCodes.code))

    return { success: true as const, data }
  } catch (error) {
    console.error("Failed to load asset codes", error)
    return { success: false as const, message: "Failed to load asset codes" }
  }
}

export async function getAssets(codeId: string) {
  await requireUser()
  const permission = await authorizeAction("asset-lease:create")
  if (!permission.authorized) return permission.response

  if (!integerIdStringSchema.safeParse(codeId).success) {
    return { success: false as const, message: "Invalid asset code" }
  }

  try {
    const rows = await db
      .select({
        id: assetDatas.id,
        nomorAssets: assetDatas.nomorAssets,
        condition: assetDatas.condition,
        specificationName: assetSpecs.name,
        specificationValue: prSpecifications.specValue,
      })
      .from(assetDatas)
      .innerJoin(poDetails, eq(assetDatas.poDetailId, poDetails.id))
      .innerJoin(prDetails, eq(poDetails.prDtlId, prDetails.id))
      .innerJoin(outlets, eq(assetDatas.outletId, outlets.id))
      .innerJoin(branches, eq(outlets.branchId, branches.branchId))
      .innerJoin(companies, eq(branches.companyId, companies.talentaCompanyId))
      .leftJoin(prSpecifications, eq(prSpecifications.prDtlId, prDetails.id))
      .leftJoin(assetSpecs, eq(prSpecifications.specId, assetSpecs.id))
      .where(
        and(
          eq(prDetails.assetCodeId, codeId),
          eq(assetDatas.status, "TERSEDIA"),
          eq(companies.code, "LSA")
        )
      )
      .orderBy(asc(assetDatas.nomorAssets))

    const assets = new Map<
      string,
      {
        id: string
        nomorAssets: string
        condition: string
        specifications: Array<{ name: string; value: string | null }>
      }
    >()

    for (const row of rows) {
      const asset = assets.get(row.id) ?? {
        id: row.id,
        nomorAssets: row.nomorAssets,
        condition: row.condition ?? "",
        specifications: [],
      }
      if (row.specificationName !== null) {
        asset.specifications.push({
          name: row.specificationName,
          value: row.specificationValue,
        })
      }
      assets.set(row.id, asset)
    }

    return { success: true as const, data: Array.from(assets.values()) }
  } catch (error) {
    console.error("Failed to load assets", error)
    return { success: false as const, message: "Failed to load assets" }
  }
}
