import { db } from "@/drizzle/db"
import { rentAssets } from "@/drizzle/schema"
import { cleanupRentPhotos, saveRentPhotos, type SavedPhoto } from "@/lib/local-upload"
import { ilike, sql } from "drizzle-orm"

export async function generateRentNumber(
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
  createdAt = new Date()
) {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
  })
  const parts = Object.fromEntries(
    formatter
      .formatToParts(createdAt)
      .filter((part) => part.type === "year" || part.type === "month")
      .map((part) => [part.type, part.value])
  )
  const prefix = `SWA/${parts.year}/${parts.month}/`
  const yearScope = `SWA/${parts.year}/`

  await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${yearScope}))`)

  const [{ lastSequence }] = await tx
    .select({
      lastSequence:
        sql`coalesce(max(substring(${rentAssets.rentNo} from '/([0-9]+)$')::numeric), 0)`.mapWith(
          Number
        ),
    })
    .from(rentAssets)
    .where(ilike(rentAssets.rentNo, `${yearScope}%`))

  if (lastSequence >= 99_999) {
    throw new Error("Yearly asset lease number capacity reached")
  }

  const sequence = String(lastSequence + 1).padStart(5, "0")

  return `${prefix}${sequence}`
}

export function collectPhotoGroups(formData: FormData, detailCount: number): File[][] {
  return Array.from({ length: detailCount }, (_, index) =>
    formData
      .getAll(`photos-${index}`)
      .filter((entry): entry is File => entry instanceof File && entry.size > 0)
  )
}

export type PreparedRentDetail = {
  id: string
  createdAt: Date
  photos: SavedPhoto[]
}

export function collectDetailPhotos(formData: FormData, detailId: string) {
  return formData
    .getAll(`photos-${detailId}`)
    .filter((entry): entry is File => entry instanceof File && entry.size > 0)
}

export async function prepareDetailPhotos(
  details: Array<{ id: string; createdAt: Date; photos: File[] }>
) {
  const prepared: PreparedRentDetail[] = []
  try {
    for (const detail of details) {
      prepared.push({
        id: detail.id,
        createdAt: detail.createdAt,
        photos: await saveRentPhotos(detail.id, detail.createdAt, detail.photos),
      })
    }
    return prepared
  } catch (error) {
    await cleanupRentPhotos(prepared.flatMap((detail) => detail.photos))
    throw error
  }
}

export class AssetLeaseWorkflowError extends Error {}
