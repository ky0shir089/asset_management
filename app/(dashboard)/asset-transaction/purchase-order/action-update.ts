"use server"

import { requireUser } from "@/data/require-user"
import { db } from "@/drizzle/db"
import { poDetails, purchaseOrders } from "@/drizzle/schema"
import { authorizeAction } from "@/lib/auth/permission"
import { isSuperAdmin } from "@/lib/auth/permission-query"
import {
  purchaseOrderSchema,
  purchaseOrderSchemaType,
} from "@/lib/formSchemas/purchase-order-schema"
import { eq } from "drizzle-orm"
import { revalidatePath } from "next/cache"
import {
  getPurchaseOrderAttachments,
  validatePurchaseOrderPayload,
} from "./action-helpers"
import {
  applyNewPurchaseOrderUpdate,
  cleanupAttachments,
  saveAttachments,
  updateNonNewPurchaseOrder,
} from "./action-update-helpers"

export async function purchaseOrderUpdate(
  id: string,
  values: purchaseOrderSchemaType,
  formData: FormData
) {
  const user = await requireUser()
  const attachmentResult = getPurchaseOrderAttachments(formData)
  if (!attachmentResult.success) return attachmentResult
  const attachments = attachmentResult.files

  try {
    const permission = await authorizeAction("purchase-order:update")
    if (!permission.authorized) return permission.response

    const existing = await db.query.purchaseOrders.findFirst({
      where: eq(purchaseOrders.id, id),
      columns: {
        id: true,
        prId: true,
        status: true,
        createdBy: true,
        createdAt: true,
      },
      with: { documents: true },
    })

    if (!existing) {
      return { success: false, message: "Purchase order not found" }
    }

    const superAdmin = await isSuperAdmin(user.id)
    if (!superAdmin && existing.createdBy !== user.id) {
      return {
        success: false,
        message: "You do not own this purchase order",
      }
    }

    if (existing.status !== "NEW") {
      return updateNonNewPurchaseOrder({
        id,
        prId: existing.prId,
        createdAt: existing.createdAt,
        userId: user.id,
        pvNo: (values as { pvNo?: unknown }).pvNo,
        attachments,
      })
    }

    const validation = purchaseOrderSchema.safeParse(values)
    if (!validation.success) {
      return { success: false, message: "Invalid form data" }
    }

    if (validation.data.prId !== existing.prId) {
      return {
        success: false,
        message: "Purchase request cannot be changed",
      }
    }

    const payloadValidation = await validatePurchaseOrderPayload(
      validation.data,
      id
    )
    if (!payloadValidation.success) return payloadValidation

    const existingPoDetails = await db.query.poDetails.findMany({
      where: eq(poDetails.poId, id),
      columns: { id: true },
      with: { receivedAssets: { columns: { id: true }, limit: 1 } },
    })

    if (existingPoDetails.some((d) => d.receivedAssets?.length > 0)) {
      return {
        success: false,
        message: "Cannot edit purchase order after assets have been received.",
      }
    }

    const savedAttachments = await saveAttachments(
      id,
      existing.createdAt,
      attachments
    )

    let updated = false
    try {
      updated = await applyNewPurchaseOrderUpdate({
        id,
        prId: existing.prId,
        userId: user.id,
        data: validation.data,
        savedAttachments,
      })
    } catch (error) {
      await cleanupAttachments(id, savedAttachments)
      throw error
    }

    if (!updated) {
      await cleanupAttachments(id, savedAttachments)
      return {
        success: false,
        message: "Purchase order status changed. Reload and try again.",
      }
    }

    revalidatePath("/asset-transaction/purchase-order")
    revalidatePath(`/asset-transaction/purchase-order/${id}`)
    revalidatePath("/asset-transaction/purchase-request")

    return {
      success: true,
      message: "Purchase order updated successfully",
    }
  } catch (error) {
    return {
      success: false,
      message: error instanceof Error ? error.message : "Something went wrong",
    }
  }
}
