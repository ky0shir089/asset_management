import AssetLeaseStatusBadge from "@/app/(dashboard)/distribution/asset-lease/_components/AssetLeaseStatusBadge"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import type { AssetMaintenanceDetail } from "@/data/maintenance"
import { cn } from "@/lib/utils"
import { Building2 } from "lucide-react"
import { EmptyState, formatDate, priceFormatter } from "./AssetDetailShared"

type LeaseHistoryProps = Pick<AssetMaintenanceDetail, "leases">

export function AssetLeaseHistory({ leases }: LeaseHistoryProps) {
  return (
    <Card aria-labelledby="asset-lease-title">
      <CardHeader className="border-b">
        <div className="flex items-start gap-3">
          <div className="rounded-lg bg-primary/10 p-2 text-primary">
            <Building2 className="size-5" aria-hidden="true" />
          </div>
          <div>
            <CardTitle>
              <h2 id="asset-lease-title">Data Sewa</h2>
            </CardTitle>
            <CardDescription>
              Perusahaan dan periode sewa asset ({leases.length}).
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {leases.length ? (
          <div className="space-y-3">
            {leases.map((lease) => {
              const active =
                lease.status === "APPROVED" &&
                lease.dateStart !== null &&
                lease.dateEnd === null

              return (
                <article
                  key={lease.id}
                  className={cn(
                    "rounded-lg border p-4",
                    active && "border-primary/30 bg-primary/5"
                  )}
                >
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-semibold break-words">
                          {lease.rentNo}
                        </h3>
                        {active && <Badge>Sewa Aktif</Badge>}
                        <AssetLeaseStatusBadge status={lease.status} />
                      </div>
                      <p className="mt-1 flex items-start gap-1.5 text-sm text-muted-foreground">
                        <Building2
                          className="mt-0.5 size-4 shrink-0"
                          aria-hidden="true"
                        />
                        <span className="break-words">
                          {lease.companyCode} - {lease.companyName}
                        </span>
                      </p>
                    </div>
                    <p className="text-sm font-semibold tabular-nums">
                      {lease.amount != null
                        ? priceFormatter.format(lease.amount)
                        : "-"}
                    </p>
                  </div>
                  <dl className="mt-4 grid gap-3 border-t pt-3 sm:grid-cols-3">
                    <div>
                      <dt className="text-xs text-muted-foreground">
                        Tanggal Sewa
                      </dt>
                      <dd className="mt-0.5 font-medium">
                        {formatDate(lease.rentDate)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted-foreground">Mulai</dt>
                      <dd className="mt-0.5 font-medium">
                        {formatDate(lease.dateStart)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted-foreground">Selesai</dt>
                      <dd className="mt-0.5 font-medium">
                        {formatDate(lease.dateEnd)}
                      </dd>
                    </div>
                  </dl>
                </article>
              )
            })}
          </div>
        ) : (
          <EmptyState>Asset belum memiliki data sewa.</EmptyState>
        )}
      </CardContent>
    </Card>
  )
}
