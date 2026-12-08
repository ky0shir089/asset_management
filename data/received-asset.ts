import "server-only"

import {
  assetCategories,
  assetCodes,
  assetDatas,
  assetTransfers,
  outlets,
  poDetails,
  prDetails,
  users,
} from "@/drizzle/schema"
import { db } from "@/drizzle/db"
import { requirePermission } from "@/lib/auth/permission"
import { hasAnyActiveRole, isSuperAdmin } from "@/lib/auth/permission-query"
import { paginatedResponse, paginationParams } from "@/lib/helper"
import {
  and,
  count,
  desc,
  eq,
  ilike,
  inArray,
  isNotNull,
  ne,
  or,
} from "drizzle-orm"
import { notFound } from "next/navigation"
import { requireUser } from "./require-user"

export async function receivedAssetIndex(
  currentPage: number,
  size: number,
  filters: ListAssetsFilters
) {
  const user = await requireUser()
  await requirePermission("received-asset:browse")

  const pagination = paginationParams(currentPage, size)
  const [superAdmin, canViewAll] = await Promise.all([
    isSuperAdmin(user.id),
    hasAnyActiveRole(user.id, ["Admin GA"]),
  ])
  const conditions = []
  const latestReceivedTransfer = db
    .selectDistinctOn([assetTransfers.assetId], {
      assetId: assetTransfers.assetId,
      userId: assetTransfers.userId,
    })
    .from(assetTransfers)
    .where(eq(assetTransfers.status, "RECEIVED"))
    .orderBy(
      assetTransfers.assetId,
      desc(assetTransfers.createdAt),
      desc(assetTransfers.id)
    )
    .as("latest_received_transfer")

  if (!superAdmin && !canViewAll) {
    conditions.push(eq(assetDatas.createdBy, user.id))
  }

  if (filters.nomorAsset?.trim()) {
    conditions.push(
      ilike(assetDatas.nomorAssets, `%${filters.nomorAsset.trim()}%`)
    )
  }
  if (filters.assetCode?.trim()) {
    const pattern = `%${filters.assetCode.trim()}%`
    conditions.push(
      inArray(
        assetDatas.poDetailId,
        db
          .select({ id: poDetails.id })
          .from(poDetails)
          .innerJoin(prDetails, eq(poDetails.prDtlId, prDetails.id))
          .innerJoin(assetCodes, eq(prDetails.assetCodeId, assetCodes.id))
          .where(
            or(
              ilike(assetCodes.name, pattern),
              ilike(assetCodes.code, pattern)
            )!
          )
      )
    )
  }
  if (filters.location?.trim()) {
    conditions.push(
      inArray(
        assetDatas.outletId,
        db
          .select({ id: outlets.id })
          .from(outlets)
          .where(ilike(outlets.name, `%${filters.location.trim()}%`))
      )
    )
  }
  if (filters.user?.trim()) {
    conditions.push(
      and(
        ne(assetDatas.status, "TERSEDIA"),
        inArray(
          assetDatas.id,
          db
            .select({ assetId: latestReceivedTransfer.assetId })
            .from(latestReceivedTransfer)
            .innerJoin(users, eq(latestReceivedTransfer.userId, users.id))
            .where(ilike(users.name, `%${filters.user.trim()}%`))
        )
      )!
    )
  }
  if (filters.status?.trim()) {
    conditions.push(eq(assetDatas.status, filters.status.trim()))
  }

  const where = conditions.length ? and(...conditions) : undefined

  const [data, [{ count: total }]] = await Promise.all([
    db.query.assetDatas.findMany({
      where,
      with: {
        photos: { columns: { id: true }, limit: 1 },
        poDetail: {
          with: {
            purchaseOrder: {
              with: {
                purchaseRequest: {
                  with: {
                    company: {
                      columns: {
                        code: true,
                      },
                    },
                  },
                },
              },
            },
            prDetail: {
              with: {
                assetCode: {
                  columns: {
                    code: true,
                    name: true,
                  },
                  with: {
                    category: { columns: { name: true } },
                  },
                },
              },
            },
          },
        },
        outlet: {
          columns: {
            id: true,
            outletId: true,
            name: true,
          },
        },
      },
      orderBy: (assetDatas, { desc }) => [desc(assetDatas.createdAt)],
      limit: pagination.pageSize,
      offset: pagination.offset,
    }),
    db.select({ count: count() }).from(assetDatas).where(where),
  ])

  const latestReceivedUsers = data.length
    ? await db
        .selectDistinctOn([assetTransfers.assetId], {
          assetId: assetTransfers.assetId,
          name: users.name,
        })
        .from(assetTransfers)
        .innerJoin(users, eq(assetTransfers.userId, users.id))
        .where(
          and(
            inArray(
              assetTransfers.assetId,
              data.map((asset) => asset.id)
            ),
            eq(assetTransfers.status, "RECEIVED")
          )
        )
        .orderBy(
          assetTransfers.assetId,
          desc(assetTransfers.createdAt),
          desc(assetTransfers.id)
        )
    : []
  const pendingTransfers = data.length
    ? await db
        .select({ assetId: assetTransfers.assetId })
        .from(assetTransfers)
        .where(
          and(
            inArray(
              assetTransfers.assetId,
              data.map((asset) => asset.id)
            ),
            eq(assetTransfers.status, "PENDING")
          )
        )
    : []
  const pendingTransferAssetIds = new Set(
    pendingTransfers.map(({ assetId }) => assetId)
  )
  const receivedUserByAsset = new Map(
    latestReceivedUsers.map(({ assetId, name }) => [assetId, name])
  )

  return paginatedResponse(
    data.map((asset) => {
      const status = pendingTransferAssetIds.has(asset.id)
        ? "PENDING"
        : asset.status
      return {
        ...asset,
        status,
        currentUser:
          status === "DIGUNAKAN"
            ? (receivedUserByAsset.get(asset.id) ?? null)
            : null,
      }
    }),
    total,
    pagination
  )
}

