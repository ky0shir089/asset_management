import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import type { AssetMaintenanceDetail } from "@/data/maintenance"
import { Banknote } from "lucide-react"
import { EmptyState, formatDate, priceFormatter } from "./AssetDetailShared"

type BillingHistoryProps = Pick<AssetMaintenanceDetail, "billingHistory">

export function AssetBillingHistory({ billingHistory }: BillingHistoryProps) {
  const labels: Record<string, string> = {
    ISSUED: "Issued",
    OVERDUE: "Overdue",
    PARTIALLY_PAID: "Partially paid",
    PAID: "Paid",
  }

  return (
    <Card aria-labelledby="asset-billing-title">
      <CardHeader className="border-b">
        <div className="flex items-start gap-3">
          <div className="rounded-lg bg-primary/10 p-2 text-primary">
            <Banknote className="size-5" aria-hidden="true" />
          </div>
          <div>
            <CardTitle>
              <h2 id="asset-billing-title">Riwayat Tagihan</h2>
            </CardTitle>
            <CardDescription>
              Invoice sewa yang diterbitkan untuk asset ini (
              {billingHistory.length}).
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {billingHistory.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[42rem] text-sm">
              <thead className="border-b text-left text-muted-foreground">
                <tr>
                  <th scope="col" className="px-3 py-2 font-medium">
                    No. Faktur
                  </th>
                  <th scope="col" className="px-3 py-2 font-medium">
                    Klien
                  </th>
                  <th scope="col" className="px-3 py-2 font-medium">
                    Periode
                  </th>
                  <th scope="col" className="px-3 py-2 text-right font-medium">
                    Sewa asset
                  </th>
                  <th scope="col" className="px-3 py-2 font-medium">
                    Status
                  </th>
                  <th scope="col" className="px-3 py-2 font-medium">
                    Pembayaran terakhir
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {billingHistory.map((invoice) => (
                  <tr key={invoice.id}>
                    <td className="px-3 py-2 font-medium tabular-nums">
                      {invoice.invoiceNo ?? "-"}
                    </td>
                    <td className="px-3 py-2">{invoice.companyName}</td>
                    <td className="px-3 py-2">
                      {formatDate(invoice.periodStart)}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">
                      {priceFormatter.format(invoice.amount)}
                    </td>
                    <td className="px-3 py-2">
                      <Badge
                        variant={
                          invoice.status === "OVERDUE"
                            ? "destructive"
                            : "secondary"
                        }
                      >
                        {labels[invoice.status] ?? invoice.status}
                      </Badge>
                    </td>
                    <td className="px-3 py-2">{formatDate(invoice.paidAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState>
            Belum ada invoice yang diterbitkan untuk asset ini.
          </EmptyState>
        )}
      </CardContent>
    </Card>
  )
}
