import type { getDashboardData } from "@/data/dashboard"
import {
  Archive,
  BellRing,
  Boxes,
  CalendarClock,
  CircleCheckBig,
  KeyRound,
} from "lucide-react"
import { formatShare, MetricCard, numberFormatter } from "./dashboard-shared"

type DashboardData = Awaited<ReturnType<typeof getDashboardData>>

export function DashboardMetricCards({
  inventory,
  inventoryTotal,
  pendingTotal,
}: {
  inventory: NonNullable<DashboardData["inventory"]>
  inventoryTotal: number
  pendingTotal: number
}) {
  return (
    <section
      className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6"
      aria-label="Asset overview"
    >
      <MetricCard
        label="Total assets"
        value={numberFormatter.format(inventory.total)}
        detail="Visible registered assets"
        icon={Boxes}
        rail="bg-chart-5"
        accent="bg-chart-5/10"
      />
      <MetricCard
        label="Available"
        value={numberFormatter.format(inventory.available)}
        detail={`${formatShare(inventory.available, inventoryTotal)}% of assets`}
        icon={CircleCheckBig}
        rail="bg-chart-1"
        accent="bg-chart-1/10"
      />
      <MetricCard
        label="Booked"
        value={numberFormatter.format(inventory.booked)}
        detail={`${formatShare(inventory.booked, inventoryTotal)}% of assets`}
        icon={CalendarClock}
        rail="bg-chart-2"
        accent="bg-chart-2/10"
      />
      <MetricCard
        label="Leased"
        value={numberFormatter.format(inventory.leased)}
        detail={`${formatShare(inventory.leased, inventoryTotal)}% of assets`}
        icon={KeyRound}
        rail="bg-chart-3"
        accent="bg-chart-3/10"
      />
      <MetricCard
        label="Other status"
        value={numberFormatter.format(inventory.other)}
        detail={`${formatShare(inventory.other, inventoryTotal)}% of assets`}
        icon={Archive}
        rail="bg-chart-4"
        accent="bg-chart-4/10"
      />
      <MetricCard
        label="Pending work"
        value={numberFormatter.format(pendingTotal)}
        detail="Visible assigned actions"
        icon={BellRing}
        rail="bg-chart-5"
        accent="bg-chart-5/10"
      />
    </section>
  )
}
