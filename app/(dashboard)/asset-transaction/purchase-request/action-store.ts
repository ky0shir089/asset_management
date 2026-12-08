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
import { validateDetailSpecifications, insertCreateableSpecValues, generatePurchaseRequestNumber } from "./action-helpers"

export async function purchaseRequestStore(values: purchaseRequestSchemaType) {
  const user = await requireUser()

  try {
    const permission = await authorizeAction("purchase-request:create")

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

      const prNo = await generatePurchaseRequestNumber(tx, {
        companyId: header.companyId,
        date: header.date,
      })

      const [pr] = await tx
        .insert(purchaseRequests)
        .values({
          date: header.date,
          prNo,
          companyId: header.companyId,
          assetCategoryId: header.assetCategoryId,
          description: header.description || null,
          totalQuantity,
          totalAmount,
          status: "REQUEST",
          createdBy: user.id,
        })
        .returning()

      for (let i = 0; i < details.length; i++) {
        const detail = details[i]
        const detailTotal = detail.price * detail.quantity

        const [dtl] = await tx
          .insert(prDetails)
          .values({
            prId: pr.id,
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
      message: "Purchase request created successfully",
    }
  } catch (error) {
    console.log(error)
    return {
      success: false,
      message: error instanceof Error ? error.message : "Something went wrong",
    }
  }
}
