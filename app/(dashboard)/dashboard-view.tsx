import { Card, CardContent } from "@/components/ui/card"
import { DashboardFilterCard } from "./dashboard-filter"
import { DashboardMetricCards } from "./DashboardMetricCards"
import { DashboardInventoryStatus } from "./DashboardInventoryStatus"
import { DashboardWorkQueue } from "./DashboardWorkQueue"
import { DashboardProcurementCard } from "./DashboardProcurementCard"
import { getDashboardViewModel } from "./dashboard-view-model"
import { DashboardLocations } from "./DashboardLocations"
import { DashboardRecentMovements } from "./DashboardRecentMovements"
import { NoDashboardModules } from "./DashboardEmptyState"

type DashboardData = Awaited<
  ReturnType<typeof import("@/data/dashboard").getDashboardData>
>

export function DashboardView({ data }: { data: DashboardData }) {
  const {
    inventoryTotal,
    pendingTotal,
    inventorySegments,
    pendingWorkflowItems,
    procurementItems,
    maxProcurementUnits,
    hasRestrictedData,
  } = getDashboardViewModel(data)

  return (
    <div className="min-w-0 space-y-4">
      <header className="flex flex-col gap-3 border-b pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Current asset position and operational work requiring attention.
          </p>
        </div>
        <p className="w-fit rounded-full border bg-muted/40 px-3 py-1.5 text-xs font-medium text-muted-foreground">
          {data.scopeLabel}
        </p>
      </header>

      <DashboardFilterCard data={data} />

      {!hasRestrictedData && data.workflow.pendingReceipts === 0 ? (
        <NoDashboardModules />
      ) : (
        <>
          {data.inventory && (
            <DashboardMetricCards
              inventory={data.inventory}
              inventoryTotal={inventoryTotal}
              pendingTotal={pendingTotal}
            />
          )}

          <div className="grid min-w-0 grid-cols-1 gap-4 xl:grid-cols-12">
            {data.inventory && (
              <DashboardInventoryStatus
                inventory={data.inventory}
                inventoryTotal={inventoryTotal}
                segments={inventorySegments}
              />
            )}

            <DashboardWorkQueue
              items={pendingWorkflowItems}
              total={pendingTotal}
              hasInventory={Boolean(data.inventory)}
            />

            <DashboardProcurementCard
              items={procurementItems}
              maxUnits={maxProcurementUnits}
              hasInventory={Boolean(data.inventory)}
            />

            {data.locations && (
              <DashboardLocations
                locations={data.locations}
                inventoryTotal={inventoryTotal}
              />
            )}

            {data.recentMovements && (
              <DashboardRecentMovements
                movements={data.recentMovements}
                canReadTransfers={data.canReadTransfers}
              />
            )}
          </div>
        </>
      )}
    </div>
  )
}