export interface ListAssetsFilters {
  nomorAsset?: string
  assetCode?: string
  location?: string
  user?: string
  status?: string
}

export async function listAssetsIndex(
  currentPage: number,
  size: number,
  filters: ListAssetsFilters
) {
  const user = await requireUser()
  await requirePermission("maintenance:browse")

  const pagination = paginationParams(currentPage, size)
  const [superAdmin, canViewAll, isGaPerusahaan] = await Promise.all([
    isSuperAdmin(user.id),
    hasAnyActiveRole(user.id, ["Admin GA", "Admin IT"]),
    hasAnyActiveRole(user.id, ["GA Perusahaan"]),
  ])
  const conditions = [isNotNull(poDetails.price)]

  if (filters.nomorAsset?.trim()) {
    conditions.push(
      ilike(assetDatas.nomorAssets, `%${filters.nomorAsset.trim()}%`)
    )
  }
  if (filters.assetCode?.trim()) {
    const pattern = `%${filters.assetCode.trim()}%`
    conditions.push(
      inArray(
        prDetails.assetCodeId,
        db
          .select({ id: assetCodes.id })
          .from(assetCodes)
          .where(
            or(
              ilike(assetCodes.name, pattern),
              ilike(assetCodes.code, pattern)
            )!
          )
      )
    )
  }
  if (filters.location?.trim()) {
    conditions.push(ilike(outlets.name, `%${filters.location.trim()}%`))
  }
  if (filters.user?.trim()) {
    conditions.push(
      and(
        ne(assetDatas.status, "TERSEDIA"),
        ilike(users.name, `%${filters.user.trim()}%`)
      )!
    )
  }
  if (filters.status?.trim()) {
    conditions.push(eq(assetDatas.status, filters.status.trim()))
  }

  const latestReceivedTransfer = db
    .selectDistinctOn([assetTransfers.assetId], {
      assetId: assetTransfers.assetId,
      userId: assetTransfers.userId,
    })
    .from(assetTransfers)
    .where(eq(assetTransfers.status, "RECEIVED"))
    .orderBy(
      assetTransfers.assetId,
      desc(assetTransfers.createdAt),
      desc(assetTransfers.id)
    )
    .as("latest_received_transfer")

  // Role filtering
  // 1. Super Administrator, Admin GA, Admin IT: view all data
  // 2. User: view owned data (createdBy) or received transfer user (latestReceivedTransfer.userId)
  // 3. GA Perusahaan: view owned branch and outlets under that branch (user.branchId)
  const isFullAccess = superAdmin || canViewAll

  if (!isFullAccess) {
    if (isGaPerusahaan && user.branchId) {
      const branchOutlets = db
        .select({ id: outlets.id })
        .from(outlets)
        .where(eq(outlets.branchId, user.branchId))

      conditions.push(inArray(assetDatas.outletId, branchOutlets))
    } else {
      conditions.push(
        or(
          eq(assetDatas.createdBy, user.id),
          eq(latestReceivedTransfer.userId, user.id)
        )!
      )
    }
  }

  const where = and(...conditions)
  const baseQuery = () =>
    db
      .select({
        id: assetDatas.id,
        assetNumber: assetDatas.nomorAssets,
        categoryName: assetCategories.name,
        assetCodeName: assetCodes.name,
        outletName: outlets.name,
        purchasePrice: poDetails.price,
        recipientName: users.name,
        status: assetDatas.status,
      })
      .from(assetDatas)
      .innerJoin(poDetails, eq(assetDatas.poDetailId, poDetails.id))
      .innerJoin(prDetails, eq(poDetails.prDtlId, prDetails.id))
      .innerJoin(assetCodes, eq(prDetails.assetCodeId, assetCodes.id))
      .innerJoin(assetCategories, eq(assetCodes.categoryId, assetCategories.id))
      .innerJoin(outlets, eq(assetDatas.outletId, outlets.id))
      .leftJoin(
        latestReceivedTransfer,
        eq(assetDatas.id, latestReceivedTransfer.assetId)
      )
      .leftJoin(users, eq(latestReceivedTransfer.userId, users.id))
      .where(where)

  const [data, [{ count: total }]] = await Promise.all([
    baseQuery()
      .orderBy(desc(assetDatas.createdAt), desc(assetDatas.id))
      .limit(pagination.pageSize)
      .offset(pagination.offset),
    db
      .select({ count: count() })
      .from(assetDatas)
      .innerJoin(poDetails, eq(assetDatas.poDetailId, poDetails.id))
      .innerJoin(prDetails, eq(poDetails.prDtlId, prDetails.id))
      .innerJoin(assetCodes, eq(prDetails.assetCodeId, assetCodes.id))
      .innerJoin(assetCategories, eq(assetCodes.categoryId, assetCategories.id))
      .innerJoin(outlets, eq(assetDatas.outletId, outlets.id))
      .leftJoin(
        latestReceivedTransfer,
        eq(assetDatas.id, latestReceivedTransfer.assetId)
      )
      .leftJoin(users, eq(latestReceivedTransfer.userId, users.id))
      .where(where),
  ])

  return paginatedResponse(
    data.map((asset) => ({
      ...asset,
      recipientName: asset.status === "TERSEDIA" ? null : asset.recipientName,
    })),
    total,
    pagination
  )
}

