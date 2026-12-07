"use client"

import { ColumnDef } from "@tanstack/react-table"
import { ClipboardEdit } from "lucide-react"
import Link from "next/link"
import { buttonVariants } from "@/components/ui/button"
import type { companyIndexType } from "@/data/company"

export const columns: ColumnDef<companyIndexType>[] = [
  {
    header: "ID",
    accessorKey: "id",
  },
  {
    header: "Talenta Company ID",
    accessorKey: "talentaCompanyId",
  },
  {
    header: "Name",
    accessorKey: "name",
  },
  {
    header: "Code",
    accessorKey: "code",
  },
  {
    header: "Address",
    accessorKey: "address",
  },
  {
    header: "NPWP",
    accessorKey: "npwp",
  },
  {
    header: "Status",
    cell: ({ row }) => (row.original.isActive ? "Active" : "Inactive"),
  },
  {
    header: "Action",
    cell: ({ row }) => (
      <Link
        className={buttonVariants({ variant: "link", size: "sm" })}
        href={`/network/company/${row.original.id}/edit`}
      >
        <ClipboardEdit data-icon="inline-start" />
        Edit
      </Link>
    ),
  },
]
