import {
  MAX_PHOTO_FILE_SIZE_BYTES,
  MAX_PHOTO_FILE_SIZE_MB,
} from "@/lib/local-upload"

const ALLOWED_PHOTO_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
]

export function collectPhotoGroups(formData: FormData, receivedQuantity: number): File[][] {
  const photoGroups: File[][] = []

  for (let index = 0; index < receivedQuantity; index++) {
    const files = formData
      .getAll(`photos-${index}`)
      .filter((entry): entry is File => entry instanceof File && entry.size > 0)

    for (const file of files) {
      if (!ALLOWED_PHOTO_MIME_TYPES.includes(file.type)) {
        throw new Error(
          `Invalid file type "${file.type}". Allowed: image/jpeg, image/png, image/webp, application/pdf`
        )
      }
      if (file.size > MAX_PHOTO_FILE_SIZE_BYTES) {
        throw new Error(`File "${file.name}" exceeds ${MAX_PHOTO_FILE_SIZE_MB} MB limit`)
      }
    }
    photoGroups.push(files)
  }
  return photoGroups
}
