import {
  readFile,
  writeFile,
  mkdir,
  rm,
  rename,
  copyFile,
  unlink,
} from "node:fs/promises"
import { basename, join } from "node:path"
import { randomUUID } from "node:crypto"
import QRCode from "qrcode"
import { getUploadFilePath, getUploadLocation, type UploadType } from "./upload-path"

export interface SavedPhoto {
  name: string
  path: string
}

const ALLOWED_MIME = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
])

const MIME_EXT: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "application/pdf": ".pdf",
}

export {
  MAX_PHOTO_FILE_COUNT,
  MAX_PHOTO_FILE_SIZE_BYTES,
  MAX_PHOTO_FILE_SIZE_MB,
  MAX_PHOTO_UPLOAD_SIZE_BYTES,
} from "./upload-constants"
import {
  MAX_PHOTO_FILE_SIZE_BYTES,
  MAX_PHOTO_FILE_SIZE_MB,
  MAX_PO_ATTACHMENT_SIZE_BYTES,
  MAX_PO_ATTACHMENT_SIZE_MB,
} from "./upload-constants"

function uploadDirectory(type: UploadType, id: string, createdAt: Date) {
  return getUploadLocation(type, id, createdAt)
}

function uploadFile(path: string, type: UploadType, ownerId?: string) {
  return getUploadFilePath(path, type, ownerId)
}

function validFilename(filename: string, extension = "(?:jpg|png|webp|pdf)") {
  return new RegExp(`^[a-f0-9-]+\\.${extension}$`, "i").test(filename)
}

export async function savePhotos(
  receiveId: string,
  createdAt: Date,
  files: File[]
): Promise<SavedPhoto[]> {
  const location = uploadDirectory("photoAssets", receiveId, createdAt)
  await mkdir(location.directory, { recursive: true })
  const results: SavedPhoto[] = []

  try {
    for (const file of files) {
      if (!ALLOWED_MIME.has(file.type)) {
        throw new Error(
          `Invalid file type "${file.type}". Allowed: image/jpeg, image/png, image/webp, application/pdf`
        )
      }
      if (file.size > MAX_PHOTO_FILE_SIZE_BYTES) {
        throw new Error(
          `File "${file.name}" exceeds ${MAX_PHOTO_FILE_SIZE_MB} MB limit`
        )
      }

      const filename = `${randomUUID()}${MIME_EXT[file.type] ?? ".jpg"}`
      await writeFile(
        join(location.directory, filename),
        Buffer.from(await file.arrayBuffer())
      )
      results.push({ name: file.name, path: `${location.publicDir}/${filename}` })
    }
    return results
  } catch (err) {
    await Promise.all(
      results.map((photo) => cleanupUploadFile(photo.path, "photoAssets"))
    )
    throw err
  }
}

export async function saveQRCode(
  receiveId: string,
  createdAt: Date,
  nomorAssets: string
): Promise<string> {
  const location = uploadDirectory("assetQrCodes", receiveId, createdAt)
  await mkdir(location.directory, { recursive: true })
  await QRCode.toFile(join(location.directory, "qr.png"), nomorAssets, {
    type: "png",
    width: 300,
    margin: 2,
    color: { dark: "#000000", light: "#ffffff" },
  })
  return `${location.publicDir}/qr.png`
}

export async function cleanupReceiveFiles(
  receiveId: string,
  createdAt: Date
): Promise<void> {
  await Promise.all(
    (["photoAssets", "assetQrCodes"] as const).map((type) =>
      rm(uploadDirectory(type, receiveId, createdAt).directory, {
        recursive: true,
        force: true,
      })
    )
  )
}

export async function saveRentPhotos(
  rentDtlId: string,
  createdAt: Date,
  files: File[]
): Promise<SavedPhoto[]> {
  const location = uploadDirectory("rentPhotoAssets", rentDtlId, createdAt)
  await mkdir(location.directory, { recursive: true })
  const results: SavedPhoto[] = []

  try {
    for (const file of files) {
      if (!ALLOWED_MIME.has(file.type)) {
        throw new Error(
          `Invalid file type "${file.type}". Allowed: image/jpeg, image/png, image/webp, application/pdf`
        )
      }
      if (file.size > MAX_PHOTO_FILE_SIZE_BYTES) {
        throw new Error(
          `File "${file.name}" exceeds ${MAX_PHOTO_FILE_SIZE_MB} MB limit`
        )
      }

      const filename = `${randomUUID()}${MIME_EXT[file.type] ?? ".jpg"}`
      await writeFile(
        join(location.directory, filename),
        Buffer.from(await file.arrayBuffer())
      )
      results.push({ name: file.name, path: `${location.publicDir}/${filename}` })
    }
    return results
  } catch (err) {
    await cleanupRentPhotos(results)
    throw err
  }
}

async function cleanupUploadFile(path: string, type: UploadType) {
  const filePath = uploadFile(path, type)
  if (filePath) await rm(filePath, { force: true })
}

export async function cleanupRentPhotos(photos: SavedPhoto[]): Promise<void> {
  await Promise.all(
    photos.map((photo) => cleanupUploadFile(photo.path, "rentPhotoAssets"))
  )
}

export async function cleanupRentFiles(
  rentDtlId: string,
  createdAt: Date
): Promise<void> {
  await rm(uploadDirectory("rentPhotoAssets", rentDtlId, createdAt).directory, {
    recursive: true,
    force: true,
  })
}

