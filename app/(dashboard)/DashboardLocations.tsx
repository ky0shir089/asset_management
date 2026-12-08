import type { getDashboardData } from "@/data/dashboard"
import { Building2 } from "lucide-react"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { formatShare, numberFormatter } from "./dashboard-shared"
import { DashboardLocationLedger } from "./DashboardLocationLedger"

type DashboardData = Awaited<ReturnType<typeof getDashboardData>>
type Location = NonNullable<DashboardData["locations"]>[number]
export type DashboardLocation = Location

export function DashboardLocations({
  locations,
  inventoryTotal,
}: {
  locations: Location[]
  inventoryTotal: number
}) {
  const sortedCompanies = [...locations].sort(
    (a, b) => b.assetCount - a.assetCount || a.name.localeCompare(b.name)
  )
  const topCompanies = sortedCompanies.slice(0, 6)
  const maxCompanyAssets = Math.max(
    1,
    ...topCompanies.map((company) => company.assetCount)
  )
  if (!locations.length)
    return (
      <Card size="sm" className="xl:col-span-12">
        <CardContent className="flex min-h-40 flex-col items-center justify-center text-center">
          <Building2
            className="mb-3 size-8 text-muted-foreground"
            aria-hidden="true"
          />
          <p className="font-medium">No recorded asset locations</p>
          <p className="mt-1 max-w-md text-sm text-muted-foreground">
            Assets appear here after assignment to an outlet in your visible
            scope.
          </p>
        </CardContent>
      </Card>
    )
  return (
    <>
      <Card size="sm" className="xl:col-span-5">
        <CardHeader className="border-b">
          <div>
            <CardTitle>
              <h2 id="company-distribution-title">Assets by company</h2>
            </CardTitle>
            <CardDescription>
              Highest-volume companies in visible scope.
            </CardDescription>
          </div>
          <CardAction>
            <Building2
              className="size-5 text-muted-foreground"
              aria-hidden="true"
            />
          </CardAction>
        </CardHeader>
        <CardContent>
          <figure aria-labelledby="company-distribution-title">
            <div className="space-y-4">
              {topCompanies.map((company) => (
                <div key={company.id}>
                  <div className="mb-1.5 flex items-start justify-between gap-3 text-sm">
                    <span className="min-w-0">
                      <span className="block truncate font-medium">
                        {company.name}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {company.code}
                      </span>
                    </span>
                    <span className="shrink-0 text-right tabular-nums">
                      <strong>
                        {numberFormatter.format(company.assetCount)}
                      </strong>
                      <span className="ml-1 text-xs text-muted-foreground">
                        {formatShare(company.assetCount, inventoryTotal)}%
                      </span>
                    </span>
                  </div>
                  <div className="h-2.5 rounded-r-full bg-muted">
                    <div
                      className="h-full rounded-r-full bg-chart-1"
                      style={{
                        width: `${(company.assetCount / maxCompanyAssets) * 100}%`,
                      }}
                      title={`${company.name}: ${numberFormatter.format(company.assetCount)} assets`}
                    />
                  </div>
                </div>
              ))}
            </div>
            <figcaption className="mt-4 text-xs text-muted-foreground">
              {sortedCompanies.length > topCompanies.length
                ? `Showing top ${topCompanies.length} of ${sortedCompanies.length} companies. Complete location ledger shown beside this chart.`
                : "Bars share one scale. Complete branch and outlet detail appears in location ledger."}
            </figcaption>
          </figure>
        </CardContent>
      </Card>
      <Card size="sm" className="min-w-0 xl:col-span-7">
        <CardHeader className="border-b">
          <div>
            <CardTitle>
              <h2 id="location-ledger-title">Location ledger</h2>
            </CardTitle>
            <CardDescription>
              Company, branch, and outlet assignment.
            </CardDescription>
          </div>
          <CardAction>
            <Building2
              className="size-5 text-muted-foreground"
              aria-hidden="true"
            />
          </CardAction>
        </CardHeader>
        <CardContent>
          <p className="mb-3 text-xs text-muted-foreground">
            Pending transfers count at their assigned destination before receipt
            confirmation.
          </p>
          <div
            role="region"
            aria-labelledby="location-ledger-title"
            tabIndex={0}
            className="max-h-[30rem] overflow-auto rounded-lg border focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none [&_[data-slot=table-container]]:overflow-visible"
          >
            <DashboardLocationLedger
              locations={locations}
              inventoryTotal={inventoryTotal}
            />
          </div>
        </CardContent>
      </Card>
    </>
  )
}
