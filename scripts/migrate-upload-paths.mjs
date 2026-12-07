import assert from "node:assert/strict"
import { access, mkdir, rename, copyFile, unlink } from "node:fs/promises"
import { basename, dirname, join, relative } from "node:path"
import "dotenv/config"
import pg from "pg"
import { getUploadLocation } from "../lib/upload-path.ts"

const { Pool } = pg
const pool = new Pool({ connectionString: process.env.DATABASE_URL })
const root = process.cwd()
const apply = process.argv.includes("--apply")

assert.equal(
  getUploadLocation("photoAssets", "7", new Date("2024-04-05T18:30:00Z"))
    .relativeDir,
  "2024/04/06/photoAssets/7"
)

const specs = [
  {
    table: "asset_datas",
    idColumn: "id",
    pathColumn: "qr_code_path",
    type: "assetQrCodes",
    isPublic: true,
    query: `select id::text as id, id::text as owner_id, created_at, qr_code_path as path from asset_datas where qr_code_path is not null`,
    legacy: (row, filename) => join(root, "public", "uploads", "received-assets", row.owner_id, filename),
  },
  {
    table: "photo_assets",
    idColumn: "id",
    pathColumn: "path",
    type: "photoAssets",
    isPublic: true,
    query: `select p.id::text as id, p.receive_id::text as owner_id, a.created_at, p.path from photo_assets p join asset_datas a on a.id = p.receive_id`,
    legacy: (row, filename) => join(root, "public", "uploads", "received-assets", row.owner_id, "photos", filename),
  },
  {
    table: "rent_photo_assets",
    idColumn: "id",
    pathColumn: "path",
    type: "rentPhotoAssets",
    isPublic: true,
    query: `select p.id::text as id, coalesce(p.rent_dtl_id, t.id)::text as owner_id, p.rent_dtl_id::text as rent_dtl_id, p.transfer_id::text as transfer_id, coalesce(d.created_at, t.created_at) as created_at, p.path, p.type from rent_photo_assets p left join rent_asset_details d on d.id = p.rent_dtl_id left join asset_transfers t on t.id = p.transfer_id`,
    legacy: (row, filename) => join(
      root,
      "public",
      "uploads",
      "rent-assets",
      row.type === "RECEIVE" ? row.rent_dtl_id ?? row.transfer_id : row.owner_id,
      "photos",
      filename
    ),
  },
  {
    table: "rent_invoice_payments",
    idColumn: "id",
    pathColumn: "proof_path",
    type: "rentPaymentProofs",
    isPublic: false,
    query: `select id::text as id, id::text as owner_id, created_at, proof_path as path from rent_invoice_payments where proof_path is not null`,
    legacy: (_row, filename) => join(root, "data", "uploads", "rent-payment-proofs", filename),
  },
  {
    table: "po_docs",
    idColumn: "id",
    pathColumn: "file_path",
    type: "purchaseOrderDocs",
    isPublic: false,
    query: `select d.id::text as id, d.po_id::text as owner_id, p.created_at, d.file_path as path from po_docs d join purchase_orders p on p.id = d.po_id`,
    legacy: (row, filename) => join(root, "data", "uploads", "purchase-orders", row.owner_id, filename),
  },
]

function targetFor(spec, row) {
  const filename = basename(row.path)
  if (
    !/^[a-f0-9-]+\.(jpg|jpeg|png|webp|pdf)$/i.test(filename) &&
    !(spec.type === "assetQrCodes" && filename === "qr.png")
  ) {
    throw new Error(`Invalid stored filename for ${spec.table} row ${row.id}`)
  }
  const location = getUploadLocation(spec.type, row.owner_id, new Date(row.created_at))
  const path = spec.isPublic
    ? `${location.publicDir}/${filename}`
    : `${location.relativeDir}/${filename}`
  const filePath = join(location.directory, filename)
  const oldPath = row.path.replace(/^\/uploads\//, "")
  const sourcePath = oldPath === `${location.relativeDir}/${filename}`
    ? filePath
    : spec.legacy(row, filename)
  if (sourcePath !== filePath && relative(root, sourcePath).startsWith("..")) {
    throw new Error(`Invalid source path for ${spec.table} row ${row.id}`)
  }
  return { path, filePath, sourcePath }
}

async function exists(path) {
  try {
    await access(path)
    return true
  } catch {
    return false
  }
}

async function moveFile(source, destination) {
  if (source === destination) return
  const [sourceExists, destinationExists] = await Promise.all([
    exists(source),
    exists(destination),
  ])
  if (!sourceExists && destinationExists) return
  if (!sourceExists) throw new Error(`Upload file missing: ${relative(root, source)}`)
  if (destinationExists) throw new Error(`Upload destination already exists: ${relative(root, destination)}`)

  await mkdir(dirname(destination), { recursive: true })
  try {
    await rename(source, destination)
  } catch (error) {
    if (error.code !== "EXDEV") throw error
    await copyFile(source, destination, 1)
    await unlink(source)
  }
}

const changes = []
let missing = 0
try {
  for (const spec of specs) {
    const { rows } = await pool.query(spec.query)
    for (const row of rows) {
      const target = targetFor(spec, row)
      const [sourceExists, destinationExists] = await Promise.all([
        exists(target.sourcePath),
        exists(target.filePath),
      ])
      if (!sourceExists && !destinationExists) {
        missing++
        console.error(`Missing ${spec.table} row ${row.id}: ${row.path}`)
        continue
      }
      changes.push({ spec, row, ...target })
    }
  }

  console.log(`${apply ? "Applying" : "Dry run"}: ${changes.length} file paths; ${missing} missing files`)
  if (apply && missing) {
    throw new Error("Migration stopped because referenced upload files are missing")
  }
  if (!apply) {
    console.log("Run with --apply to move files and update database paths.")
    process.exitCode = missing ? 1 : 0
  } else {
    for (const change of changes) {
      await moveFile(change.sourcePath, change.filePath)
    }
    const client = await pool.connect()
    try {
      await client.query("begin")
      for (const { spec, row, path } of changes) {
        if (row.path === path) continue
        const result = await client.query(
          `update ${spec.table} set ${spec.pathColumn} = $1 where ${spec.idColumn}::text = $2 and ${spec.pathColumn} = $3`,
          [path, row.id, row.path]
        )
        if (result.rowCount !== 1) {
          throw new Error(`Upload path changed concurrently: ${spec.table} row ${row.id}`)
        }
      }
      await client.query("commit")
      console.log("Upload files and database paths migrated.")
    } catch (error) {
      await client.query("rollback")
      throw error
    } finally {
      client.release()
    }
  }
} finally {
  await pool.end()
}
