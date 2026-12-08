import { db } from "@/drizzle/db"
import { assetSpecs, prSpecifications } from "@/drizzle/schema"
import type { purchaseRequestSchemaType } from "@/lib/formSchemas/purchase-request-schema"
import { and, eq, inArray, isNotNull, ne, sql } from "drizzle-orm"

export { generatePurchaseRequestNumber } from "./purchase-request-number"
export { insertCreateableSpecValues } from "./purchase-request-specs"

const createableSpecTables = new Set([
  "asset_brands",
  "banks",
  "processors",
  "rams",
  "storages",
  "suppliers",
])

export function isSafeIdentifier(value: string) {
  return /^[a-zA-Z_][a-zA-Z0-9_]*$/.test(value)
}

export async function getAllowedSelectValues(spec: {
  id: string
  dataTable: string | null
}) {
  const savedValues = await db
    .selectDistinct({ value: prSpecifications.specValue })
    .from(prSpecifications)
    .where(
      and(
        eq(prSpecifications.specId, spec.id),
        isNotNull(prSpecifications.specValue),
        ne(prSpecifications.specValue, "")
      )
    )
  const values = new Set(
    savedValues
      .map((option) => option.value)
      .filter((value): value is string => Boolean(value))
      .map((value) => value.toLowerCase())
  )

  if (spec.dataTable && isSafeIdentifier(spec.dataTable)) {
    try {
      const result = await db.execute(
        sql.raw(
          `select distinct "name" from "public"."${spec.dataTable}" where "name" is not null and "name" <> ''`
        )
      )
      const rows =
        (result as unknown as { rows?: { name: string }[] }).rows ?? []

      for (const row of rows) {
        values.add(row.name.toLowerCase())
      }
    } catch {
      // Invalid data_table values should not break validation for createable specs.
    }
  }

  return values
}

export async function validateDetailSpecifications(
  details: purchaseRequestSchemaType["details"]
) {
  const assetCodeIds = [...new Set(details.map((detail) => detail.assetCodeId))]

  if (!assetCodeIds.length) {
    return { success: true, newSpecValuesToInsert: [] }
  }

  const specs = await db.query.assetSpecs.findMany({
    where: inArray(assetSpecs.codeId, assetCodeIds),
    columns: {
      id: true,
      codeId: true,
      type: true,
      dataTable: true,
      isRequired: true,
      createable: true,
    },
  })
  const specMap = new Map(specs.map((spec) => [spec.id, spec]))
  const newSpecValuesToInsert: { dataTable: string; value: string }[] = []

  for (const detail of details) {
    const detailSpecIds = detail.specifications.map((spec) => spec.specId)
    const uniqueSpecIds = new Set(detailSpecIds)

    if (uniqueSpecIds.size !== detailSpecIds.length) {
      return {
        success: false,
        message: "Duplicate specifications are not allowed in the same item",
        newSpecValuesToInsert: [],
      }
    }

    const requiredSpecs = specs.filter(
      (spec) => spec.codeId === detail.assetCodeId && spec.isRequired
    )

    for (const requiredSpec of requiredSpecs) {
      if (!uniqueSpecIds.has(requiredSpec.id)) {
        return {
          success: false,
          message: "Required specification is missing",
          newSpecValuesToInsert: [],
        }
      }
    }

    for (const spec of detail.specifications) {
      const specMeta = specMap.get(spec.specId)

      if (!specMeta || specMeta.codeId !== detail.assetCodeId) {
        return {
          success: false,
          message: "Specification does not match selected asset code",
          newSpecValuesToInsert: [],
        }
      }

      const specValue = spec.specValue.trim()

      if (specMeta.isRequired && !specValue) {
        return {
          success: false,
          message: "Required specification value is missing",
          newSpecValuesToInsert: [],
        }
      }

      if (specMeta.type === "SELECT" && specValue) {
        const allowedValues = await getAllowedSelectValues(specMeta)

        if (
          !allowedValues.has(specValue.toLowerCase()) &&
          !specMeta.createable
        ) {
          return {
            success: false,
            message: "Specification value is not allowed",
            newSpecValuesToInsert: [],
          }
        }

        if (specMeta.createable) {
          if (
            !specMeta.dataTable ||
            !createableSpecTables.has(specMeta.dataTable)
          ) {
            return {
              success: false,
              message: "Createable specification has no supported data table",
              newSpecValuesToInsert: [],
            }
          }

          newSpecValuesToInsert.push({
            dataTable: specMeta.dataTable,
            value: specValue,
          })
        }
      }
    }
  }

  return { success: true, newSpecValuesToInsert }
}
