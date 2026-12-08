"use server"

import { requireUser } from "@/data/require-user"
import { db } from "@/drizzle/db"
import { poDetails, assetDatas, outlets } from "@/drizzle/schema"
import { authorizeAction } from "@/lib/auth/permission"
import { isSuperAdmin } from "@/lib/auth/permission-query"
import { receivedAssetSchema } from "@/lib/formSchemas/received-asset-schema"
import { eq, sql } from "drizzle-orm"
import { createReceivedAssets } from "./create-received-assets"
import { collectPhotoGroups } from "./photo-validation"

export async function receivedAssetStore(formData: FormData) {
  const user = await requireUser()

  try {
    const permission = await authorizeAction("received-asset:create")
    if (!permission.authorized) return permission.response

    const validation = receivedAssetSchema.safeParse({
      poId: formData.get("poId"),
      poDetailId: formData.get("poDetailId"),
      outletId: formData.get("outletId"),
      condition: formData.get("condition"),
      receivedQuantity: formData.get("receivedQuantity"),
    })
    if (!validation.success) {
      return { success: false, message: validation.error.issues[0]?.message ?? "Invalid form data" }
    }

    const { poId, poDetailId, outletId, condition, receivedQuantity } = validation.data
    const pod = await db.query.poDetails.findFirst({
      where: eq(poDetails.id, poDetailId),
      columns: { id: true, poId: true, quantity: true, prDtlId: true },
      with: {
        purchaseOrder: {
          columns: { id: true, status: true, createdBy: true },
          with: { purchaseRequest: { columns: { id: true, companyId: true } } },
        },
        prDetail: {
          columns: { id: true },
          with: {
            assetCode: {
              columns: { id: true, code: true, categoryId: true },
              with: { category: { columns: { id: true, name: true } } },
            },
          },
        },
      },
    })

    if (!pod) return { success: false, message: "Purchase order detail not found" }
    if (pod.poId !== poId) {
      return { success: false, message: "Purchase order detail does not belong to this purchase order" }
    }
    const superAdmin = await isSuperAdmin(user.id)
    if (!superAdmin && pod.purchaseOrder.createdBy !== user.id) {
      return { success: false, message: "You do not own this purchase order" }
    }
    if (!pod.prDetail?.assetCode) {
      return { success: false, message: "Asset code not found for this PO detail" }
    }

    const outlet = await db.query.outlets.findFirst({
      where: eq(outlets.id, outletId),
      with: {
        branch: {
          columns: { companyId: true },
          with: { company: { columns: { id: true } } },
        },
      },
    })
    if (!outlet) return { success: false, message: "Outlet not found" }
    const prCompanyId = pod.purchaseOrder.purchaseRequest.companyId
    if (outlet.branch.company.id !== prCompanyId) {
      return { success: false, message: "Selected outlet must belong to the same company as the purchase request" }
    }

    const [{ count: receivedCount }] = await db
      .select({ count: sql<number>`count(*)` })
      .from(assetDatas)
      .where(eq(assetDatas.poDetailId, poDetailId))
    const remaining = Math.max(0, (pod.quantity ?? 0) - Number(receivedCount))
    if (receivedQuantity > remaining) {
      return { success: false, message: `Only ${remaining} asset(s) remaining for this purchase order detail` }
    }

    let photoGroups: File[][]
    try {
      photoGroups = collectPhotoGroups(formData, receivedQuantity)
    } catch (err) {
      return { success: false, message: err instanceof Error ? err.message : "Invalid photo upload" }
    }

    const serialNumbers = Array.from({ length: receivedQuantity }, (_, index) => {
      const val = formData.get(`serialNumber-${index}`)
      return typeof val === "string" && val.trim().length > 0 ? val.trim() : null
    })
    const aktivas = Array.from({ length: receivedQuantity }, (_, index) => {
      const val = formData.get(`aktiva-${index}`)
      return typeof val === "string" && val.trim().length > 0 ? val.trim() : null
    })

    const result = await createReceivedAssets({
      poId,
      poDetailId,
      outletId,
      condition,
      receivedQuantity,
      serialNumbers,
      aktivas,
      photoGroups,
      userId: user.id,
      assetCode: pod.prDetail.assetCode,
    })
    if (!result.success) return result

    const firstAsset = result.assets[0]
    const lastAsset = result.assets[result.assets.length - 1]
    const message = result.assets.length === 1
      ? `Asset received successfully. Number: ${firstAsset.nomorAssets}`
      : `Assets received successfully. Count: ${result.assets.length}. Numbers: ${firstAsset.nomorAssets} - ${lastAsset.nomorAssets}`

    return {
      success: true,
      message,
      data: {
        assets: result.assets.map((asset, index) => ({
          id: asset.id,
          nomorAssets: asset.nomorAssets,
          qrCodePath: result.qrPaths[index] ?? null,
        })),
      },
    }
  } catch (error) {
    console.log(error)
    return { success: false, message: error instanceof Error ? error.message : "Something went wrong" }
  }
}
