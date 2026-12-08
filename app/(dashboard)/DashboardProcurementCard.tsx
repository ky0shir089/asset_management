import type { getDashboardData } from "@/data/dashboard"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { ClipboardList, Package, ShoppingCart } from "lucide-react"
import { numberFormatter } from "./dashboard-shared"

type DashboardData = Awaited<ReturnType<typeof getDashboardData>>
export type ProcurementItem = {
  label: string
  recordsLabel: string
  records: number
  units: number
  amountLabel: string
  amount: number
  color: string
  icon: "ClipboardList" | "Package"
}
const icons: Record<string, typeof Package> = { ClipboardList, Package }

export function DashboardProcurementCard({
  items,
  maxUnits,
  hasInventory,
}: {
  items: ProcurementItem[]
  maxUnits: number
  hasInventory: boolean
}) {
  if (!items.length) return null
  return (
    <Card
      size="sm"
      className={hasInventory ? "xl:col-span-4" : "xl:col-span-6"}
    >
      <CardHeader className="border-b">
        <div>
          <CardTitle>
            <h2 id="procurement-title">Procurement volume</h2>
          </CardTitle>
          <CardDescription>Stored demand and order totals.</CardDescription>
        </div>
        <CardAction>
          <ShoppingCart
            className="size-5 text-muted-foreground"
            aria-hidden="true"
          />
        </CardAction>
      </CardHeader>
      <CardContent>
        {items.length > 1 && (
          <figure
            aria-labelledby="procurement-title"
            className="mb-5 space-y-4"
          >
            {items.map((item) => (
              <div key={item.label}>
                <div className="mb-1.5 flex items-center justify-between gap-3 text-sm">
                  <span>{item.label}</span>
                  <strong className="tabular-nums">
                    {numberFormatter.format(item.units)}
                  </strong>
                </div>
                <div className="h-2.5 rounded-r-full bg-muted">
                  <div
                    className={`h-full rounded-r-full ${item.color}`}
                    style={{ width: `${(item.units / maxUnits) * 100}%` }}
                    title={`${item.label}: ${numberFormatter.format(item.units)}`}
                  />
                </div>
              </div>
            ))}
            <figcaption className="sr-only">
              Requested and ordered unit totals on one shared scale.
            </figcaption>
          </figure>
        )}
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
          {items.map((item) => {
            const Icon = icons[item.icon]
            return (
              <section
                key={item.recordsLabel}
                className="rounded-lg border p-3"
                aria-label={item.recordsLabel}
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold">{item.recordsLabel}</h3>
                  <Icon
                    className="size-4 text-muted-foreground"
                    aria-hidden="true"
                  />
                </div>
                <dl className="mt-3 space-y-2 text-sm">
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted-foreground">Records</dt>
                    <dd className="font-semibold tabular-nums">
                      {numberFormatter.format(item.records)}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted-foreground">Units</dt>
                    <dd className="font-semibold tabular-nums">
                      {numberFormatter.format(item.units)}
                    </dd>
                  </div>
                  <div className="border-t pt-2">
                    <dt className="text-xs text-muted-foreground">
                      {item.amountLabel}
                    </dt>
                    <dd className="mt-0.5 font-bold break-all tabular-nums">
                      {numberFormatter.format(item.amount)}
                    </dd>
                  </div>
                </dl>
              </section>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}
