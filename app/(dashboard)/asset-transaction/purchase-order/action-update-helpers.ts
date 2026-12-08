import { db } from "@/drizzle/db"
import { poDetails, purchaseOrderDoc, purchaseOrders } from "@/drizzle/schema"
import {
  purchaseOrderSchema,
  type purchaseOrderSchemaType,
} from "@/lib/formSchemas/purchase-order-schema"
import {
  cleanupPurchaseOrderAttachment,
  savePurchaseOrderAttachment,
} from "@/lib/local-upload"
import { and, eq, ne } from "drizzle-orm"
import { revalidatePath } from "next/cache"
import { syncPrPoStatus } from "./action-helpers"

export type SavedAttachment = { name: string; path: string }

export async function cleanupAttachments(
  poId: string,
  files: SavedAttachment[]
) {
  await Promise.all(
    files.map((file) => cleanupPurchaseOrderAttachment(poId, file.path))
  )
}

export async function saveAttachments(
  poId: string,
  createdAt: Date,
  attachments: File[]
): Promise<SavedAttachment[]> {
  const savedAttachments: SavedAttachment[] = []
  try {
    for (const file of attachments) {
      const saved = await savePurchaseOrderAttachment(poId, createdAt, file)
      savedAttachments.push({ name: file.name, path: saved.path })
    }
    return savedAttachments
  } catch (error) {
    await cleanupAttachments(poId, savedAttachments)
    throw error
  }
}

export async function updateNonNewPurchaseOrder(params: {
  id: string
  prId: string
  createdAt: Date
  userId: string
  pvNo: unknown
  attachments: File[]
}) {
  const { id, prId, createdAt, userId, pvNo, attachments } = params
  const pvNoValidation = purchaseOrderSchema.shape.pvNo.safeParse(pvNo)
  if (!pvNoValidation.success) {
    return { success: false, message: "Invalid PV No" }
  }

  if (attachments.length) {
    const savedAttachments = await saveAttachments(id, createdAt, attachments)
    let updated: boolean
    try {
      updated = await db.transaction(async (tx) => {
        const [result] = await tx
          .update(purchaseOrders)
          .set({ pvNo: pvNoValidation.data || null, updatedBy: userId })
          .where(
            and(eq(purchaseOrders.id, id), ne(purchaseOrders.status, "NEW"))
          )
          .returning({ id: purchaseOrders.id })
        if (!result) return false

        await tx.insert(purchaseOrderDoc).values(
          savedAttachments.map((file) => ({
            poId: id,
            fileName: file.name,
            filePath: file.path,
            createdBy: userId,
            updatedBy: userId,
          }))
        )
        await syncPrPoStatus(tx, prId)
        return true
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
    revalidatePath(`/asset-transaction/purchase-order/${id}`)
    return { success: true, message: "Purchase order attachments added" }
  }

  const [updated] = await db
    .update(purchaseOrders)
    .set({ pvNo: pvNoValidation.data || null, updatedBy: userId })
    .where(and(eq(purchaseOrders.id, id), ne(purchaseOrders.status, "NEW")))
    .returning({ id: purchaseOrders.id })

  if (!updated) {
    return {
      success: false,
      message: "Purchase order status changed. Reload and try again.",
    }
  }

  revalidatePath("/asset-transaction/purchase-order")
  revalidatePath(`/asset-transaction/purchase-order/${id}`)
  return { success: true, message: "PV No updated successfully" }
}

export async function applyNewPurchaseOrderUpdate(params: {
  id: string
  prId: string
  userId: string
  data: purchaseOrderSchemaType
  savedAttachments: SavedAttachment[]
}) {
  const { id, prId, userId, data, savedAttachments } = params
  return db.transaction(async (tx) => {
    const totalQuantity = data.details.reduce((sum, d) => sum + d.quantity, 0)
    const totalAmount = data.details.reduce(
      (sum, d) => sum + d.quantity * d.price,
      0
    )
    const [updatedPo] = await tx
      .update(purchaseOrders)
      .set({
        date: data.date,
        supplierId: data.supplierId,
        supplierAccountId: data.supplierAccountId || null,
        pvNo: data.pvNo || null,
        description: data.description,
        shippingCost: data.shippingCost,
        totalQuantity,
        totalAmount,
        totalCost: totalAmount + (data.shippingCost ?? 0),
        updatedBy: userId,
      })
      .where(and(eq(purchaseOrders.id, id), eq(purchaseOrders.status, "NEW")))
      .returning({ id: purchaseOrders.id })

    if (!updatedPo) return false

    await tx.delete(poDetails).where(eq(poDetails.poId, id))

    if (savedAttachments.length) {
      await tx.insert(purchaseOrderDoc).values(
        savedAttachments.map((file) => ({
          poId: id,
          fileName: file.name,
          filePath: file.path,
          createdBy: userId,
          updatedBy: userId,
        }))
      )
    }

    for (const d of data.details) {
      await tx.insert(poDetails).values({
        poId: id,
        prDtlId: d.prDtlId,
        quantity: d.quantity,
        price: d.price,
        total: d.quantity * d.price,
        createdBy: userId,
      })
    }

    await syncPrPoStatus(tx, prId)
    return true
  })
}