export async function receivedAssetShow(id: string) {
  const user = await requireUser()
  await requirePermission("received-asset:read")

  const data = await db.query.assetDatas.findFirst({
    where: eq(assetDatas.id, id),
    with: {
      poDetail: {
        columns: {
          id: true,
          quantity: true,
          price: true,
        },
        with: {
          purchaseOrder: {
            columns: {
              id: true,
              poNo: true,
              date: true,
              description: true,
              status: true,
            },
            with: {
              purchaseRequest: {
                columns: {
                  id: true,
                  date: true,
                },
                with: {
                  company: {
                    columns: {
                      code: true,
                      name: true,
                    },
                  },
                },
              },
            },
          },
          prDetail: {
            with: {
              assetCode: {
                columns: {
                  id: true,
                  code: true,
                  name: true,
                },
              },
              specifications: {
                with: {
                  spec: {
                    columns: {
                      name: true,
                    },
                  },
                },
              },
            },
          },
        },
      },
      outlet: {
        columns: {
          id: true,
          outletId: true,
          name: true,
        },
        with: {
          branch: {
            columns: {
              name: true,
            },
          },
        },
      },
      photos: {
        columns: {
          id: true,
          name: true,
          path: true,
        },
      },
    },
  })

  if (!data) {
    notFound()
  }

  const superAdmin = await isSuperAdmin(user.id)
  if (!superAdmin && data.createdBy !== user.id && user.role !== "Admin GA") {
    notFound()
  }

  return data
}

export type receivedAssetIndexType = Awaited<
  ReturnType<typeof receivedAssetIndex>
>["data"][0]
export type listAssetsIndexType = Awaited<
  ReturnType<typeof listAssetsIndex>
>["data"][0]
