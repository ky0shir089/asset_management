import { readFile, rm } from "node:fs/promises"
import { basename, extname, join } from "node:path"
import {
  deleteObject,
  deleteObjectsUnder,
  readStoredObject,
  uploadFile as uploadS3File,
  uploadQRCode,
} from "./s3-upload"
import {
  getUploadFilePath,
  getUploadLocation,
  getUploadObjectKey,
  type UploadType,
} from "./upload-path"

export interface SavedPhoto {
  name: string
  path: string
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

const ALLOWED_MIME = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
])
const CONTENT_TYPES: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".pdf": "application/pdf",
}

function uploadDirectory(type: UploadType, id: string, createdAt: Date) {
  return getUploadLocation(type, id, createdAt)
}

function validFilename(filename: string, extension = "(?:jpg|png|webp|pdf)") {
  return new RegExp(`^[a-f0-9-]+\\.${extension}$`, "i").test(filename)
}

async function readLegacyFile(
  path: string,
  type: UploadType,
  ownerId?: string
) {
  const relativePath = path.startsWith("/uploads/")
    ? path.slice("/uploads/".length)
    : path
  const filePath = getUploadFilePath(relativePath, type, ownerId)
  if (!filePath) return null
  try {
    return await readFile(filePath)
  } catch {
    return null
  }
}

export async function savePhotos(
  receiveId: string,
  createdAt: Date,
  files: File[]
): Promise<SavedPhoto[]> {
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
      results.push({
        name: file.name,
        path: await uploadS3File(file, "photoAssets", receiveId, createdAt),
      })
    }
    return results
  } catch (error) {
    await Promise.all(
      results.map(async (photo) => {
        const key = getUploadObjectKey(photo.path, "photoAssets", receiveId)
        if (key) await deleteObject(key)
      })
    )
    throw error
  }
}

export async function saveQRCode(
  receiveId: string,
  createdAt: Date,
  nomorAssets: string
): Promise<string> {
  return uploadQRCode(receiveId, createdAt, nomorAssets)
}

export async function cleanupReceiveFiles(
  receiveId: string,
  createdAt: Date
): Promise<void> {
  await Promise.all(
    (["photoAssets", "assetQrCodes"] as const).flatMap((type) => [
      deleteObjectsUnder(
        `${uploadDirectory(type, receiveId, createdAt).relativeDir}/`
      ),
      rm(uploadDirectory(type, receiveId, createdAt).directory, {
        recursive: true,
        force: true,
      }),
    ])
  )
}

export async function saveRentPhotos(
  rentDtlId: string,
  createdAt: Date,
  files: File[]
): Promise<SavedPhoto[]> {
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
      results.push({
        name: file.name,
        path: await uploadS3File(file, "rentPhotoAssets", rentDtlId, createdAt),
      })
    }
    return results
  } catch (error) {
    await Promise.all(
      results.map(async (photo) => {
        const key = getUploadObjectKey(photo.path, "rentPhotoAssets", rentDtlId)
        if (key) await deleteObject(key)
      })
    )
    throw error
  }
}

async function cleanupUploadFile(path: string, type: UploadType) {
  const key = getUploadObjectKey(path, type)
  if (key) await deleteObject(key)
  const localPath = getUploadFilePath(
    path.startsWith("/uploads/") ? path.slice("/uploads/".length) : path,
    type
  )
  if (localPath) await rm(localPath, { force: true })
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
  await Promise.all([
    deleteObjectsUnder(
      `${uploadDirectory("rentPhotoAssets", rentDtlId, createdAt).relativeDir}/`
    ),
    rm(uploadDirectory("rentPhotoAssets", rentDtlId, createdAt).directory, {
      recursive: true,
      force: true,
    }),
  ])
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
  if (file.size === 0 || file.size > MAX_PO_ATTACHMENT_SIZE_BYTES) {
    throw new Error(`Attachment exceeds ${MAX_PO_ATTACHMENT_SIZE_MB} MB limit`)
  }
  return {
    name: file.name,
    path: await uploadS3File(
      file,
      "purchaseOrderDocs",
      purchaseOrderId,
      createdAt,
      MAX_PO_ATTACHMENT_SIZE_BYTES
    ),
  }
}

