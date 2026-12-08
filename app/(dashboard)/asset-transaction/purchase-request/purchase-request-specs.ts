import { db } from "@/drizzle/db"
import {
  assetBrands,
  banks,
  processors,
  rams,
  storages,
  suppliers,
} from "@/drizzle/schema"
import { sql } from "drizzle-orm"

export async function insertCreateableSpecValues(
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
  values: { dataTable: string; value: string }[],
  userId: string
) {
  for (const value of values) {
    const where = sql`lower(name) = ${value.value.toLowerCase()}`
    if (value.dataTable === "asset_brands") {
      if (!(await tx.query.assetBrands.findFirst({ where }))) {
        await tx
          .insert(assetBrands)
          .values({ name: value.value, createdBy: userId })
      }
    } else if (value.dataTable === "banks") {
      if (!(await tx.query.banks.findFirst({ where }))) {
        await tx.insert(banks).values({ name: value.value, createdBy: userId })
      }
    } else if (value.dataTable === "processors") {
      if (!(await tx.query.processors.findFirst({ where }))) {
        await tx
          .insert(processors)
          .values({ name: value.value, createdBy: userId })
      }
    } else if (value.dataTable === "rams") {
      if (!(await tx.query.rams.findFirst({ where }))) {
        await tx.insert(rams).values({ name: value.value, createdBy: userId })
      }
    } else if (value.dataTable === "storages") {
      if (!(await tx.query.storages.findFirst({ where }))) {
        await tx
          .insert(storages)
          .values({ name: value.value, createdBy: userId })
      }
    } else if (value.dataTable === "suppliers") {
      if (!(await tx.query.suppliers.findFirst({ where }))) {
        await tx
          .insert(suppliers)
          .values({ name: value.value, createdBy: userId })
      }
    }
  }
}
