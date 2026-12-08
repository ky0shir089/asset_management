import type { getDashboardData } from "@/data/dashboard"
import { ArrowRight, Check, ClipboardList, Clock3, Truck } from "lucide-react"
import Link from "next/link"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { DonutGraphic, numberFormatter } from "./dashboard-shared"

type WorkflowItem = {
  label: string
  description: string
  count: number
  href: string
  icon: string
  color: string
  stroke: string
  accent: string
}
const icons: Record<string, typeof Truck> = { Truck, ClipboardList, Clock3 }

export function DashboardWorkQueue({
  items,
  total,
  hasInventory,
}: {
  items: WorkflowItem[]
  total: number
  hasInventory: boolean
}) {
  return (
    <Card
      size="sm"
      className={hasInventory ? "xl:col-span-4" : "xl:col-span-6"}
    >
      <CardHeader className="border-b">
        <div>
          <CardTitle>
            <h2 id="work-queue-title">Outstanding actions</h2>
          </CardTitle>
          <CardDescription>Assigned approvals and receipts.</CardDescription>
        </div>
        <CardAction>
          <Clock3 className="size-5 text-muted-foreground" aria-hidden="true" />
        </CardAction>
      </CardHeader>
      <CardContent>
        {items.length ? (
          <figure aria-labelledby="work-queue-title">
            {items.length > 1 && (
              <DonutGraphic
                segments={items}
                total={total}
                centerValue={numberFormatter.format(total)}
                centerLabel="Pending"
              />
            )}
            {items.length === 1 && (
              <div className="pb-3 text-center">
                <p className="text-4xl font-bold tracking-tight">
                  {numberFormatter.format(total)}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Pending action
                </p>
              </div>
            )}
            <figcaption>
              <ul className="mt-4 space-y-2">
                {items.map((item) => {
                  const Icon = icons[item.icon]
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        className="group flex min-h-14 items-center gap-3 rounded-lg border p-2.5 transition-colors hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none"
                      >
                        <span
                          className={`flex size-8 shrink-0 items-center justify-center rounded-md ${item.accent}`}
                        >
                          <Icon className="size-4" aria-hidden="true" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-medium">
                            {item.label}
                          </span>
                          <span className="block text-xs break-words whitespace-normal text-muted-foreground">
                            {item.description}
                          </span>
                        </span>
                        <strong className="text-lg">
                          {numberFormatter.format(item.count)}
                        </strong>
                        <ArrowRight
                          className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                          aria-hidden="true"
                        />
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </figcaption>
          </figure>
        ) : (
          <div className="flex min-h-52 flex-col items-center justify-center text-center">
            <span className="mb-3 flex size-10 items-center justify-center rounded-full bg-chart-3/10">
              <Check className="size-5" aria-hidden="true" />
            </span>
            <p className="font-medium">No pending work</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Assigned approvals and receipts are clear.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
