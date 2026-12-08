import type { getDashboardData } from "@/data/dashboard"
import { Check, Clock3, Truck } from "lucide-react"
import Link from "next/link"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { formatDate } from "./dashboard-shared"

type DashboardData = Awaited<ReturnType<typeof getDashboardData>>
type Movement = NonNullable<DashboardData["recentMovements"]>[number]

export function DashboardRecentMovements({
  movements,
  canReadTransfers,
}: {
  movements: Movement[]
  canReadTransfers: boolean
}) {
  return (
    <Card size="sm" className="min-w-0 xl:col-span-12">
      <CardHeader className="border-b">
        <div>
          <CardTitle>
            <h2 id="recent-transfers-title">Recent transfers</h2>
          </CardTitle>
          <CardDescription>
            Latest standalone asset movements in visible scope.
          </CardDescription>
        </div>
        <CardAction>
          <Truck className="size-5 text-muted-foreground" aria-hidden="true" />
        </CardAction>
      </CardHeader>
      <CardContent>
        <div
          role="region"
          aria-labelledby="recent-transfers-title"
          tabIndex={0}
          className="overflow-x-auto rounded-lg border focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none [&_[data-slot=table-container]]:overflow-x-visible"
        >
          <Table className="min-w-180">
            <TableCaption className="sr-only">
              Five most recent standalone asset transfers
            </TableCaption>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Asset</TableHead>
                <TableHead>Destination</TableHead>
                <TableHead>Assigned to</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {movements.length ? (
                movements.map((movement) => (
                  <TableRow key={movement.id}>
                    <TableCell className="text-muted-foreground tabular-nums">
                      <time dateTime={movement.transferDate}>
                        {formatDate(movement.transferDate)}
                      </time>
                    </TableCell>
                    <TableHead
                      scope="row"
                      className="h-auto align-middle font-normal text-foreground"
                    >
                      {canReadTransfers ? (
                        <Link
                          href={`/distribution/asset-transfer/${movement.id}`}
                          className="font-medium underline-offset-4 hover:underline focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                        >
                          {movement.assetNumber}
                        </Link>
                      ) : (
                        <span className="font-medium">
                          {movement.assetNumber}
                        </span>
                      )}
                      <span className="block max-w-48 text-xs break-words whitespace-normal text-muted-foreground">
                        {movement.assetName}
                      </span>
                    </TableHead>
                    <TableCell>{movement.outletName}</TableCell>
                    <TableCell>{movement.assignedUserName}</TableCell>
                    <TableCell>
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-xs font-medium ${movement.status === "RECEIVED" ? "bg-chart-3/15" : "bg-chart-4/15"}`}
                      >
                        {movement.status === "RECEIVED" ? (
                          <Check className="size-3" aria-hidden="true" />
                        ) : (
                          <Clock3 className="size-3" aria-hidden="true" />
                        )}
                        {movement.status}
                      </span>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={5} className="h-32 text-center">
                    <p className="font-medium">No standalone transfers yet</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      New movements appear here after creation.
                    </p>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  )
}
