import { db } from "@/drizzle/db"
import { villages } from "@/drizzle/schema"
import { and, eq } from "drizzle-orm"
import type { supplierSchemaType } from "@/lib/formSchemas/supplier-schema"

export async function isValidSupplierLocation(values: supplierSchemaType) {
  const village = await db.query.villages.findFirst({
    where: and(
      eq(villages.id, values.villageId),
      eq(villages.provinceId, values.provinceId),
      eq(villages.regencyId, values.regencyId),
      eq(villages.districtId, values.districtId)
    ),
    columns: { id: true },
  })

  return Boolean(village)
}
