"use server"

import { requireUser } from "@/data/require-user"
import { db } from "@/drizzle/db"
import {
  purchaseOrders,
  poDetails,
  purchaseOrderDoc,
  purchaseRequests,
  prDetails,
  suppliers,
  companies,
  supplierAccounts,
} from "@/drizzle/schema"
import { authorizeAction } from "@/lib/auth/permission"
import { isSuperAdmin } from "@/lib/auth/permission-query"
import {
  purchaseOrderSchema,
  purchaseOrderSchemaType,
} from "@/lib/formSchemas/purchase-order-schema"
import { and, eq, ilike, inArray, ne, sql } from "drizzle-orm"
import { revalidatePath } from "next/cache"
import {
  cleanupPurchaseOrderAttachment,
  savePurchaseOrderAttachment,
} from "@/lib/local-upload"
import {
  MAX_PO_ATTACHMENT_SIZE_BYTES,
  MAX_PO_ATTACHMENT_SIZE_MB,
} from "@/lib/upload-constants"
import { getPurchaseOrderAttachments, validatePurchaseOrderPayload, generatePurchaseOrderNumber, syncPrPoStatus } from "./action-helpers"

export async function purchaseOrderStore(
  values: purchaseOrderSchemaType,
  formData: FormData
) {
  const user = await requireUser()
  const attachmentResult = getPurchaseOrderAttachments(formData)
  if (!attachmentResult.success) return attachmentResult
  const attachments = attachmentResult.files
  const savedAttachments: { poId: string; path: string }[] = []
  let committed = false

  try {
    const permission = await authorizeAction("purchase-order:create")

    if (!permission.authorized) {
      return permission.response
    }

    const validation = purchaseOrderSchema.safeParse(values)

    if (!validation.success) {
      return {
        success: false,
        message: "Invalid form data",
      }
    }

    const payloadValidation = await validatePurchaseOrderPayload(
      validation.data
    )

    if (!payloadValidation.success) {
      return payloadValidation
    }

    await db.transaction(async (tx) => {
      const poNo = await generatePurchaseOrderNumber(tx, {
        prId: validation.data.prId,
        date: validation.data.date,
      })

      const [po] = await tx
        .insert(purchaseOrders)
        .values({
          date: validation.data.date,
          poNo,
          prId: validation.data.prId,
          supplierId: validation.data.supplierId,
          supplierAccountId: validation.data.supplierAccountId || null,
          pvNo: validation.data.pvNo || null,
          description: validation.data.description,
          shippingCost: validation.data.shippingCost,
          createdBy: user.id,
        })
        .returning({ id: purchaseOrders.id, createdAt: purchaseOrders.createdAt })

      await tx
        .update(purchaseOrders)
        .set({
          totalQuantity: validation.data.details.reduce(
            (sum, d) => sum + d.quantity,
            0
          ),
          totalAmount: validation.data.details.reduce(
            (sum, d) => sum + d.quantity * d.price,
            0
          ),
          totalCost:
            validation.data.details.reduce(
              (sum, d) => sum + d.quantity * d.price,
              0
            ) + (validation.data.shippingCost ?? 0),
        })
        .where(eq(purchaseOrders.id, po.id))

      for (const d of validation.data.details) {
        await tx.insert(poDetails).values({
          poId: po.id,
          prDtlId: d.prDtlId,
          quantity: d.quantity,
          price: d.price,
          total: d.quantity * d.price,
          createdBy: user.id,
        })
      }

      for (const attachment of attachments) {
        const saved = await savePurchaseOrderAttachment(
          String(po.id),
          po.createdAt,
          attachment
        )
        savedAttachments.push({ poId: String(po.id), path: saved.path })
        await tx.insert(purchaseOrderDoc).values({
          poId: po.id,
          fileName: attachment.name,
          filePath: saved.path,
          createdBy: user.id,
        })
      }

      await syncPrPoStatus(tx, validation.data.prId)
    })
    committed = true
    revalidatePath("/asset-transaction/purchase-order")
    revalidatePath("/asset-transaction/purchase-request")

    return {
      success: true,
      message: "Purchase order created successfully",
    }
  } catch (error) {
    if (!committed) {
      await Promise.all(
        savedAttachments.map(({ poId, path }) =>
          cleanupPurchaseOrderAttachment(poId, path)
        )
      )
    }
    console.log(error)
    return {
      success: false,
      message: error instanceof Error ? error.message : "Something went wrong",
    }
  }
}
