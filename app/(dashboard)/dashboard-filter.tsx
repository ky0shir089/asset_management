import { Button, buttonVariants } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Filter, RotateCcw } from "lucide-react"
import Link from "next/link"
import { DashboardFilterSelect, monthOptions } from "./dashboard-shared"

type DashboardData = Awaited<
  ReturnType<typeof import("@/data/dashboard").getDashboardData>
>

export function DashboardFilterCard({ data }: { data: DashboardData }) {
  return (
    <Card size="sm" className="relative overflow-hidden">
      <span
        className="absolute inset-y-0 left-0 w-1 bg-chart-1"
        aria-hidden="true"
      />
      <CardHeader className="border-b pl-5">
        <div>
          <CardTitle>
            <h2 className="flex items-center gap-2">
              <Filter className="size-4 text-chart-1" aria-hidden="true" />
              Filter dashboard
            </h2>
          </CardTitle>
          <CardDescription>
            Period follows each module&apos;s business date. Location and status
            apply where available.
          </CardDescription>
        </div>
      </CardHeader>
      <CardContent className="pl-5">
        <form
          method="get"
          action="/"
          className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2 md:grid-cols-4 xl:grid-cols-12"
        >
          <div className="xl:col-span-1">
            <DashboardFilterSelect
              id="dashboard-filter-year"
              name="year"
              label="Year"
              value={data.filters.year}
              options={data.filterOptions.years.map((year) => ({
                value: String(year),
                label: String(year),
              }))}
            />
          </div>
          <div className="xl:col-span-1">
            <DashboardFilterSelect
              id="dashboard-filter-month"
              name="month"
              label="Month"
              value={data.filters.month}
              options={monthOptions}
            />
          </div>
          <div className="sm:col-span-2 xl:col-span-2">
            <DashboardFilterSelect
              id="dashboard-filter-company"
              name="companyId"
              label="Company"
              value={data.filters.companyId}
              options={data.filterOptions.companies.map((company) => ({
                value: company.id,
                label: `${company.name} · ${company.code}`,
              }))}
            />
          </div>
          <div className="sm:col-span-2 xl:col-span-2">
            <DashboardFilterSelect
              id="dashboard-filter-branch"
              name="branchId"
              label="Branch"
              value={data.filters.branchId}
              options={data.filterOptions.branches.map((branch) => ({
                value: branch.id,
                label: `${branch.name} · ${branch.companyName}`,
              }))}
            />
          </div>
          <div className="sm:col-span-2 xl:col-span-2">
            <DashboardFilterSelect
              id="dashboard-filter-outlet"
              name="outletId"
              label="Outlet"
              value={data.filters.outletId}
              options={data.filterOptions.outlets.map((outlet) => ({
                value: outlet.id,
                label: `${outlet.name} · ${outlet.branchName}`,
              }))}
            />
          </div>
          <div className="sm:col-span-2 xl:col-span-2">
            <DashboardFilterSelect
              id="dashboard-filter-asset-code"
              name="assetCodeId"
              label="Asset code"
              value={data.filters.assetCodeId}
              options={data.filterOptions.assetCodes.map((assetCode) => ({
                value: assetCode.id,
                label: `${assetCode.code} · ${assetCode.name}`,
              }))}
            />
          </div>
          <div className="xl:col-span-2">
            <DashboardFilterSelect
              id="dashboard-filter-status"
              name="assetStatus"
              label="Asset status"
              value={data.filters.assetStatus}
              options={data.filterOptions.statuses}
            />
          </div>
          <div className="flex gap-2 sm:col-span-2 md:col-span-4 md:justify-end xl:col-span-12">
            <Link href="/" className={buttonVariants({ variant: "outline" })}>
              <RotateCcw aria-hidden="true" />
              Reset
            </Link>
            <Button type="submit">
              <Filter aria-hidden="true" />
              Apply filters
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