export async function savePurchaseOrderAttachment(
  purchaseOrderId: string,
  createdAt: Date,
  file: File
): Promise<SavedPhoto> {
  if (!/^\d+$/.test(purchaseOrderId)) {
    throw new Error("Invalid purchase order ID")
  }
  if (file.type !== "application/pdf") {
    throw new Error("Attachment must be a PDF")
  }
  if (file.size === 0 || !(await file.slice(0, 5).text()).startsWith("%PDF-")) {
    throw new Error("Attachment must be a valid PDF")
  }
  if (file.size > MAX_PO_ATTACHMENT_SIZE_BYTES) {
    throw new Error(`Attachment exceeds ${MAX_PO_ATTACHMENT_SIZE_MB} MB limit`)
  }

  const location = uploadDirectory("purchaseOrderDocs", purchaseOrderId, createdAt)
  const filename = `${randomUUID()}.pdf`
  await mkdir(location.directory, { recursive: true })
  await writeFile(
    join(location.directory, filename),
    Buffer.from(await file.arrayBuffer())
  )
  return { name: file.name, path: `${location.relativeDir}/${filename}` }
}

export async function readPurchaseOrderAttachment(
  purchaseOrderId: string,
  createdAt: Date,
  path: string
) {
  const filename = basename(path)
  if (!validFilename(filename, "pdf")) return null

  const location = uploadDirectory("purchaseOrderDocs", purchaseOrderId, createdAt)
  const legacyPath = join(
    process.cwd(),
    "data",
    "uploads",
    "purchase-orders",
    purchaseOrderId,
    filename
  )
  const storedFilePath = join(location.directory, filename)
  const filePath = path === filename
    ? storedFilePath
    : uploadFile(path, "purchaseOrderDocs", purchaseOrderId)
  if (
    !filePath ||
    (path !== filename && filePath !== storedFilePath)
  ) {
    return null
  }

  try {
    return {
      buffer: await readFile(path === filename ? legacyPath : filePath),
      contentType: "application/pdf",
    }
  } catch {
    if (path !== filename) return null
    try {
      await mkdir(location.directory, { recursive: true })
      try {
        await rename(legacyPath, storedFilePath)
      } catch (error) {
        if (
          !(error instanceof Error) ||
          !("code" in error) ||
          error.code !== "EXDEV"
        ) {
          throw error
        }
        await copyFile(legacyPath, storedFilePath, 1)
        await unlink(legacyPath)
      }
      return {
        buffer: await readFile(storedFilePath),
        contentType: "application/pdf",
      }
    } catch {
      try {
        return {
          buffer: await readFile(storedFilePath),
          contentType: "application/pdf",
        }
      } catch {
        return null
      }
    }
  }
}

export async function cleanupPurchaseOrderAttachment(
  purchaseOrderId: string,
  path: string
) {
  if (!validFilename(basename(path), "pdf")) return
  const newPath = uploadFile(path, "purchaseOrderDocs", purchaseOrderId)
  const legacyPath = join(
    process.cwd(),
    "data",
    "uploads",
    "purchase-orders",
    purchaseOrderId,
    basename(path)
  )
  if (newPath) await rm(newPath, { force: true })
  if (path === basename(path)) await rm(legacyPath, { force: true })
}

export async function saveRentPaymentProof(
  paymentId: string,
  createdAt: Date,
  file: File
): Promise<SavedPhoto> {
  if (!ALLOWED_MIME.has(file.type))
    throw new Error("Invalid payment proof type")
  if (file.size > MAX_PHOTO_FILE_SIZE_BYTES) {
    throw new Error(`Payment proof exceeds ${MAX_PHOTO_FILE_SIZE_MB} MB limit`)
  }

  const location = uploadDirectory("rentPaymentProofs", paymentId, createdAt)
  const filename = `${randomUUID()}${MIME_EXT[file.type]}`
  await mkdir(location.directory, { recursive: true })
  await writeFile(
    join(location.directory, filename),
    Buffer.from(await file.arrayBuffer())
  )
  return { name: file.name, path: `${location.relativeDir}/${filename}` }
}

export async function cleanupRentPaymentProof(path: string) {
  await cleanupUploadFile(path, "rentPaymentProofs")
}

export async function readRentPaymentProof(
  path: string,
  paymentId: string,
  createdAt: Date
) {
  const filename = basename(path)
  if (!validFilename(filename)) return null
  const location = uploadDirectory("rentPaymentProofs", paymentId, createdAt)
  const filePath = uploadFile(path, "rentPaymentProofs", paymentId)
  const legacyPath = join(process.cwd(), "data", "uploads", "rent-payment-proofs", filename)
  if (filePath && filePath !== join(location.directory, filename)) return null
  if (!filePath && path !== filename) return null
  let storedPath = filePath ?? legacyPath
  if (!filePath) {
    await mkdir(location.directory, { recursive: true })
    try {
      await rename(legacyPath, join(location.directory, filename))
    } catch {
      // A concurrent request may already have moved this file.
    }
    storedPath = join(location.directory, filename)
  }
  const contentType = Object.entries(MIME_EXT).find(
    ([, ext]) => ext === `.${filename.split(".").at(-1)?.toLowerCase()}`
  )?.[0]
  if (!contentType) return null
  try {
    return { buffer: await readFile(storedPath), contentType }
  } catch {
    return null
  }
}
