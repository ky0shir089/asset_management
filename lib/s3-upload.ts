import "server-only"
import { randomUUID } from "node:crypto"
import {
  DeleteObjectCommand,
  DeleteObjectsCommand,
  GetObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3"
import QRCode from "qrcode"
import { env } from "@/lib/env"
import {
  getUploadLocation,
  getUploadObjectKey,
  type UploadType,
} from "@/lib/upload-path"
import { MAX_PHOTO_FILE_SIZE_BYTES } from "@/lib/upload-constants"

const client = new S3Client({
  endpoint: env.NEO_ENDPOINT,
  region: "idn",
  forcePathStyle: true,
  credentials: {
    accessKeyId: env.NEO_ACCESS_KEY,
    secretAccessKey: env.NEO_SECRET,
  },
})

const images = {
  "image/jpeg": { extension: ".jpg", signature: [0xff, 0xd8, 0xff] },
  "image/png": {
    extension: ".png",
    signature: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
  },
  "image/webp": { extension: ".webp", signature: null },
} as const

const extensions = {
  ...Object.fromEntries(
    Object.entries(images).map(([type, image]) => [type, image.extension])
  ),
  "application/pdf": ".pdf",
} as const

function uploadKey(
  type: UploadType,
  ownerId: string,
  date: Date,
  extension: string
) {
  return `${getUploadLocation(type, ownerId, date).relativeDir}/${randomUUID()}${extension}`
}

async function putObject(key: string, body: Buffer, contentType: string) {
  await client.send(
    new PutObjectCommand({
      Bucket: env.NEO_BUCKET,
      Key: key,
      Body: body,
      ContentType: contentType,
    })
  )
  return key
}

function validateContent(file: File, body: Buffer) {
  const image = images[file.type as keyof typeof images]
  if (
    image?.signature &&
    !image.signature.every((byte, index) => body[index] === byte)
  ) {
    throw new Error("Image content does not match its MIME type")
  }
  if (
    file.type === "image/webp" &&
    (body.toString("ascii", 0, 4) !== "RIFF" ||
      body.toString("ascii", 8, 12) !== "WEBP")
  ) {
    throw new Error("Image content does not match its MIME type")
  }
  if (
    file.type === "application/pdf" &&
    !body.subarray(0, 5).toString("ascii").startsWith("%PDF-")
  ) {
    throw new Error("File content does not match its MIME type")
  }
}

export async function uploadFile(
  file: File,
  type: UploadType,
  ownerId: string,
  date: Date,
  maxBytes = MAX_PHOTO_FILE_SIZE_BYTES
) {
  const extension = extensions[file.type as keyof typeof extensions]
  if (!extension) throw new Error("File must be JPEG, PNG, WebP, or PDF")
  if (!file.size || file.size > maxBytes) {
    throw new Error("File is empty or exceeds the upload size limit")
  }
  if (
    type !== "photoAssets" &&
    type !== "rentPhotoAssets" &&
    type !== "assetQrCodes" &&
    file.type !== "application/pdf"
  ) {
    throw new Error("This upload location only accepts PDF files")
  }
  const body = Buffer.from(await file.arrayBuffer())
  validateContent(file, body)
  const key = uploadKey(type, ownerId, date, extension)
  await putObject(key, body, file.type)
  return type === "photoAssets" ||
    type === "rentPhotoAssets" ||
    type === "assetQrCodes"
    ? `/uploads/${key}`
    : key
}

export async function uploadQRCode(
  assetId: string,
  createdAt: Date,
  assetNumber: string
) {
  const location = getUploadLocation("assetQrCodes", assetId, createdAt)
  const key = `${location.relativeDir}/qr.png`
  const body = await QRCode.toBuffer(assetNumber, {
    type: "png",
    width: 300,
    margin: 2,
    color: { dark: "#000000", light: "#ffffff" },
  })
  await putObject(key, body, "image/png")
  return `/uploads/${key}`
}

export async function deleteObject(key: string) {
  await client.send(
    new DeleteObjectCommand({ Bucket: env.NEO_BUCKET, Key: key })
  )
}

export async function deleteStoredObject(
  path: string,
  type: UploadType,
  ownerId?: string
) {
  const key = getUploadObjectKey(path, type, ownerId)
  if (!key) return
  await deleteObject(key)
}

export async function deleteObjectsUnder(prefix: string) {
  let continuationToken: string | undefined
  do {
    const page = await client.send(
      new ListObjectsV2Command({
        Bucket: env.NEO_BUCKET,
        Prefix: prefix,
        ContinuationToken: continuationToken,
      })
    )
    const objects = (page.Contents ?? []).flatMap(({ Key }) =>
      Key?.startsWith(prefix) ? [{ Key }] : []
    )
    if (objects.length) {
      const result = await client.send(
        new DeleteObjectsCommand({
          Bucket: env.NEO_BUCKET,
          Delete: { Objects: objects, Quiet: true },
        })
      )
      if (result.Errors?.length) {
        throw new Error(`Failed to delete ${result.Errors.length} S3 object(s)`)
      }
    }
    continuationToken = page.NextContinuationToken
  } while (continuationToken)
}

export async function readStoredObject(
  path: string,
  type: UploadType,
  ownerId?: string
) {
  const key = getUploadObjectKey(path, type, ownerId)
  if (!key) return null
  return readObject(key)
}

export async function readObject(key: string) {
  try {
    const result = await client.send(
      new GetObjectCommand({ Bucket: env.NEO_BUCKET, Key: key })
    )
    if (!result.Body) return null
    return {
      buffer: Buffer.from(await result.Body.transformToByteArray()),
      contentType: result.ContentType ?? "application/octet-stream",
    }
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "$metadata" in error &&
      typeof error.$metadata === "object" &&
      error.$metadata !== null &&
      "httpStatusCode" in error.$metadata &&
      error.$metadata.httpStatusCode === 404
    ) {
      return null
    }
    throw error
  }
}
