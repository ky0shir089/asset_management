"use server"

import { requireUser } from "@/data/require-user"
import { db } from "@/drizzle/db"
import { assetCategories, assetCodes, assetSpecs } from "@/drizzle/schema"
import { authorizeAction } from "@/lib/auth/permission"
import {
  assetCodeSchema,
  assetCodeSchemaType,
} from "@/lib/formSchemas/asset-code-schema"
import { eq } from "drizzle-orm"

const komputerDefaultAssetSpecNames = [
  {
    name: "Merk",
    type: "SELECT" as const,
    dataTable: "asset_brands",
    createable: true,
  },
  { name: "Tipe" },
  {
    name: "Processor",
    type: "SELECT" as const,
    dataTable: "processors",
    createable: true,
  },
  {
    name: "RAM",
    type: "SELECT" as const,
    dataTable: "rams",
    createable: true,
  },
  {
    name: "Storage",
    type: "SELECT" as const,
    dataTable: "storages",
    createable: true,
  },
  { name: "Keterangan" },
] as const

const defaultAssetSpecNames = ["Merk", "Tipe", "Keterangan"]

function getDefaultAssetSpecNames(categoryName: string) {
  return categoryName === "Komputer"
    ? komputerDefaultAssetSpecNames
    : defaultAssetSpecNames.map((name) => ({ name }))
}

function isUniqueViolation(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "23505"
  )
}

export async function assetCodeStore(values: assetCodeSchemaType) {
  const user = await requireUser()

  try {
    const permission = await authorizeAction("asset-code:create")

    if (!permission.authorized) {
      return permission.response
    }

    const validation = assetCodeSchema.safeParse(values)

    if (!validation.success) {
      return {
        success: false,
        message: "Invalid form data",
      }
    }

    await db.transaction(async (tx) => {
      const category = await tx.query.assetCategories.findFirst({
        columns: { name: true },
        where: eq(assetCategories.id, validation.data.categoryId),
      })
      if (!category) throw new Error("Asset category not found")

      const [createdAssetCode] = await tx
        .insert(assetCodes)
        .values({
          ...validation.data,
          createdBy: user.id,
        })
        .returning({ id: assetCodes.id })

      await tx.insert(assetSpecs).values(
        getDefaultAssetSpecNames(category.name).map((spec) => ({
          codeId: createdAssetCode.id,
          ...spec,
          isRequired: true,
          createdBy: user.id,
        }))
      )
    })

    return {
      success: true,
      message: "Asset code created successfully",
    }
  } catch (error) {
    if (isUniqueViolation(error)) {
      return {
        success: false,
        message:
          "Default asset specifications already exist for this asset code",
      }
    }

    return {
      success: false,
      message: error instanceof Error ? error.message : "Something went wrong",
    }
  }
}

export async function assetCodeUpdate(id: string, values: assetCodeSchemaType) {
  const user = await requireUser()

  try {
    const permission = await authorizeAction("asset-code:update")

    if (!permission.authorized) {
      return permission.response
    }

    const validation = assetCodeSchema.safeParse(values)

    if (!validation.success) {
      return {
        success: false,
        message: "Invalid form data",
      }
    }

    await db
      .update(assetCodes)
      .set({
        ...validation.data,
        updatedBy: user.id,
      })
      .where(eq(assetCodes.id, id))

    return {
      success: true,
      message: "Asset code updated successfully",
    }
  } catch (error) {
    return {
      success: false,
      message: error instanceof Error ? error.message : "Something went wrong",
    }
  }
}
