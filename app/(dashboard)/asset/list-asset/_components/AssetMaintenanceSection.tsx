import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { SanitizedHtml } from "@/components/ui/sanitized-html"
import type { AssetMaintenanceDetail } from "@/data/maintenance"
import { Banknote, CalendarDays, UserRound, Wrench } from "lucide-react"
import { EmptyState, formatDate, priceFormatter } from "./AssetDetailShared"

type MaintenanceProps = Pick<AssetMaintenanceDetail, "maintenanceHistory">

export function AssetMaintenanceSection({
  maintenanceHistory,
}: MaintenanceProps) {
  const latest = maintenanceHistory[0]

  return (
    <Card aria-labelledby="asset-maintenance-title">
      <CardHeader className="border-b">
        <div className="flex items-start gap-3">
          <div className="rounded-lg bg-primary/10 p-2 text-primary">
            <Wrench className="size-5" aria-hidden="true" />
          </div>
          <div>
            <CardTitle>
              <h2 id="asset-maintenance-title">Riwayat Maintenance</h2>
            </CardTitle>
            <CardDescription>
              Catatan biaya dan pekerjaan maintenance (
              {maintenanceHistory.length}).
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {latest ? (
          <div className="grid gap-6 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)]">
            <section aria-labelledby="latest-maintenance-title">
              <h3 id="latest-maintenance-title" className="mb-3 font-semibold">
                Maintenance Terakhir
              </h3>
              <div className="space-y-3">
                <dl className="divide-y rounded-lg border">
                  <div className="flex items-center justify-between gap-3 p-3">
                    <dt className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Banknote className="size-4" aria-hidden="true" />
                      Biaya
                    </dt>
                    <dd className="font-semibold tabular-nums">
                      {priceFormatter.format(latest.amount)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3 p-3">
                    <dt className="flex items-center gap-2 text-sm text-muted-foreground">
                      <CalendarDays className="size-4" aria-hidden="true" />
                      Tanggal dicatat
                    </dt>
                    <dd className="font-medium">
                      <time dateTime={latest.createdAt.toISOString()}>
                        {formatDate(latest.createdAt)}
                      </time>
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3 p-3">
                    <dt className="flex items-center gap-2 text-sm text-muted-foreground">
                      <UserRound className="size-4" aria-hidden="true" />
                      Dicatat oleh
                    </dt>
                    <dd className="text-right font-medium">
                      {latest.creatorName ?? "-"}
                    </dd>
                  </div>
                </dl>
                <SanitizedHtml
                  html={latest.detail}
                  className="prose prose-sm dark:prose-invert max-w-none rounded-lg border p-4"
                />
              </div>
            </section>

            <section aria-labelledby="all-maintenance-title">
              <h3 id="all-maintenance-title" className="mb-3 font-semibold">
                Semua Catatan
              </h3>
              <div className="divide-y rounded-lg border px-4">
                {maintenanceHistory.map((item, index) => {
                  const headingId = `maintenance-${item.id}`

                  return (
                    <article
                      key={item.id}
                      className="py-4 first:pt-4"
                      aria-labelledby={headingId}
                    >
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h4 id={headingId} className="font-semibold">
                              <time dateTime={item.createdAt.toISOString()}>
                                {formatDate(item.createdAt)}
                              </time>
                            </h4>
                            {index === 0 && (
                              <Badge variant="secondary">Terbaru</Badge>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground">
                            Oleh {item.creatorName ?? "-"}
                          </p>
                        </div>
                        <span className="font-semibold tabular-nums">
                          {priceFormatter.format(item.amount)}
                        </span>
                      </div>
                      <SanitizedHtml
                        html={item.detail}
                        className="prose prose-sm dark:prose-invert mt-3 max-w-none"
                      />
                    </article>
                  )
                })}
              </div>
            </section>
          </div>
        ) : (
          <EmptyState>
            Belum ada catatan maintenance untuk asset ini.
          </EmptyState>
        )}
      </CardContent>
    </Card>
  )
}
