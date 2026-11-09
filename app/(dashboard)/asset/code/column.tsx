"use client"

import { buttonVariants } from "@/components/ui/button"
import type { assetCodeIndexType } from "@/data/asset-code"
import { ColumnDef } from "@tanstack/react-table"
import { ClipboardEdit } from "lucide-react"
import Link from "next/link"

export const columns: ColumnDef<assetCodeIndexType>[] = [
  {
    header: "Category",
    accessorFn: (row) => row.category.name,
  },
  {
    header: "Code",
    accessorKey: "code",
  },
  {
    header: "Name",
    accessorKey: "name",
  },
  {
    header: () => <div className="text-right tabular-nums">Amount</div>,
    accessorKey: "defaultAmount",
    cell: ({ row }) => (
      <div className="text-right tabular-nums">
        {(row.original.defaultAmount ?? 0).toLocaleString("id-ID")}
      </div>
    ),
  },
  {
    header: "Action",
    cell: ({ row }) => (
      <Link
        className={buttonVariants({ variant: "link", size: "sm" })}
        href={`/asset/code/${row.original.id}/edit`}
      >
        <ClipboardEdit data-icon="inline-start" />
        Edit
      </Link>
    ),
  },
]
