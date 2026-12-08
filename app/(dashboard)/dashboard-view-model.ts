import type { getDashboardData } from "@/data/dashboard"
import type { ChartSegment } from "./dashboard-shared"
import type { ProcurementItem } from "./DashboardProcurementCard"

type DashboardData = Awaited<ReturnType<typeof getDashboardData>>
type WorkflowItem = { label: string; description: string; count: number; href: string; icon: string; color: string; stroke: string; accent: string }

export function getDashboardViewModel(data: DashboardData) {
  const inventoryTotal = data.inventory?.total ?? 0
  const pendingTotal = data.workflow.pendingReceipts + (data.workflow.purchaseRequests ?? 0) + (data.workflow.assetLeases ?? 0)
  const inventorySegments: ChartSegment[] = data.inventory ? [
    { label: "Available", count: data.inventory.available, color: "bg-chart-1", stroke: "stroke-chart-1" },
    { label: "Booked", count: data.inventory.booked, color: "bg-chart-2", stroke: "stroke-chart-2" },
    { label: "Leased", count: data.inventory.leased, color: "bg-chart-3", stroke: "stroke-chart-3" },
    { label: "Other", count: data.inventory.other, color: "bg-chart-4", stroke: "stroke-chart-4" },
  ] : []
  const workflowItems: WorkflowItem[] = [
    { label: "Transfer receipts", description: "Assigned assets awaiting confirmation", count: data.workflow.pendingReceipts, href: "/distribution/asset-transfer-receipts", icon: "Truck", color: "bg-chart-1", stroke: "stroke-chart-1", accent: "bg-chart-1/10" },
    ...(data.workflow.purchaseRequests === null ? [] : [{ label: "Purchase requests", description: "Requests awaiting decision", count: data.workflow.purchaseRequests, href: "/asset-transaction/list-purchase-request", icon: "ClipboardList", color: "bg-chart-2", stroke: "stroke-chart-2", accent: "bg-chart-2/10" }]),
    ...(data.workflow.assetLeases === null ? [] : [{ label: "Asset leases", description: "Lease requests awaiting decision", count: data.workflow.assetLeases, href: "/distribution/asset-lease", icon: "Clock3", color: "bg-chart-3", stroke: "stroke-chart-3", accent: "bg-chart-3/10" }]),
  ]
  const procurementItems: ProcurementItem[] = [
    ...(data.purchaseRequests ? [{ label: "Requested units", recordsLabel: "Purchase requests", records: data.purchaseRequests.records, units: data.purchaseRequests.units, amountLabel: "Recorded amount", amount: data.purchaseRequests.amount, color: "bg-chart-1", icon: "ClipboardList" as const }] : []),
    ...(data.purchaseOrders ? [{ label: "Ordered units", recordsLabel: "Purchase orders", records: data.purchaseOrders.records, units: data.purchaseOrders.units, amountLabel: data.filters.assetCodeId ? "Matching item amount" : "Recorded cost", amount: data.purchaseOrders.cost, color: "bg-chart-2", icon: "Package" as const }] : []),
  ]
  return {
    inventoryTotal,
    pendingTotal,
    inventorySegments,
    pendingWorkflowItems: workflowItems.filter((item) => item.count > 0),
    procurementItems,
    maxProcurementUnits: Math.max(1, ...procurementItems.map((item) => item.units)),
    hasRestrictedData: Boolean(data.inventory || data.purchaseRequests || data.purchaseOrders || data.recentMovements || data.workflow.purchaseRequests !== null || data.workflow.assetLeases !== null),
  }
}
