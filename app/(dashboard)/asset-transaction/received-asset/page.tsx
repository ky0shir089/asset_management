import { DataTable } from "@/components/ui/data-table"
import {
  receivedAssetIndex,
  type ListAssetsFilters,
} from "@/data/received-asset"
import { columns } from "./column"
import Link from "next/link"
import { buttonVariants } from "@/components/ui/button"
import { Suspense } from "react"
import { DataTableSkeleton } from "@/components/data-table-skeleton"
import AssetListFilters from "../../asset/list-asset/_components/AssetListFilters"
import { getSearchParam, type SearchParamValue } from "@/lib/helper"

const RenderTable = async ({
  currentPage,
  size,
  filters,
}: {
  currentPage: number
  size: number
  filters: ListAssetsFilters
}) => {
  const result = await receivedAssetIndex(currentPage, size, filters)
  const { data, meta } = result

  return <DataTable columns={columns} data={data} meta={meta} />
}

export default async function ReceivedAssetPage({
  searchParams,
}: {
  searchParams: Promise<{
    page?: SearchParamValue
    size?: SearchParamValue
    nomorAsset?: SearchParamValue
    assetCode?: SearchParamValue
    location?: SearchParamValue
    user?: SearchParamValue
    status?: SearchParamValue
  }>
}) {
  const params = await searchParams
  const currentPage = Number(getSearchParam(params.page) ?? 1)
  const size = Number(getSearchParam(params.size) ?? 10)
  const filters: ListAssetsFilters = {
    nomorAsset: getSearchParam(params.nomorAsset),
    assetCode: getSearchParam(params.assetCode),
    location: getSearchParam(params.location),
    user: getSearchParam(params.user),
    status: getSearchParam(params.status),
  }
  const filterKey = Object.values(filters).join("-")

  return (
    <>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="mb-4 text-3xl font-bold">Received Asset</h2>

        <Link
          href="/asset-transaction/received-asset/new"
          className={buttonVariants()}
        >
          Add New
        </Link>
      </div>

      <AssetListFilters key={filterKey} />

      <Suspense
        key={`${filterKey}-${currentPage}-${size}`}
        fallback={<DataTableSkeleton columns={11} />}
      >
        <RenderTable
          filters={filters}
          currentPage={currentPage}
          size={size}
        />
      </Suspense>
    </>
  )
}
