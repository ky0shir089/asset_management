"use server"

import { requireUser } from "@/data/require-user"
import { db } from "@/drizzle/db"
import {
  assetBrands,
  assetSpecs,
  banks,
  companies,
  prDetails,
  prSpecifications,
  processors,
  purchaseRequests,
  rams,
  storages,
  suppliers,
} from "@/drizzle/schema"
import { authorizeAction } from "@/lib/auth/permission"
import {
  purchaseRequestSchema,
  purchaseRequestSchemaType,
} from "@/lib/formSchemas/purchase-request-schema"
import { and, eq, ilike, inArray, isNotNull, ne, sql } from "drizzle-orm"
import { validateDetailSpecifications, insertCreateableSpecValues } from "./action-helpers"

export async function purchaseRequestUpdate(
  id: string,
  values: purchaseRequestSchemaType
) {
  const user = await requireUser()

  try {
    const permission = await authorizeAction("purchase-request:update")

    if (!permission.authorized) {
      return permission.response
    }

    const validation = purchaseRequestSchema.safeParse(values)

    if (!validation.success) {
      return {
        success: false,
        message: "Invalid form data",
      }
    }

    // Check status before allowing update
    const existing = await db.query.purchaseRequests.findFirst({
      where: eq(purchaseRequests.id, id),
      columns: { status: true },
    })

    if (!existing) {
      return {
        success: false,
        message: "Purchase request not found",
      }
    }

    if (existing.status !== "REQUEST") {
      return {
        success: false,
        message: "Only purchase requests with status 'REQUEST' can be updated.",
      }
    }

    const { details, ...header } = validation.data

    const specificationValidation = await validateDetailSpecifications(details)

    if (!specificationValidation.success) {
      return specificationValidation
    }

    const totalQuantity = details.reduce((sum, d) => sum + d.quantity, 0)
    const totalAmount = details.reduce(
      (sum, d) => sum + d.price * d.quantity,
      0
    )

    await db.transaction(async (tx) => {
      await insertCreateableSpecValues(
        tx,
        specificationValidation.newSpecValuesToInsert,
        user.id
      )

      // Update header
      await tx
        .update(purchaseRequests)
        .set({
          date: header.date,
          companyId: header.companyId,
          assetCategoryId: header.assetCategoryId,
          description: header.description || null,
          totalQuantity,
          totalAmount,
          updatedBy: user.id,
        })
        .where(eq(purchaseRequests.id, id))

      // Get existing detail ids to delete specs
      const existingDetails = await tx.query.prDetails.findMany({
        columns: { id: true },
        where: eq(prDetails.prId, id),
      })

      const existingDetailIds = existingDetails.map((d) => d.id)

      // Delete old specs and details
      if (existingDetailIds.length) {
        await tx
          .delete(prSpecifications)
          .where(inArray(prSpecifications.prDtlId, existingDetailIds))
      }

      await tx.delete(prDetails).where(eq(prDetails.prId, id))

      // Reinsert details and specs
      for (let i = 0; i < details.length; i++) {
        const detail = details[i]
        const detailTotal = detail.price * detail.quantity

        const [dtl] = await tx
          .insert(prDetails)
          .values({
            prId: id,
            assetCodeId: detail.assetCodeId,
            price: detail.price,
            quantity: detail.quantity,
            total: detailTotal,
            createdBy: user.id,
          })
          .returning()

        if (detail.specifications.length) {
          await tx.insert(prSpecifications).values(
            detail.specifications.map((spec) => ({
              prDtlId: dtl.id,
              specId: spec.specId,
              specValue: spec.specValue.trim() || null,
              createdBy: user.id,
            }))
          )
        }
      }
    })

    return {
      success: true,
      message: "Purchase request updated successfully",
    }
  } catch (error) {
    return {
      success: false,
      message: error instanceof Error ? error.message : "Something went wrong",
    }
  }
}
