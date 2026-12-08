import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import type { AssetMaintenanceDetail } from "@/data/maintenance"
import { cn } from "@/lib/utils"
import { Check, Clock3, History, MapPin, UserRound } from "lucide-react"
import { EmptyState, formatDate, formatDateTime, UserIdentity } from "./AssetDetailShared"

type TransferHistoryProps = Pick<AssetMaintenanceDetail, "transferHistory">

export function AssetTransferHistory({
  transferHistory,
}: TransferHistoryProps) {
  return (
    <Card aria-labelledby="asset-transfer-title">
      <CardHeader className="border-b">
        <div className="flex items-start gap-3">
          <div className="rounded-lg bg-primary/10 p-2 text-primary">
            <History className="size-5" aria-hidden="true" />
          </div>
          <div>
            <CardTitle>
              <h2 id="asset-transfer-title">Riwayat Transfer Asset</h2>
            </CardTitle>
            <CardDescription>
              Perpindahan lokasi dan serah terima pengguna (
              {transferHistory.length}).
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {transferHistory.length ? (
          <ol
            className="relative ml-2 border-l"
            aria-label="Riwayat transfer asset"
          >
            {transferHistory.map((transfer, index) => {
              const received = transfer.status === "RECEIVED"
              const headingId = `transfer-${transfer.id}`

              return (
                <li key={transfer.id} className="relative pb-6 pl-6 last:pb-0">
                  <span
                    className={cn(
                      "absolute -left-2.5 flex size-5 items-center justify-center rounded-full ring-4 ring-card",
                      received
                        ? "bg-emerald-600 text-white dark:bg-emerald-500"
                        : "bg-amber-500 text-amber-950"
                    )}
                    aria-hidden="true"
                  >
                    {received ? (
                      <Check className="size-3" />
                    ) : (
                      <Clock3 className="size-3" />
                    )}
                  </span>

                  <article
                    className="rounded-lg border p-3 sm:p-4"
                    aria-labelledby={headingId}
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 id={headingId} className="font-semibold">
                            Transfer {transferHistory.length - index}
                          </h3>
                          <Badge
                            variant="outline"
                            className={cn(
                              received
                                ? "border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-200"
                                : "border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-200"
                            )}
                          >
                            {received ? "Diterima" : "Menunggu Penerimaan"}
                          </Badge>
                        </div>
                        <p className="mt-2 flex items-start gap-1.5 text-sm">
                          <MapPin
                            className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                            aria-hidden="true"
                          />
                          <span>
                            <span className="font-medium break-words">
                              {transfer.outletName}
                            </span>
                            <span className="block text-xs text-muted-foreground">
                              Outlet tujuan
                            </span>
                          </span>
                        </p>
                      </div>
                      <time
                        dateTime={transfer.transferDate}
                        className="text-xs whitespace-nowrap text-muted-foreground"
                      >
                        {formatDate(transfer.transferDate)}
                      </time>
                    </div>

                    <div className="mt-4 grid gap-3 sm:grid-cols-2">
                      <UserIdentity
                        image={transfer.assignedUserImage}
                        label="Diberikan kepada"
                        name={transfer.assignedUserName}
                      />
                      {transfer.confirmedByName ? (
                        <UserIdentity
                          image={transfer.confirmedByImage}
                          label="Dikonfirmasi oleh"
                          name={transfer.confirmedByName}
                        />
                      ) : (
                        <div className="flex items-center gap-3 rounded-lg bg-muted/40 p-3 text-muted-foreground">
                          <UserRound className="size-8" aria-hidden="true" />
                          <div>
                            <p className="text-xs">Konfirmasi penerimaan</p>
                            <p className="text-sm font-medium">
                              Belum dikonfirmasi
                            </p>
                          </div>
                        </div>
                      )}
                    </div>

                    <dl className="mt-4 grid gap-3 border-t pt-3 sm:grid-cols-3">
                      <div>
                        <dt className="text-xs text-muted-foreground">
                          Sumber
                        </dt>
                        <dd className="mt-0.5 font-medium">
                          {transfer.rentNo
                            ? `Sewa ${transfer.rentNo}`
                            : "Transfer mandiri"}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-muted-foreground">
                          Perusahaan Sewa
                        </dt>
                        <dd className="mt-0.5 font-medium break-words">
                          {transfer.companyName
                            ? `${transfer.companyCode} - ${transfer.companyName}`
                            : "-"}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-muted-foreground">
                          Kondisi
                        </dt>
                        <dd className="mt-0.5 font-medium">
                          {transfer.condition ?? "-"}
                        </dd>
                      </div>
                    </dl>

                    {transfer.receivedAt && (
                      <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Clock3 className="size-3.5" aria-hidden="true" />
                        Diterima {formatDateTime(transfer.receivedAt)}
                      </p>
                    )}
                  </article>
                </li>
              )
            })}
          </ol>
        ) : (
          <EmptyState>Belum ada perpindahan asset yang tercatat.</EmptyState>
        )}
      </CardContent>
    </Card>
  )
}