export async function readPurchaseOrderAttachment(
  purchaseOrderId: string,
  createdAt: Date,
  path: string
) {
  const filename = basename(path)
  if (!validFilename(filename, "pdf")) return null
  const key = getUploadObjectKey(path, "purchaseOrderDocs", purchaseOrderId)
  if (
    key &&
    key !==
      `${uploadDirectory("purchaseOrderDocs", purchaseOrderId, createdAt).relativeDir}/${filename}`
  ) {
    return null
  }
  if (key) {
    const object = await readStoredObject(
      path,
      "purchaseOrderDocs",
      purchaseOrderId
    )
    if (object) return { buffer: object.buffer, contentType: "application/pdf" }
    const localPath = getUploadFilePath(
      path,
      "purchaseOrderDocs",
      purchaseOrderId
    )
    if (localPath) {
      try {
        return {
          buffer: await readFile(localPath),
          contentType: "application/pdf",
        }
      } catch {
        return null
      }
    }
    return null
  }

  const legacyPath = join(
    process.cwd(),
    "data",
    "uploads",
    "purchase-orders",
    purchaseOrderId,
    filename
  )
  if (path === filename) {
    try {
      return {
        buffer: await readFile(legacyPath),
        contentType: "application/pdf",
      }
    } catch {
      return null
    }
  }
  const buffer = await readLegacyFile(
    path,
    "purchaseOrderDocs",
    purchaseOrderId
  )
  return buffer ? { buffer, contentType: "application/pdf" } : null
}

export async function cleanupPurchaseOrderAttachment(
  purchaseOrderId: string,
  path: string
) {
  if (!/^\d+$/.test(purchaseOrderId) || !validFilename(basename(path), "pdf")) {
    return
  }
  const key = getUploadObjectKey(path, "purchaseOrderDocs", purchaseOrderId)
  if (key) await deleteObject(key)
  const localPath = getUploadFilePath(
    path,
    "purchaseOrderDocs",
    purchaseOrderId
  )
  const legacyPath = join(
    process.cwd(),
    "data",
    "uploads",
    "purchase-orders",
    purchaseOrderId,
    basename(path)
  )
  if (localPath) await rm(localPath, { force: true })
  if (path === basename(path)) await rm(legacyPath, { force: true })
}

export async function saveRentPaymentProof(
  paymentId: string,
  createdAt: Date,
  file: File
): Promise<SavedPhoto> {
  if (!ALLOWED_MIME.has(file.type)) {
    throw new Error("Invalid payment proof type")
  }
  if (file.size > MAX_PHOTO_FILE_SIZE_BYTES) {
    throw new Error(`Payment proof exceeds ${MAX_PHOTO_FILE_SIZE_MB} MB limit`)
  }
  return {
    name: file.name,
    path: await uploadS3File(
      file,
      "rentPaymentProofs",
      paymentId,
      createdAt,
      file.type === "application/pdf"
        ? MAX_PO_ATTACHMENT_SIZE_BYTES
        : MAX_PHOTO_FILE_SIZE_BYTES
    ),
  }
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
  const key = getUploadObjectKey(path, "rentPaymentProofs", paymentId)
  if (
    key &&
    key !==
      `${uploadDirectory("rentPaymentProofs", paymentId, createdAt).relativeDir}/${filename}`
  ) {
    return null
  }
  if (key) {
    const object = await readStoredObject(path, "rentPaymentProofs", paymentId)
    if (object) return object
    const localPath = getUploadFilePath(path, "rentPaymentProofs", paymentId)
    if (!localPath) return null
    try {
      const extension = extname(filename).toLowerCase()
      const contentType = CONTENT_TYPES[extension]
      return contentType
        ? { buffer: await readFile(localPath), contentType }
        : null
    } catch {
      return null
    }
  }

  const legacyPath = join(
    process.cwd(),
    "data",
    "uploads",
    "rent-payment-proofs",
    filename
  )
  if (path === filename) {
    try {
      const extension = extname(filename).toLowerCase()
      const contentType = {
        ".jpg": "image/jpeg",
        ".png": "image/png",
        ".webp": "image/webp",
        ".pdf": "application/pdf",
      }[extension]
      if (!contentType) return null
      return { buffer: await readFile(legacyPath), contentType }
    } catch {
      return null
    }
  }
  const buffer = await readLegacyFile(path, "rentPaymentProofs", paymentId)
  if (!buffer) return null
  const contentType = CONTENT_TYPES[extname(filename).toLowerCase()]
  return contentType ? { buffer, contentType } : null
}
