import { join } from "node:path"

export const UPLOAD_TYPES = [
  "photoAssets",
  "assetQrCodes",
  "rentPhotoAssets",
  "rentPaymentProofs",
  "purchaseOrderDocs",
] as const

export type UploadType = (typeof UPLOAD_TYPES)[number]

const UPLOAD_BASE = join(process.cwd(), "uploads")
const publicTypes = new Set<UploadType>([
  "photoAssets",
  "assetQrCodes",
  "rentPhotoAssets",
])
const dateFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Jakarta",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
})

export function isUploadType(value: string): value is UploadType {
  return (UPLOAD_TYPES as readonly string[]).includes(value)
}

export function isPublicUploadType(value: string): value is UploadType {
  return isUploadType(value) && publicTypes.has(value)
}

export function getUploadLocation(type: UploadType, id: string, date: Date) {
  if (!/^[a-zA-Z0-9_-]+$/.test(id)) throw new Error("Invalid upload ID")
  if (Number.isNaN(date.getTime())) throw new Error("Invalid upload date")

  const parts = Object.fromEntries(
    dateFormatter
      .formatToParts(date)
      .filter(
        (part) =>
          part.type === "year" || part.type === "month" || part.type === "day"
      )
      .map((part) => [part.type, part.value])
  )
  const datePath = [parts.year, parts.month, parts.day]
  if (datePath.some((part) => !part)) throw new Error("Invalid upload date")
  const relativeDir = [...datePath, type, id].join("/")

  return {
    directory: join(UPLOAD_BASE, ...datePath, type, id),
    relativeDir,
    publicDir: `/uploads/${relativeDir}`,
  }
}

export function getUploadObjectKey(
  path: string,
  type: UploadType,
  ownerId?: string
) {
  const storedPath = path.startsWith("/uploads/")
    ? path.slice("/uploads/".length)
    : path
  if (
    path.includes("\\") ||
    (path.startsWith("/") && !path.startsWith("/uploads/")) ||
    (path.startsWith("/uploads/") && path !== `/uploads/${storedPath}`) ||
    path.split("/").some((segment) => segment === "." || segment === "..")
  ) {
    return null
  }
  const match = new RegExp(
    `^\\d{4}/(?:0[1-9]|1[0-2])/(?:0[1-9]|[12]\\d|3[01])/${type}/([a-zA-Z0-9_-]+)/(?:[a-f0-9-]+\\.(?:jpg|png|webp|pdf)|qr\\.png)$`,
    "i"
  ).exec(storedPath)
  if (!match || (ownerId && match[1] !== ownerId)) return null
  if (
    type === "assetQrCodes" &&
    !/^qr\.png$/i.test(storedPath.split("/").at(-1)!)
  ) {
    return null
  }
  return storedPath
}

export function getUploadFilePath(
  path: string,
  type: UploadType,
  ownerId?: string
) {
  if (path.includes("\\") || path.startsWith("/")) return null
  const storedPath = path
  const match = new RegExp(
    `^\\d{4}/(?:0[1-9]|1[0-2])/(?:0[1-9]|[12]\\d|3[01])/${type}/([a-zA-Z0-9_-]+)/(?:[a-f0-9-]+\\.(?:jpg|png|webp|pdf)|qr\\.png)$`,
    "i"
  ).exec(storedPath)
  if (!match || (ownerId && match[1] !== ownerId)) return null
  if (
    type === "assetQrCodes" &&
    !/^qr\.png$/i.test(storedPath.split("/").at(-1)!)
  ) {
    return null
  }

  return join(UPLOAD_BASE, ...storedPath.split("/"))
}
