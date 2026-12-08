import { getDashboardData, type DashboardFilterInput } from "@/data/dashboard"
import { getSearchParam, type SearchParamValue } from "@/lib/helper"
import { DashboardView } from "./dashboard-view"

type DashboardSearchParams = Partial<
  Record<keyof DashboardFilterInput, SearchParamValue>
>

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<DashboardSearchParams>
}) {
  const params = await searchParams
  const data = await getDashboardData({
    year: getSearchParam(params.year),
    month: getSearchParam(params.month),
    companyId: getSearchParam(params.companyId),
    branchId: getSearchParam(params.branchId),
    outletId: getSearchParam(params.outletId),
    assetCodeId: getSearchParam(params.assetCodeId),
    assetStatus: getSearchParam(params.assetStatus),
  })
  return <DashboardView data={data} />
}
