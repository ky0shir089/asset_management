import { readFile } from "node:fs/promises"
import { extname, isAbsolute, join, relative, resolve } from "node:path"
import { notFound } from "next/navigation"
import { readStoredObject } from "@/lib/s3-upload"
import {
  getUploadFilePath,
  getUploadObjectKey,
  isPublicUploadType,
} from "@/lib/upload-path"

const UPLOAD_BASE = join(process.cwd(), "uploads")
const CONTENT_TYPES: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".pdf": "application/pdf",
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const { path } = await params
  if (
    path.length !== 6 ||
    !/^\d{4}$/.test(path[0]!) ||
    !/^\d{2}$/.test(path[1]!) ||
    !/^\d{2}$/.test(path[2]!) ||
    !isPublicUploadType(path[3]!)
  ) {
    notFound()
  }
  const storedPath = path.join("/")
  const key = getUploadObjectKey(storedPath, path[3]!)
  if (!key) notFound()
  const contentType = CONTENT_TYPES[extname(key).toLowerCase()]
  if (!contentType) notFound()

  const object = await readStoredObject(storedPath, path[3]!)
  if (object) {
    return new Response(new Uint8Array(object.buffer), {
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    })
  }
  const filePath = getUploadFilePath(storedPath, path[3]!)
  if (!filePath) notFound()
  const relativePath = relative(UPLOAD_BASE, resolve(filePath))
  if (relativePath.startsWith("..") || isAbsolute(relativePath)) notFound()
  try {
    return new Response(await readFile(filePath), {
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    })
  } catch {
    notFound()
  }
}
