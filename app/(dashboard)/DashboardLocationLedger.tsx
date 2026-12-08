import { formatShare, numberFormatter } from "./dashboard-shared"
import type { DashboardLocation } from "./DashboardLocations"

export function DashboardLocationLedger({
  locations,
  inventoryTotal,
}: {
  locations: DashboardLocation[]
  inventoryTotal: number
}) {
  return (
    <table className="w-full min-w-160 caption-bottom text-sm">
      <caption className="sr-only">Complete asset location hierarchy</caption>
      <thead className="sticky top-0 z-10 bg-card">
        <tr>
          <th>Level</th>
          <th>Location</th>
          <th>Parent</th>
          <th className="text-right">Assets</th>
          <th className="text-right">Share</th>
        </tr>
      </thead>
      {locations.map((company) => (
        <tbody key={company.id}>
          <tr className="bg-muted/50 hover:bg-muted/60">
            <td className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              Company
            </td>
            <th scope="row" className="h-auto font-semibold whitespace-normal">
              {company.name}
              <span className="ml-2 text-xs font-normal text-muted-foreground">
                {company.code}
              </span>
            </th>
            <td>—</td>
            <td className="text-right font-bold tabular-nums">
              {numberFormatter.format(company.assetCount)}
            </td>
            <td className="text-right tabular-nums">
              {formatShare(company.assetCount, inventoryTotal)}%
            </td>
          </tr>
          {company.branches.flatMap((branch) => [
            <tr key={`branch-${branch.id}`}>
              <td className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                Branch
              </td>
              <th
                scope="row"
                className="h-auto pl-5 font-medium whitespace-normal"
              >
                {branch.name}
              </th>
              <td>{company.name}</td>
              <td className="text-right font-semibold tabular-nums">
                {numberFormatter.format(branch.assetCount)}
              </td>
              <td className="text-right tabular-nums">
                {formatShare(branch.assetCount, inventoryTotal)}%
              </td>
            </tr>,
            ...branch.outlets.map((outlet) => (
              <tr key={`outlet-${outlet.id}`}>
                <td className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                  Outlet
                </td>
                <th
                  scope="row"
                  className="h-auto pl-8 font-normal whitespace-normal"
                >
                  {outlet.name}
                </th>
                <td>{branch.name}</td>
                <td className="text-right tabular-nums">
                  {numberFormatter.format(outlet.assetCount)}
                </td>
                <td className="text-right tabular-nums">
                  {formatShare(outlet.assetCount, inventoryTotal)}%
                </td>
              </tr>
            )),
          ])}
        </tbody>
      ))}
    </table>
  )
}
