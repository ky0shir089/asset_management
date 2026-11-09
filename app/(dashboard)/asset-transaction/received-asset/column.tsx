"use client"

import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import type { receivedAssetIndexType } from "@/data/received-asset"
import { ColumnDef } from "@tanstack/react-table"
import { Eye } from "lucide-react"
import Link from "next/link"

const priceFormatter = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
})

export const columns: ColumnDef<receivedAssetIndexType>[] = [
  {
    header: "Asset Number",
    accessorKey: "nomorAssets",
    cell: ({ row }) => (
      <div className="flex flex-wrap items-center gap-2">
        <span>{row.original.nomorAssets}</span>
        {row.original.photos.length === 0 && (
          <Badge variant="outline">No photos</Badge>
        )}
      </div>
    ),
  },
  {
    header: "Company",
    accessorFn: (row) =>
      row.poDetail?.purchaseOrder?.purchaseRequest?.company?.code ?? "-",
  },
  {
    header: "Asset Category",
    accessorFn: (row) =>
      row.poDetail?.prDetail?.assetCode?.category?.name ?? "-",
  },
  {
    header: "Asset Code",
    accessorFn: (row) => row.poDetail?.prDetail?.assetCode?.code ?? "-",
  },
  {
    header: "Asset Name",
    accessorFn: (row) => row.poDetail?.prDetail?.assetCode?.name ?? "-",
  },
  {
    header: "Harga Beli",
    accessorFn: (row) => row.poDetail?.price,
    cell: ({ row }) => (
      <span className="block text-right tabular-nums">
        {row.original.poDetail?.price != null
          ? priceFormatter.format(row.original.poDetail.price)
          : "-"}
      </span>
    ),
  },
  {
    header: "Outlet",
    accessorFn: (row) => row.outlet?.name ?? "-",
  },
  {
    header: "Current User",
    accessorFn: (row) => row.currentUser ?? "-",
  },
  {
    header: "Condition",
    accessorKey: "condition",
  },
  {
    header: "Status",
    accessorKey: "status",
  },
  {
    header: "Action",
    cell: ({ row }) => {
      return (
        <Link
          className={buttonVariants({ variant: "link", size: "sm" })}
          href={`/asset-transaction/received-asset/${row.original.id}`}
        >
          <Eye data-icon="inline-start" />
          View
        </Link>
      )
    },
  },
]
