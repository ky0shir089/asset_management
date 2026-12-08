import type { getDashboardData } from "@/data/dashboard"
import { Boxes } from "lucide-react"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  DonutGraphic,
  formatShare,
  numberFormatter,
  type ChartSegment,
} from "./dashboard-shared"

type Inventory = NonNullable<
  Awaited<ReturnType<typeof getDashboardData>>["inventory"]
>

export function DashboardInventoryStatus({
  inventory,
  inventoryTotal,
  segments,
}: {
  inventory: Inventory
  inventoryTotal: number
  segments: ChartSegment[]
}) {
  return (
    <Card size="sm" className="xl:col-span-4">
      <CardHeader className="border-b">
        <div>
          <CardTitle>
            <h2 id="asset-status-title">Asset status</h2>
          </CardTitle>
          <CardDescription>
            Current custody state of visible assets.
          </CardDescription>
        </div>
        <CardAction>
          <Boxes className="size-5 text-muted-foreground" aria-hidden="true" />
        </CardAction>
      </CardHeader>
      <CardContent>
        {inventoryTotal ? (
          <figure
            aria-labelledby="asset-status-title"
            className="grid items-center gap-5 sm:grid-cols-[auto_1fr] xl:grid-cols-1 2xl:grid-cols-[auto_1fr]"
          >
            <DonutGraphic
              segments={segments}
              total={inventoryTotal}
              centerValue={numberFormatter.format(inventoryTotal)}
              centerLabel="Total assets"
            />
            <figcaption>
              <ul className="space-y-2.5">
                {segments.map((segment) => (
                  <li
                    key={segment.label}
                    className="grid grid-cols-[auto_1fr_auto] items-center gap-2"
                  >
                    <span
                      className={`size-2.5 rounded-sm ${segment.color}`}
                      aria-hidden="true"
                    />
                    <span className="text-sm">{segment.label}</span>
                    <span className="text-right text-sm tabular-nums">
                      <strong>{numberFormatter.format(segment.count)}</strong>
                      <span className="ml-1 text-xs text-muted-foreground">
                        {formatShare(segment.count, inventoryTotal)}%
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            </figcaption>
          </figure>
        ) : (
          <div className="flex min-h-40 flex-col items-center justify-center text-center">
            <Boxes
              className="mb-3 size-8 text-muted-foreground"
              aria-hidden="true"
            />
            <p className="font-medium">No registered assets</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Assets appear here after receipt.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
