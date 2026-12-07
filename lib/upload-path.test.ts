import assert from "node:assert/strict"
import { test } from "node:test"
import { getUploadObjectKey, getUploadLocation } from "./upload-path.ts"

const date = new Date("2026-12-07T00:00:00.000Z")
const key = `${getUploadLocation("photoAssets", "42", date).relativeDir}/123e4567-e89b-12d3-a456-426614174000.jpg`

test("accepts stored and public paths for matching owner", () => {
  assert.equal(getUploadObjectKey(key, "photoAssets", "42"), key)
  assert.equal(getUploadObjectKey(`/uploads/${key}`, "photoAssets", "42"), key)
})

test("rejects traversal, wrong owner, and malformed public paths", () => {
  assert.equal(getUploadObjectKey(key, "photoAssets", "43"), null)
  assert.equal(
    getUploadObjectKey(key.replace("42/", "42/../"), "photoAssets"),
    null
  )
  assert.equal(getUploadObjectKey(`/uploads/${key}/extra`, "photoAssets"), null)
  assert.equal(
    getUploadObjectKey(
      `/uploads/${key.replace("photoAssets", "rentPaymentProofs")}`,
      "photoAssets"
    ),
    null
  )
})
